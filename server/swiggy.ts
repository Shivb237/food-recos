import { fromSwiggy, pollSecondsFrom } from "../shared/tracking";
import { run, type Redis } from "./redis";

/**
 * "Connect Swiggy": signs a visitor in to Swiggy and reads their live order status, read-only.
 *
 *   1. /connect   registers this app with Swiggy (once per address), then sends the visitor to Swiggy's own sign-in page.
 *   2. /callback  Swiggy sends them back with a one-time code; we swap it for tokens.
 *   3. /track     asks Swiggy "what is on its way?" with `track_food_order` (and `get_food_delivery_status` once an order ends).
 *
 * Only those two read-only tools are used. `get_food_order_details` is never called, because it returns the customer's phone number
 * and address. Tokens are encrypted before they are stored, keyed by an HttpOnly cookie; the browser never sees them.
 * Off unless `enabled`: Swiggy's production access is invite-only, and localhost is allowed without approval.
 */
const AUTH = "https://mcp.swiggy.com/auth";
const FOOD = "https://mcp.swiggy.com/food";
const COOKIE = "aajkya_sid";
const SESSION_SECONDS = 30 * 86400;

export interface SwiggyDeps {
  redis: Redis | null;
  enabled: boolean;
  /** Encrypts tokens at rest. Required when enabled. */
  secret: string;
  /** Public address for redirect links. Defaults to the request's own address (right for localhost). */
  origin?: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

interface Session {
  clientId?: string;
  verifier?: string;
  state?: string;
  redirectUri?: string;
  access?: string;
  refresh?: string;
  expiresAt?: number;
  mcp?: string;
}

// ---- small crypto helpers (exported for tests) ----
const b64u = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
export const randomId = (bytes = 24) => b64u(crypto.getRandomValues(new Uint8Array(bytes)));

export async function pkce(): Promise<{ verifier: string; challenge: string }> {
  const verifier = randomId(48);
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return { verifier, challenge: b64u(new Uint8Array(hash)) };
}

const aesKey = async (secret: string) => crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)), "AES-GCM", false, ["encrypt", "decrypt"]);

export async function seal(secret: string, value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(secret), new TextEncoder().encode(JSON.stringify(value))));
  return b64u(new Uint8Array([...iv, ...body]));
}

export async function unseal<T>(secret: string, sealed: string): Promise<T | null> {
  try {
    const all = unb64u(sealed);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, await aesKey(secret), all.slice(12));
    return JSON.parse(new TextDecoder().decode(plain)) as T;
  } catch {
    return null;
  }
}

/** Swiggy answers either with plain JSON or as a short event stream; pull out the answer to request `id`. */
type Rpc = { id?: number; result?: Record<string, unknown>; error?: unknown };
export function parseMcp(body: string, contentType: string, id: number): Rpc | null {
  try {
    if (!contentType.includes("text/event-stream")) return JSON.parse(body) as Rpc;
    for (const line of body.split(/\r?\n/)) {
      if (!line.startsWith("data:")) continue;
      const msg = JSON.parse(line.slice(5)) as Rpc;
      if (msg.id === id) return msg;
    }
  } catch {
    /* fall through */
  }
  return null;
}

class Unauthorized extends Error {}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });

const sameSecret = (a: string, b: string) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;

export function createSwiggyRoutes(deps: SwiggyDeps): Record<string, (req: Request) => Promise<Response>> {
  const f = deps.fetchImpl ?? fetch;
  const now = deps.now ?? Date.now;
  const on = deps.enabled && !!deps.redis && deps.secret.length >= 16;
  const redis = deps.redis!;

  const sidOf = (req: Request) => {
    const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]{20,64})`).exec(req.headers.get("cookie") ?? "");
    return m ? m[1]! : null;
  };
  const load = async (sid: string): Promise<Session | null> => {
    const raw = await run(redis, "GET", `sw:s:${sid}`);
    return typeof raw === "string" ? unseal<Session>(deps.secret, raw) : null;
  };
  const save = async (sid: string, s: Session) => void (await run(redis, "SET", `sw:s:${sid}`, await seal(deps.secret, s), "EX", SESSION_SECONDS));
  const origin = (req: Request) => (deps.origin ?? new URL(req.url).origin).replace(/\/$/, "");
  const cookie = (sid: string, secure: boolean, maxAge = SESSION_SECONDS) => `${COOKIE}=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;

  const tokenRequest = async (params: Record<string, string>) => {
    const res = await f(`${AUTH}/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams(params), signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Unauthorized(`token ${res.status}`);
    return (await res.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
  };
  const adopt = (s: Session, t: Awaited<ReturnType<typeof tokenRequest>>) => {
    if (!t.access_token) throw new Unauthorized("no access token");
    s.access = t.access_token;
    s.refresh = t.refresh_token ?? s.refresh;
    s.expiresAt = now() + (t.expires_in ?? 3600) * 1000;
  };
  const freshToken = async (sid: string, s: Session) => {
    if (s.access && (s.expiresAt ?? 0) > now() + 60_000) return s.access;
    if (!s.refresh || !s.clientId) throw new Unauthorized("not connected");
    adopt(s, await tokenRequest({ grant_type: "refresh_token", refresh_token: s.refresh, client_id: s.clientId }));
    await save(sid, s);
    return s.access!;
  };

  const post = (token: string, body: unknown, mcp?: string) =>
    f(FOOD, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(mcp ? { "Mcp-Session-Id": mcp } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });

  /** Call one Swiggy tool. Starts an MCP session when needed and remembers it for the next call. */
  const callTool = async (sid: string, s: Session, token: string, tool: string, args: Record<string, unknown>): Promise<Record<string, any>> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!s.mcp) {
        const init = await post(token, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "aaj-kya", version: "1.0" } } });
        if (init.status === 401) throw new Unauthorized("mcp 401");
        if (!init.ok) throw new Error(`mcp init ${init.status}`);
        s.mcp = init.headers.get("mcp-session-id") ?? "";
        await post(token, { jsonrpc: "2.0", method: "notifications/initialized" }, s.mcp || undefined);
        await save(sid, s);
      }
      const res = await post(token, { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: tool, arguments: args } }, s.mcp || undefined);
      if (res.status === 401) throw new Unauthorized("mcp 401");
      if ((res.status === 400 || res.status === 404) && attempt === 0) {
        s.mcp = undefined; // the session expired on Swiggy's side: start a new one once
        continue;
      }
      if (!res.ok) throw new Error(`mcp ${res.status}`);
      const msg = parseMcp(await res.text(), res.headers.get("content-type") ?? "", 2);
      const result = msg?.result as { structuredContent?: Record<string, any>; content?: { text?: string }[] } | undefined;
      let sc = result?.structuredContent;
      if (!sc) try { sc = JSON.parse(result?.content?.[0]?.text ?? "null"); } catch { /* not JSON */ }
      return (sc?.data ?? sc ?? {}) as Record<string, any>;
    }
    throw new Error("mcp session");
  };

  const off = () => json({ error: "not available" }, 404);

  return {
    "/api/swiggy/status": async (req) => {
      if (!on) return json({ enabled: false, connected: false });
      const sid = sidOf(req);
      const s = sid ? await load(sid).catch(() => null) : null;
      return json({ enabled: true, connected: !!s?.refresh });
    },

    "/api/swiggy/connect": async (req) => {
      if (!on) return off();
      const base = origin(req);
      if (!/^https:\/\//.test(base) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) return json({ error: "needs https or localhost" }, 400);
      const redirectUri = `${base}/api/swiggy/callback`;
      try {
        // Register this app once per address; Swiggy hands back a client id.
        const key = `sw:client:${redirectUri}`;
        let clientId = (await run(redis, "GET", key)) as string | null;
        if (!clientId) {
          const reg = await f(`${AUTH}/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ client_name: "Aaj Kya", redirect_uris: [redirectUri], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none", scope: "mcp:tools" }),
            signal: AbortSignal.timeout(10000),
          });
          if (!reg.ok) return json({ error: "Swiggy refused the registration" }, 502);
          clientId = ((await reg.json()) as { client_id?: string }).client_id ?? null;
          if (!clientId) return json({ error: "no client id" }, 502);
          await run(redis, "SET", key, clientId);
        }
        const sid = sidOf(req) ?? randomId();
        const { verifier, challenge } = await pkce();
        const state = randomId(18);
        await save(sid, { clientId, verifier, state, redirectUri });
        const url = new URL(`${AUTH}/authorize`);
        for (const [k, v] of Object.entries({ response_type: "code", client_id: clientId, redirect_uri: redirectUri, scope: "mcp:tools", state, code_challenge: challenge, code_challenge_method: "S256" })) url.searchParams.set(k, v);
        return new Response(null, { status: 302, headers: { Location: url.toString(), "Set-Cookie": cookie(sid, base.startsWith("https")), "Cache-Control": "no-store" } });
      } catch {
        return json({ error: "could not reach Swiggy" }, 502);
      }
    },

    "/api/swiggy/callback": async (req) => {
      if (!on) return off();
      const q = new URL(req.url).searchParams;
      const sid = sidOf(req);
      const s = sid ? await load(sid).catch(() => null) : null;
      const home = (flag: string) => new Response(null, { status: 302, headers: { Location: `/?swiggy=${flag}`, "Cache-Control": "no-store" } });
      if (q.get("error") || !sid || !s?.state || !s.verifier || !s.clientId || !s.redirectUri) return home("failed");
      if (!sameSecret(q.get("state") ?? "", s.state) || !q.get("code")) return home("failed");
      try {
        adopt(s, await tokenRequest({ grant_type: "authorization_code", code: q.get("code")!, redirect_uri: s.redirectUri, client_id: s.clientId, code_verifier: s.verifier }));
        s.state = s.verifier = undefined;
        await save(sid, s);
        return home("connected");
      } catch {
        return home("failed");
      }
    },

    "/api/swiggy/track": async (req) => {
      if (!on) return off();
      const sid = sidOf(req);
      const s = sid ? await load(sid).catch(() => null) : null;
      if (!sid || !s?.refresh) return json({ error: "not connected" }, 401);
      // At most four calls per ten seconds per visitor, so a stuck page cannot hammer Swiggy.
      const bucket = `sw:rl:${sid}:${Math.floor(now() / 10_000)}`;
      const [used] = await redis.pipeline([["INCR", bucket], ["EXPIRE", bucket, 30]]);
      if (Number(used) > 4) return json({ error: "slow down" }, 429);
      const orderId = new URL(req.url).searchParams.get("orderId");
      if (orderId !== null && !/^[A-Za-z0-9_-]{1,40}$/.test(orderId)) return json({ error: "bad order id" }, 400);
      try {
        const token = await freshToken(sid, s);
        if (orderId) {
          const d = await callTool(sid, s, token, "get_food_delivery_status", { orderId });
          return json({ delivered: d.delivered === true, cancelled: d.cancelled === true, statusText: typeof d.statusText === "string" ? d.statusText.slice(0, 120) : null });
        }
        const d = await callTool(sid, s, token, "track_food_order", {});
        const raw = Array.isArray(d.orders) ? (d.orders as Record<string, unknown>[]) : [];
        const orders = raw.flatMap((o) => fromSwiggy(o) ?? []);
        return json({ orders, pollSeconds: pollSecondsFrom(raw[0]?.pollingDuration) });
      } catch (e) {
        if (e instanceof Unauthorized) {
          await run(redis, "DEL", `sw:s:${sid}`);
          return json({ error: "reconnect" }, 401);
        }
        return json({ error: "Swiggy did not answer" }, 502);
      }
    },

    "/api/swiggy/disconnect": async (req) => {
      if (!on) return off();
      if (req.method !== "POST" || req.headers.get("x-requested-with") !== "aajkya") return json({ error: "not allowed" }, 405);
      const sid = sidOf(req);
      if (sid) await run(redis, "DEL", `sw:s:${sid}`);
      return json({ ok: true }, 200, { "Set-Cookie": cookie("x".repeat(24), origin(req).startsWith("https"), 0) });
    },
  };
}

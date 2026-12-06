import { describe, expect, it, vi } from "vitest";
import { fromSwiggy, pollSecondsFrom } from "../shared/tracking";
import { memoryRedis } from "../server/redis";
import { createSwiggyRoutes, parseMcp, pkce, seal, unseal } from "../server/swiggy";

const order = { orderId: "900000000000001", title: "Out for delivery", subtitle: "Test Kitchen", etaText: "9 mins", orderStatus: "picked_up", progressPercentage: "83", pollingDuration: "30s", trackUrl: "https://example.invalid/x" };

/** A pretend Swiggy: sign-up, token and the food server (answering as an event stream, like the real one). */
function fakeSwiggy(opts: { orders?: unknown[]; mcp401?: boolean; delivered?: boolean } = {}) {
  const calls: string[] = [];
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/auth/register")) return Response.json({ client_id: "cid" });
    if (url.endsWith("/auth/token")) return Response.json({ access_token: "at-secret", refresh_token: "rt-secret", expires_in: 3600 });
    const body = JSON.parse(String(init?.body ?? "{}")) as { method?: string; params?: { name?: string } };
    calls.push(body.method === "tools/call" ? body.params!.name! : body.method!);
    if (opts.mcp401) return new Response("no", { status: 401 });
    if (body.method === "initialize") return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: {} }), { headers: { "Content-Type": "application/json", "Mcp-Session-Id": "mcp-1" } });
    if (body.method === "notifications/initialized") return new Response(null, { status: 202 });
    const data = body.params!.name === "get_food_delivery_status" ? { delivered: !!opts.delivered, cancelled: false, statusText: "Delivered" } : { orders: opts.orders ?? [order] };
    const sse = `event: message\ndata: ${JSON.stringify({ jsonrpc: "2.0", id: 2, result: { structuredContent: { success: true, data } } })}\n\n`;
    return new Response(sse, { headers: { "Content-Type": "text/event-stream" } });
  });
  return { f, calls };
}

const make = (over: Partial<Parameters<typeof createSwiggyRoutes>[0]> = {}, swiggy = fakeSwiggy()) => {
  let t = 1_000_000;
  const routes = createSwiggyRoutes({ redis: memoryRedis(() => t), enabled: true, secret: "a-test-secret-of-sufficient-length", fetchImpl: swiggy.f as unknown as typeof fetch, now: () => t, ...over });
  return { routes, swiggy, advance: (ms: number) => (t += ms) };
};
const get = (r: Record<string, (q: Request) => Promise<Response>>, path: string, cookie = "", method = "GET") =>
  r[path.split("?")[0]!]!(new Request(`http://localhost:5173${path}`, { method, headers: cookie ? { cookie } : {} }));
const cookieOf = (res: Response) => /aajkya_sid=([A-Za-z0-9_-]+)/.exec(res.headers.get("set-cookie") ?? "")?.[1];

/** Run sign-in and return the cookie header for later calls. */
async function connect(m: ReturnType<typeof make>) {
  const start = await get(m.routes, "/api/swiggy/connect");
  const sid = cookieOf(start)!;
  const url = new URL(start.headers.get("location")!);
  const cookie = `aajkya_sid=${sid}`;
  await get(m.routes, `/api/swiggy/callback?code=abc&state=${url.searchParams.get("state")}`, cookie);
  return { cookie, url };
}

describe("when switched off", () => {
  it("says so and refuses every other route", async () => {
    const m = make({ enabled: false });
    expect(await (await get(m.routes, "/api/swiggy/status")).json()).toEqual({ enabled: false, connected: false });
    for (const p of ["/api/swiggy/connect", "/api/swiggy/callback", "/api/swiggy/track"]) expect((await get(m.routes, p)).status, p).toBe(404);
    expect(m.swiggy.f).not.toHaveBeenCalled();
  });
});

describe("sign in", () => {
  it("sends the visitor to Swiggy with a one-time challenge, and sets a private cookie", async () => {
    const m = make();
    const res = await get(m.routes, "/api/swiggy/connect");
    expect(res.status).toBe(302);
    const url = new URL(res.headers.get("location")!);
    expect(url.origin + url.pathname).toBe("https://mcp.swiggy.com/auth/authorize");
    expect(url.searchParams.get("client_id")).toBe("cid");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:5173/api/swiggy/callback");
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly; SameSite=Lax/);
  });

  it("refuses an address that is neither localhost nor https", async () => {
    const m = make();
    const res = await m.routes["/api/swiggy/connect"]!(new Request("http://example.test/api/swiggy/connect"));
    expect(res.status).toBe(400);
  });

  it("rejects a callback with the wrong state, and accepts the right one", async () => {
    const m = make();
    const start = await get(m.routes, "/api/swiggy/connect");
    const cookie = `aajkya_sid=${cookieOf(start)}`;
    expect((await get(m.routes, "/api/swiggy/callback?code=abc&state=wrong", cookie)).headers.get("location")).toBe("/?swiggy=failed");
    expect(await (await get(m.routes, "/api/swiggy/status", cookie)).json()).toMatchObject({ connected: false });
    const state = new URL(start.headers.get("location")!).searchParams.get("state");
    expect((await get(m.routes, `/api/swiggy/callback?code=abc&state=${state}`, cookie)).headers.get("location")).toBe("/?swiggy=connected");
    expect(await (await get(m.routes, "/api/swiggy/status", cookie)).json()).toMatchObject({ connected: true });
  });
});

describe("tracking", () => {
  it("returns the live order in our shape, never a token, and reuses the Swiggy session", async () => {
    const m = make();
    const { cookie } = await connect(m);
    const res = await get(m.routes, "/api/swiggy/track", cookie);
    const text = await res.text();
    expect(text).not.toMatch(/secret|access|refresh/);
    expect(JSON.parse(text)).toEqual({
      orders: [{ orderId: order.orderId, restaurant: "Test Kitchen", status: "picked_up", title: "Out for delivery", etaText: "9 mins", progress: 83, trackUrl: `https://www.swiggy.com/track-order/${order.orderId}`, demo: false }],
      pollSeconds: 30,
    });
    await get(m.routes, "/api/swiggy/track", cookie);
    expect(m.swiggy.calls.filter((c) => c === "initialize")).toHaveLength(1);
    expect(m.swiggy.calls).not.toContain("get_food_order_details");
  });

  it("asks Swiggy for the end state of one order", async () => {
    const m = make({}, fakeSwiggy({ delivered: true }));
    const { cookie } = await connect(m);
    expect(await (await get(m.routes, `/api/swiggy/track?orderId=${order.orderId}`, cookie)).json()).toMatchObject({ delivered: true, cancelled: false });
    expect((await get(m.routes, "/api/swiggy/track?orderId=../x", cookie)).status).toBe(400);
  });

  it("needs a sign-in, slows a page that asks too often, and asks to reconnect when Swiggy says 401", async () => {
    const anon = make();
    expect((await get(anon.routes, "/api/swiggy/track")).status).toBe(401);

    const busy = make();
    const { cookie } = await connect(busy);
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) codes.push((await get(busy.routes, "/api/swiggy/track", cookie)).status);
    expect(codes).toEqual([200, 200, 200, 200, 429, 429]);

    const bad = make({}, fakeSwiggy({ mcp401: true }));
    const c2 = (await connect(bad)).cookie;
    expect((await get(bad.routes, "/api/swiggy/track", c2)).status).toBe(401);
    expect(await (await get(bad.routes, "/api/swiggy/status", c2)).json()).toMatchObject({ connected: false });
  });

  it("disconnect needs a POST from the app and forgets the session", async () => {
    const m = make();
    const { cookie } = await connect(m);
    expect((await get(m.routes, "/api/swiggy/disconnect", cookie)).status).toBe(405);
    const res = await m.routes["/api/swiggy/disconnect"]!(new Request("http://localhost:5173/api/swiggy/disconnect", { method: "POST", headers: { cookie, "x-requested-with": "aajkya" } }));
    expect(res.status).toBe(200);
    expect(await (await get(m.routes, "/api/swiggy/status", cookie)).json()).toMatchObject({ connected: false });
  });
});

describe("helpers", () => {
  it("seals and unseals, and refuses the wrong key", async () => {
    const sealed = await seal("one-secret-long-enough", { a: 1 });
    expect(sealed).not.toMatch(/[{"]/);
    expect(await unseal("one-secret-long-enough", sealed)).toEqual({ a: 1 });
    expect(await unseal("another-secret-long-enough", sealed)).toBeNull();
  });
  it("makes a PKCE challenge that is the hash of the verifier", async () => {
    const { verifier, challenge } = await pkce();
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    expect(challenge).toBe(btoa(String.fromCharCode(...hash)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
  });
  it("reads both reply formats", () => {
    expect(parseMcp('{"id":2,"result":{"x":1}}', "application/json", 2)?.result).toEqual({ x: 1 });
    expect(parseMcp('event: message\ndata: {"id":2,"result":{"x":2}}\n\n', "text/event-stream", 2)?.result).toEqual({ x: 2 });
    expect(parseMcp("nonsense", "application/json", 2)).toBeNull();
  });
  it("maps Swiggy's statuses, using progress when the status word is unfamiliar", () => {
    expect(fromSwiggy({ ...order, orderStatus: "something_new", progressPercentage: "10" })?.status).toBe("confirmed");
    expect(fromSwiggy({ ...order, orderStatus: "something_new", progressPercentage: "40" })?.status).toBe("preparing");
    expect(fromSwiggy({ ...order, progressPercentage: "100" })).toMatchObject({ status: "delivered", etaText: null });
    expect(fromSwiggy({ ...order, orderStatus: "cancelled" })?.status).toBe("cancelled");
    expect(fromSwiggy({ ...order, orderId: "../x" })).toBeNull();
    expect(pollSecondsFrom("30s")).toBe(30);
    expect(pollSecondsFrom("5s")).toBe(15);
    expect(pollSecondsFrom(undefined)).toBe(30);
  });
});

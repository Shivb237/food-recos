# Getting into Swiggy Builders and Zomato MCP: the pack

Drafts for you to review and send. Nothing here was submitted. Items in **[brackets]** are yours to fill; I did not invent them. Background and sources: `docs/swiggy-integration-review.md`.

## 0. Order of play (about 3 weeks of waiting, so start now)

| Step | Who | Time |
|---|---|---|
| 1. Try Swiggy's server inside Claude yourself, search only | You | 20 min |
| 2. Collect your real numbers from Vercel Analytics | You | 10 min |
| 3. Record a 60 to 90 second demo of the app | You | 1 hour |
| 4. Send the Swiggy application and the questions email | You | 30 min |
| 5. Message Zomato and Ownly | You | 15 min |
| 6. While waiting: static IP decision, token storage, "Connect Swiggy" screen | Me | days |

## 1. Try it today, with no approval (read-only)

Swiggy's docs say developers can start on localhost without approval, and Swiggy already offers its servers for assistants such as Claude.

1. **Claude Desktop (the only Claude route Swiggy documents).** Server addresses: Food `https://mcp.swiggy.com/food`, Dineout `https://mcp.swiggy.com/dineout`, Instamart `https://mcp.swiggy.com/im` (not `/instamart`). Keep only the Food entry. Edit `~/Library/Application Support/Claude/claude_desktop_config.json` and add:
   ```json
   { "mcpServers": { "swiggy-food": { "command": "npx", "args": ["mcp-remote", "https://mcp.swiggy.com/food"] } } }
   ```
   Restart Claude Desktop. A browser window opens for Swiggy sign-in (phone number and OTP). Swiggy's page does not describe a claude.ai web "custom connector" screen; if you prefer that, try adding the Food address there, but it is untested.
   Sessions expire after a few days (a 401 means sign in again).
2. **Only search. Never place an order.** The docs say the servers run against production, so an order would be real, cannot be cancelled by a tool, and has no duplicate protection.
3. Ask things like: "restaurants near [your Manikonda latitude, longitude] that are veg and open now", "menu prices for [a restaurant]".
4. Note down, and send me, whether results include: veg flag, open status, delivery time, price, image, and whether the places in `data/places.json` appear with a Swiggy restaurant id.

This answers real unknowns (does search find your curated places, how complete is the veg flag) before we write any code.

## 2. Numbers for the application

From Vercel Analytics: visitors in the last 30 days, returning visitors, and the share of visits that tap an order link. Put the real numbers in the application. If they are small, say so plainly and describe the friends-and-neighbours pilot; reviewers ask for "a concrete use case with real end users".

## 3. Swiggy Builders application: draft answers

Apply through the developer form linked from <https://mcp.swiggy.com/builders/access/>. The form asks for the items below (as listed in the Builders docs).

- **Integration name:** Aaj Kya
- **Organisation:** **[individual developer, Shivang Bhatnagar, or your company name]**
- **Use case (paste):**
  > Aaj Kya is a small, private food guide for friends and neighbours around Manikonda, Hyderabad, curated by a person. A visitor can optionally "Connect Swiggy" (Swiggy's own sign-in) so the site can show the live status of their current order, read-only, with "Powered by Swiggy" beside it. Ordering always happens in the Swiggy app. We never place, change or cancel an order, and never use cart, coupon, payment or address-edit tools. It is a personal project shared with friends, not a public product.
- **Architecture (paste):**
  > Static Preact site and serverless functions on Vercel (Mumbai). Sign-in uses Swiggy's OAuth 2.1 flow with PKCE and dynamic client registration; the redirect is `https://[final domain]/api/swiggy/callback`. Tokens are encrypted (AES-GCM) before storage in Upstash Redis, keyed by a random HttpOnly, Secure cookie; the browser never sees a token. The server calls an allowlist of read-only tools (`track_food_order`, `get_food_delivery_status`, and, if approved, `get_addresses`, `get_food_orders`, `search_restaurants`); anything else is refused in code and by a test. Calls are limited to 4 per 10 seconds per session, and polling pauses when the tab is hidden.
- **Real users today:** **[numbers from Vercel Analytics]**, friends and neighbours in Manikonda, mostly on phones.
- **Redirect URIs:** `https://[final domain]/api/swiggy/callback` (HTTPS, exact match). Development: `http://localhost:5173/api/swiggy/callback`.
- **Static egress IP ranges:** **[decision needed: Vercel functions have no fixed outbound IP. Ask Swiggy if a gateway or Vercel's static IPs are required for a personal tool]**
- **Security contact:** shivangb237@gmail.com (also at `/.well-known/security.txt`)
- **Data handling and privacy declaration (paste):**
  > We store only an encrypted sign-in token per user (up to 30 days) and nothing else from Swiggy: no orders, addresses, names or phone numbers. We read only the user's current order status. We do not use Swiggy data for analytics, advertising or model training. Users disconnect from the page footer, which deletes the token immediately. Data is processed in India. Deletion requests: shivangb237@gmail.com. Our curated list also holds a small snapshot of Swiggy-sourced restaurant details (thumbnail links and ratings), shown with "Swiggy" credit; we will remove these if you prefer (see question 5).
- **Environments:** local development, and a private production deployment on Vercel (Mumbai).
- **Traffic plan:** under **[N]** connected users, a few reads per session, order status polled every 30 seconds only while an order is active.
- **MCP terms acknowledgement:** tick after reading the ground rules.
- **Demo video:** the recording from step 3.

### Demo video outline (60 to 90 seconds)
1. Open the app on a phone; show "For dinner" with the curated row and the light and budget filters.
2. Open a place sheet; show the Swiggy and Zomato buttons.
3. A mock of the "Connect Swiggy" screen (a screenshot is enough) and the live module with "Powered by Swiggy".
4. Say in one sentence that version 1 is read-only and orders happen in the Swiggy app.

## 4. Email to builders@swiggy.in (send with the application)

> Subject: Builders Club application: Aaj Kya, questions before integration
>
> Hello Swiggy Builders team,
>
> I have applied to the Builders Club for Aaj Kya, a private food guide for friends in Manikonda, Hyderabad (food-recos.vercel.app). Before we build, could you help with these questions?
>
> 1. Is there a fee, commission or revenue share for integrations?
> 2. Can a website (not an AI chat client) use the MCP servers, and how do guest coordinate-based calls authenticate?
> 3. Is production access still invite-only, and is a staging environment available to individual developers?
> 4. What are the current cart cap, supported payment methods, and cancellation path for API orders? Is an idempotency key planned?
> 5. We hold a small snapshot of Swiggy-sourced restaurant details (thumbnail links, ratings, "delivers here" flags, menu prices) for about 47 places, shown with credit. May we keep this, or should we remove it? Is a vercel.app address acceptable for a private tool?
> 6. Is filtering Swiggy results to a curator's list, and ordering that list by our own criteria, allowed? What counts as "manipulating ranking systems"?
> 7. Can we show Zomato or other outbound links on the same screen as the Swiggy-powered module?
>
> Thank you,
> Shivang Bhatnagar

## 5. Zomato and Ownly

**Zomato.** Its README says developer access is "for personal use only" and that it is **not allowing third-party apps to be built on its MCP server right now**, but invites integration discussions. Two separate things:

- *Personal-use access* (to test with your own account): use the access form linked from the README at <https://github.com/Zomato/mcp-server-manifest>. This is only for testing, not for the public app.
- *Integration discussion* (the real ask): send a short message through the contact route named in the README:
  > Hello Zomato team, I run Aaj Kya, a curated, human-recommended food guide for Manikonda, Hyderabad, with Zomato links on every card. We would like to discuss showing live availability from your platform in a read-only way, with attribution, if third-party integrations become possible. Could you tell us whether there is a partner route and what you would need to see? **[your numbers and link]**

Expect no or "not yet". Keep the Zomato buttons as plain outbound links meanwhile.

**Ownly (Rapido).** I found no public API. Ask through the Ownly app's restaurant or partner contact: whether a partner or listing API exists and whether a curated guide can link directly to restaurant pages. Low priority.

## 6. Decisions only you can make

1. **Individual or company.** The form and data agreement are easier to defend with a registered entity; an individual may still be accepted.
2. **Static egress IP.** The application asks for fixed IPs and Vercel's functions use changing addresses. Options: a Vercel plan with static IPs (paid), or a tiny always-on proxy with a fixed address. Ask Swiggy first whether this is required for a read-only pilot, because it decides the cost.
3. **Domain.** Redirect URIs need a stable HTTPS address. `food-recos.vercel.app` works; a shorter custom domain is better to show reviewers.
4. **Whether to name the pilot as "friends and neighbours".** Honest and fine, but say it.

## 7. What I can build while you wait (no approval needed)

- A "Connect Swiggy" screen and the server-side OAuth client against the localhost environment, read-only, behind a flag that is off in production.
- Encrypted token storage with a salted hash of the user id, plus a "Disconnect" button that deletes it.
- The "Powered by Swiggy" live module with a clean fallback when Swiggy is unavailable.
- The Swiggy restaurant-id mapping job for the curated places (needs your login for the search calls).

## 8. Risks to keep in view

- Access may be refused or slow; the app must stay fully useful without it.
- Rules ban hiding Swiggy's brand, scraping, benchmarking and manipulating ranking; the module should present curation, not a scraped catalogue.
- Orders are not in version 1: no cancellation tool, no duplicate protection, support by phone.

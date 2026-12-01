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

- **Integration name:** Manikonda Picks (live ideas module)
- **Organisation:** **[personal project of Shivang Bhatnagar, or your company name if you have one]**
- **Use case (paste):**
  > Manikonda Picks is a curated, human-recommended food guide for residents of Manikonda, Hyderabad. A trusted curator picks around 47 places and tags each with price band, veg labels, the meals it suits and whether it is a lighter option. We want signed-in users to connect their own Swiggy account so the guide can show which of the curated places are open and delivering to their address right now, with delivery time and menu price, and hand them to Swiggy to order. We do not re-rank Swiggy's catalogue; we only filter to a curated list. Version 1 is read-only (search and menus). We will show "Powered by Swiggy" with the logo wherever Swiggy data appears.
- **Real users today:** **[numbers from Vercel Analytics]**, friends and neighbours in Manikonda, mostly on phones.
- **Redirect URIs:** `https://[your final domain]/api/swiggy/callback` (HTTPS, exact match). Use `http://localhost:5173/api/swiggy/callback` for development.
- **Static egress IP ranges:** **[decision needed, see section 6]**
- **Security contact:** **[your email or a security@ address]**
- **Data handling and privacy declaration (paste):**
  > We act as a processor for Swiggy account sessions. We store only an encrypted refresh token per user and a salted hash of the user id, never the phone number or address. We store no order data in version 1. We do not use Swiggy data for analytics, advertising or model training. Users can disconnect at any time, which deletes their token. Data is processed in India. Contact for deletion requests: **[email]**.
- **Environments:** local development now; staging and production on Vercel (Mumbai region).
- **Traffic plan:** under **[N]** connected users in the first three months, each making a few reads per session, no polling except order tracking (not in version 1).
- **MCP terms acknowledgement:** read the ground rules on the access page; tick after you have read them.
- **Demo video:** the recording from step 3 (strongly recommended by the docs).

### Demo video outline (60 to 90 seconds)
1. Open the app on a phone; show "For dinner" with the curated row and the light and budget filters.
2. Open a place sheet; show the Swiggy and Zomato buttons.
3. A mock of the "Connect Swiggy" screen (a screenshot is enough) and the live module with "Powered by Swiggy".
4. Say in one sentence that version 1 is read-only and orders happen in the Swiggy app.

## 4. Email to builders@swiggy.in (send with the application)

> Subject: Builders Club application: Manikonda Picks, questions before integration
>
> Hello Swiggy Builders team,
>
> I have applied to the Builders Club for Manikonda Picks, a curated food guide for Manikonda, Hyderabad (food-recos.vercel.app). Before we build, could you help with these questions?
>
> 1. Is there a fee, commission or revenue share for integrations?
> 2. Can a website (not an AI chat client) use the MCP servers, and how do guest coordinate-based calls authenticate?
> 3. Is production access still invite-only, and is a staging environment available to individual developers?
> 4. What are the current cart cap, supported payment methods, and cancellation path for API orders? Is an idempotency key planned?
> 5. May we store restaurant metadata and menu prices beyond a session, to show freshness and to keep our price bands up to date?
> 6. Is filtering Swiggy results to a curator's list, and ordering that list by our own criteria, allowed? What counts as "manipulating ranking systems"?
> 7. Can we show Zomato or other outbound links on the same screen as the Swiggy-powered module?
>
> Thank you,
> Shivang Bhatnagar

## 5. Zomato and Ownly

**Zomato.** Its README says developer access is "for personal use only" and that it is **not allowing third-party apps to be built on its MCP server right now**, but invites integration discussions. Two separate things:

- *Personal-use access* (to test with your own account): use the access form linked from the README at <https://github.com/Zomato/mcp-server-manifest>. This is only for testing, not for the public app.
- *Integration discussion* (the real ask): send a short message through the contact route named in the README:
  > Hello Zomato team, I run Manikonda Picks, a curated, human-recommended food guide for Manikonda, Hyderabad, with Zomato links on every card. We would like to discuss showing live availability from your platform in a read-only way, with attribution, if third-party integrations become possible. Could you tell us whether there is a partner route and what you would need to see? **[your numbers and link]**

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

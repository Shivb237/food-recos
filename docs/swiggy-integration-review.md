# Swiggy Builders API, Zomato MCP, Ownly: what we can build, and a product review of the "live nearby ideas" plan

Written 1 Dec 2026, as a follow-up to `docs/product-audit.md`. Tags: **[docs]** = read on the vendor's own pages by a research pass (exact pages listed at the end), **[press]** = news coverage, **[gap]** = the pages do not say, **[my take]** = judgement. Nothing was built or applied for.

## 1. Verdict

- **The problem you chose is right.** The audit found the app lacks freshness, a working last mile and a context-aware pick. Live availability, ETA and menu prices at the user's address fill exactly those gaps.
- **The dependency order is wrong.** The live layer works only for people who sign in to Swiggy, only for Swiggy, and only after Swiggy approves production access (weeks, invite-based). The time-of-day, healthy-schedule part needs none of that and can ship now. **Build the context layer first; add live Swiggy data as an optional enhancement.** [my take]
- **Zomato and Ownly are not options today.** Zomato forbids third-party apps on its MCP server. Ownly has no public API that I could find. Swiggy is the only integration that could exist.

## 2. What Swiggy's platform actually is **[docs]**

| Topic | What the docs say |
|---|---|
| Shape | MCP only (standard streamable HTTP). No REST API, no browser SDK, no browser or CORS guidance. Servers: Food (20 tools), Instamart, Dineout, Scenes. |
| Discovery | `search_restaurants(query, lat+lng or addressId)` returns name, cuisines, rating, cost for two, distance, delivery time, **veg flag, open/closed/unavailable status, next-open time, offer, image**, plus matching dishes with price, veg flag, stock. `get_restaurant_menu` and `search_menu` (with a **veg filter**) return item prices, bestseller flag, stock, images, variants and add-ons. |
| Cart and order | `update_food_cart` (returns item total, delivery charge, taxes, to-pay), coupons, `place_food_order` (UPI intent or QR, Swiggy Money, or cash), tracking tools. Orders need explicit user confirmation. **Cancellation is not a tool; it means phoning customer care.** No idempotency key, so a blind retry can double-order. |
| Login | OAuth 2.1 with PKCE and dynamic client registration. **The user logs in on Swiggy's page with phone and OTP.** Tokens last days to 30 days, sliding. Every example sends a bearer token. |
| Guests | One page says coordinate-based search is supported "for authenticated and guest calls". **[gap]** Nothing explains how a guest call is authorised. Do not assume it works for a public website. |
| Access | "Invite-based in v1" and also "no approval needed to start" on localhost (these conflict). **Localhost runs against production, so a test order can be real.** Application asks for: use case with real users, redirect URIs, **static egress IP ranges**, security contact, data-handling declaration, traffic plan, demo video. Review: "a couple of weeks" for developers, 2 to 4+ weeks for enterprises. |
| Cost | **[gap]** No fee, commission or revenue share is mentioned anywhere. Enterprise terms are negotiated. |
| Rate limits | Per-user and aggregate caps, HTTP 429 with Retry-After, **no published numbers**. Poll tracking no faster than every 10 s. |
| Branding | Every integration must show "Powered by Swiggy" with the logo through the whole flow (discovery to confirmation), not only in a footer. No "official app" claims. |
| Not allowed | Reselling access, **aggregation that hides Swiggy's brand**, misrepresenting price, availability or ETA, **scraping beyond the APIs**, using the API for competitive benchmarking, manipulating order flow, incentives or **ranking systems**, dark patterns. |
| Data | Swiggy is the data fiduciary under India's DPDP Act and you are a processor. No analytics, advertising or model training on Swiggy data without consent and a data processing agreement. Hash user ids; delete derived data on request; processing outside India needs extra agreements. Caching of low-churn data (addresses, restaurant info, images) is encouraged; keeping menus beyond a session is not clearly allowed. |
| Reliability | 99.9% uptime and p95 latency are targets, not commitments. Breaking changes get 6 months' notice. |
| Launch-era limits | The April changelog mentions cash-on-delivery only and a **₹1,000 cart cap** for Builders Club orders. Later UPI and Swiggy Money posts exist, so these may be out of date. Confirm. |

## 3. Zomato and Ownly

- **Zomato MCP** [docs, the vendor's README]: features are restaurant discovery, menus, cart, ordering with tracking, and QR payment. OAuth with a short allow-list of redirect URIs (Claude, ChatGPT, VS Code, Postman). Developer access is "for personal use only". It states it is **"not allowing any third party apps to be built on top of Zomato MCP right now"** and asks for integration discussions by contact. **A web app on Zomato's MCP is not possible today.** Outbound links to Zomato pages remain fine.
- **Rapido Ownly** [press]: zero commission for restaurants, customers pay food plus a delivery fee, uses Rapido's rider network, started in Bengaluru and reached **Hyderabad**, now inside the main Rapido app, reported at close to 20,000 restaurants. **No public API or partner programme was found [gap]**, and the dates in the coverage are inconsistent. Treat it as a future outbound-link and "compare the true cost" idea, to be confirmed by contacting them.

## 4. Product review of your plan

**The plan:** a customer opens the app, it scans nearby availability and quickly suggests what to order this evening or night, with a healthy schedule (salads or dosas at night).

### What is right
- It answers "what should *we* eat now", which the current random pick does not.
- Time-of-day and "light dinner" framing is a real human pattern and a strong differentiator against Beli's dine-out diary.
- Live open/ETA/price at the user's address is information a static list can never have.

### What needs changing

1. **"Scans nearby availability" hides a login wall.** Real-time data needs each user to sign in to Swiggy with an OTP on Swiggy's page. For laypeople on phones this is the biggest drop-off in the flow. Show value *before* asking, and make live data an upgrade ("Connect Swiggy to see what delivers to you now"). [my take]
2. **Swiggy only.** Half of your places lean on Zomato, and Zomato is closed to you. A live layer that works for Swiggy listings and nothing else will feel inconsistent. Keep curated data as the base layer.
3. **Do not become a Swiggy front end.** Their rules require "Powered by Swiggy" throughout, ban hiding their brand, and warn against manipulating ranking. If every result is a raw Swiggy search, you are an unbranded skin on someone else's catalogue with no reason to exist. The value is *curation*: only show live data for places your curators vouch for. [my take]
4. **Healthy is yours to define.** Swiggy gives a veg flag, price and cuisine, not nutrition or "light". You need your own **meal-slot and lightness tags** per place (for example: breakfast, lunch, snack, dinner, late-night, light, heavy). Keep claims modest ("lighter pick") and never medical. The Deakin delivery-app study found healthy options are buried and comfort food wins by default, which supports nudging, but it is not evidence that people will follow a "healthy schedule". [sourced earlier, weak]
5. **Real money, thin safety net.** Orders placed through the API cannot be cancelled by tool, have no idempotency key, and support is a phone number. A bug becomes a customer's real order. **Do not place orders in version 1.** Read-only discovery plus a hand-off to the Swiggy app or site avoids that risk. [my take]
6. **Static IP and approval timing.** The application asks for static egress IP ranges; Vercel's functions use changing addresses, so you would need a static-IP option or a small proxy. Approval takes weeks and wants a use case with real users and a demo video, and you currently have no usage numbers. Start Stage 0 measurement first. [my take]
7. **Data limits cut into your own pipeline.** Your price bands come from delivery menus. Automating that with the API and storing menus long-term is a grey area under their data rules, and "competitive benchmarking" is banned. Ask before automating.
8. **Single-platform risk.** Terms, access and fees can change; Zomato shows a vendor can say no to third parties overnight. Keep the app useful with the integration switched off.

## 4b. Live test results (2 Dec 2026, read-only, your signed-in Swiggy session, Manikonda coordinates 17.4049, 78.3866)

Eight read-only calls: six `search_restaurants`, one `search_menu`, and one `get_restaurant_menu` that failed. No cart, order or address tool was called.

**Confirmed**
- `search_restaurants` works from **plain coordinates** and returns, per restaurant: id, rating and count, cost for two, area, **distance in km, delivery time (minutes and range), `availabilityStatus`** (`OPEN`, `CLOSED - FOR NOW` with "Opens next at 12 noon, today"), free-delivery flag and an image. Results come back in about ten per page.
- `search_menu` with `vegFilter: 1` returns dishes with **price, veg flag, stock, bestseller flag, dish rating, restaurant id, ETA and distance**. A "dosa" query listed 10 of 411 matches with prices from ₹99 to ₹179 and real ETAs.
- Restaurant ids are stable across Swiggy surfaces: Rajthali's id `467848` matches the id in its Dineout page address.

**Surprises that change the design**
1. **`get_restaurant_menu` refused coordinates** and demanded a saved `addressId` ("addressId is required"), although its description says coordinates work. A guest cannot browse a full menu; a signed-in user's saved address (personal data) is needed. Dish-level `search_menu` works with coordinates and covers most of what a guide needs.
2. **The `veg` field appears only on pure-veg places.** Its absence does not mean non-veg, so it cannot label "Veg options" versus "Veg & non-veg". Use `search_menu` with `vegFilter` instead, or keep our own labels.
3. **Search is fuzzy and returns ads.** Several results are tagged "(Ad)". Name searches return the nearest similar names, not exact matches, so each curated place needs name-matching, and a miss does not prove the place is absent.
4. **Not every curated place delivers to Manikonda.** "Punjabi Affair" and "Greens and More" returned no match at these coordinates, which is itself the "delivers to you" signal the live layer would show. "Rajthali" appeared as "Raj Thali" (Jubilee Hills, 5.6 km) and was closed at the time of the test.
5. **No public web address in results.** Only ids come back. Building a `swiggy.com` link from an id is untested.
6. **Different outlets than our links.** Swiggy's Manikonda "BOX8 Desi Meals" is id `383435` (0.8 km, 25 min), nearer than the Gachibowli outlet I linked earlier (`435720`). Haldiram's nearest outlet in these results is Gachibowli id `315510`, while our stored link is another outlet. Millet Express' nearest result was Madhapur id `837591` (6.6 km).
7. **A place we listed without a Swiggy link now has one:** Tadka Treats is id `1393000` (Gachibowli, 5.7 km). Other curated places seen: California Burrito `854584`, Harvest Salad Co `1271502`.

**What this means:** the live layer works for discovery with only coordinates (open now, ETA, distance, dish prices), but menus need a signed-in address, results contain ads, and matching our curated places by name must tolerate misses. The time-of-day "light dinner" idea can run directly on `search_menu` with a veg filter (for example dosa, idli, khichdi, salad), which is better than my hand-written tags for the live version.

## 4c. Mapping the 47 curated places (2 Dec 2026, read-only)

Full results: `data/swiggy-map-review.json` (not read by the app). Method: one `search_restaurants` call per place name from the Manikonda centre, first page only, one signed-in session.

- **28 of 47 matched** a Swiggy restaurant that delivers to Manikonda (21 by exact name, 7 "likely": a near-identical name or a different spelling, worth a glance). **19 did not appear**, including Salt, Punjabi Affair, Greens & More, Biryani By Kilo, Pikadili, Norfest, ITC Aashirvaad, Rolls Mania and MOJO Pizza.
- **One place is explicitly not deliverable here:** Amritsari Aangan (Narsingi) came back as `UNAVAILABLE - AT YOUR LOCATION`, the clearest "delivers to you" signal the API gives.
- **Three stored links point at a different outlet than the nearest delivering one:** Millet Express (stored 355463, nearest 837591), Haldiram's (311437 vs 315510) and Box8 (435720 vs 383435, the Manikonda outlet). Not changed yet.
- **Places we treat as odd now deliver:** Mealful Rolls (Google says closed) delivers from a Manikonda kitchen, id 383437.
- **Statuses are a snapshot** taken before 7 am, which is why many show "closed for now". They are live values, not facts to store.
- **Caveat:** a miss means "not in the first ten results for this name", not "does not exist". The mapping needs a second pass with address-qualified names before any link is changed.

## 5. What we can do with it (ranked by value over risk)

| # | Idea | Needs Swiggy approval? | Value | Risk |
|---|---|---|---|---|
| 1 | **Time-of-day picks** from your own tags: "tonight, light, veg, under ₹300". Ship now. | No | High | Low |
| 2 | **Open-now from Google** (`currentOpeningHours`) on curated cards. Covers Zomato-only places too. | No | Medium | Low (small API cost) |
| 3 | **Swiggy restaurant-id mapping**: resolve each curated place to its Swiggy id once, and fix the "45 of 47 links are searches" problem. | Yes (needs a signed-in call) | High | Low |
| 4 | **Live layer, read-only, signed-in users:** "of your curator's picks, these deliver to you in under 40 min right now", with ETA, price and offer. | Yes | High | Medium (login friction, rate limits) |
| 5 | **Group vote that ends in a cart**: friends vote, the winner opens a prefilled cart for one person to pay. | Yes | High (Beli cannot do this) | High (money, no cancel) |
| 6 | **Curation as an MCP server/skill**: people using Claude or ChatGPT with their own Swiggy connector can add yours ("what's the lightest pick near me tonight?"). No approval from Swiggy needed for your server. | No | Medium | Low; narrow audience |
| 7 | **True-cost comparison** (menu price, platform fee, delivery fee) across Swiggy, Zomato and Ownly. Manual data only for now. | No | Medium | Medium (stale data) |

**Recommended path:** do 1 and 2 first (days), apply to Builders in parallel with a demo video, then 3 and 4 behind a "Connect Swiggy" button. Hold 5 until the cart cap, cancellation and idempotency questions are answered in writing.

## 6. Roadmap update (replaces nothing in the audit, refines Stage 1)

**Stage 1a (no approvals, 1 to 2 weeks)**
- Add `slots` (breakfast, lunch, snack, dinner, late-night) and `light` (yes or no) to each place, filled from research under the existing "fill optional data yourself" rule.
- "What now?" entry on the home page: time of day is detected, with chips for budget and light; picks only from curated places that fit the slot.
- Open-now from Google on cards and in the pick.

**Stage 1b (parallel)**
- Prepare the Builders application: use case, redirect URIs, security contact, data declaration, demo video of the 1a flow, and a static-IP plan.
- Write to builders@swiggy.in for pricing, guest access, cart cap, cancellation, whether menu data may be stored, and whether a website (not an AI client) is a supported client.

**Stage 2 (after approval)**
- Server-side OAuth client using the MCP SDK; session per user; tokens hashed and encrypted; read-only tools only; "Powered by Swiggy" shown in the live module.
- Id mapping first (fixes links for everyone), then the "delivers to you now" view.

**Stage 3 (only with written answers on cancellation and caps)**
- Prefilled cart from the group vote, with a mandatory review screen.

## 7. Questions for Swiggy (to send with the application)

1. Is there a fee, commission or revenue share for Builders Club integrations?
2. Can a website (not an AI chat client) use the MCP servers, and how do guest coordinate calls authenticate?
3. Is production access still invite-only, and is a staging environment available?
4. Current cart cap, payment methods and cancellation path for API orders; is an idempotency key planned?
5. May we store restaurant metadata and menu prices beyond a session (for freshness and price bands)?
6. Is recommending or re-ranking Swiggy results by a curator's list allowed, and what counts as "manipulating ranking"?
7. Can we show Zomato or other outbound links on the same screen as the Swiggy-powered module?

## 8. What I could not verify

- Whether guest calls work from a public website, the real rate-limit numbers, fees, and the current cart cap or payment methods (the docs contradict themselves in places).
- Whether Zomato's position has changed since its README; the access form was not opened.
- Anything about Ownly's API, or whether its coverage dates are right.
- ONDC (India's open commerce network) as an open alternative. I did not research it; it is worth a look because it is built to avoid exactly this single-platform dependence.
- I did not apply for access, log in to Swiggy, or call any Swiggy tool.

## Pages read

- Swiggy Builders: [home](https://mcp.swiggy.com/builders/), [what is Swiggy MCP](https://mcp.swiggy.com/builders/docs/start/what-is-swiggy-mcp/), [access and ground rules](https://mcp.swiggy.com/builders/access/), [enterprises](https://mcp.swiggy.com/builders/enterprises/), [developers](https://mcp.swiggy.com/builders/developers/), [authenticate](https://mcp.swiggy.com/builders/docs/start/authenticate.md), [rate limits](https://mcp.swiggy.com/builders/docs/operate/rate-limits.md), [data and compliance](https://mcp.swiggy.com/builders/docs/operate/data-and-compliance.md), [brand guidelines](https://mcp.swiggy.com/builders/docs/operate/brand-guidelines.md), [SLA](https://mcp.swiggy.com/builders/docs/operate/sla.md), [versioning](https://mcp.swiggy.com/builders/docs/operate/versioning.md), [Food tools](https://mcp.swiggy.com/builders/docs/reference/food/index.md), [search_restaurants](https://mcp.swiggy.com/builders/docs/reference/food/search_restaurants.md), [place_food_order](https://mcp.swiggy.com/builders/docs/reference/food/place_food_order.md), [pay with UPI](https://mcp.swiggy.com/builders/docs/build/recipes/pay-with-upi.md), [changelog](https://mcp.swiggy.com/builders/docs/operate/changelog.md)
- Zomato: [mcp-server-manifest README](https://github.com/Zomato/mcp-server-manifest)
- Press: [Swiggy launches Builders Club (Swiggy)](https://www.swiggy.com/corporate/press-release/swiggy-to-launch-builders-club-giving-developers-and-enterprises-access-to-its-ai-commerce-stack/), [Amazon press centre](https://press.aboutamazon.com/aws/2026/4/swiggy-to-launch-builders-club-giving-developers-and-enterprises-access-to-its-ai-commerce-stack), [Ownly enters Hyderabad (Telangana Today)](https://telanganatoday.com/rapidos-ownly-enters-hyderabad-with-zero-commission-food-delivery-model), [Ownly in the main Rapido app (BusinessToday)](https://www.businesstoday.in/latest/trends/story/no-platform-fees-20000-restaurants-rapidos-ownly-food-delivery-goes-live-within-the-main-app-545689-2026-07-28), [Rapido tests food delivery (TechCrunch)](https://techcrunch.com/2025/08/13/indias-rapido-begins-testing-food-delivery-to-take-on-swiggy-zomato)

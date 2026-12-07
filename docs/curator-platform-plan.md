# Aaj Kya curator platform: plan, with group vote first

Written 7 Dec 2026. Builds on `docs/product-audit.md` (direction B, chosen 16 Nov) and `docs/swiggy-application.md`. Claims are tagged **[sourced]** (a source I read, quality noted) or **[hypothesis]** (my inference, to be tested). Nothing here is built.

## 1. Is the problem real? An honest answer

**The problem as it stands is weak.** "A curated list of places near me" competes with Swiggy, Zomato and Google on their own ground, and now also with assistants: Swiggy and Zomato both let ChatGPT or Claude search, build carts and order through MCP, so "what should I order?" can be asked of an AI that sees live menus. [sourced: Inc42, YourStory, Swiggy corporate page] A static list is not a defensible product against that.

**What the evidence does support:**

1. **People repeat.** Ipsos (urban India, 13 cities, 1,700 online orderers) reports about 82% stick to tried-and-tested restaurants and use at most 5. [sourced: Ipsos summary; the sample link is likely but not confirmed] So discovery is the *rare* moment. The common moment is picking among a few familiar places.
2. **Choosing is tiring.** A preprint on Indian app users links choice overload to decision fatigue, lower loyalty and more impulsive ordering. [sourced, weak: not peer-reviewed]
3. **Groups are a real, acknowledged pain.** Swiggy and Zomato both shipped group ordering in Aug 2024; Swiggy says group orders are 3.7x a normal order (company figure, unverified). [sourced: Swiggy blog, YourStory] But group ordering starts *after* you have picked the restaurant. Nothing in those features helps the group agree *where*. [hypothesis from the feature descriptions; verify in the apps]
4. **Trust in people beats trust in ranking.** Restaurants allege both apps rank discounted and sponsored places higher, and the competition regulator has found the platforms favoured select restaurants. [sourced: Inc42, The News Minute, dig.watch; outcome of the 2026 disputes not confirmed] A shortlist from people you know, with no ads, is a believable alternative. [hypothesis]
5. **WhatsApp is where Indian food talk happens** (family, building and neighbourhood groups). [sourced: syndicated NYT 2018 feature, old; no survey of restaurant choice] HOGR and similar apps already try "friends' picks" in India, so listing alone is a crowded idea. [sourced: audit]

**So the sharper problem is:** *"Which one of our usual places do we order from tonight?"* for a group in a WhatsApp chat, decided in under a minute, with new places arriving only when someone you trust vouches for them. That is a problem Swiggy and Zomato do not solve and an assistant does not solve either, because the answer depends on the group's own history and taste, not the catalogue.

## 2. The product in one sentence

A WhatsApp-native vote for "where do we order from tonight", fed by the places your circle already trusts, ending in one tap to order on Swiggy or Zomato.

## 3. Group vote, first feature (Stage 1)

**Flow (no accounts, no Swiggy sign-in needed):**
1. Someone opens Aaj Kya and taps **"Ask the group"**.
2. The app proposes 3 to 4 candidates from the circle's saved places and current filters (veg or not, budget band, meal time). The asker can swap one.
3. It creates a link `/v/<id>` and opens the WhatsApp share sheet with a message and a preview card ("Dinner tonight? Vote in 30 seconds").
4. Each person taps one or two choices (name optional). No install, no sign-in. Votes update live.
5. After a deadline (default 10 minutes) or when everyone has voted, the winner is shown. A tie is broken by the earlier vote, then by the better trusted score. The asker (or anyone) taps **"Order on Swiggy"** or **"Order on Zomato"**, which opens the restaurant in that app, where the app's own Group Order can build the cart.
6. One tap afterward: **"We ordered"**. This is the memory the product needs.

**Why start here:**
- It needs no Swiggy approval: outbound links and our own Redis only. It works today and is the one feature that does not depend on a platform's permission.
- It uses the loop WhatsApp gives for free: each vote is an invitation to a new user, with a built-in reason to open the link.
- It is the cleanest test of the product claim ("a trusted group decision, fast").

**Not in Stage 1:** accounts, rankings, streaks, a feed, live Swiggy data, taste models from orders.

**Build notes:** reuse `Browse` filters and `rankPlaces`, add `/api/vote` (create, vote, get) on Redis with a 24-hour expiry, a link-preview page for the card, and a result screen. About 1 to 2 weeks. Votes store a random device id and an optional name, nothing else. Update the Privacy page.

## 4. What makes it work in India (hypotheses to test, not facts)

| Local reality | Design response |
|---|---|
| The group chat is the social network | Share and vote inside WhatsApp, with a proper preview card; no app install |
| Mixed veg and non-veg households and fasting days | Veg-first filter at the start of every vote; "Jain" and "fasting today" flags later |
| Many people ask "what's good near me" in building and office groups | Circles are invite links for a building, office or college, not a city |
| Cheap phones and patchy data | Light pages; photos load on demand |
| People already trust a few friends' taste | Show "picked by Asha, Ravi" on a card, not a score |
| Platform fees and ads make apps feel pushy | Say plainly: no ads, no commissions, no paid placement |
| Hindi, Telugu, Hinglish | Hinglish already in the hero; add labels in Hindi and Telugu in Stage 3 |

## 5. Stages and what each must prove

**Stage 0: measure and talk (1 week, no code).**
- Read Vercel Analytics: visitors, return visits, share of visits that tap an order link.
- Ask 10 people in 3 different circles two questions: "How did you decide the last time a group ordered?" and "What did you use?" Record the exact words. If most say "we just pick the usual", the problem is smaller than I think.

**Stage 1: group vote (1 to 2 weeks).**
- Prove: groups use it, and it ends in an order tap.
- Measures: votes started per week, votes per poll (target 3+), share of polls that reach an order tap (target 40%), polls from a second circle that were started by an invitee, not by you.
- **Kill or change rule:** fewer than 10 polls started by people other than you in 4 weeks, or fewer than 2 voters per poll on average, means the group-decision problem is not strong enough. Then stop adding features and rethink.

**Stage 2: circles and curators (3 to 6 weeks).**
- Circles by invite link; any member can add a place or confirm a pick (reuse the add tool, hosted); a "picked by" line; simple moderation and report; sign-in only when needed (Google or OTP); delete-my-data.
- Re-decide the old rules (private-only, veg-only suggestions, no dishes, section names) consciously before building.

**Stage 3: live data and discovery.**
- Only after Swiggy approves the integration: optional "Connect Swiggy" for order tracking, and read-only "open near you" suggestions computed per user on their device, with nothing stored or trained on.
- Invite-based growth, new-place alerts from people you trust.

**Stage 4: money, only with evidence.** Ask Swiggy and Zomato about partner or referral programmes. No sponsored ranking: it destroys the trust the product sells.

## 6. Risks

- **Assistants and the apps copy it.** Group ordering is already in both apps; adding "where" is a small step for them. Defence: it is built on a circle's own history and trust, which they do not hold, and speed to a first real group.
- **Cold start per circle.** A vote with one voter is not a vote. Start from friend groups you already know.
- **Platform dependence.** Everything ends on Swiggy or Zomato links; keep search fallbacks.
- **Privacy.** Votes link a name to a food choice; keep names optional, expire polls, publish the policy (DPDP Act).
- **No revenue path today.** Say so. Treat any referral income as unverified.
- **Your time.** Stage 2 is a multi-week build plus moderation.

## 7. What I did not verify

- Whether Swiggy's and Zomato's group ordering truly lacks any "where" voting (read from descriptions, not the live apps).
- Current Zomato MCP scope (sources conflict), the outcome of the 2026 ranking disputes, visitor numbers, and any revenue figures.

## Sources

- [Swiggy: how Group Ordering was built](https://blog.swiggy.com/2024/08/31/heres-how-swiggy-built-the-group-ordering-feature/); [YourStory: Zomato and Swiggy group ordering](https://yourstory.com/2024/08/zomato-swiggy-unveil-group-ordering-feature); [Inc42: Zomato group ordering](https://inc42.com/?p=473907)
- [Ipsos Trends to the Table](https://www.ipsos.com/en-in/urban-indians-order-food-uplifting-mood-avoiding-cooking-ipsos-trends-table-survey); [Research Square preprint on choice overload](https://www.researchsquare.com/article/rs-11598641)
- [Swiggy MCP launch, YourStory](https://yourstory.com/2026/01/swiggy-lets-users-order-through-chatgpt-claude-gemini); [Inc42 on Swiggy's AI agents](https://inc42.com/buzz/how-swiggy-is-using-ai-agents-to-take-commerce-beyond-its-app/); [Zomato MCP, Analytics India Magazine](https://analyticsindiamag.com/ai-features/how-zomato-lets-you-order-food-using-chatgpt-claude/)
- [The News Minute on ranking and discounts](https://www.thenewsminute.com/karnataka/when-discounts-cost-dearly-why-bengaluru-restaurants-are-upset-with-swiggy-zomato); [dig.watch on the competition finding](https://dig.watch/updates/indias-antitrust-watchdog-finds-zomato-and-swiggy-violated-competition-laws)
- [WhatsApp and Indian food talk (syndicated NYT, 2018)](https://gulfnews.com/amp/story/world%2Fasia%2Findia%2Fwhatsapp-is-changing-the-way-india-talks-about-food-1.60781047); [HOGR on YourStory](https://yourstory.com/2024/09/heres-how-hogr-helps-people-discover-restaurants-explore-cuisines)

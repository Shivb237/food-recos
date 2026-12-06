# Aaj Kya: UX study (December 2026)

Walked through the local build (`revamp-aajkya`, commit 0c5e283) at 390×844 (phone) and 1440×900 (laptop), light theme, as a first-time visitor: home, filters, list, a card, the details sheet.

**Short answer to Shivang's worry:** he is right. The filters and "Surprise me" are easy to miss, and that has measurable causes, listed below. A bigger cause sits underneath them: the page has three separate category systems that compete for attention.

## What I measured

| Thing | Phone (390 wide) | Laptop (1440 wide) |
|---|---|---|
| Where the filter row starts | ~640px down, under the hero, search and mood tiles: below the first screen | Beside the list, ~300px down |
| Filter chip contrast against the page | 1.1 : 1 (chip `oklch(0.965…)` on page `oklch(0.995…)`) | same |
| Filter chip text | 13px | 13px |
| "Surprise me" position | 6th chip at x = 587px on a 390px screen: **off screen**, only reachable by sideways scroll | last item in the grey column, same look as a filter |
| "Sort" position | 5th chip, x = 447px: **off screen** | grey row, same look as a filter |
| Home page length | ~6,370px ≈ 7.5 screens | long |
| Sections after the main list | Most loved, Recently viewed, then 7 section rails (Best offers, New to try, Premium, Mid-range, Healthy, Budget, Special mentions) | same |

## Findings, most important first

### 1. Three category systems compete (root cause)
- **Mood tiles** mix price (Budget, Treat), cuisine (Punjabi, Biryani, Dosa & idli, Thali) and mood (Home-style, Healthy).
- **Filter chips** repeat price (Under ₹200) and add meal time, Light and rating.
- **Section rails** further down repeat price again (Budget, Mid-range, Premium) and Healthy.

A visitor cannot tell which one to use, and the tiles take them to a different page while the chips filter in place, so the two never feel connected. This is the "too many things to click" feeling from earlier feedback. (Information-architecture principle: one clear scheme per facet. NN/g's faceted-navigation guidance says the same. I'm citing it from memory and did not re-read it today.)

**Fix:** one taxonomy.
- Tiles = **what to eat** only (Biryani, North Indian, South Indian, Thali, Snacks & chaat, Healthy, Sweets), driven by the `styles` field we already have.
- Price, Light, rating and meal time become **filters only**.
- Sections at the bottom shrink to Shivang's own collections (Best offers & taste, New to try, Special mentions). Budget, Mid-range, Premium and Healthy rails go, since the filters and tiles now cover them.

### 2. Tiles should filter the list in place
Tapping "Biryani" should select the tile (ring plus check mark) and filter the list right under it ("Biryani · 3 places · Clear"), not open another page. Tiles then *are* the main category control, large, photographic and impossible to miss, which addresses the size worry directly. Swiggy's and Zomato's home pages use this pattern.

### 3. Filter chips are nearly invisible
- 1.1 : 1 contrast. WCAG 2.2 (1.4.11 Non-text contrast) asks 3 : 1 for a control's boundary. Ours reads as a faint grey smudge, which is why the eye skips it. [standard; strong]
- 13px labels, no icons, no counts, and the meal-time select looks like a label ("Evening snack ⌄"), not a control that changes the list.
- **Fix:** an alpha border at ≥3 : 1 (matches your border rule), 14–15px labels, a small icon per chip (clock, leaf, ₹, star), 44px tall targets (Apple HIG 44pt, Material 48dp), and a live count once tapped ("Under ₹200 · 18"). Selected = filled accent with a check mark. On phone, fade the right edge of the row (the rail mask we already have) so people see it scrolls.

### 4. "Surprise me" is hidden, and it is the most distinctive feature
- On phone it's off screen. On laptop it looks like a filter. Users don't scroll sideways through filter chips to find an *action*: the Baymard and NN/g research on horizontal scrolling consistently finds items past the visible edge get far less attention. [usability research; I didn't re-read it today]
- **Fix:** take it out of the filter row and make it a hero action.
  - **Phone:** a full-width accent button in the hero under the search ("Can't decide? Spin for me" with the dice), plus a small floating dice button that appears once the hero scrolls away.
  - **Laptop:** a coloured card at the top of the filter column. It always spins over *the current filtered list* ("Spin 12 places"), which explains what it does.
  - A one-time gentle wiggle on first visit; none under reduced motion.

### 5. Phone first screen spends ~40% on the greeting
The hero (greeting + headline + stamp) is about 270px with no action in it, so search and tiles get pushed down and filters fall off the first screen. **Fix:** make the hero ~40% shorter on phone (smaller headline, stamp removed or moved inline), put search + Spin inside it, so the tiles and the first filter row show on the first screen.

### 6. Laptop filter column reads as disabled
Six identical grey pills with no heading. **Fix:** a "Filters" heading with a "Clear all" link, group labels (When, Diet, Budget, Rating, Sort by), radio/checkbox-style rows with icons, and the Spin card above. Put search in the top bar on laptop (it vanishes once the hero scrolls away) and wire `/` to it.

### 7. The list reshuffles under your finger
After I opened Chai Chakhna and came back, the order changed (Haldiram's jumped from 5th to 2nd) because taste re-ranks live. Moving content after an action is disorienting and breaks "I'll go back to the one I saw". **Fix:** keep the order fixed for the visit; apply learned taste on the next visit or when a filter changes.

### 8. Cards
- The veg badge is cut off under the rating chip ("Veg option…").
- The "×" (Not for me) on the photo looks like *close* or *delete*. Move it into a "⋯" menu or show it on hover/long-press with a "Not for me" label.
- The photo credit covers the bottom quarter of every photo. Shorten it to a small "©" that expands, or move it under the card (Google's terms need the credit, not this size).
- Several photos are a storefront or menu board, not food (Haldiram's menu, Sai Deeksha storefront, Chai Chakhna interior). This breaks your "real food photos" rule. Fix with the `/dev/photos` picker pass.

### 9. Details sheet: the order buttons are at the bottom
On a 390×844 phone, Order on Swiggy is at ~85% of the sheet's height, below the like row and three info tiles. Goal #1 is "get to order in as few taps as possible". **Fix:** a sticky order bar pinned to the sheet's bottom (Swiggy | Zomato), always visible, with the info scrolling above it.

### 10. "Track my order" shouts when there's nothing to track
It's the strongest-coloured element on the page, even with no order. **Fix:** a quiet outline button with no live order; it turns solid with a pulsing dot only while an order is live.

## Suggested order of work

| Step | What | Size |
|---|---|---|
| 1 | Chip contrast, size, icons, counts; Spin out of the row into the hero and filter column; quiet Track button | small, CSS + small JSX |
| 2 | Sticky order bar in the sheet; card badge overlap; "Not for me" into a menu; no reshuffle within a visit | small |
| 3 | One taxonomy: tiles by style that filter in place; cut the duplicate section rails; shorter phone hero | medium |
| 4 | Laptop filter panel with groups, Clear all, search in the top bar, `/` shortcut | medium |
| 5 | Photo picker pass (Shivang) | his time |

Then re-check: first screen on a 390×844 phone should show search, Spin, the category tiles and the first filters; axe contrast check passes; a test that the list order doesn't change after opening a place.

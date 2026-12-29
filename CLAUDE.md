# Project: Monopoly Millionaire (Web Edition)

## Tech Stack

- Framework: React 19 + TypeScript (strict mode) + Vite
- Styling: Tailwind CSS + Framer Motion (animations) + Lucide React (icons)
- State Management: Pure deterministic reducer (`src/engine/gameReducer.ts`) + Zustand
- Testing: Vitest (`npm test`)

## Core Rules (Monopoly Millionaire — NOT Classic Monopoly)

1. **Win Condition:** First player to hold **M1,000,000 ($1M) in liquid cash** wins immediately (checked after every transaction). No need to bankrupt opponents.
2. **Starting Cash:** M372k per player (2 of each bill denomination).
3. **Mover Tiers & GO Salary:**
   - Players start at **Tier 1★** (Basic) and can upgrade sequentially to **Tier 3★** (Up-and-Coming) and **Tier 5★** (High Life) when passing/landing on GO.
   - Upgrading costs **M50k** deducted from that GO salary.
   - Higher tiers yield higher GO salaries and better Millionaire Lifestyle card payouts.
4. **Fortune Cards:**
   - At game start, 1 face-down **Fortune Card** is placed on every unowned property space.
   - First player to land on that space draws it: either **Use Immediately** (resolved before buying/auctioning) or **Keep for Later** (played strategically on future turns).
5. **Millionaire Lifestyle Cards:** Replaces Community Chest. Payouts/penalties scale based on the player's current Mover Tier (1★, 3★, or 5★).
6. **Properties & Auctions:**
   - 22 Title Deed properties across 8 color groups (no railroads/utilities—replaced by extra Chance/Lifestyle spaces).
   - Landing on an unowned property requires buying at list price OR triggering an immediate auction starting at M1k.
   - Full color set doubles unimproved rent; houses must be built evenly across a set up to 4 houses, then 1 hotel.
7. **Jail:** 3 turns max; escape via doubles, "Get Out of Jail Free", or paying M50k. Players still collect rent and bid in auctions while in Jail.

## Engineering Guardrails

- Keep ALL game rules in `src/engine/` as pure functions with zero React imports.
- Every new engine feature MUST include unit tests in `src/engine/__tests__/`.
- Run `npm test` and `npm run build` before finishing any task.

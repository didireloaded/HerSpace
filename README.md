# Her Space

A private planner for women: Today, calendar and tasks, journal, wardrobe and outfits, beauty and hair, with later phases for wellbeing, money, safety, community and bookings.

## Getting started

Requires Node 22 or later and pnpm 10 (`corepack pnpm@10.34.9`).

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm dev:mobile
```

- `apps/mobile`: the Expo app
- `packages/*`: shared tokens, domain logic and validation
- `supabase/`: migrations and database tests
- `docs/`: architecture, security, the 251-screen tracker and open decisions

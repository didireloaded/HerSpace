# Retired: Supabase schema

Appwrite became the backend on 2026-12-07 (see `docs/implementation/decisions-needed.md`). Nothing here is deployed and no Supabase project exists.

The migrations and tests stay as a record of the data rules they encode: every personal row belongs to one owner, child rows cannot point at another account, money is whole minor units with a currency, and server-owned state has no client write path. Those rules have to be rebuilt with Appwrite row permissions and Functions, with new tests, before any table is created there.

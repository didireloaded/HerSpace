# Expansion plan: Phase 0 audit and Phase 1 proposal

Source: `Her_Space_Approved_Feature_Expansion.md` (Revision 3.0, 6 Dec 2026) plus the owner's personalization brief.
Per-feature status: `feature-registry.md` (all 244 IDs). Nothing here is built yet; this is for review.

## 1. What the audit found

- **Navigation:** five tabs exist (Today, Tasks, My Life, Style, Explore). Today, Tasks and Create Task passed the UI gate (T01 to T05 signed off), so the foundation the mandate asks about is approved.
- **Data lives on the phone.** Every screen reads one encrypted SQLite store (`records` table, 17 record kinds). Supabase has 7 migrations with RLS, but there is no project to run them on (decision 1 or 2). So no feature can meet the mandate's "backend connected" rule yet. The registry says so at the top.
- **Feature flags** exist only server-side (`feature_flags` table). On the phone, modules are switched by `profile.spaces`. New modules follow that pattern: off by default, sensitive ones never inferred.
- **Already covered (17 IDs):** goals, cost per wear, outfit calendar and reservations, product shelf, empties, progress photos, hair inspiration, voice notes, mood history, countdowns, calendar, offline access.
- **Blocked (26 IDs):** anything shared between people (households, caregivers, co-parenting, groups, invitations), safety check-ins and location (need server jobs), live prices, mentorship, public booking, and content that needs a reviewed source (health education, safety resources, conversation starters, hobby discovery).

## 2. Shared pieces to add (once each, reused everywhere)

Instead of 17 modules each with their own tables, five new record kinds plus small extensions carry the NEW, EXTEND and MANUAL rows in the registry.

| New kind | What it holds | Used by |
|---|---|---|
| `doc` | A private file (photo or PDF) with title, type, optional renewal date | LIFE vault, receipts, health, school, travel, certificates, brand assets |
| `item` | A thing in a named collection: quantity, unit, expiry, value, photo | Valuables, pantry, fridge, groceries, supplies, gift cards, books, courses, stock |
| `purchase` | One ledger line: amount in minor units, currency, merchant, category, scope (personal or business), return and warranty dates | Purchases, budgets, warranties, subscriptions, beauty, grocery and medical spend |
| `person` | A contact you saved: name, tags, birthday, private notes | Friends, providers, vendors, suppliers, customers, emergency contacts |
| `recipe` | Title, ingredients, servings, source link and attribution | Kitchen |

Extensions to what exists: `entry.type` (journal types instead of separate diaries), project templates (renovation, move, wedding, transition), an `area` on inspiration (hair, nails, fashion, home, events), new garment states (repair, borrowed, donate), and brand, size and care fields on garments.

Each new kind maps to one future Supabase table with RLS, written as an additive migration only when the backend exists.

## 3. Phase 1 in three review batches

Phase 1 covers 68 IDs: Life Admin 11, Shopping 13, Beauty 15, Fashion 15, Kitchen 14.

| Batch | Scope | Mostly | Why this order |
|---|---|---|---|
| 1a | Style: Beauty & Hair and Wardrobe extensions | EXTEND on screens you already approved | Smallest risk, visible quickly. Spending links (BEAUTY-13) wait for 1b |
| 1b | Money & Shopping and Life Admin | New `purchase`, `doc`, `item` kinds | Builds the ledger and vault that Phase 2 to 4 reuse |
| 1c | Kitchen | New `recipe` and `item` lists | Depends on `item` and `purchase` from 1b |

Each batch ends the same way as before: simulator screenshots, PASS / FAIL / BLOCKED per feature ID, and your sign-off.

My Life root stays calm: it lists only the spaces you turned on, as grouped rows, not a grid of 17 tiles.

## 4. Personalization brief: how it fits

The brief matches the mandate on the important points: no "AI" language, suggestions the user accepts or dismisses, journal and health data never used, an off switch. Where it needs adjusting:

- **No model exists in the app yet.** The optional assistant is Phase 4 and needs a server-side provider (decision table, phase 4). So the floating button and its chat sheet are **BLOCKED**.
- **What can be built honestly now:** suggestions from simple rules over the user's own data, on the phone. Example: "You usually journal around 9pm" only if their own entries show it. The settings page can then truthfully say "this happens on your phone."
- **"Do it" never acts alone.** It can fill in a draft (a task, an outfit plan). Anything that sends, books, buys or shares still gets its own confirm step, per the mandate.
- **Learning from usage** means recording which suggestions were accepted or dismissed, locally, with a "delete what it's learned" button. Off until the user agrees on the onboarding step.
- The brief's icon rules are already met: the app's sparkle icon marks Beauty, not a model.

Proposed order once Phase 1 is underway: Settings → Personalization page, then one suggestion card on Today, then the onboarding step. The button and sheet wait for the provider decision.

## 5. Decisions needed from you

1. **Dark mode.** The expansion asks for dark-mode screenshots; you set Her Space to light only. Keep light only?
2. **Backend.** Create a free Supabase project, or install Docker for a local one (decision 1 or 2). Until then, everything stays on the phone and nothing reaches Done.
3. **Xcode.** Needed for the share sheet (SHOP-04), lock-screen emergency info (SAFE-05) and a development build.
4. **Vault file encryption.** The database is encrypted; photos and PDFs saved to the vault are app-private files but not separately encrypted. Accept that for development, or encrypt files before building LIFE-01?
5. **Floating button label.** The brief leans to no label and no name. Confirm, so copy can be written once.

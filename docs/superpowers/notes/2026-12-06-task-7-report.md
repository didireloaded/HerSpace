# Task 7 report: receipt confirm screen

Status: DONE_WITH_CONCERNS
Branch: feature/capture-receipts-voice

Files:
- apps/mobile/src/app/receipt.tsx (new)
- apps/mobile/src/app/_layout.tsx (sheet title for `receipt`)
- apps/mobile/src/app/(tabs)/life/money/index.tsx ("Scan receipt" action; "Add purchase" is now the secondary action)

Checks:
- apps/mobile `npx tsc --noEmit`: exit 0
- packages/domain tests: exit 0 (67 pass, 0 fail)

States (code present; none run on a device or web):
- Loading: NOT RUN. "Reading your receipt…" beside the photo card (phase 'reading').
- Empty: NOT RUN. Notice with the spec text; form opens with all three fields marked "check this".
- Error: NOT RUN. Photo and typed fields kept; "Try again" re-reads, "Enter it yourself", Cancel. Retry never overwrites fields the user typed.
- Unsupported: NOT RUN. CaptureUnavailable opens the manual form with a short note.
- Success: NOT RUN. Save writes one purchase (source 'receipt', photo kept in 'docs' as `receipt`), goBack, notify('Purchase saved from your receipt').
- Save guard and Cancel: NOT RUN. Save returns a message without writing if total or date is missing; Cancel only calls goBack and copies no photo.

Reason NOT RUN: no simulator or web session was driven; the native text reader needs a development build and picking a photo needs the OS picker.

Concerns:
- Purchase requires `item`, which a receipt does not give. The form has an optional "What you bought" field and falls back to the shop name; Save needs one of them.
- Currency starts at NAD (no default-currency setting exists); the parser's currency replaces it when a total is read.
- Scope is saved as 'personal'; the screen has no scope control.
- The photo is copied into the app documents folder only on Save.

# Receipt and voice capture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn a receipt photo or a voice note into drafts the user confirms before anything is saved, with all reading done on the phone.

**Architecture:** Pure parsing lives in `packages/domain` with unit tests and no device APIs. Two thin native wrappers (text recognition for photos, speech recognition for audio) feed the parser. Drafts stay in memory until the user confirms, then go through the existing record writers.

**Tech Stack:** TypeScript, Node test runner (`node --test --experimental-strip-types`), Expo SDK 58, expo-sqlite (records stored as JSON rows), expo-audio, on-device text and speech recognition (package chosen in Task 6).

**Spec:** [docs/superpowers/specs/2026-12-06-capture-receipts-voice-design.md](../specs/2026-12-06-capture-receipts-voice-design.md)

## Global Constraints

- Money is integer minor units with an ISO currency from `CurrencyCode` (`packages/domain/src/money.ts`). Never floats.
- Dates are `DayKey` strings (`YYYY-MM-DD`) from `packages/domain/src/time.ts`.
- The parser never calls a network API and never reads files itself.
- No draft is written to storage before the user taps Save.
- A parsed value that is unclear is returned as `null` with a flag, never guessed.
- Default time zone is `Africa/Windhoek`.

## Review Focus

1. A receipt total written as `1 250,00` (space thousands, comma decimal) must parse to 125000 minor units, not 1 or 125.
2. A receipt with no readable date must return no date with a flag, not today's date silently.
3. A spoken amount such as "two hundred fifty" must return no amount with a flag, not 0 or 2.
4. A voice segment that has an amount but no purchase verb ("the shirt was 250") must become a diary line, not a purchase.
5. With microphone permission denied, the typed diary still saves, and cancelling a draft list leaves no records.

Each line is pinned by a test in the owning task below.

## Task 1: Amount parsing

**Files:**
- Create: `packages/domain/src/capture-amount.ts`
- Test: `packages/domain/src/capture-amount.test.ts`

**Interfaces:**
- Produces: `parseCaptureAmount(text: string, fallbackCurrency: CurrencyCode): { amountMinor: number; currency: CurrencyCode } | null`

- [ ] **Step 1: Write the failing tests**

```ts
test('space thousands and comma decimal', () => {
  assert.deepEqual(parseCaptureAmount('Total N$1 250,00', 'NAD'), { amountMinor: 125000, currency: 'NAD' })
})
test('dot decimal and symbol currency', () => {
  assert.deepEqual(parseCaptureAmount('R 120.50', 'ZAR'), { amountMinor: 12050, currency: 'ZAR' })
})
test('no amount returns null', () => {
  assert.equal(parseCaptureAmount('thank you for shopping', 'NAD'), null)
})
test('spoken number words return null', () => {
  assert.equal(parseCaptureAmount('two hundred fifty', 'NAD'), null)
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd packages/domain && npm test`
Expected: FAIL, module or function not found.

- [ ] **Step 3: Implement `parseCaptureAmount` in `capture-amount.ts`**

Match one number with optional thousands spaces or commas and an optional `.` or `,` decimal of up to two digits. Take the currency from a recognised symbol or code (`N$`, `NAD`, `R`, `ZAR`, `$`, `USD`, `€`, `EUR`, `£`, `GBP`), else `fallbackCurrency`. Return `null` when no number is found.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd packages/domain && npm test`
Expected: PASS for all four tests.

- [ ] **Step 5: Commit**

```bash
git add packages/domain/src/capture-amount.ts packages/domain/src/capture-amount.test.ts
git commit -m "feat: parse amounts from receipt and voice text"
```

## Task 2: Date parsing

**Files:**
- Create: `packages/domain/src/capture-date.ts`
- Test: `packages/domain/src/capture-date.test.ts`

**Interfaces:**
- Consumes: `DayKey` from `time.ts`
- Produces: `parseCaptureDate(text: string, today: DayKey): DayKey | null`

- [ ] **Step 1: Write the failing tests**

```ts
test('today and yesterday are relative to the reference day', () => {
  assert.equal(parseCaptureDate('yesterday', '2026-12-06'), '2026-12-05')
})
test('day and month without a year use the reference year', () => {
  assert.equal(parseCaptureDate('6 Dec', '2026-12-06'), '2026-12-06')
})
test('unreadable text returns null', () => {
  assert.equal(parseCaptureDate('no date here', '2026-12-06'), null)
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd packages/domain && npm test`
Expected: FAIL.

- [ ] **Step 3: Implement `parseCaptureDate`**

Handle `today`, `yesterday`, `D Mon` and `D Mon YYYY`, and `DD/MM/YYYY` (day first, as used in Namibia and South Africa). Reject impossible dates by checking the calendar.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd packages/domain && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/domain/src/capture-date.ts packages/domain/src/capture-date.test.ts
git commit -m "feat: parse dates from receipt and voice text"
```

## Task 3: Receipt draft parsing

**Files:**
- Create: `packages/domain/src/capture-receipt.ts`
- Test: `packages/domain/src/capture-receipt.test.ts`

**Interfaces:**
- Consumes: `parseCaptureAmount` (Task 1), `parseCaptureDate` (Task 2)
- Produces:

```ts
export type ReceiptDraft = {
  merchant: string | null
  date: DayKey | null
  total: { amountMinor: number; currency: CurrencyCode } | null
  flags: ('merchant' | 'date' | 'total')[] // fields the user must check
}
export function parseReceiptText(lines: readonly string[], today: DayKey, fallbackCurrency: CurrencyCode): ReceiptDraft
```

- [ ] **Step 1: Write the failing tests**

```ts
test('reads merchant, date and total from a typical slip', () => {
  const draft = parseReceiptText(['PICK N PAY', '6 Dec 2026', 'Milk 22.90', 'TOTAL N$1 250,00'], '2026-12-06', 'NAD')
  assert.deepEqual(draft.total, { amountMinor: 125000, currency: 'NAD' })
  assert.equal(draft.date, '2026-12-06')
  assert.equal(draft.merchant, 'PICK N PAY')
  assert.deepEqual(draft.flags, [])
})
test('missing date is flagged, not filled with today', () => {
  const draft = parseReceiptText(['SHOP', 'TOTAL 50.00'], '2026-12-06', 'NAD')
  assert.equal(draft.date, null)
  assert.ok(draft.flags.includes('date'))
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd packages/domain && npm test`
Expected: FAIL.

- [ ] **Step 3: Implement `parseReceiptText`**

Merchant: the first line with letters and no digits. Total: the amount on a line containing `TOTAL`, `AMOUNT DUE` or `AMOUNT`, taking the last such line. If none, `total` is null and `total` is flagged. Date: the first line that parses. Set `flags` for every null field.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd packages/domain && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/domain/src/capture-receipt.ts packages/domain/src/capture-receipt.test.ts
git commit -m "feat: draft a purchase from receipt text"
```

## Task 4: Voice note parsing

**Files:**
- Create: `packages/domain/src/capture-voice.ts`
- Test: `packages/domain/src/capture-voice.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 2
- Produces:

```ts
export type VoiceSegment =
  | { kind: 'purchase'; item: string; amount: { amountMinor: number; currency: CurrencyCode } | null; date: DayKey; flags: ('amount' | 'item')[] }
  | { kind: 'task'; text: string; date: DayKey | null }
  | { kind: 'diary'; text: string }
export function parseVoiceNote(transcript: string, today: DayKey, fallbackCurrency: CurrencyCode): VoiceSegment[]
```

- [ ] **Step 1: Write the failing tests**

```ts
test('spent with an amount becomes a purchase draft', () => {
  const [seg] = parseVoiceNote('I spent 250 on a shirt', '2026-12-06', 'NAD')
  assert.equal(seg.kind, 'purchase')
  assert.deepEqual(seg.amount, { amountMinor: 25000, currency: 'NAD' })
})
test('an amount without a purchase verb is a diary line', () => {
  const [seg] = parseVoiceNote('the shirt was 250', '2026-12-06', 'NAD')
  assert.equal(seg.kind, 'diary')
})
test('spoken number words are flagged, not converted', () => {
  const [seg] = parseVoiceNote('I bought shoes for two hundred fifty', '2026-12-06', 'NAD')
  assert.equal(seg.kind, 'purchase')
  assert.equal(seg.amount, null)
  assert.ok(seg.flags.includes('amount'))
})
test('remind me becomes a task', () => {
  const [seg] = parseVoiceNote('remind me to pay the electricity bill', '2026-12-06', 'NAD')
  assert.equal(seg.kind, 'task')
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd packages/domain && npm test`
Expected: FAIL.

- [ ] **Step 3: Implement `parseVoiceNote`**

Split the transcript on `, `, ` and `, `then` and full stops. For each segment: if it has a task verb (`remind me`, `need to`, `have to`), return a task. Else if it has a purchase verb (`bought`, `spent`, `paid`, `got`) return a purchase, with the item as the text after the verb, the amount from Task 1 (or null, flagged), and the date from Task 2 (default today). Else return a diary line with the original text.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd packages/domain && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/domain/src/capture-voice.ts packages/domain/src/capture-voice.test.ts
git commit -m "feat: split voice notes into purchase, task and diary drafts"
```

## Task 5: Purchase source field

**Files:**
- Modify: `apps/mobile/src/model.ts:255-265` (add `source` to `Purchase`)
- Modify: `apps/mobile/src/db.ts` purchase normaliser (`purchase: (d) => {...}`, around line 469)

**Interfaces:**
- Produces: `purchaseSources = ['manual', 'receipt', 'voice'] as const`, `PurchaseSource`, `isPurchaseSource`, and `source: PurchaseSource` on `Purchase`.

Note: records are stored as JSON in the `records` table, so this field needs no SQL migration. Old rows have no `source` and the normaliser must default them to `'manual'`.

- [ ] **Step 1: Add the type and guard in `model.ts`**

Add `purchaseSources`, `PurchaseSource` and `isPurchaseSource` next to `purchaseScopes` (line 251), following the same `oneOf` pattern. Add `source: PurchaseSource` to `Purchase`.

- [ ] **Step 2: Default it in the normaliser**

In `db.ts`, in the `purchase` normaliser, add `source: isPurchaseSource(d.source) ? d.source : 'manual',` to the returned object.

- [ ] **Step 3: Typecheck the app**

Run: `cd apps/mobile && npx tsc --noEmit`
Expected: no errors. Existing purchase creators that build a `Purchase` literal must now pass `source`; fix each one to `source: 'manual'`.

- [ ] **Step 4: Commit**

```bash
git add apps/mobile/src/model.ts apps/mobile/src/db.ts
git commit -m "feat: record where a purchase came from"
```

## Task 6: On-device recognition spike

**Files:**
- Create: `apps/mobile/src/capture-native.ts`
- Create: `docs/superpowers/notes/2026-12-06-capture-spike.md` (findings, pass or fail per check)

**Interfaces:**
- Produces:
  - `recognizeReceiptText(imageUri: string): Promise<string[]>`, one entry per line, throws `CaptureUnavailable` when the device cannot run it.
  - `transcribeVoiceNote(audioUri: string, locale: string): Promise<string>`, throws `CaptureUnavailable` when on-device recognition is not supported.
  - `class CaptureUnavailable extends Error`

- [ ] **Step 1: Pick the package**

Search for an Expo-compatible package that exposes the platform's on-device text recognition and on-device speech recognition. Check it supports Expo SDK 58 and the New Architecture. Record the choice and its version in the spike notes.

- [ ] **Step 2: Write `capture-native.ts` against that package**

Implement both functions with the signatures above. Map any "not supported" result to `CaptureUnavailable`.

- [ ] **Step 3: Run the spike on the simulator**

Use the iPhone 17 Pro simulator. Feed one receipt photo and one short recorded note. Record PASS or FAIL for each: text lines returned, transcript returned, and the unsupported path throws `CaptureUnavailable`.

- [ ] **Step 4: Check a real phone**

Expected: the same two checks pass on a physical iPhone. If there is no device available, record NOT RUN and say so in the notes.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/capture-native.ts docs/superpowers/notes/2026-12-06-capture-spike.md
git commit -m "spike: on-device receipt text and voice transcription"
```

## Task 7: Receipt confirm screen

**Files:**
- Create: `apps/mobile/src/app/receipt.tsx` (follow the pattern of `record.tsx`)
- Modify: the Money & Shopping screen to add a "Scan receipt" entry point

**Interfaces:**
- Consumes: `recognizeReceiptText` (Task 6), `parseReceiptText` (Task 3), `CaptureUnavailable`
- Produces: on Save, one `Purchase` written with `source: 'receipt'` through the existing purchase writer.

- [ ] **Step 1: Screen states**

Implement loading ("Reading your receipt…" with the photo shown), empty (no lines recognised: "Nothing readable in this photo. Enter it yourself or try a closer photo."), error (keep the photo and any typed fields, offer retry), unsupported (`CaptureUnavailable`: show the manual form), and success.

- [ ] **Step 2: Confirm form**

Show the photo beside merchant, date, total and currency. Fields listed in `draft.flags` are empty and marked "check this". Cancel writes nothing.

- [ ] **Step 3: Save**

Save writes one purchase, using the parsed total only if it is present. Do not write a purchase without an amount and date; keep the form open with a message instead.

- [ ] **Step 4: Verify on the simulator**

Run through: scan a receipt photo, confirm fields, save; then cancel and confirm nothing was added. Record PASS or FAIL for each, and the simulator name.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/app/receipt.tsx apps/mobile/src/app
git commit -m "feat: confirm a purchase from a receipt photo"
```

## Task 8: Voice draft list

**Files:**
- Modify: `apps/mobile/src/app/record.tsx` (after `finish()` stops the recorder, transcribe, parse and show drafts; keep the existing diary save)
- Create: a draft list component under `apps/mobile/src/` (name chosen by the implementer, one component)

**Interfaces:**
- Consumes: `transcribeVoiceNote` (Task 6), `parseVoiceNote` (Task 4), `CaptureUnavailable`
- Produces: on Confirm, writes each confirmed segment: purchases with `source: 'voice'`, tasks to Tasks, diary text attached to the audio entry.

- [ ] **Step 1: Keep the existing path**

The current recording-then-save flow stays unchanged as the fallback. If transcription throws `CaptureUnavailable`, save the audio entry as today and show "Saved without transcript".

- [ ] **Step 2: Draft list**

Show one card per segment with its kind. Each card is editable and can be removed. Cancel writes nothing, and the audio file is kept only if the user saves the diary entry.

- [ ] **Step 3: Permissions**

Microphone and speech permission are requested on first tap of record only (existing behaviour). If speech permission is denied, save the typed diary path and say so.

- [ ] **Step 4: Verify on the simulator**

Run through: record "I spent 250 on a shirt, remind me to pay the bill", confirm two drafts appear, confirm one, and check the purchase and task were saved. Then deny speech permission and confirm the diary still saves. Record PASS or FAIL for each.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/app/record.tsx apps/mobile/src
git commit -m "feat: confirm voice note drafts before saving"
```

## Task 9: Full verification

- [ ] **Step 1: Run domain tests**

Run: `cd packages/domain && npm test`
Expected: all parser tests PASS.

- [ ] **Step 2: Typecheck**

Run: `cd apps/mobile && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Check each Review Focus line**

For each of the five lines, confirm the test from its owning task passed. Report each as PASS, FAIL or NOT RUN, with the simulator or device used.

- [ ] **Step 4: Check each state**

Confirm loading, empty, error, offline and success on the receipt and voice screens, on the simulator. Offline is expected to work because nothing leaves the phone; check it with the network off.

## Self-review notes

- Spec coverage: receipt flow (Tasks 3, 6, 7), voice flow (Tasks 4, 6, 8), parser rules (Tasks 1 to 4), data source field (Task 5), states and permissions (Tasks 7, 8, 9).
- The spec said the `source` field needs a migration. It does not: records are JSON. The spec line is corrected in the same change.
- Type names used across tasks: `parseCaptureAmount`, `parseCaptureDate`, `parseReceiptText`, `parseVoiceNote`, `recognizeReceiptText`, `transcribeVoiceNote`, `CaptureUnavailable`, `PurchaseSource`. Each is defined in exactly one task.

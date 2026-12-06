# Encryption and secret management

| Data | Protection | Status |
|---|---|---|
| Network requests | HTTPS/TLS only (Supabase endpoints) | Designed; the app makes no network calls today |
| Local database (all records) | SQLCipher through expo-sqlite `useSQLCipher`; raw 256-bit key from `expo-crypto`, applied with `PRAGMA key` before any other statement (`apps/mobile/src/db-key.ts`) | Built; NOT RUN on a device (no Xcode) |
| Database key | Expo SecureStore, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`: readable only while unlocked, never backed up or moved to another phone | Built; NOT RUN on a device |
| Deleted local rows | `PRAGMA secure_delete = ON`; `VACUUM` after "Erase everything" | Built |
| Photos and voice notes on the phone | App's private documents folder, iOS Data Protection. Not encrypted by SQLCipher | Partly |
| Export file | Written to cache, deleted when the share sheet closes | Built |
| Web preview | No SQLCipher in the browser; data is unencrypted. Development only, never shipped | Known limit |
| Auth tokens | SecureStore once accounts exist | Designed |
| Cloud storage | Private buckets, owner-folder policies, Supabase encryption at rest | Built (schema), not deployed |
| Highly sensitive fields in the cloud | Extra application-level encryption where required | Not decided |
| Passwords | Supabase Auth only; never handled by Her Space code | Designed |
| Payment cards | Approved provider only; never stored | Designed |

## Decided: the key stays on this phone (2026-12-06)

The key is never backed up, so restoring an iPhone backup to a new phone does not bring local Her Space data with it. Export is the way to move data until sync exists. The weaker alternative (`AFTER_FIRST_UNLOCK`, which can migrate with an encrypted backup) was declined. Onboarding or Settings should tell people this before they rely on phone backups.

If the key is missing but the database exists, the app shows a clear error (`LockedDatabaseError`) instead of creating an empty database over it.

## Secrets

- The app bundle holds no secrets. Only `EXPO_PUBLIC_` values (Supabase URL and anon key) may ever go in, and the anon key works only through RLS.
- Service-role keys, provider keys and webhook secrets live in Edge Function secrets or Supabase Vault.
- Rotation: on any suspected leak, rotate first, then investigate. Schedules are set with the production environment.
- Gitleaks in CI is planned. The GitHub repository is public, so a leaked secret is exposed at once: rotate first.
- No custom cryptography. End-to-end encryption is not claimed for any feature.

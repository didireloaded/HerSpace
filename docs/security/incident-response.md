# Incident response plan

Draft. It has no named people yet. Before launch, fill in the roles, contact routes and the regulators for each launch country.

## Roles

| Role | Person | Backup |
|---|---|---|
| Incident lead | _to assign_ | _to assign_ |
| Engineering responder | _to assign_ | _to assign_ |
| Communications and user notices | _to assign_ | _to assign_ |
| Legal and privacy | _to assign_ | _to assign_ |

## Severity

| Level | Examples | First response |
|---|---|---|
| Critical | Cross-account data exposure, leaked service key, journal or location data exposed | Within 1 hour, any time |
| High | Auth bypass for one feature, failed webhook verification, malicious upload served | Within 4 hours |
| Medium | Rate limit gap, a feature flag left on by mistake | Next working day |
| Low | Hardening finding with no exposure | Planned work |

## Steps

1. **Contain.** Turn off the feature flag, revoke the leaked key or block the route. Rotate secrets before investigating.
2. **Preserve evidence.** Export relevant audit events and logs before they rotate. Do not copy personal content into tickets or chat.
3. **Assess.** Which accounts, which data classes, what time window. Use `audit_events` and database logs.
4. **Fix and verify.** Add a test that reproduces the issue, then the fix. The test stays.
5. **Notify.** Affected people in plain language, and regulators within the legal deadline for each country. Do not claim data is safe unless it is proven.
6. **Review.** Within 2 weeks: what happened, why controls missed it, what changes. Update the threat model.

## Special cases

- **Safety and location (Phase 2):** a failure that affects check-in alerts is always Critical. Tell users immediately that alerts may not be sent.
- **Intimate partner surveillance reports:** respond without revealing anything to the other account.

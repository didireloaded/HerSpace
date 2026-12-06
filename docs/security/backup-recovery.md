# Backup and disaster recovery

Draft. There is no staging or production environment yet, so nothing here has been tested.

## Environments

| Environment | Purpose | Data | Status |
|---|---|---|---|
| Development | Local work, PGlite tests | Synthetic only | In use |
| Staging | Integration and pre-release checks | Synthetic only, never copies of production | Not created |
| Production | Real people | Real data | Not created |

Each environment gets its own Supabase project, keys and storage. Production data never flows down to staging or development.

## Targets (proposed)

| Measure | Target |
|---|---|
| Recovery point objective | 24 hours (daily backups); 5 minutes with point-in-time recovery on a paid plan |
| Recovery time objective | 4 hours |
| Backup retention | 30 days |
| Restore drill | Every quarter, into a separate project, with the result recorded here |

## Plan

1. Automated daily database backups (Supabase), plus point-in-time recovery once on a paid plan.
2. Storage buckets backed up separately; database backups do not include files.
3. Every migration has a written rollback or a forward fix plan before it runs in production.
4. Feature flags allow a module to be switched off without a deploy.
5. Restores are tested before launch and after any major schema change.

## On the phone

Local data is encrypted with a key that is never backed up. A phone backup restored to a new device does not carry Her Space data; export is the way to move it until sync exists. This was decided on 2026-12-06 (see `encryption-secrets.md`).

import json, re, sys, glob
root = sys.argv[1]
screens = json.load(open(f'{root}/docs/product-bible/screens.json'))
sql = ''.join(open(f).read() for f in sorted(glob.glob(f'{root}/supabase/migrations/*.sql')))
tables = set(re.findall(r'create table public\.(\w+)', sql)) | {'auth.users'}
# Contract names the bible uses for things Supabase Auth manages or a migration covers under another name.
alias = {'consents': 'consent_events', 'terms_acceptances': 'consent_events',
         'onboarding_progress': 'profiles', 'sessions': 'auth.users', 'auth_sessions': 'auth.users',
         'auth_factors': 'auth.users', 'auth_events': 'audit_events', 'device_registrations': 'push_devices'}
local_ui = {
 'A01': 'welcome.tsx', 'A05': 'onboarding/profile', 'A06': 'onboarding/spaces', 'A07': 'onboarding/goals',
 'A08': 'onboarding/privacy', 'A09': 'onboarding/home (shared WidgetEditor)', 'A10': 'onboarding/complete, one write',
 'A12': 'lock.tsx Unlock, phone passcode or Face ID',
 'T01': 'today/index', 'T02': 'planner/calendar', 'T03': 'add.tsx sheet', 'T04': 'plan.tsx sheet',
 'T05': 'planner/day', 'T06': 'planner/tasks, habits by day', 'T07': 'task.tsx sheet, undo on check-off',
 'T08': 'today/inbox, built from local records', 'T09': 'search.tsx sheet', 'T10': 'today/customise',
 'T11': 'entry.tsx with a prompt', 'L01': 'planner/index (Plan tab)', 'L02': 'spaces.tsx sheet',
 'J01': 'journal/index (Journal tab)', 'J02': 'entry.tsx (no draft autosave yet)', 'J03': 'journal/[id]',
 'J04': 'record.tsx, expo-audio', 'J05': 'journal/moods', 'L03': 'planner/goals', 'L04': 'project.tsx sheet',
 'W01': 'style/wardrobe', 'W02': 'garment-add.tsx', 'W03': 'garment-review.tsx, rotate and centred crop',
 'W04': 'garment.tsx', 'W05': 'style/wardrobe/[id]', 'W06': 'filters.tsx', 'W07': 'outfit.tsx canvas (gestures untested on device)',
 'W08': 'style/outfits', 'W09': 'style/outfits/[id]', 'W10': 'style/outfits/calendar + outfit-plan.tsx',
 'W11': 'style/outfits/suggest, rule based', 'W12': 'style/wardrobe/insights', 'W13': 'style/wishlist',
 'W14': 'wish.tsx sheet', 'W15': 'style/wardrobe/availability + availability.tsx',
 'B01': 'style/index', 'B02': 'style/beauty', 'B03': 'routine.tsx sheet', 'B04': 'style/beauty/products',
 'B05': 'product.tsx sheet', 'B06': 'style/beauty/products/[id]', 'B07': 'style/beauty/progress',
 'B08': 'progress-photo.tsx', 'B09': 'style/hair', 'B10': 'hair-log.tsx', 'B11': 'style/hair/inspiration + hair-style.tsx',
 'B12': 'style/beauty/appointments', 'Z01': 'settings/index', 'Z02': 'settings/profile', 'Z03': 'settings/appearance',
 'Z04': 'settings/notifications', 'Z05': 'settings/security (app lock only)', 'Z06': 'settings/devices, this phone only',
 'Z07': 'settings/privacy', 'Z08': 'settings/sharing, nothing shared yet', 'Z09': 'settings/export, JSON via share sheet',
 'Z10': 'settings/export/[id]', 'Z11': 'settings/delete, erases this phone', 'Z12': 'settings/deletion',
 'Z13': 'settings/membership, nothing on sale', 'Z14': 'settings/membership, no prices shown',
 'Z15': 'settings/help', 'Z16': 'settings/contact',
 'Z17': 'Shared component OfflineState (ui.tsx)', 'Z18': 'Shared component ConflictState (ui.tsx)',
 'Z19': 'Shared component PermissionState (ui.tsx)', 'Z20': 'Shared component NotFoundState (ui.tsx)',
 'Z21': 'Shared component Empty (ui.tsx)', 'Z22': 'Shared component LoadingState (ui.tsx)',
 'Z23': 'Shared component ErrorState (ui.tsx)',
}
# Screens that cannot be built honestly until Supabase Auth exists.
blocked = {
 'A02': 'Needs Supabase Auth', 'A03': 'Needs Supabase Auth', 'A04': 'Needs Supabase Auth',
 'A11': 'Needs Supabase Auth', 'A13': 'Needs Supabase Auth MFA', 'A14': 'Needs Supabase Auth MFA',
}
out = ['# Implementation tracker', '',
 'Generated from the Product Bible UI atlas (docs/product-bible/screens.json) and supabase/migrations.',
 'Regenerate after schema or screen changes. A screen is **Done** only when every column in the',
 'definition of done passes (design, navigation, actions, persistence, permissions, states, a11y, tests).', '',
 'Legend for **Schema**: tables the screen needs that exist in a migration / tables it needs in total.', '',
 'Legend for **Status**: `Not started`, `Blocked` (waits on a decision or service), `Local UI` (screen exists in apps/mobile but reads on-device SQLite, not Supabase), `Done`.', '']
from collections import OrderedDict
by = OrderedDict()
for s in screens: by.setdefault((s['phase'], s['module']), []).append(s)
total = {'Not started': 0, 'Blocked': 0, 'Local UI': 0}
for (phase, module), items in sorted(by.items(), key=lambda kv: (kv[0][0], kv[1][0]['page'])):
    out += [f'## Phase {phase} / {module}', '', '| ID | Screen | Route | Data contract | Schema | Status | Notes |', '|---|---|---|---|---|---|---|']
    for s in items:
        need = [t.strip() for t in s['data'].split(',') if t.strip()]
        have = [t for t in need if t in tables or alias.get(t) in tables]
        status = 'Local UI' if s['id'] in local_ui else 'Blocked' if s['id'] in blocked else 'Not started'
        total[status] += 1
        out.append(f"| {s['id']} | {s['title']} | `{s['route']}` | {', '.join(need)} | {len(have)}/{len(need)} | {status} | {local_ui.get(s['id'], blocked.get(s['id'], ''))} |")
    out.append('')
out.insert(9, f"**Totals:** {len(screens)} screens. Done: 0. Local UI: {total['Local UI']}. Blocked: {total['Blocked']}. Not started: {total['Not started']}.\n")
open(f'{root}/docs/implementation/screen-tracker.md', 'w').write('\n'.join(out))
print(total, len(tables), 'tables')

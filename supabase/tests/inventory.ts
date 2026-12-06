import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { freshDatabase } from './harness.ts'

// Writes docs/security/rls-inventory.md from the migrated database itself, so the inventory
// cannot drift from the schema. Run: node --experimental-strip-types inventory.ts

const db = await freshDatabase()
const q = async (sql: string) => (await db.query(sql)).rows as Record<string, string | boolean | null>[]

const tables = await q(`
  select c.relname as name, c.relrowsecurity as rls, c.relforcerowsecurity as forced, coalesce(d.class, 'UNCLASSIFIED') as class
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  left join private.data_classification d on d.table_name = c.relname
  where n.nspname = 'public' and c.relkind = 'r' order by c.relname`)

const policies = await q(`
  select tablename, policyname, cmd, array_to_string(roles, ', ') as roles, qual, with_check
  from pg_policies where schemaname in ('public', 'storage') order by schemaname, tablename, cmd, policyname`)

const functions = await q(`
  select p.proname as name, pg_get_function_identity_arguments(p.oid) as args, p.prosecdef as definer,
         has_function_privilege('anon', p.oid, 'execute') as anon,
         has_function_privilege('authenticated', p.oid, 'execute') as authed
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' order by 1`)

const cell = (v: unknown) => (v === null || v === undefined || v === '' ? '' : `\`${String(v).replace(/\s+/g, ' ').replace(/\|/g, '\\|')}\``)
const yes = (v: unknown) => (v ? 'yes' : 'no')

const out = [
  '# RLS policy inventory',
  '',
  'Generated from the migrations by `supabase/tests/inventory.ts`. Do not edit by hand; rerun after any migration.',
  '',
  '## Tables',
  '',
  '| Table | Class | RLS on | RLS forced | Policies |',
  '|---|---|---|---|---|',
  ...tables.map((t) => `| ${t.name} | ${t.class} | ${yes(t.rls)} | ${yes(t.forced)} | ${policies.filter((p) => p.tablename === t.name).length} |`),
  '',
  'A table with RLS on and no policies is readable and writable only through server functions.',
  '',
  '## Policies',
  '',
  '| Table | Policy | Command | Roles | Using | With check |',
  '|---|---|---|---|---|---|',
  ...policies.map((p) => `| ${p.tablename} | ${p.policyname} | ${p.cmd} | ${p.roles} | ${cell(p.qual)} | ${cell(p.with_check)} |`),
  '',
  '## Callable functions in public',
  '',
  '| Function | Runs as owner | Anonymous can call | Signed-in can call |',
  '|---|---|---|---|',
  ...functions.map((f) => `| ${f.name}(${f.args}) | ${yes(f.definer)} | ${yes(f.anon)} | ${yes(f.authed)} |`),
  '',
]

const target = join(import.meta.dirname, '..', '..', 'docs', 'security', 'rls-inventory.md')
writeFileSync(target, out.join('\n'))
console.log(`${tables.length} tables, ${policies.length} policies, ${functions.length} functions -> ${target}`)

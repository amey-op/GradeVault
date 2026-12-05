-- READ-ONLY: export the current schema facts needed to review 01_phase1_proposed.sql.
-- Run in the Supabase SQL editor and save the results. Nothing here changes data.

-- 1. RLS policies on the app tables
select schemaname, tablename, policyname, permissive, roles, cmd, qual as using_expr, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles', 'semesters', 'courses', 'assessments')
order by tablename, policyname;

-- 2. Is RLS enabled / forced on each table?
select c.relname as table_name, c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('profiles', 'semesters', 'courses', 'assessments')
order by c.relname;

-- 3. Columns
select table_name, ordinal_position, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('profiles', 'semesters', 'courses', 'assessments')
order by table_name, ordinal_position;

-- 4. Constraints (PK, FK with ON DELETE action, CHECK, UNIQUE) - needed to confirm cascades
select conrelid::regclass as table_name, conname, contype, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid in ('public.profiles'::regclass, 'public.semesters'::regclass,
                   'public.courses'::regclass, 'public.assessments'::regclass)
order by table_name, conname;

-- 5. Indexes
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('profiles', 'semesters', 'courses', 'assessments')
order by tablename, indexname;

-- 6. Existing triggers on auth.users (to avoid creating a duplicate profile trigger)
select tgname, pg_get_triggerdef(oid) as definition
from pg_trigger
where tgrelid = 'auth.users'::regclass and not tgisinternal;

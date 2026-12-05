-- PROPOSED — review before running; not applied
--
-- Phase 1 database hardening for GradeVault. This file has NOT been run against
-- any database. Before running it:
--   1. Run 00_export_policies.sql and save the output (current policies, constraints, FKs).
--   2. Run the pre-checks below; fix or remove any rows they return.
--   3. Compare existing policy names with the ones dropped/created here and adjust.
--   4. Take a backup.
--
-- ---------------------------------------------------------------------------
-- Pre-checks (read-only). Each should return zero rows.
-- ---------------------------------------------------------------------------
-- select lower(username), count(*) from public.profiles group by 1 having count(*) > 1;
-- select id, weightage from public.assessments where weightage is null or weightage <= 0 or weightage > 100;
-- select id, max_marks from public.assessments where max_marks is null or max_marks <= 0;
-- select id, marks_obtained from public.assessments where marks_obtained < 0;
-- select id, credits from public.courses where credits < 0;

begin;

-- ---------------------------------------------------------------------------
-- 1. Create the profile row automatically when an auth user is created.
--    Username = part of the email before '@' (the app signs up as <username>@gradevault.internal).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.profiles (id, username)
    values (new.id, lower(split_part(new.email, '@', 1)))
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. Usernames are unique regardless of case.
-- ---------------------------------------------------------------------------
create unique index if not exists profiles_username_lower_key
    on public.profiles (lower(username));

-- ---------------------------------------------------------------------------
-- 3. CHECK constraints. Added NOT VALID so new/updated rows are checked at once;
--    the VALIDATE statements then check existing rows (they fail if pre-checks found rows).
-- ---------------------------------------------------------------------------
alter table public.assessments
    add constraint assessments_weightage_range check (weightage > 0 and weightage <= 100) not valid;
alter table public.assessments
    add constraint assessments_max_marks_positive check (max_marks > 0) not valid;
alter table public.assessments
    add constraint assessments_marks_obtained_nonneg check (marks_obtained >= 0) not valid;
alter table public.courses
    add constraint courses_credits_nonneg check (credits >= 0) not valid;

alter table public.assessments validate constraint assessments_weightage_range;
alter table public.assessments validate constraint assessments_max_marks_positive;
alter table public.assessments validate constraint assessments_marks_obtained_nonneg;
alter table public.courses validate constraint courses_credits_nonneg;

-- ---------------------------------------------------------------------------
-- 4. RLS for courses and assessments: ownership is checked through the parent
--    semester (semesters.user_id = auth.uid()) for both reads and writes.
--    NOTE: drop the existing policies on these tables first; their names come
--    from the 00_export_policies.sql output, e.g.:
--    drop policy if exists "<existing policy name>" on public.courses;
-- ---------------------------------------------------------------------------
alter table public.courses enable row level security;
alter table public.assessments enable row level security;

drop policy if exists courses_owner_all on public.courses;
create policy courses_owner_all on public.courses
    for all
    to authenticated
    using (
        exists (
            select 1 from public.semesters s
            where s.id = courses.semester_id
              and s.user_id = (select auth.uid())
        )
    )
    with check (
        exists (
            select 1 from public.semesters s
            where s.id = courses.semester_id
              and s.user_id = (select auth.uid())
        )
    );

drop policy if exists assessments_owner_all on public.assessments;
create policy assessments_owner_all on public.assessments
    for all
    to authenticated
    using (
        exists (
            select 1
            from public.courses c
            join public.semesters s on s.id = c.semester_id
            where c.id = assessments.course_id
              and s.user_id = (select auth.uid())
        )
    )
    with check (
        exists (
            select 1
            from public.courses c
            join public.semesters s on s.id = c.semester_id
            where c.id = assessments.course_id
              and s.user_id = (select auth.uid())
        )
    );

-- ---------------------------------------------------------------------------
-- 5. Let a signed-in user delete their own account.
--    Deleting the auth.users row removes their data only if the foreign keys
--    profiles.id -> auth.users.id, semesters.user_id -> auth.users.id,
--    courses.semester_id -> semesters.id and assessments.course_id -> courses.id
--    are ON DELETE CASCADE. Confirm this in the 00 output (section 4) first.
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    uid uuid := auth.uid();
begin
    if uid is null then
        raise exception 'Not authenticated';
    end if;
    delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

commit;

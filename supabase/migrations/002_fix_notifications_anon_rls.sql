-- Split notifications SELECT policy so anon only evaluates target_role = 'all'
-- without touching public.profiles

drop policy if exists "Public can read general updates; authenticated can read role updates" on public.notifications;

create policy "Public can read general updates"
  on public.notifications for select
  to anon
  using (target_role = 'all');

create policy "Authenticated users can read role or personal updates"
  on public.notifications for select
  to authenticated
  using (
    target_role = 'all'
    or public.is_admin()
    or recipient_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = notifications.target_role
    )
  );

begin;

grant insert (action, user_id, entry_id) on public.audit_log to authenticated;

create policy audit_log_insert_admin_own
on public.audit_log
for insert
to authenticated
with check (
  (select private.is_admin())
  and user_id = (select auth.uid())
);

commit;;

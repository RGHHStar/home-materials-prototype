-- Run once in the Supabase SQL editor. Lets a signed-in person delete only their own sign-in.
-- No service key is needed anywhere: the identity comes from the caller's verified session.
create or replace function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign_in_required'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

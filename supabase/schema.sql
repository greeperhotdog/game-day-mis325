create table public.watchlist_entries (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  game_day date not null,
  game_id text not null,
  matchup jsonb not null check (jsonb_typeof(matchup) = 'object' and octet_length(matchup::text) < 8192),
  primary key (user_id, game_day, game_id)
);
alter table public.watchlist_entries enable row level security;
revoke all privileges on public.watchlist_entries from public, anon, authenticated;
grant select, insert, delete on public.watchlist_entries to authenticated;
create policy read_own_picks on public.watchlist_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy add_own_picks on public.watchlist_entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy remove_own_picks on public.watchlist_entries for delete to authenticated using ((select auth.uid()) = user_id);

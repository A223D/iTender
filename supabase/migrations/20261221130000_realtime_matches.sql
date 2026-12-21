-- Stream `matches` changes over Supabase Realtime so delivery and ratings
-- appear live for the other side of a chat (src/components/matches/chat-view.tsx).
-- RLS still applies: participants only receive their own matches. Safe to re-run.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'matches'
  ) then
    alter publication supabase_realtime add table public.matches;
  end if;
end $$;

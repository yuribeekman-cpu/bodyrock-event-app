-- Kerstworkout 2026 (BB-Events-Kerstworkout2026-v2, stap 5).
-- Twee verruimingen; bestaande rijen veranderen niet. Uitvoeren vóór de merge/deploy.
begin;

alter table public.challenges drop constraint challenges_score_type_check;
alter table public.challenges add constraint challenges_score_type_check
  check (score_type in ('time', 'reps', 'done'));

-- Leeg = gewone fun foto; gevuld = extra foto bij die challenge.
alter table public.fun_photos
  add column challenge_id uuid null references public.challenges(id) on delete set null;

commit;

-- PostgREST (Supabase API) de nieuwe kolom en relatie laten zien.
notify pgrst, 'reload schema';

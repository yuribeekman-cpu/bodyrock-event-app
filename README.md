# Body Rock Event App 🤘

Event app voor Body Rock. Herbruikbaar per zomer/winter editie.

## Setup in 5 stappen

### 1. Supabase project aanmaken
- Ga naar [supabase.com](https://supabase.com) → New project
- Naam: `bodyrock-event`
- Kopieer je **Project URL** en **anon key** (Settings > API)

### 2. Database schema aanmaken
- Ga naar Supabase > SQL Editor
- Plak en run de volgende code: `supabase-schema.sql`

### 3. Storage bucket aanmaken
- Supabase > Storage > New bucket
- Naam: `challenge-photos`
- Aanvinken: **Public bucket**

### 4. Environment variables instellen
Maak een `.env.local` aan (zie `.env.local.example`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://jouw-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=jouw-anon-key
SUPABASE_SERVICE_ROLE_KEY=jouw-service-role-key
ADMIN_PASSWORD=bodyrock2026
NEXT_PUBLIC_APP_URL=https://jouw-app.vercel.app
```

### 5. Deploy naar Vercel
```bash
npx vercel
```
Of push naar GitHub en koppel aan Vercel. Zet de env vars in Vercel > Settings > Environment Variables.

---

## Gebruik op de dag zelf

### Als trainer (admin)
1. Ga naar `/admin` → log in
2. Maak het event aan (of activeer een bestaand event)
3. Maak X teams aan → QR codes worden gegenereerd
4. Print de QR-kaartjes of toon ze op je telefoon
5. Volg scores live via de Scores tab

### Als team
1. Scan de QR-code → vul teamnaam captain in
2. Open challenges één voor één
3. Voer score in + maak foto
4. Bekijk het scorebord via "Board"

---

## Challenge-sets
De sets staan in `lib/challengeSets.ts`. Bij "Nieuw event aanmaken" is de keuze verplicht.

| Set | Inhoud | Na aanmaken |
| -- | -- | -- |
| Zomer 2026 (`CHALLENGES_2026`) | 10 challenges + 3 sub-opdrachten | actief |
| Kerst droog (`KERST_2026_DROOG`) | 6 stations, type `done` | inactief |
| Kerst regen (`KERST_2026_REGEN`) | 6 stations, type `done` | inactief |

Nieuwe editie? Voeg een array toe en zet die in `CHALLENGE_SETS`. De controle na het aanmaken telt per set.

### Scoretypes
- `time`: de tijd is de score.
- `reps`: het team vult een aantal in.
- `done` ("gedaan"): geen invulveld. De tijd loopt vanaf "▶ Start de opdracht" en een foto is verplicht. Na afronden staat er "Gedaan · 4:32", of "Gedaan" als er niet op start is gedrukt.

### Wisselen tussen droog en regen
1. Maak vooraf twee events aan: één met Kerst droog, één met Kerst regen. Elk event heeft een eigen QR-code; print ze allebei.
2. Ga op de dag zelf naar `/admin` → Events en klik op "Activeren" bij het juiste event. Alle andere events gaan dan uit en het scorebord toont het actieve event (ververs een scorebord dat al openstond).
3. Hang de QR-code van dát event op. De QR van een inactief event toont "Event niet gevonden".
4. Wissel niet meer zodra teams zich hebben aangemeld: een team hoort bij één event.

### Meerdere foto's per challenge
- De eerste foto is verplicht, rondt de challenge af en staat in `scores.photo_url`.
- Extra foto's staan in `fun_photos` met een `challenge_id`. Zonder `challenge_id` is het een gewone fun foto.
- Na het afronden kan een team foto's toevoegen; de tijd verandert dan niet.
- Mislukt een extra foto, dan blijft de challenge afgerond en verstuurt opnieuw proberen alleen de mislukte foto's.

## Database wijzigen
Migraties staan in `supabase/migrations/`. De database is gedeeld met de Bingo-app. Voer een migratie uit vóór de deploy die hem nodig heeft.

## Testen
`tests/kerst.e2e.mjs` draait volledig lokaal, met een eigen Postgres en PostgREST. Nooit tegen productie. Zie de uitleg bovenin het bestand.

## App structuur

```
/               Home (join / board / admin)
/join           Team join via code invoeren
/join/[code]    Direct redirect via QR-link
/team/[id]      Team challenge interface
/board          Realtime scorebord + foto feed
/admin          Trainer login
/admin/dashboard  Event beheer, teams, QR, scores
/api/admin/auth   Login endpoint
/api/admin/events Event CRUD
/api/teams        Team aanmaken/ophalen
/api/scores       Score submit/ophalen
/api/upload       Foto upload naar Supabase Storage
```

## Tech stack
- **Next.js 15** (App Router)
- **Supabase** (database + storage + realtime)
- **Tailwind CSS**
- **Vercel** (hosting)
- **react-qr-code** (QR generatie)

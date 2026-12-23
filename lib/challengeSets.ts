// Challenge-sets per event. De trainer kiest er één bij het aanmaken van een event.
// Teksten zijn letterlijk overgenomen (zomer: COPY-Event-Challenges-v1.md, kerst: Sabine,
// versie 22 dec 2026) — niet herschrijven.
import type { ScoreType } from './utils'

export type ChallengeTemplate = { number: number; title: string; description: string; score_type: ScoreType }
export type StepTemplate = { step_number: number; description: string; sort_order: number }

export const CHALLENGES_2026: ChallengeTemplate[] = [
  {
    number: 1,
    title: '🪨 De Body Rock Kruiwagen Crew',
    description: `Pure lichaamskracht. Beheerst, gefocust, samen sterker.

🛞 Eén gezinslid is de kruiwagen en loopt op de handen een parcours van 10 meter.
🤝 De helper pakt de enkels (zwaar) of de knieën (een stuk makkelijker) — kies wat past.
🦵 De rest houdt 30 seconden een squat hold en telt hardop af.
🔁 Iedereen is één keer de kruiwagen, op jouw tempo.
🐻 Te zwaar of pols niet blij? Dan doe je het parcours als bearcrawl (op handen en voeten, knieën net van de grond).`,
    score_type: 'time',
  },
  {
    number: 2,
    title: '🪨 De Lunge & Crawl Estafette',
    description: `Focus is niet stilstaan. Focus is doorgaan als het brandt.

🎯 Zet een pion op 25 meter — dat is jullie punt.
🚶 Twee teamleden lopen er met walking lunges naartoe (grote stap, achterste knie zakt richting de grond).
🐻 Terug gaan ze als bearcrawl, zo strak mogelijk.
📣 De rest is het levende scorebord: elke lunge hardop meetellen en aanmoedigen.
🚦 De jongste is startcommandant: hij of zij telt af en roept "GO" — niemand vertrekt zonder dat sein.
🔁 Terug bij de start? High five en de volgende twee gaan.
⏱️ De klok stopt pas als iedereen is geweest.`,
    score_type: 'time',
  },
  {
    number: 3,
    title: '🪨 De Body Rock Tunnel',
    description: `Eén vloeiende machine. Samen sterker.

〰️ Vorm de tunnel: ga achter elkaar in hoge plank — dat is de tunnel.
📣 De achterste roept "DOOR" en tijgert plat op z'n buik tussen de benen door naar voren.
✅ Vooraan aansluiten in hoge plank — en de nieuwe achterste vertrekt.
🔁 Klaar als iedereen twee keer door de tunnel is geweest.
🚪 De jongsten vormen geen tunnel maar staan bij de pion als eindpoort en maken foto's.`,
    score_type: 'time',
  },
  {
    number: 4,
    title: '🪨 De Kangoeroe-Lancering',
    description: `Hartslag omhoog, meters maken.

🦘 Een volwassene draagt een kind op de rug (piggyback) of op een handenstoeltje.
🏃 Sprint samen naar de pion op 20 meter.
⬆️ Bij de pion: kind op de grond zetten — samen 10 hoge kangoeroesprongen, knieën hoog.
🏃 Sprint terug en wissel direct naar het volgende duo.
👥 Dragen geen optie? Dan spring je als duo zij aan zij het parcours — even hard, even leuk.`,
    score_type: 'time',
  },
  {
    number: 5,
    title: '🪨 De Speedladder Sniper Relay',
    description: `Precisie onder hartslag. Daar scheiden zich de wegen.

🏃 Sprint eerst met snelle voetjes door de speedladder heen en terug.
🦵🏻 Aan het eind van de speedladder ligt de jubileumbal.
⚽ Schop of rol de bal naar de ladder: kids vanaf 3 meter, volwassenen vanaf 5 meter.
🎯 Bal stil op trede 10 = 10 punten, trede 8/9/11/12 = 5 punten.
📣 De rest van het team moedigt keihard aan tijdens het mikken.
🔁 Iedereen twee beurten, punten optellen voor de teamscore.`,
    score_type: 'reps',
  },
  {
    number: 6,
    title: '🪨 De Body Rock Brug',
    description: `Eén team. Eén brug. Samen rock solide.

🧱 Ga achter elkaar in hoge plank liggen, allemaal dezelfde kant op, hoofd naar de voeten van de voorganger.
🦶 Leg je voeten op de schouders van degene achter je.
🧍 De achterste houdt de voeten op de grond en is het anker.
⏱️ Houd de brug 30 seconden vast, samen hardop aftellen.
🧒 Iedereen onder de 1,40 m doet niet mee aan de brug, maar telt af en checkt de heupen — die zakken als eerste.
🤝 Zakt er één door? Dan zakt de hele brug — en begin je opnieuw.
📸 Gehaald? Foto, direct de Hall of Fame in.`,
    score_type: 'time',
  },
  {
    number: 7,
    title: '🪨 De 10-Jaar High-Five Push-ups',
    description: `Tien jaar spierballen en doorzettingsvermogen.

🎯 Eén high five = 1 punt.
👥 Ga in duo's tegenover elkaar liggen, hoofden naar elkaar toe.
💪 Zak samen naar beneden voor een push-up — vanaf de tenen of vanaf de knieën, jouw tempo.
🙌 Bovenin geef je elkaar een high five, links en rechts om en om.
⏱️ Twee minuten lang zoveel mogelijk high fives.
➕ Tel alle duo-scores op tot één teamscore.`,
    score_type: 'reps',
  },
  {
    number: 8,
    title: '🪨 De Blinde Vertrouwensloop',
    description: `Blindelings op jezelf en de ander vertrouwen.

👥 Maak duo's — één doet de ogen dicht.
🗣️ De ander loodst puur met stem, zonder aanraken.
🚶 Wandelen, niet rennen, en alleen over vlak gras.
🧒 Te spannend voor de jongsten? Hand op de schouder mag.
🔁 Wissel halverwege om.
⬆️ Beiden binnen? 10 sprongen samen als finish.`,
    score_type: 'time',
  },
  {
    number: 9,
    title: '🪨 Crab Soccer',
    description: `Core, coördinatie en veel gelach.

🦀 Zak in de krabhouding: handen en voeten op de grond, buik omhoog, billen los van het gras.
⚽ Verplaats de bal zo 5 meter tussen de pionnen door.
🔄 Speel de bal minimaal 5 keer met je voeten naar elkaar over.
🧮 De jongste is teller en keeper: telt de passes hardop mee en verdedigt het doel staand.
🥅 Pas na 5 passes mag er gescoord worden tussen de doelpionnen.
🐻 Schouder niet blij? Doe hetzelfde in bearcrawl-houding, buik naar de grond.`,
    score_type: 'time',
  },
  {
    number: 10,
    title: '🪨 De Body Rock Hall of Fame',
    description: `Alles gehad. Nu vastleggen.

🤩 Zweeffoto: iedereen tegelijk in de lucht, perfect getimed. Lukt de sprong niet? Gewoon nog een keer — elke poging telt.`,
    score_type: 'time',
  },
]

// Sub-opdrachten van zomer-challenge 10 (Foto-Safari).
const ZOMER_STEPS: StepTemplate[] = [
  { step_number: 1, description: "🔟 Maak met jullie lichamen het getal '10' op het gras.", sort_order: 0 },
  { step_number: 2, description: '💪🏼 Groepsfoto waarbij iedereen de spierballen-pose doet.', sort_order: 1 },
  { step_number: 3, description: '❓ Balijhoeve special: maak een selfie met iets dat out of place is op de boerderij.', sort_order: 2 },
]

// Station 3 en 6 zijn in droog en regen gelijk (op de plek van station 3 na).
const SLEE_TEKST = `De slee zit stampvol pakjes en de rendieren zijn even moe. Grote kerstmannen en -vrouwen en kleine elfjes helpen samen om de slee op het droge gras (de mat) op koers te houden.

De opdracht: Duw de slee op het droge gras (de mat) heen en weer met een elfje (kind) erop, elk elfje moet heen en weer. Zing een kerstliedje tijdens het sleeën.`

const MUTSEN_TEKST = `📍 Verst weg

De Kerstman is op het verste punt van de route zijn kerstmutsen kwijtgeraakt — één voor de kleine elfjes en één voor de grote kerstmannen en -vrouwen! Ze hangen nu in de boom te wachten op een sprong voor op de foto.

De opdracht: Elk teamlid gaat om de beurt op de foto terwijl hij/zij springt en de muts "op" heeft. Daarna lopen jullie de eerste 20–30 meter terug in een kersttrein achter elkaar: de voorste bepaalt het tempo met flauwe bochtjes, en na ca. 6 stappen schuift de achterste naar voren als nieuwe kop.`

export const KERST_2026_DROOG: ChallengeTemplate[] = [
  {
    number: 1,
    title: 'Roeien',
    description: `De rendieren moeten op stoom komen voor de lange kerstvlucht over de Noordpool, maar de wind staat pal tegen. Roei samen de slee vooruit!

De opdracht: Het team maakt gezamenlijk 1000 meter op de roeier. Kinderen roeien op kortere stukjes; wachtende teamleden doen star jumps.`,
    score_type: 'done',
  },
  {
    number: 2,
    title: 'SkiErg',
    description: `Er steekt een flinke sneeuwstorm op! Alleen door samen ritme te houden op de ski's banen jullie je een weg door de sneeuw.

De opdracht: Het team tikt samen 100 calorieën weg op de SkiErg met aangepaste beurten voor jong en oud. Wie wacht, doet air squats.`,
    score_type: 'done',
  },
  {
    number: 3,
    title: 'Sleetje duwen',
    description: `📍 Gras naast het pad of mat

${SLEE_TEKST}`,
    score_type: 'done',
  },
  {
    number: 4,
    title: 'Kerstdonuts sjouwen',
    description: `Een stel ondeugende elfjes heeft de zoete kerstdonuts, de sneeuwballen en de oliebollen aan de verkeerde kant van het pad verstopt. Breng ze snel terug voordat de Kerstman ze mist!

Verplaats plates, slamballs of kettlebells over een kort stuk van punt A naar punt B. Gewichten en afstanden worden afgestemd op volwassenen en kinderen.`,
    score_type: 'done',
  },
  {
    number: 5,
    title: 'Step-ups',
    description: `Om te kijken of de arrenslee er al aankomt, klimmen jullie omhoog naar een beter uitzichtpunt.

De opdracht: Voer gezamenlijk 100 step-ups uit (voet volledig op de box plaatsen) verdeel de herhalingen over het team, kinderen onder begeleiding (hand vasthouden).`,
    score_type: 'done',
  },
  {
    number: 6,
    title: 'De verdwenen kerstmutsen',
    description: MUTSEN_TEKST,
    score_type: 'done',
  },
]

export const KERST_2026_REGEN: ChallengeTemplate[] = [
  {
    number: 1,
    title: 'Roeien',
    description: `📍 Hub – onder het dak

Buiten tikt de regen tegen het dak, dus de rendieren schuilen in de werkplaats van de Kerstman. Roei samen de arrenslee op stoom!

De opdracht: Het team maakt gezamenlijk 1000 meter op de roeier. Kinderen roeien op kortere stukjes; wachtende teamleden doen star jumps`,
    score_type: 'done',
  },
  {
    number: 2,
    title: 'SkiErg',
    description: `📍 Hub – onder het dak

Boven de Noordpool raast een winterbui. Alleen door samen ritme te houden op de ski's banen jullie je een weg door de storm!

Het team tikt samen 100 calorieën weg op de SkiErg, met kortere beurten voor kinderen. Wie wacht doet air squats.`,
    score_type: 'done',
  },
  {
    number: 3,
    title: 'Sleetje duwen',
    description: `📍 Hub – op de rode baan

${SLEE_TEKST}`,
    score_type: 'done',
  },
  {
    number: 4,
    title: 'Zware pakjes & Sneeuwploeg-lunges',
    description: `📍 Buiten op het pad · 1 sandbag + dumbbells

Door de regen is de grote postzak met cadeaus loodzwaar geworden en ligt het pad vol plassen. Samen ploegen jullie een weg naar de overkant!

De opdracht: Het team verplaatst om de beurt de sandbag (voor volwassenen/tieners, of met twee kinderen samen) over een kort stuk op het pad, terwijl de andere teamleden walking lunges met dumbbells doen (kinderen doen de lunges zonder gewicht). Wissel steeds door tot iedereen geweest is. Alle spullen gaan heen én weer.`,
    score_type: 'done',
  },
  {
    number: 5,
    title: 'Rudolf met een elfje op de rug',
    description: `📍 Buiten op het pad

De slee is even uit beeld en een paar kleine elfjes kunnen niet door de plassen waden. Rudolf (en de andere grote rendieren) nemen ze veilig op de rug om een stukje over het pad te brengen!

De opdracht: Zet twee pionnen op een overzichtelijk, breed stuk pad (bijv. 15–20 meter uit elkaar). Een volwassene ("Rudolf") draagt een klein kind ("elfje") op de rug op een stevig, gecontroleerd wandel- of drafpasje heen en terug (niet voluit sprinten op natte ondergrond).`,
    score_type: 'done',
  },
  {
    number: 6,
    title: 'De verdwenen kerstmutsen',
    description: MUTSEN_TEKST,
    score_type: 'done',
  },
]

export type ChallengeSet = {
  label: string
  challenges: ChallengeTemplate[]
  // Sub-opdrachten horen bij de challenge met dit nummer.
  steps?: { challengeNumber: number; items: StepTemplate[] }
  // Kerst-events starten inactief: pas op de dag zelf kiest de trainer droog of regen.
  startActive: boolean
}

export const CHALLENGE_SETS = {
  zomer: { label: 'Zomer 2026', challenges: CHALLENGES_2026, steps: { challengeNumber: 10, items: ZOMER_STEPS }, startActive: true },
  kerst_droog: { label: 'Kerst droog', challenges: KERST_2026_DROOG, startActive: false },
  kerst_regen: { label: 'Kerst regen', challenges: KERST_2026_REGEN, startActive: false },
} satisfies Record<string, ChallengeSet>

export type ChallengeSetKey = keyof typeof CHALLENGE_SETS

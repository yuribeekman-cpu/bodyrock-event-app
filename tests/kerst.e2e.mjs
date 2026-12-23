// End-to-end test van de Kerstworkout, volledig lokaal (nooit tegen productie).
// Start zelf Postgres, PostgREST, een nagebootste Supabase-opslag en de app.
//
//   POSTGREST_BIN=/pad/naar/postgrest node tests/kerst.e2e.mjs
//
// Nodig: Postgres 16 (PG_BIN), PostgREST 12+, Playwright met Chromium. Als root draait
// Postgres onder de gebruiker `postgres`.
import { createRequire } from 'node:module'
import { spawn, execFileSync } from 'node:child_process'
import { createServer, request } from 'node:http'
import { mkdtempSync, readFileSync, writeFileSync, chownSync, chmodSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'

const require = createRequire(import.meta.url)
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright')
const ROOT = path.resolve(import.meta.dirname, '..')
const PG_BIN = process.env.PG_BIN || '/usr/lib/postgresql/16/bin'
const POSTGREST = process.env.POSTGREST_BIN || 'postgrest'
const SHOTS = process.env.SHOTS
const [PG, REST, API, APP] = [55400, 55402, 55401, 55403]
const APP_URL = `http://127.0.0.1:${APP}`
const PROD_URL = 'https://bodyrock-event-app.vercel.app'
const procs = []
const tmp = mkdtempSync(path.join(tmpdir(), 'kerst-'))
const root = process.getuid() === 0

function run(cmd, args, opts = {}) {
  const p = spawn(cmd, args, { stdio: 'pipe', ...opts })
  p.log = ''
  p.stdout.on('data', d => { p.log += d }); p.stderr.on('data', d => { p.log += d })
  procs.push(p)
  return p
}
async function until(fn, what, ms = 40000) {
  const end = Date.now() + ms
  for (;;) {
    try { const v = await fn(); if (v) return v } catch { /* nog niet klaar */ }
    if (Date.now() > end) throw new Error(`Wachten duurde te lang: ${what}`)
    await new Promise(r => setTimeout(r, 150))
  }
}
const psql = (...args) => execFileSync('psql', ['-h', '127.0.0.1', '-p', PG, '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const sql = q => psql('-c', q)

// ── Nagebootste Supabase: /rest/v1 → PostgREST, opslag in het geheugen ──
const files = new Map()
const calls = []
let failUploads = () => false
let failFunPhotos = null // 'before' = niet opgeslagen, 'after' = wel opgeslagen maar antwoord kwijt
const gateway = createServer((req, res) => {
  calls.push(`${req.method} ${req.url.split('?')[0]}`)
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' }
  if (req.method === 'OPTIONS') { res.writeHead(200, { ...cors, 'access-control-allow-headers': req.headers['access-control-request-headers'] || '*' }); return res.end() }
  const chunks = []
  req.on('data', c => chunks.push(c)).on('end', () => {
    const body = Buffer.concat(chunks)
    if (req.url.startsWith('/rest/v1')) {
      const isFun = req.method === 'POST' && req.url.startsWith('/rest/v1/fun_photos')
      const mode = isFun ? failFunPhotos : null
      if (mode === 'before') { failFunPhotos = null; res.writeHead(500, cors); return res.end('{"message":"test"}') }
      const headers = { ...req.headers, host: `127.0.0.1:${REST}` }
      delete headers.authorization; delete headers.apikey
      const up = request({ port: REST, host: '127.0.0.1', method: req.method, path: req.url.slice(8), headers }, r => {
        if (mode === 'after') { failFunPhotos = null; r.resume(); res.writeHead(500, cors); return res.end('{"message":"test"}') }
        res.writeHead(r.statusCode, { ...r.headers, ...cors }); r.pipe(res)
      })
      return up.end(body)
    }
    const m = req.url.match(/^\/storage\/v1\/object\/(public\/)?challenge-photos\/(.+)$/)
    if (m && req.method === 'POST') {
      if (failUploads()) { res.writeHead(500, cors); return res.end('{"message":"test"}') }
      const start = body.indexOf(Buffer.from([0xff, 0xd8, 0xff]))
      files.set(m[2], start >= 0 ? body.subarray(start) : body)
      res.writeHead(200, { ...cors, 'content-type': 'application/json' }); return res.end(JSON.stringify({ Key: m[2], Id: 'x' }))
    }
    if (m && files.has(m[2])) { res.writeHead(200, { ...cors, 'content-type': 'image/jpeg' }); return res.end(files.get(m[2])) }
    res.writeHead(404, cors); res.end('{}')
  })
})

let passed = 0
async function test(name, fn) {
  await fn()
  passed++
  console.log(`✓ ${name}`)
}

async function main() {
  // ── Omgeving ──
  const data = path.join(tmp, 'pg')
  mkdirSync(data)
  const asPg = {}
  if (root) {
    const uid = Number(execFileSync('id', ['-u', 'postgres'])), gid = Number(execFileSync('id', ['-g', 'postgres']))
    chmodSync(tmp, 0o755); chownSync(data, uid, gid); Object.assign(asPg, { uid, gid, cwd: data })
  }
  execFileSync(`${PG_BIN}/initdb`, ['-D', data, '-U', 'postgres', '-A', 'trust'], { ...asPg, stdio: 'ignore' })
  run(`${PG_BIN}/postgres`, ['-D', data, '-p', PG, '-h', '127.0.0.1', '-k', data], asPg)
  await until(() => sql('select 1') === '1', 'postgres')
  psql('-f', path.join(ROOT, 'tests/base-schema.sql'))

  const countsSql = "select (select count(*) from challenges)||','||(select count(*) from scores)||','||(select count(*) from fun_photos)"
  await test('4 · migratie laat aantallen gelijk; done en challenge_id worden geaccepteerd', () => {
    const before = sql(countsSql)
    const ev = '00000000-0000-0000-0000-000000000001'
    assert.throws(() => sql(`insert into challenges (event_id,number,title,score_type) values ('${ev}',99,'x','done')`))
    psql('-f', path.join(ROOT, 'supabase/migrations/20261223_kerstworkout.sql'))
    assert.equal(sql(countsSql), before)
    assert.equal(before, '10,3,1')
    assert.equal(sql('select count(*) from fun_photos where challenge_id is null'), '1')
    sql(`insert into challenges (event_id,number,title,score_type) values ('${ev}',99,'x','done'); delete from challenges where number=99`)
    assert.throws(() => sql(`insert into challenges (event_id,number,title,score_type) values ('${ev}',98,'x','fout')`))
  })

  writeFileSync(path.join(tmp, 'rest.conf'), `db-uri = "postgres://postgres@127.0.0.1:${PG}/postgres"\ndb-schemas = "public"\ndb-anon-role = "anon"\nserver-port = ${REST}\nserver-host = "127.0.0.1"\n`)
  run(POSTGREST, [path.join(tmp, 'rest.conf')])
  await new Promise(r => gateway.listen(API, '127.0.0.1', r))
  await until(async () => (await fetch(`http://127.0.0.1:${REST}/events`)).ok, 'postgrest')

  // Productiebuild, met het echte QR-adres zoals de terugvalwaarde dat kiest.
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${API}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test', ADMIN_PASSWORD: 'test-wachtwoord', NEXT_TELEMETRY_DISABLED: '1' }
  delete env.NEXT_PUBLIC_APP_URL
  if (!process.env.SKIP_BUILD) execFileSync('npx', ['next', 'build'], { cwd: ROOT, env, stdio: 'pipe' })
  run('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(APP), '-H', '127.0.0.1'], { cwd: ROOT, env })
  await until(async () => (await fetch(APP_URL)).ok, 'app')

  const browser = await chromium.launch()
  const newPhone = async (device) => {
    const ctx = await browser.newContext({ ...devices[device], baseURL: APP_URL })
    await ctx.route(/fonts\.g/, r => r.abort())
    const page = await ctx.newPage()
    page.setDefaultTimeout(15000)
    page.errors = []; page.dialogs = []
    page.on('pageerror', e => page.errors.push(e.message))
    page.on('dialog', d => { page.dialogs.push(d.message()); d.accept() })
    return page
  }
  const shot = (page, name) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) })

  // Testfoto's: echte JPEG's, gemaakt in de browser.
  const maker = await browser.newPage()
  const photo = async (hue) => ({
    name: `foto${hue}.jpg`, mimeType: 'image/jpeg',
    buffer: Buffer.from(await maker.evaluate(h => {
      const c = document.createElement('canvas'); c.width = 1200; c.height = 1600
      const x = c.getContext('2d'); x.fillStyle = `hsl(${h} 60% 45%)`; x.fillRect(0, 0, 1200, 1600)
      return c.toDataURL('image/jpeg', 0.8).split(',')[1]
    }, hue), 'base64'),
  })
  const [p1, p2, p3, p4] = await Promise.all([10, 100, 200, 300].map(photo))

  // ── Admin ──
  const patch = (body, cookie) => fetch(`${APP_URL}/api/admin/events`, { method: 'PATCH', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) } })
  const active = () => sql("select string_agg(edition, ',') from events where is_active")

  await test('6 · activeren zonder admin-cookie geeft 401 en wijzigt niets', async () => {
    const res = await patch({ id: '00000000-0000-0000-0000-000000000001', is_active: false })
    assert.equal(res.status, 401)
    assert.equal(active(), 'Zomer oud')
  })

  const admin = await newPhone('Pixel 7')
  await admin.goto('/admin')
  await shot(admin, 'admin-inlog')
  await admin.locator('input[type=password]').fill('test-wachtwoord')
  await admin.keyboard.press('Enter')
  await admin.waitForURL('**/admin/dashboard')
  await admin.getByText('Aangemelde teams').waitFor() // het actieve event opent vanzelf
  const createEvent = async (edition, set) => {
    await admin.getByRole('button', { name: '📅 Events' }).click()
    await admin.getByRole('button', { name: '+ Nieuw event aanmaken' }).click()
    await admin.getByPlaceholder('Event naam').fill('Kerst Fam & Friends')
    await admin.getByPlaceholder(/Editie/).fill(edition)
    await admin.locator('input[type=date]').fill('2026-12-26')
    const create = admin.getByRole('button', { name: 'Aanmaken', exact: true })
    assert.equal(await create.isDisabled(), true, 'set is verplicht')
    await admin.getByLabel('Challenge-set').selectOption({ label: set })
    if (set === 'Kerst droog') await shot(admin, 'admin-nieuw-event')
    await create.click()
    await admin.getByText('Aangemelde teams').waitFor()
    await admin.locator('.font-bold.text-lg + .text-sm', { hasText: edition }).waitFor()
  }

  await test('1 · kerst droog en regen: zes stations, type done, teksten uit de BB, start inactief', async () => {
    await createEvent('Kerst 2026 droog', 'Kerst droog')
    await createEvent('Kerst 2026 regen', 'Kerst regen')
    assert.equal(active(), 'Zomer oud')
    for (const [ed, titles] of [
      ['droog', 'Roeien|SkiErg|Sleetje duwen|Kerstdonuts sjouwen|Step-ups|De verdwenen kerstmutsen'],
      ['regen', 'Roeien|SkiErg|Sleetje duwen|Zware pakjes & Sneeuwploeg-lunges|Rudolf met een elfje op de rug|De verdwenen kerstmutsen'],
    ]) {
      const w = `from challenges c join events e on e.id=c.event_id where e.edition='Kerst 2026 ${ed}'`
      assert.equal(sql(`select string_agg(c.title,'|' order by c.number) ${w}`), titles)
      assert.equal(sql(`select string_agg(c.number||c.score_type,',' order by c.number) ${w}`), '1done,2done,3done,4done,5done,6done')
      assert.equal(sql(`select count(*) ${w} and c.number=1 and c.description like '%1000 meter op de roeier%'`), '1')
      assert.equal(sql(`select count(*) from challenge_steps s join challenges c on c.id=s.challenge_id join events e on e.id=c.event_id where e.edition='Kerst 2026 ${ed}'`), '0')
    }
  })

  await test('2 · zomer-event: 10 challenges + 3 sub-opdrachten, en het oude event gaat uit', async () => {
    await createEvent('Zomer nieuw', 'Zomer 2026')
    const w = "join events e on e.id=c.event_id where e.edition='Zomer nieuw'"
    assert.equal(sql(`select count(*) from challenges c ${w}`), '10')
    assert.equal(sql(`select count(*) from challenge_steps s join challenges c on c.id=s.challenge_id ${w}`), '3')
    assert.equal(active(), 'Zomer nieuw')
    assert.deepEqual(admin.dialogs, [])
  })

  const board = await newPhone('Desktop Chrome')
  const card = ed => admin.locator('.card', { hasText: `${ed} ·` })
  const activate = async (ed) => {
    await admin.getByRole('button', { name: '📅 Events' }).click()
    await card(ed).getByRole('button', { name: 'Activeren' }).click()
    await card(ed).getByRole('button', { name: 'Deactiveren' }).waitFor()
    assert.equal(active(), ed)
    assert.equal(await admin.getByRole('button', { name: 'Deactiveren' }).count(), 1)
    await board.goto('/board')
    await board.getByText(ed).waitFor()
  }
  await test('5 · activeren zet alle andere events uit, beide kanten op; scorebord volgt', async () => {
    await activate('Kerst 2026 regen')
    await activate('Kerst 2026 droog')
    await activate('Kerst 2026 regen')
    await activate('Kerst 2026 droog')
    await shot(admin, 'admin-events')
  })

  await test('5b · fouten bij activeren zijn zichtbaar en zetten niets uit', async () => {
    const cookie = (await admin.context().cookies()).map(c => `${c.name}=${c.value}`).join('; ')
    assert.equal((await patch({ id: '00000000-0000-0000-0000-0000000000ff', is_active: true }, cookie)).status, 404)
    assert.equal((await patch({ id: 'x' }, cookie)).status, 400)
    assert.equal(active(), 'Kerst 2026 droog')
    await admin.route('**/api/admin/events', r => r.request().method() === 'PATCH' ? r.fulfill({ status: 500, json: { error: 'Testfout' } }) : r.continue())
    await card('Kerst 2026 regen').getByRole('button', { name: 'Activeren' }).click()
    await until(() => admin.dialogs.some(d => d.includes('Testfout')), 'melding')
    await admin.unroute('**/api/admin/events')
  })

  const code = ed => sql(`select event_code from events where edition='${ed}'`)
  await test('7 · QR wijst naar het productieadres; inactief event geeft "Event niet gevonden"', async () => {
    await card('Kerst 2026 droog').getByRole('button', { name: 'Beheren →' }).click()
    await admin.getByText(`${PROD_URL}/event/${code('Kerst 2026 droog')}`).waitFor()
    await board.goto(`/event/${code('Kerst 2026 droog')}`)
    await board.getByRole('button', { name: /Let's rock/ }).waitFor()
    await board.goto(`/event/${code('Kerst 2026 regen')}`)
    await board.getByText('Event niet gevonden').waitFor()
  })

  // ── Teams ──
  const join = async (device, name) => {
    const page = await newPhone(device)
    await page.goto(`/event/${code('Kerst 2026 droog')}`)
    await page.getByPlaceholder('bijv. Top Rockers').fill(name)
    await page.getByPlaceholder(/Naam van de team/).fill('Testcaptain')
    await page.getByRole('button', { name: /Let's rock/ }).click()
    await page.waitForURL('**/team/**')
    await page.getByText('0/6 challenges').waitFor()
    return page
  }
  const stations = page => page.locator('button.card')
  const teams = []
  await test('8 · vier teams starten op station 1, 2, 3 en 4; het volgende opent pas na de foto', async () => {
    for (const [i, d] of ['iPhone 13', 'Pixel 7', 'iPhone SE', 'Galaxy S8'].entries()) {
      const page = await join(d, `Team ${i + 1}`)
      const title = ['Roeien', 'SkiErg', 'Sleetje duwen', 'Kerstdonuts sjouwen'][i]
      assert.ok((await stations(page).first().innerText()).includes(title))
      assert.equal(await stations(page).nth(0).isDisabled(), false)
      assert.equal(await stations(page).nth(1).isDisabled(), true)
      teams.push(page)
    }
    assert.equal(sql("select string_agg(start_challenge::text, ',' order by name) from teams where name like 'Team %'"), '1,2,3,4')
  })

  const row = (team, title) => JSON.parse(sql(`select row_to_json(s) from scores s join teams t on t.id=s.team_id join challenges c on c.id=s.challenge_id where t.name='${team}' and c.title='${title}'`) || 'null')
  const extraCount = (team) => Number(sql(`select count(*) from fun_photos f join teams t on t.id=f.team_id where t.name='${team}' and f.challenge_id is not null`))
  const finish = page => page.getByRole('button', { name: 'Challenge afronden 💪🏼' })
  const input = page => page.getByTestId('challenge-photos')
  const [t1, t2, t3] = teams

  await test('3 · done: tijd start pas na de klik, zonder foto niet af, nergens "0 reps"', async () => {
    await stations(t1).first().click()
    await t1.getByText('Eén foto is genoeg, meer mag ook 📷').waitFor()
    await shot(t1, 'station-open')
    assert.equal(row('Team 1', 'Roeien'), null)
    assert.equal(await t1.locator('input[type=number]').count(), 0)
    await t1.getByRole('button', { name: '▶ Start de opdracht' }).click()
    await t1.getByText('Tijd loopt').waitFor()
    assert.ok(row('Team 1', 'Roeien').started_at)
    await finish(t1).click()
    await t1.getByText(/zonder foto is de challenge niet compleet/).waitFor()
    assert.equal(row('Team 1', 'Roeien').photo_url, null)
  })

  await test('13 · foto-veld: meerdere foto\'s en geen capture, dus camera én fotobibliotheek', async () => {
    assert.equal(await input(t1).getAttribute('capture'), null)
    assert.notEqual(await input(t1).getAttribute('multiple'), null)
  })

  await test('9 + 10 · vier foto\'s in één keer: alle vier met overlay en stationsnaam op het scorebord', async () => {
    // Afspeelbare controle van de tekst op de canvas: onthoud wat er getekend wordt.
    await t1.evaluate(() => {
      window.__drawn = []
      const orig = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { window.__drawn.push(t); return orig.call(this, t, ...a) }
    })
    await input(t1).setInputFiles([p1, p2, p3])
    await until(async () => await t1.getByTestId('pending-photo').locator('img').count() === 3, 'miniaturen')
    await t1.getByTestId('pending-photo').nth(1).getByLabel('Foto weghalen').click()
    assert.equal(await t1.getByTestId('pending-photo').count(), 2)
    await input(t1).setInputFiles([p2, p4]) // erbij kiezen
    await until(async () => await t1.getByTestId('pending-photo').locator('img').count() === 4, 'miniaturen')
    await t1.getByTestId('pending-photo').last().scrollIntoViewIfNeeded()
    await shot(t1, 'vier-fotos')
    const drawn = (await t1.evaluate(() => window.__drawn)).join(' ')
    for (const s of ['Body Rock 10 jaar!', 'body-rock.nl', '1 / 6']) assert.ok(drawn.toLowerCase().includes(s.toLowerCase()), `${s} op de foto`)
    assert.ok(!/vercel|bingo/i.test(drawn))
    await finish(t1).click()
    await t1.getByText('1/6 challenges').waitFor()
    await finish(t1).waitFor({ state: 'detached' })
    await t1.getByText('Eén foto is genoeg').waitFor({ state: 'detached' })
    assert.equal(extraCount('Team 1'), 3)
    assert.match(await stations(t1).first().innerText(), /Gedaan · 0:\d\d/)
    assert.equal(await stations(t1).nth(1).isDisabled(), false)
    assert.equal(await t1.getByAltText('Fun foto').count(), 0)
    assert.ok([...files.keys()].every(k => k.endsWith('.jpg')) && files.size === 4)
    if (SHOTS) writeFileSync(path.join(SHOTS, 'overlay.jpg'), [...files.values()][0])
    await board.goto('/board')
    await until(async () => await board.locator('img[alt="Roeien"]').count() === 4, 'vier foto\'s op het bord')
  })

  await test('10b · afronden met één foto, zonder start: "Gedaan" zonder tijd', async () => {
    await stations(t2).first().click()
    await input(t2).setInputFiles([p1])
    await finish(t2).click()
    await t2.getByText('1/6 challenges').waitFor()
    assert.match(await stations(t2).first().innerText(), /Gedaan 📷/)
    const s = row('Team 2', 'SkiErg')
    assert.deepEqual([s.minutes, s.seconds, s.reps, s.started_at], [null, null, null, null])
  })

  await test('11 · na het afronden een foto toevoegen lukt; de tijd blijft gelijk', async () => {
    const before = row('Team 1', 'Roeien')
    await new Promise(r => setTimeout(r, 2100))
    await stations(t1).first().click()
    await until(async () => await t1.getByTestId('saved-photo').count() === 4, 'opgeslagen foto\'s')
    assert.equal(await t1.getByRole('button', { name: '▶ Start de opdracht' }).count(), 0)
    calls.length = 0
    await input(t1).setInputFiles([p3])
    await t1.getByRole('button', { name: 'Opslaan 💪🏼' }).click()
    await until(() => extraCount('Team 1') === 4, 'extra foto')
    assert.deepEqual(row('Team 1', 'Roeien'), before)
    assert.ok(!calls.some(c => c.startsWith('POST /rest/v1/scores')))
  })

  await test('12 · extra foto mislukt: station af, melding, opnieuw proberen geeft geen dubbele', async () => {
    await stations(t3).first().click()
    await input(t3).setInputFiles([p1, p2, p3, p4])
    let n = 0
    failUploads = () => ++n === 2 // tweede upload = eerste extra foto
    failFunPhotos = 'after' // en van de volgende gaat alleen het antwoord verloren
    await finish(t3).click()
    await t3.locator('form').getByText("Niet alle foto's zijn opgeslagen. Probeer het opnieuw.").waitFor()
    assert.ok(row('Team 3', 'Sleetje duwen').photo_url)
    assert.equal(await t3.getByTestId('pending-photo').count(), 2)
    await t3.locator('form').getByText("Niet alle foto's").scrollIntoViewIfNeeded()
    await shot(t3, 'extra-foto-mislukt')
    // Sluiten en opnieuw openen: de mislukte foto's staan er nog.
    await t3.getByRole('button', { name: '×', exact: true }).first().click()
    await t3.getByText('1/6 challenges').waitFor()
    await stations(t3).first().click()
    assert.equal(await t3.getByTestId('pending-photo').count(), 2)
    assert.equal(await t3.locator('form').getByText("Niet alle foto's").count(), 1)
    n = 10
    const uploads = files.size
    await t3.getByRole('button', { name: 'Opslaan 💪🏼' }).click()
    await until(() => extraCount('Team 3') === 3, 'drie extra foto\'s')
    await t3.getByRole('button', { name: 'Opslaan 💪🏼' }).waitFor({ state: 'detached' })
    assert.equal(extraCount('Team 3'), 3)
    assert.equal(files.size, uploads + 1, 'alleen de mislukte foto opnieuw geüpload')
  })

  await test('12b · verplichte foto mislukt: station blijft open, daarna lukt het alsnog', async () => {
    const t4 = teams[3]
    await stations(t4).first().click()
    await input(t4).setInputFiles([p1])
    failUploads = () => true
    await finish(t4).click()
    await t4.locator('form').getByText(/Opslaan is niet gelukt/).waitFor()
    assert.equal(row('Team 4', 'Kerstdonuts sjouwen'), null)
    failUploads = () => false
    await finish(t4).click()
    await t4.getByText('1/6 challenges').waitFor()
  })

  await test('12c · station sluiten tijdens het opslaan: melding blijft bij het juiste station', async () => {
    await stations(t2).nth(1).click()
    await input(t2).setInputFiles([p1, p2])
    let n = 0
    failUploads = () => ++n === 2
    await t2.route('**/api/upload', async route => { await new Promise(r => setTimeout(r, 700)); await route.continue() })
    await finish(t2).click()
    await t2.getByRole('button', { name: '×', exact: true }).first().click()
    await t2.getByText('2/6 challenges').waitFor()
    await stations(t2).nth(2).click()
    await stations(t2).nth(1).getByText("Niet alle foto's zijn opgeslagen").waitFor()
    assert.equal(await t2.locator('form').getByText("Niet alle foto's").count(), 0)
    await t2.getByRole('button', { name: '×', exact: true }).first().click()
    await t2.unroute('**/api/upload')
    failUploads = () => false
    await stations(t2).nth(1).click()
    await t2.locator('form').getByText("Niet alle foto's").waitFor()
    await t2.getByRole('button', { name: 'Opslaan 💪🏼' }).click()
    await until(() => extraCount('Team 2') === 1, 'extra foto')
    await until(async () => await t2.getByText("Niet alle foto's").count() === 0, 'melding weg')
  })

  await test('gewone fun foto komt in het teamblok en als "Fun foto" op het scorebord', async () => {
    await t2.getByRole('button', { name: '+ Toevoegen' }).click()
    await t2.locator('form input[type=file][multiple]').last().setInputFiles([p2])
    await t2.getByRole('button', { name: /Delen/ }).click()
    await until(async () => await t2.getByAltText('Fun foto').count() === 1, 'fun foto')
    await board.goto('/board')
    await until(async () => await board.getByText('Fun foto 💪🏼').count() === 1, 'fun foto op bord')
    await shot(board, 'scorebord')
  })

  await test('logo: merkset v2 in de kop, op het startscherm en als favicon; oude bestanden zijn weg', async () => {
    const page = await newPhone('iPhone 13')
    const logo = async (url, file) => {
      await page.goto(url)
      const img = page.getByAltText('Body Rock').first()
      await img.waitFor()
      assert.ok((await img.getAttribute('src')).includes(file), `${url}: ${file}`)
      await until(() => img.evaluate(el => el.complete && el.naturalWidth > 0), 'logo geladen')
    }
    await logo('/', 'logo-staand-donker.svg')
    await shot(page, 'start')
    for (const rel of ['icon', 'apple-touch-icon']) assert.ok(await page.locator(`link[rel="${rel}"]`).count() > 0, rel)
    await logo('/admin', 'logo-staand-donker.svg')
    await logo('/board', 'logo-liggend-donker.svg')
    const status = async p => (await fetch(APP_URL + p)).status
    for (const p of ['/favicon.ico', '/brand/logo-liggend-wit-voor-rood.svg']) assert.equal(await status(p), 200, p)
    for (const p of ['/logo.png', '/logowit.png']) assert.equal(await status(p), 404, p)
  })

  await test('zomer: reps-challenge werkt nog, ook met extra foto en aangepast aantal', async () => {
    await activate('Zomer nieuw')
    const ev = sql("select id from events where edition='Zomer nieuw'")
    const id = sql(`insert into teams (event_id,name,join_code,start_challenge) values ('${ev}','Zomerteam','ZZZ111',5) returning id`)
    const page = await newPhone('iPhone 13')
    await page.goto('/')
    await page.evaluate(i => localStorage.setItem('br_team_id', i), id)
    await page.goto(`/team/${id}`)
    await stations(page).first().click()
    await page.locator('input[type=number]').fill('25')
    await input(page).setInputFiles([p1, p2])
    await finish(page).click()
    await page.getByText('25 reps').waitFor()
    await stations(page).first().click()
    await page.locator('input[type=number]').fill('30')
    await page.getByRole('button', { name: 'Opslaan 💪🏼' }).click()
    await page.getByText('30 reps').waitFor()
    assert.ok(row('Zomerteam', '🪨 De Speedladder Sniper Relay').photo_url)
    assert.equal(extraCount('Zomerteam'), 1)
    assert.deepEqual(page.errors, [])
  })

  for (const p of [...teams, admin, board]) assert.deepEqual(p.errors, [], 'geen fouten in de browser')
  await browser.close()
  console.log(`\n${passed} tests geslaagd`)
}

let ok = false
try { await main(); ok = true } catch (e) { console.error('\n✗', e.stdout?.toString() || '', e.stderr?.toString() || '', e) } finally {
  for (const p of procs.reverse()) p.kill('SIGINT')
  await new Promise(r => setTimeout(r, 500))
  rmSync(tmp, { recursive: true, force: true })
  process.exit(ok ? 0 : 1)
}

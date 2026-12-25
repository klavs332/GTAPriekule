// node kede_test.mjs: visa ķēde no pogas līdz izlaišanai. Lapa un abi darbinieki ir īsti, mākonis un GitHub ir viltoti.
import {spawn, execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const HERE = path.dirname(fileURLToPath(import.meta.url)), T = fs.mkdtempSync(path.join(os.tmpdir(), 'kede-')), at = (...p) => path.join(T, ...p)
const PORT = 3198, FAKE = 3199, B = `http://127.0.0.1:${PORT}`, kids = []
const put = (f, s) => { fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, s) }
const git = (dir, ...a) => execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@t', '-c', 'core.autocrlf=false', ...a], {cwd: at(dir), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim()
const until = async (what, f, ms = 20000) => { for (const end = Date.now() + ms; ;) { const v = await f(); if (v) return v; if (Date.now() > end) throw Error('Nesagaidīju: ' + what); await new Promise(r => setTimeout(r, 60)) } }

// GitHub: tukšs repo, kurā mākonis sūta zarus un PR
for (const d of ['github', 'makonis', 'dati', 'kods', 'izlaide', 'modules']) fs.mkdirSync(at(d))
git('github', 'init', '-q', '--bare', '-b', 'main')
git('makonis', 'init', '-q', '-b', 'main')
put(at('makonis/tools/build.mjs'), "import fs from 'node:fs';fs.writeFileSync('Priekule.html','<h1>'+fs.readFileSync('src/spele.js','utf8')+'</h1>')")
put(at('makonis/src/updates.js'), "export const updates=[{version:'1.1'}]")
put(at('makonis/src/spele.js'), 'veca')
git('makonis', 'add', '-A'); git('makonis', 'commit', '-qm', 'Sākums'); git('makonis', 'remote', 'add', 'gh', at('github')); git('makonis', 'push', '-q', 'gh', 'main')
execFileSync('git', ['clone', '-q', at('github'), at('dzive')])

const fired = [], runs = []
const fake = http.createServer(async (req, res) => {
  let b = ''; for await (const c of req) b += c
  const say = v => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(v)) }
  if (req.url === '/fire') { fired.push({text: JSON.parse(b).text, auth: req.headers.authorization}); return say({type: 'routine_fire', claude_code_session_id: 'session_' + fired.length, claude_code_session_url: 'https://claude.ai/code/session_' + fired.length}) }
  if (req.url.startsWith('/api/pulls/')) return say({body: 'Spēle ir jauna.\n\n🤖 Generated with Claude'})
  say({workflow_runs: runs})
}).listen(FAKE, '127.0.0.1')
// Viltotais claude pieraksta ziņas; beigusies sesija ziņu nepieņem
put(at('claude.mjs'), `import fs from 'node:fs';const a=process.argv;const s=a[a.indexOf('--cloud')+1];const dead=fs.existsSync(${JSON.stringify(at('beigta'))});if(!dead)fs.appendFileSync(${JSON.stringify(at('zinas'))},JSON.stringify([s,a[a.indexOf('-p')+1]])+'\\n');console.log(JSON.stringify(dead?{ok:false,session_id:s,error:'nav'}:{ok:true,session_id:s}))`)
const messages = () => fs.existsSync(at('zinas')) ? fs.readFileSync(at('zinas'), 'utf8').trim().split('\n').map(JSON.parse) : []
for (const k of ['kods', 'izlaide']) { put(at('dati', k + '.key'), k + '-k'); put(at(k, k + '.key'), k + '-k') }
put(at('izlaide/rutina'), `http://127.0.0.1:${FAKE}/fire\nsk-ant-tests\n`)
const up = (file, args, env) => { const c = spawn(process.execPath, [path.join(HERE, file), ...args], {env: {...process.env, ...env}, stdio: ['ignore', 'ignore', 'inherit']}); kids.push(c); return c }

try {
  up('server.mjs', [], {DATA: at('dati'), PORT, HOST: '127.0.0.1', WORK_HOST: '127.0.0.91', ADRESE: B})
  await until('serveris', () => fetch(B + '/health').then(r => r.ok, () => false))
  const env = {WEB: `http://127.0.0.91:${PORT}`, PAUZE: 100, API_PAUZE: 200}
  up('darbinieks.mjs', ['izlaide'], {...env, HOME: at('izlaide'), CLAUDE: at('claude.mjs')})
  up('darbinieks.mjs', ['kods'], {...env, HOME: at('kods'), SOURCE: at('dzive'), MODULES: at('modules'), GITHUB: at('github'), GITHUB_API: `http://127.0.0.1:${FAKE}/api/`})
  let cookie = ''
  const go = async (m, p, d) => { const r = await fetch(B + '/api/' + p, {method: m, headers: {...(d && {'Content-Type': 'application/json'}), Cookie: cookie}, body: d && JSON.stringify(d)}); cookie ||= r.headers.get('set-cookie')?.split(';')[0] || ''; const v = await r.json(); assert(r.ok, p + ' ' + JSON.stringify(v)); return v }
  await go('POST', 'ieiet', {kods: JSON.parse(fs.readFileSync(at('dati/dati.json'))).adminCode, vards: 'Saimnieks'})
  const job = async id => (await go('GET', 'stavoklis')).darbi[id], state = (id, s) => until('stāvoklis ' + s, async () => { const j = await job(id); return j.state === s && j })
  const push = (id, text, message = text) => { if (text) put(at('makonis/src/spele.js'), text); git('makonis', 'add', '-A'); git('makonis', 'commit', '-q', '--allow-empty', '-m', message); git('makonis', 'push', '-q', 'gh', 'HEAD:refs/heads/draugi-' + id); return git('makonis', 'rev-parse', 'HEAD') }
  const pr = (n, sha) => git('github', 'update-ref', `refs/pull/${n}/head`, sha), result = (sha, conclusion) => runs.unshift({head_sha: sha, status: 'completed', conclusion, html_url: 'https://github.com/r'})

  // Divi darbi vienlaikus: otrs negaida pirmo
  const [one, two] = [(await go('POST', 'ieteikumi', {kind: 'cits', title: 'Jauna spēle'})).id, (await go('POST', 'ieteikumi', {kind: 'cits', title: 'Jautājums'})).id]
  await go('POST', `ieteikumi/${one}/darbs`, {prompt: 'Uztaisi jaunu'}); await go('POST', `ieteikumi/${two}/darbs`, {prompt: 'Cik ir auto?'})
  await state(one, 'strada'); await state(two, 'strada')
  assert.equal(fired.length, 2); assert.equal(fired[0].auth, 'Bearer sk-ant-tests'); assert.match(fired[0].text, new RegExp(`zars draugi-${one}\\.[^]*Uztaisi jaunu`))
  // Atbilde bez koda
  git('makonis', 'switch', '-qc', 'draugi-' + two); push(two, '', 'Atbilde: Divi.\n\nCo-Authored-By: Claude <x@y>')
  assert.deepEqual((j => [j.answer, j.commit])(await state(two, 'gaida')), ['Divi.', ''])
  // Zars bez PR vēl nav gatavs, ar PR ir
  git('makonis', 'switch', '-q', 'main'); git('makonis', 'switch', '-qc', 'draugi-' + one)
  const first = push(one, 'sarkana')
  await new Promise(r => setTimeout(r, 1200))
  assert.equal((await job(one)).state, 'strada')
  pr(5, first)
  let j = await state(one, 'gaida')
  assert.deepEqual([j.commit, j.pr, j.answer, j.buve], [first, 5, 'Spēle ir jauna.', true])
  assert.equal(await (await fetch(`${B}/api/ieteikumi/${one}/darbs/spele`, {headers: {Cookie: cookie}})).text(), '<h1>sarkana</h1>')
  // Sarkani testi paši aiziet atpakaļ uz to pašu sesiju
  result(first, 'failure')
  await until('labošanas ziņa', () => messages().some(m => m[0] === 'session_1' && m[1].includes('TESTI SARKANI')))
  await state(one, 'strada')
  const fixed = push(one, 'zala'); pr(5, fixed); result(fixed, 'success')
  j = await until('zaļi testi', async () => { const j = await job(one); return j.state === 'gaida' && j.testi === 'zali' && j })
  assert.equal(j.commit, fixed)
  // Izlaist: ziņa sesijai, GitHub atļauja, un gatavs tikai tad, kad ir dzīvajā
  const allowed = () => fetch(B + '/apstiprinats?commit=' + fixed).then(r => r.status)
  assert.equal(await allowed(), 404)
  await go('POST', `ieteikumi/${one}/darbs/izlaist`, {commit: fixed})
  await until('izlaišanas ziņa', () => messages().some(m => m[1].startsWith('IZLAIST') && m[1].includes(fixed)))
  assert.equal(await allowed(), 200)
  git('makonis', 'switch', '-q', 'main'); git('makonis', 'merge', '-q', '--no-ff', '--no-edit', 'draugi-' + one); put(at('makonis/src/updates.js'), "export const updates=[{version:'1.2'}]")
  git('makonis', 'commit', '-qam', 'Versija 1.2'); git('makonis', 'push', '-q', 'gh', 'main')
  await new Promise(r => setTimeout(r, 800))
  assert.equal((await job(one)).state, 'izlaiz')
  git('dzive', 'pull', '-q', '--ff-only')
  await state(one, 'izlaists')
  const item = (await go('GET', 'stavoklis')).items.find(i => i.id === one)
  assert.deepEqual([item.stage, item.version], ['gatavs', '1.2'])
  // Beigusies sesija: jauna turpina to pašu zaru ar visu sarunu
  put(at('beigta'), '')
  await go('POST', `ieteikumi/${two}/darbs`, {prompt: 'Un cik krāsu?'})
  await until('jauna sesija', async () => (await job(two)).session === 'session_3')
  assert.match(fired[2].text, /Cik ir auto\?[^]*Un cik krāsu\?/)
  console.log('Visa ķēde strādā')
} finally {
  for (const c of kids) c.kill()
  fake.close(); fake.closeAllConnections()
  await new Promise(r => setTimeout(r, 400))
  fs.rmSync(T, {recursive: true, force: true, maxRetries: 5, retryDelay: 200})
}

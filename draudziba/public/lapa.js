const $ = s => document.querySelector(s)
const STAGES = {jauns: 'Iesniegts', rinda: 'Rindā', darba: 'Darbā', parbaude: 'Pārbaudē', gatavs: 'Gatavs', nebus: 'Nebūs'}
const ROAD = ['jauns', 'rinda', 'darba', 'parbaude', 'gatavs']
const KINDS = {
  masinas: ['Mašīnas', 'Piemēram, pievieno Audi 80', '<circle cx="20" cy="20" r="18" fill="#0b4c9c" stroke="#fff" stroke-width="2"/><path d="M9 25v-5l3-1 3-5h10l3 5 3 1v5z" fill="#fff"/><path d="M15 19l2-3h6l2 3z" fill="#0b4c9c"/><circle cx="14" cy="25" r="2.6" fill="#fff" stroke="#0b4c9c" stroke-width="1.4"/><circle cx="26" cy="25" r="2.6" fill="#fff" stroke="#0b4c9c" stroke-width="1.4"/>'],
  brauksana: ['Braukšana', 'Piemēram, BMW par ātru sāk slīdēt', '<circle cx="20" cy="20" r="18" fill="#0b4c9c" stroke="#fff" stroke-width="2"/><g fill="none" stroke="#fff" stroke-width="3"><circle cx="20" cy="20" r="10"/><path d="M10 19h20M20 20v10"/></g><circle cx="20" cy="20" r="3.4" fill="#fff"/>'],
  misijas: ['Misijas', 'Piemēram, aizvest Gati mājās', '<rect x="3" y="3" width="34" height="34" rx="4" fill="#0b4c9c" stroke="#fff" stroke-width="2"/><path d="M13 31V9" stroke="#fff" stroke-width="2.6"/><path d="M14 9h15v11H14z" fill="#fff"/><path d="M14 9h5v5.500h-5zM24 9h5v5.500h-5zM19 14.500h5V20h-5z" fill="#17222b"/>'],
  vietas: ['Vietas', 'Piemēram, manai mājai ir cits žogs', '<rect x="3" y="3" width="34" height="34" rx="4" fill="#7a4a21" stroke="#fff" stroke-width="2"/><path d="M20 32c-6-7-9-10-9-14.500a9 9 0 0 1 18 0C29 22 26 25 20 32z" fill="#fff"/><circle cx="20" cy="17.500" r="3.600" fill="#7a4a21"/>'],
  kludas: ['Kļūdas', 'Piemēram, telefonā pazūd ceļš', '<path d="M20 4 37 34H3z" fill="#ffd34d" stroke="#c5202b" stroke-width="4" stroke-linejoin="round"/><path d="M20 14v9" stroke="#17222b" stroke-width="3.400" stroke-linecap="round"/><circle cx="20" cy="28.500" r="2" fill="#17222b"/>'],
  cits: ['Cits', 'Piemēram, vajag mūziku', '<path d="M20 2 38 20 20 38 2 20z" fill="#ffc21a" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/><g fill="#17222b"><circle cx="13" cy="20" r="2.300"/><circle cx="20" cy="20" r="2.300"/><circle cx="27" cy="20" r="2.300"/></g>']
}
const PAINT = ['#d8323c', '#f2b41b', '#2f7fd6', '#f4f4ef', '#2fa36b', '#ef7a2a', '#8a5cc7', '#8fd0e8', '#e58fb0', '#a7b13a']

// Viss lietotāju teksts nonāk lapā tikai kā teksts, nekad kā HTML.
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else if (k in e && k !== 'list') e[k] = v
    else e.setAttribute(k, v)
  }
  e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false))
  return e
}
function svg(box, inner, cls) {
  const t = document.createElement('template')
  t.innerHTML = `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${inner}</svg>`
  return t.content.firstChild
}
const kindIcon = k => svg('0 0 40 40', KINDS[k][2], 'kind')
const car = colour => svg('0 0 64 32', `<path d="M8 3h42q11 2 11 13T50 29H8q-5-3-5-13T8 3z" fill="${colour}" stroke="#0005" stroke-width="1"/><path d="M39 6q5 10 0 20l-6-2q3-8 0-16zM15 7q-3 9 0 18l5-2q-2-7 0-14z" fill="#1d2a33"/><path d="M20 5.500h12l-1 2H21zM20 26.500h12l-1-2H21z" fill="#1d2a33"/><path d="M57 7l2.500 4-3 .5zM57 25l2.500-4-3-.5z" fill="#fff6cf"/><path d="M4 7l2-1v4H4zM4 25l2 1v-4H4z" fill="#c5202b"/>`, 'car')

let S, only = false, kindOnly = '', open = null, source, first = true
const user = id => S.users.find(u => u.id === id)
const name = id => user(id)?.name || (id === 'spele' ? 'No spēles' : 'Kāds')
const paint = id => PAINT[Math.max(0, S.users.findIndex(u => u.id === id)) % PAINT.length]

async function call(method, path, data) {
  const raw = data instanceof Blob
  let r
  try {
    r = await fetch('/api/' + path, {method, headers: data ? {'Content-Type': raw ? data.type : 'application/json'} : {}, body: data ? raw ? data : JSON.stringify(data) : undefined})
  } catch { throw new Error('Nav savienojuma ar serveri. Pārbaudi internetu un mēģini vēlreiz.') }
  const v = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(v.error || 'Neizdevās. Mēģini vēlreiz.'), {status: r.status})
  return v
}
let toastTimer
function toast(t) {
  $('#toast').textContent = t
  // Dialogs ir virs visa, tāpēc paziņojumu ieliek atvērtajā dialogā.
  ;([...document.querySelectorAll('dialog[open]')].pop() || document.body).append($('#toast'))
  $('#toast').classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 4000)
}
// Poga darbības laikā ir izslēgta, lai nekas neiesniedzas divreiz.
async function act(button, work, error) {
  if (button.disabled) return
  button.disabled = true
  if (error) error.textContent = ''
  try { await work() } catch (e) {
    if (e.status === 401) return location.reload()
    error ? error.textContent = e.message : toast(e.message)
  } finally { button.disabled = false }
}

const rtf = new Intl.RelativeTimeFormat('lv', {numeric: 'auto'})
function ago(t) {
  const s = (t - Date.now()) / 1000
  for (const [u, n] of [['day', 86400], ['hour', 3600], ['minute', 60]]) if (-s >= n) return -s > 86400 * 30 ? new Date(t).toLocaleDateString('lv') : rtf.format(Math.round(s / n), u)
  return 'tikko'
}
const stageText = i => STAGES[i.stage] + (i.stage === 'darba' && i.percent ? `, ${i.percent} %` : '') + (i.stage === 'gatavs' && i.version ? `, versija ${i.version}` : '')
const place = i => {
  const n = ROAD.indexOf(i.stage)
  return (n + (i.stage === 'darba' ? .2 + .6 * i.percent / 100 : .5)) / 5 * 100
}

// Kas mainījies, kopš draugs ieteikumu pēdējo reizi atvēra šajā ierīcē.
const seenKey = () => 'redzets-' + S.me.id
const mark = i => `${i.stage} ${i.version} ${i.comments.filter(c => c.user !== S.me.id).length}`
let seen = {}
function loadSeen() {
  try { seen = JSON.parse(localStorage.getItem(seenKey())) || {} } catch { seen = {} }
}
function setSeen(i) {
  seen[i.id] = mark(i)
  try { localStorage.setItem(seenKey(), JSON.stringify(seen)) } catch {}
}

async function vote(i, button) {
  const mine = i.votes.includes(S.me.id)
  await act(button, async () => { await call('POST', `ieteikumi/${i.id}/balss`, {balss: !mine}); await refresh() })
}
function voteButton(i) {
  const mine = i.votes.includes(S.me.id), own = i.user === S.me.id, n = i.votes.length
  if (own || ['gatavs', 'nebus'].includes(i.stage)) return n ? el('span', {className: 'votes', title: i.votes.map(name).join(', ')}, `+${n} grib`) : null
  return el('button', {className: 'vote' + (mine ? ' on' : ''), 'aria-pressed': String(mine), title: i.votes.map(name).join(', '), onclick: e => vote(i, e.currentTarget)}, 'Man arī', n ? el('b', {}, String(n)) : null)
}

const rows = new Map()
function laneRow(i) {
  let r = rows.get(i.id)
  if (!r) {
    r = {li: el('li', {className: 'lane'}), info: el('div', {className: 'info'}), strip: el('div', {className: 'strip', onclick: () => showItem(i.id)})}
    r.car = car(paint(i.user))
    r.strip.append(r.car)
    r.li.append(r.info, r.strip)
    rows.set(i.id, r)
    // Pirmoreiz visi auto izbrauc no ceļa sākuma līdz savai vietai.
    r.car.style.left = '3%'
    requestAnimationFrame(() => requestAnimationFrame(() => { r.car.style.left = r.at + '%' }))
  } else r.car.style.left = place(i) + '%'
  r.at = place(i)
  const fresh = seen[i.id] !== undefined && seen[i.id] !== mark(i)
  r.info.replaceChildren(kindIcon(i.kind),
    el('div', {className: 'words'},
      el('button', {className: 'title', onclick: () => showItem(i.id)}, i.title, fresh ? el('span', {className: 'fresh'}, 'Jaunums') : null, jobBadge(i)),
      el('div', {className: 'meta'}, el('span', {}, name(i.user)), el('span', {className: 'stage'}, stageText(i)),
        i.comments.length ? el('span', {}, i.comments.length % 10 === 1 && i.comments.length % 100 !== 11 ? `${i.comments.length} komentārs` : `${i.comments.length} komentāri`) : null)),
    fixButton(i) || voteButton(i) || '')
  return r.li
}
function plainRow(i) {
  return el('li', {}, kindIcon(i.kind), el('button', {className: 'title', onclick: () => showItem(i.id)}, i.title), el('span', {className: 'meta'}, el('span', {}, name(i.user)), i.version ? el('span', {}, `versija ${i.version}`) : null))
}

function render() {
  $('#meButton').textContent = S.me.name
  const list = S.items.filter(i => (!only || i.user === S.me.id || i.votes.includes(S.me.id)) && (!kindOnly || i.kind === kindOnly))
  const doneAt = i => i.log[i.log.length - 1].at
  // Pabeigtais vēl nedēļu paliek uz ceļa, lai visi redz, ka tas ir galā.
  const recent = i => i.stage !== 'nebus' && (i.stage !== 'gatavs' || Date.now() - doneAt(i) < 7 * 864e5)
  const road = list.filter(recent).sort((a, b) => ROAD.indexOf(b.stage) - ROAD.indexOf(a.stage) || b.percent - a.percent || b.votes.length - a.votes.length || b.at - a.at)
  for (const i of S.items) if (seen[i.id] === undefined) setSeen(i)
  const keep = new Set(road.map(i => i.id))
  for (const [id, r] of rows) if (!keep.has(id)) { r.li.remove(); rows.delete(id) }
  // Rindas pārvieto tikai tad, ja mainās secība, citādi auto kustība pārtrūktu.
  let next = $('#lanes').firstChild
  for (const i of road) {
    const li = laneRow(i)
    if (li === next) next = next.nextSibling
    else $('#lanes').insertBefore(li, next)
  }
  $('#empty').hidden = road.length > 0
  $('#empty').textContent = only || kindOnly ? 'Šādu ieteikumu ceļā nav.' : 'Ceļš ir brīvs. Izvēlies tēmu un iesniedz pirmo ieteikumu.'
  const done = list.filter(i => i.stage === 'gatavs' && !recent(i)).sort((a, b) => doneAt(b) - doneAt(a)), no = list.filter(i => i.stage === 'nebus')
  $('#doneSection').hidden = !done.length
  $('#done').replaceChildren(...done.map(plainRow))
  $('#noSection').hidden = !no.length
  $('#no').replaceChildren(...no.map(plainRow))
  if (open !== null) renderItem()
}

function photo(id) {
  return el('button', {className: 'thumb', 'aria-label': 'Atvērt bildi', onclick: () => { $('#photoDialog img').src = '/api/bildes/' + id; $('#photoDialog').showModal() }}, el('img', {src: '/api/bildes/' + id, alt: '', loading: 'lazy'}))
}
// Dzēšana prasa otru klikšķi uz tās pašas pogas.
function sureButton(label, sure, work, cls = 'quiet') {
  let armed = false
  const b = el('button', {type: 'button', className: cls, onclick: () => {
    if (!armed) { armed = true; b.textContent = sure; setTimeout(() => { armed = false; b.textContent = label }, 5000); return }
    act(b, work)
  }}, label)
  return b
}

// Claude darbs, redzams tikai saimniekam
const JOB = {rinda: 'Gaida rindā', strada: 'Strādā mākonī', gaida: 'Gaida tevi', kluda: 'Neizdevās', izlaiz: 'Izlaiž spēlē', izlaists: 'Izlaists'}
function jobBadge(i) {
  const s = S.darbi?.[i.id]?.state
  return s && s !== 'izlaists' ? el('span', {className: 'jobBadge ' + s}, JOB[s]) : null
}
function draft(i) {
  return [`${KINDS[i.kind][0]}: ${i.title}`, i.text, i.comments.length && 'Komentāri:\n' + i.comments.map(c => `${name(c.user)}: ${c.text}`).join('\n')].filter(Boolean).join('\n\n')
}
// Ziņojumā no spēles viss vajadzīgais jau ir, tāpēc saimniekam pietiek ar vienu klikšķi.
function fixButton(i) {
  if (!S.me.admin || !i.vieta || S.darbi[i.id] || i.stage !== 'jauns') return null
  return el('button', {className: 'fix', onclick: e => act(e.currentTarget, async () => {
    await call('POST', `ieteikumi/${i.id}/darbs`, {prompt: draft(i)})
    await refresh()
    toast('Claude saņēma ziņojumu')
  })}, 'Salabot')
}
let jobFor = null
function renderJob(i) {
  if (!S.me.admin) return
  const j = S.darbi[i.id], sig = `${i.id} ${j?.state} ${j?.at}`, box = $('#itemJob')
  // Kamēr posms nemainās, pārzīmē tikai gaitu, lai nepazūd iesāktais teksts.
  if (jobFor !== sig) { jobFor = sig; box.replaceChildren(...jobTools(i, j)) }
  const log = box.querySelector('.jobLog')
  if (!log) return
  const low = log.scrollHeight - log.scrollTop - log.clientHeight < 40 || !log.childElementCount
  log.replaceChildren(...j.log.slice(-60).map(l => el('li', {}, el('time', {}, new Date(l.at).toLocaleTimeString('lv', {hour: '2-digit', minute: '2-digit'})), el('span', {}, l.text))))
  if (low) log.scrollTop = log.scrollHeight
}
function jobTools(i, j) {
  const url = `ieteikumi/${i.id}/darbs`, busy = ['rinda', 'strada', 'izlaiz'].includes(j?.state), out = []
  out.push(el('h3', {}, 'Claude', j ? el('span', {className: 'jobBadge ' + j.state}, JOB[j.state]) : null))
  if (!S.darbinieks) out.push(el('p', {className: 'nope'}, 'Izpildītājs serverī nav pieejams. Prompts gaidīs rindā, līdz tas atsāksies.'))
  const link = (href, text) => el('a', {href, target: '_blank', rel: 'noopener'}, text)
  if (j?.url && j.state !== 'izlaists') out.push(el('p', {className: 'meta'}, link(j.url, 'Atvērt Claude sesiju'), j.pr ? ', ' : null, j.pr ? link('https://github.com/klavs332/GTAPriekule/pull/' + j.pr, 'PR ' + j.pr) : null))
  if (j?.answer && !busy) out.push(el('p', {className: 'text answer'}, j.answer))
  if (j?.log.length) {
    const log = el('ol', {className: 'jobLog', tabIndex: 0, 'aria-label': 'Darba gaita'})
    out.push(busy || j.state === 'kluda' ? log : el('details', {}, el('summary', {}, 'Darba gaita'), log))
  }
  if (j?.state === 'rinda' || j?.state === 'strada') out.push(sureButton('Apturēt', 'Tiešām apturēt?', async () => { await call('POST', url + '/stop', {}); await refresh() }))
  if (j?.state === 'gaida' && j.commit) {
    const diff = el('pre', {tabIndex: 0}, 'Ielādēju…')
    out.push(
      el('p', {className: 'meta'}, {zali: 'GitHub testi ir zaļi.', sarkani: 'GitHub testi ir sarkani, izlaist nevar.'}[j.testi] || 'GitHub vēl testē. Izlaist vari jau tagad: ja testi kritīs, spēle nemainīsies.'),
      j.buve && el('a', {className: 'blue wide try', href: `/api/${url}/spele`, target: '_blank', rel: 'noopener'}, 'Izmēģināt spēli'),
      el('details', {ontoggle: e => { if (e.target.open) call('GET', url + '/izmainas').then(v => { diff.textContent = v.diff }, x => { diff.textContent = x.message }) }}, el('summary', {}, 'Kas mainīts kodā'), el('pre', {}, j.stat), diff),
      j.testi !== 'sarkani' && sureButton('Izlaist', 'Visi spēlētāji to saņems. Izlaist?', async () => { await call('POST', url + '/izlaist', {commit: j.commit}); await refresh() }, 'yellow wide'))
  }
  if (!busy) {
    const begun = j?.started, area = el('textarea', {rows: begun ? 3 : 7, maxLength: 12000, value: begun ? '' : draft(i), required: true}), err = el('p', {className: 'error', role: 'alert'})
    out.push(el('form', {className: 'jobForm', onsubmit: e => { e.preventDefault(); act(e.target.querySelector('button'), async () => { await call('POST', url, {prompt: area.value}); await refresh() }, err) }},
      el('label', {}, begun ? 'Ko vēl izdarīt vai mainīt?' : 'Prompts', area), i.images.length && !begun ? el('p', {className: 'meta'}, i.vieta ? 'Bildi un vietas datus Claude saņems līdzi.' : 'Bildes Claude saņems līdzi.') : null, err,
      el('button', {className: begun ? 'blue' : 'yellow wide'}, begun ? 'Nosūtīt Claude' : i.vieta ? 'Salabot ar Claude' : 'Palaist Claude')))
  }
  return out.filter(Boolean)
}

function showItem(id) {
  if (open !== id) { $('#commentForm').reset(); $('#commentForm .error').textContent = '' }
  open = id
  adminFor = deleteFor = jobFor = dataFor = null
  renderItem()
  if (!$('#itemDialog').open) $('#itemDialog').showModal()
  $('#itemDialog').scrollTop = 0
  render()
}
let adminFor = null, deleteFor = null
function renderItem() {
  const i = S.items.find(i => i.id === open)
  if (!i) { $('#itemDialog').close(); return }
  setSeen(i)
  $('#itemTitle').textContent = i.title
  const n = ROAD.indexOf(i.stage)
  $('#itemBody').replaceChildren(
    el('p', {className: 'meta'}, el('span', {}, name(i.user)), el('span', {}, ago(i.at)), el('span', {}, KINDS[i.kind][0])),
    n < 0 ? el('p', {className: 'nope'}, 'Šis nebūs.') : el('ol', {className: 'steps', 'aria-label': 'Progress'}, ROAD.map((s, k) => {
      const l = i.log.findLast(l => l.stage === s)
      return el('li', {className: k < n ? 'past' : k === n ? 'now' : '', 'aria-current': k === n ? 'step' : null}, el('b', {}, k === n ? stageText(i) : STAGES[s]), l && k <= n ? el('span', {}, ago(l.at)) : null)
    })),
    i.text ? el('p', {className: 'text'}, i.text) : '',
    i.images.length ? el('div', {className: 'thumbs'}, i.images.map(photo)) : '',
    i.saite ? el('p', {className: 'toPlace'}, el('a', {href: i.saite, target: '_blank', rel: 'noopener'}, 'Atvērt šo vietu spēlē')) : '',
    el('div', {className: 'want'}, voteButton(i), i.votes.length ? el('span', {className: 'meta'}, 'Grib arī ' + i.votes.map(name).join(', ')) : null))
  $('#comments').replaceChildren(...i.comments.map(c => el('li', {},
    el('div', {className: 'meta'}, el('b', {}, name(c.user)), el('span', {}, ago(c.at)),
      c.user === S.me.id || S.me.admin ? sureButton('Dzēst', 'Tiešām dzēst?', async () => { await call('DELETE', `ieteikumi/${i.id}/komentari/${c.id}`); await refresh() }) : null),
    el('p', {className: 'text'}, c.text))))
  renderData(i)
  if (S.me.admin) renderJob(i)
  // Saimnieka vadību nepārzīmē, kamēr viņš tajā raksta vai velk.
  const sig = `${i.id} ${i.stage}`
  if (adminFor !== sig) { adminFor = sig; $('#itemAdmin').replaceChildren(...(S.me.admin ? adminTools(i) : [])) }
  const canDelete = S.me.admin || i.user === S.me.id && i.stage === 'jauns', d = `${i.id} ${canDelete}`
  if (deleteFor !== d) {
    deleteFor = d
    $('#itemDelete').replaceChildren(canDelete ? sureButton('Dzēst ieteikumu', 'Tiešām dzēst? To nevar atgriezt', async () => {
      await call('DELETE', 'ieteikumi/' + i.id)
      $('#itemDialog').close()
      await refresh()
      toast('Ieteikums izdzēsts')
    }) : '')
  }
}
// Vietas dati ir gari, tāpēc tos ielādē tikai atverot.
let dataFor = null
function renderData(i) {
  if (dataFor === i.id) return
  dataFor = i.id
  const box = el('pre', {tabIndex: 0}, 'Ielādēju…')
  const load = e => { if (e.target.open) call('GET', `ieteikumi/${i.id}/dati`).then(v => { box.textContent = v.dati }, x => { box.textContent = x.message }) }
  $('#itemData').replaceChildren(i.vieta ? el('details', {ontoggle: load}, el('summary', {}, 'Vietas dati'), box) : '')
}
function adminTools(i) {
  const set = data => call('PATCH', 'ieteikumi/' + i.id, data).then(refresh)
  const out = [el('h3', {}, 'Kur tas ir?'), el('div', {className: 'stagePick'}, Object.entries(STAGES).map(([k, t]) =>
    el('button', {type: 'button', 'aria-pressed': String(k === i.stage), onclick: e => act(e.currentTarget, () => set({stage: k}))}, t)))]
  if (i.stage === 'darba') {
    const shown = el('output', {}, `${i.percent} %`)
    out.push(el('label', {className: 'percent'}, el('span', {}, 'Cik izdarīts ', shown), el('input', {type: 'range', min: 0, max: 100, step: 5, value: i.percent,
      oninput: e => { shown.textContent = e.target.value + ' %' }, onchange: e => set({percent: +e.target.value}).catch(x => toast(x.message))})))
  }
  if (i.stage === 'gatavs') {
    const input = el('input', {value: i.version, maxLength: 12, placeholder: '1.17'})
    out.push(el('form', {className: 'version', onsubmit: e => { e.preventDefault(); act(e.target.querySelector('button'), async () => { await set({version: input.value}); toast('Versija saglabāta') }) }}, el('label', {}, 'Kurā versijā', input), el('button', {className: 'blue'}, 'Saglabāt')))
  }
  return out
}
$('#commentForm').addEventListener('submit', e => {
  e.preventDefault()
  const f = e.target
  act(f.querySelector('button'), async () => { await call('POST', `ieteikumi/${open}/komentari`, {text: f.text.value}); f.reset(); await refresh() }, f.querySelector('.error'))
})
$('#itemDialog').addEventListener('close', () => { open = null })

// Jauns ieteikums
let photos = []
const form = $('#newForm')
function drawPhotos() {
  $('#photos').replaceChildren(...photos.map(p => el('div', {}, el('img', {src: p.url, alt: 'Pievienotā bilde'}), el('button', {type: 'button', 'aria-label': 'Noņemt bildi', onclick: () => { photos = photos.filter(x => x !== p); URL.revokeObjectURL(p.url); drawPhotos() }}))))
  $('.photo').hidden = photos.length >= 4
}
// Bildi samazina telefonā: ātrāk aiziet, un pazūd arī uzņemšanas vietas dati.
async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image()
  try {
    img.src = url
    await img.decode()
    const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * k))
    c.height = Math.max(1, Math.round(img.naturalHeight * k))
    const x = c.getContext('2d')
    x.fillStyle = '#fff'
    x.fillRect(0, 0, c.width, c.height)
    x.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), 'image/jpeg', .84))
  } catch { throw new Error(`Bildi “${file.name}” neizdevās atvērt. Pamēģini citu vai ekrānuzņēmumu.`) } finally { URL.revokeObjectURL(url) }
}
async function addPhotos(files) {
  const err = form.querySelector('.error')
  err.textContent = ''
  for (const f of files) {
    if (photos.length >= 4) { err.textContent = 'Var pievienot līdz 4 bildēm.'; break }
    try { const blob = await shrink(f); photos.push({blob, url: URL.createObjectURL(blob)}); drawPhotos() } catch (e) { err.textContent = e.message }
  }
}
$('.photo input').addEventListener('change', async e => { const files = [...e.target.files]; e.target.value = ''; await addPhotos(files) })
form.addEventListener('paste', e => { const f = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); if (f.length) { e.preventDefault(); addPhotos(f) } })

const plain = s => s.toLocaleLowerCase('lv').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const COMMON = new Set(['pievi', 'vajag', 'varet', 'lai', 'var', 'nav', 'kad', 'par', 'pie', 'spele', 'priek', 'misij', 'masin', 'iela', 'ielas', 'ielu'])
const stems = s => new Set(plain(s).split(/[^a-z0-9]+/).filter(w => w.length > 2).map(w => w.slice(0, 5)).filter(w => !COMMON.has(w)))
function similar() {
  const mine = stems(form.title.value)
  const found = !mine.size ? [] : S.items.filter(i => i.stage !== 'nebus').map(i => [i, [...stems(i.title)].filter(w => mine.has(w)).length]).filter(([, n]) => n >= mine.size / 2).sort((a, b) => b[1] - a[1]).slice(0, 3)
  $('#similar').hidden = !found.length
  $('#similar').replaceChildren(el('p', {}, 'Varbūt kāds to jau ir ieteicis:'), ...found.map(([i]) => el('button', {type: 'button', onclick: () => { $('#newDialog').close(); showItem(i.id) }}, el('b', {}, i.title), el('span', {}, stageText(i)))))
}
form.title.addEventListener('input', similar)
const hint = () => { form.title.placeholder = KINDS[form.kind.value]?.[1] || '' }
function showNew(kind) {
  form.kind.value = kind
  hint()
  similar()
  $('#newDialog').showModal()
  form.title.focus()
}
form.addEventListener('submit', e => {
  e.preventDefault()
  act(form.querySelector('button.wide'), async () => {
    for (const p of photos) p.id ||= (await call('POST', 'bildes', p.blob)).id
    const made = await call('POST', 'ieteikumi', {kind: form.kind.value, title: form.title.value, text: form.text.value, images: photos.map(p => p.id)})
    photos.forEach(p => URL.revokeObjectURL(p.url))
    photos = []
    form.reset()
    drawPhotos()
    $('#newDialog').close()
    only = false; kindOnly = ''
    drawFilters()
    await refresh()
    toast('Iesniegts. Tavs auto ir uz ceļa')
    // Saimnieks var uzreiz palaist Claude.
    if (S.me.admin) return showItem(made.id)
    $('#road').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'})
  }, form.querySelector('.error'))
})

// Izvēlne
async function share(link, done) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({title: 'Draudzība', url: link}); return } catch (e) { if (e.name === 'AbortError') return }
  }
  try { await navigator.clipboard.writeText(link); toast(done) } catch { prompt('Nokopē saiti:', link) }
}
$('#meButton').addEventListener('click', () => {
  $('#meTitle').textContent = S.me.name
  const invite = () => `${location.origin}/#ieiet=${S.invite}`
  $('#meBody').replaceChildren(...[
    S.me.admin && el('button', {className: 'yellow wide', onclick: () => share(invite(), 'Uzaicinājuma saite nokopēta')}, 'Uzaicināt draugus'),
    S.me.admin && el('p', {}, 'Saite der visiem draugiem. Katrs pirmajā reizē ieraksta savu vārdu.'),
    el('button', {className: 'blue wide', onclick: e => act(e.currentTarget, async () => share(`${location.origin}/#ierice=${(await call('POST', 'ierice', {})).kods}`, 'Saite nokopēta. Tā der 10 minūtes'))}, 'Atvērt citā ierīcē'),
    el('p', {}, 'Saite ielaiž ar tavu vārdu, tāpēc sūti to tikai sev. Tā der vienu reizi, 10 minūtes.'),
    S.me.admin && sureButton('Nomainīt uzaicinājuma saiti', 'Vecā saite vairs nederēs. Nomainīt?', async () => { await call('POST', 'uzaicinajums', {}); await refresh(); toast('Uzaicinājuma saite nomainīta') }),
    sureButton('Iziet šajā ierīcē', 'Tiešām iziet?', async () => { await call('POST', 'iziet', {}); location.reload() })
  ].filter(Boolean))
  $('#meDialog').showModal()
})

function drawFilters() {
  $('#mineOnly').setAttribute('aria-pressed', String(only))
  $('#kindFilter').value = kindOnly
}
$('#mineOnly').addEventListener('click', () => { only = !only; drawFilters(); render() })
$('#kindFilter').addEventListener('change', e => { kindOnly = e.target.value; render() })
for (const d of document.querySelectorAll('dialog')) {
  d.querySelector('.close').addEventListener('click', () => d.close())
  d.addEventListener('mousedown', e => { d.outside = e.target === d })
  d.addEventListener('click', e => { if (e.target === d && d.outside) d.close() })
}
$('#kinds').append(...Object.entries(KINDS).map(([k, [t]]) => el('button', {onclick: () => showNew(k)}, kindIcon(k), el('span', {}, t))))
$('#newKinds').append(...Object.entries(KINDS).map(([k, [t]]) => el('label', {}, el('input', {type: 'radio', name: 'kind', value: k, required: true, onchange: hint}), kindIcon(k), el('span', {}, t))))
$('#kindFilter').append(el('option', {value: ''}, 'Visas tēmas'), ...Object.entries(KINDS).map(([k, [t]]) => el('option', {value: k}, t)))
$('#stageNames').append(...ROAD.map(s => el('li', {}, STAGES[s])))

let asked = 0
async function refresh() {
  const n = ++asked, v = await call('GET', 'stavoklis')
  if (n === asked) { S = v; render() }
}
function start(v) {
  S = v
  loadSeen()
  $('#login').hidden = true
  $('#app').hidden = false
  render()
  source?.close()
  source = new EventSource('/api/notikumi')
  const again = () => refresh().catch(e => { if (e.status === 401) location.reload() })
  source.onmessage = again
  source.onopen = () => { if (!first) again(); first = false }
}
const codeIn = s => /(?:ieiet=)?([\w-]+)\s*$/.exec(s)?.[1] || ''
function login(code, problem) {
  $('#login').hidden = false
  $('#codeField').hidden = !!code
  $('#loginText').textContent = code ? 'Iesaki, ko uzlabot spēlē, un skaties, kā iet uz priekšu.' : 'Te tiek ar uzaicinājuma saiti. Palūdz to draugam vai ielīmē šeit.'
  const f = $('#loginForm'), err = f.querySelector('.error')
  err.textContent = problem || ''
  f.kods.required = !code
  f.onsubmit = e => {
    e.preventDefault()
    act(f.querySelector('button'), async () => {
      try { start(await call('POST', 'ieiet', {kods: code || codeIn(f.kods.value), vards: f.vards.value})) }
      catch (e) { if (e.status === 403 && code) { login('', e.message); return } throw e }
    }, err)
  }
}
async function boot() {
  const [, what, code] = /^#(ieiet|ierice)=([\w-]+)$/.exec(location.hash) || []
  if (what) history.replaceState(null, '', location.pathname)
  if (what === 'ierice') {
    try { return start(await call('POST', 'ieiet', {ierice: code})) } catch (e) { return login('', e.message) }
  }
  try {
    const v = await call('GET', 'stavoklis')
    if (what) { try { return start(await call('POST', 'ieiet', {kods: code})) } catch {} }
    start(v)
  } catch (e) { login(code, e.status === 401 ? '' : e.message) }
}
addEventListener('hashchange', () => { if (/^#(ieiet|ierice)=/.test(location.hash)) location.reload() })
boot()

/* 강사 업무 포털(1.2): 강사 섭외~지급~설문 보고까지 "빠진 일"을 한눈에 보는 업무 화면.
   초빙 만들기·서류·품의 엑셀·문자 보내기는 기존 초빙 포털(../instructor/)을 창으로 띄워 그대로 씁니다(같은 기능을 두 벌 만들지 않음).
   - 포털 서버: 초빙·강사카드·원고·품의 완료
   - 일정 관리: 2순위 명단, 선정 결재 체크, 아직 초빙이 없는 강좌(읽기), 손으로 표시한 '했어요'('세부계획' 탭 `공통||업무 …`)
   서버 코드는 바꾸지 않습니다. */
'use strict';
const PORTAL_API = 'https://script.google.com/macros/s/AKfycbxw7K5ziHrwhfupH2_F4vv-bt88gzD0xo8pS8jhVIHliBP4d02NrdXlS2249SoBQlZF/exec';
const MIRAE_API = 'https://script.google.com/macros/s/AKfycbwXqRMaXli8l0NCgIjOeR6aSbnSwdOueuuqVUXiFhrY_n1Jc2Xd-XVBbgR7xAtb6lkL/exec';
const HUB_GO = 'https://ttorwai-stack.github.io/yulgok-fever/?go=860bc44b7b';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const W = '일월화수목금토';
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => ymd(new Date());
const dt = s => new Date(s + 'T00:00:00');
const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '');
const addDay = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return ymd(d); };
const diff = s => Math.round((dt(s) - dt(today())) / 864e5);
const md = s => isDate(s) ? +s.slice(5, 7) + '.' + +s.slice(8) + '.' : '';
const mdw = s => isDate(s) ? md(s) + '(' + W[dt(s).getDay()] + ')' : '날짜 미정';
const dd = s => { if (!isDate(s)) return ''; const n = diff(s); return n > 1 ? n + '일 뒤' : n === 1 ? '내일' : n === 0 ? '오늘' : -n + '일 지남'; };
const HOLI = ['01-01', '03-01', '05-05', '06-06', '08-15', '10-03', '10-09', '12-25'];
// 2027년 쉬는 날은 일정 앱의 목록(MC_OFF)과 같게(설·추석·대체공휴일)
const OFF27 = '01-01 02-08 02-09 03-01 05-03 05-05 05-13 07-19 08-16 09-14 09-15 09-16 10-04 10-11 12-27'.split(' ').map(x => '2027-' + x);
const workBack = s => { while ([0, 6].includes(dt(s).getDay()) || OFF27.includes(s) || (s.slice(0, 4) !== '2027' && HOLI.includes(s.slice(5)))) s = addDay(s, -1); return s; };
const lsG = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const lsS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } }, del(k) { try { sessionStorage.removeItem(k); } catch (e) { } } };
const phoneFmt = n => { const d = String(n || '').replace(/\D/g, ''); return d.length === 11 ? d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7) : d; };
const isPhone = () => innerWidth < 820 || /Android.*Mobile|iPhone/i.test(navigator.userAgent);
let toastT;
function toast(m, ms) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 3500); }
async function copy(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok || '복사했어요'); } catch (e) { openText('복사할 글', t); } }

// ── 상태 ──
const S = { tok: ss.get('admTok') || '', me: null, rooms: [], det: {}, phone: {}, marks: {}, lec: null, schErr: '', markErr: '', err: '', loading: true, at: 0,
  view: 'miss', scope: 'miss', stage: 'todo', q: '', own: 'all', sel: null, picked: new Set() };

// ── 서버 ──
async function post(url, body) {
  let r;
  try { r = await (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), ybg: true })).json(); }
  catch (e) { throw new Error('서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); }
  return r;
}
async function call(fn, ...args) {
  const j = await post(PORTAL_API, { fn, args });
  if (j.error) throw new Error(j.error);
  return j.result;
}
const miraeSess = () => { try { const s = JSON.parse(lsG('mirae_sess', 'null') || 'null'); return s && s.exp > Date.now() ? s.s : ''; } catch (e) { return ''; } };
// 일정 접속이 끝났으면 율곡FEVER! 로그인으로 조용히 다시 받는다(common/msess.js)
const miraeAuto = async force => window.YMirae ? YMirae(force) : miraeSess();
async function mirae(fn, ...args) {
  const sess = await miraeAuto(); if (!sess) throw new Error('login');
  let j = await post(MIRAE_API, { sess, fn, args });
  if (!j.ok && j.relogin) { const s2 = await miraeAuto(true); if (s2) j = await post(MIRAE_API, { sess: s2, fn, args }); }
  if (!j.ok) throw new Error(j.relogin ? 'login' : j.err || '일정 관리에서 답을 받지 못했어요.');
  return typeof j.data === 'string' ? JSON.parse(j.data) : j.data;
}

// 알림·일정 앱의 '초빙 열기' 링크(#room=…)는 그 초빙을 바로 연다
let wantRoom = '';
function takeRoom() { const m = /[#&]room=([\w-]+)/.exec(location.hash); if (m) wantRoom = m[1]; }
function openRoom() {
  const id = wantRoom; if (!id || !S.tok || S.login) return; wantRoom = '';
  const r = S.rooms.find(x => x.id === id);
  portal({ room: id, title: r ? r.lecName + ' · ' + r.courseName : '초빙' });
}
addEventListener('hashchange', () => { takeRoom(); if (wantRoom) { try { history.replaceState(history.state, '', location.pathname); } catch (e) { } openRoom(); } });
addEventListener('beforeunload', e => { let dirty = false; try { dirty = !!document.querySelector('#over iframe').contentWindow.eval('Object.keys(Adm.ed||{}).length'); } catch (x) { } if (dirty) { e.preventDefault(); e.returnValue = ''; } });

// ── 로그인 ──
async function boot() {
  const h = new URLSearchParams(location.hash.slice(1)), t = h.get('t') || '', q = new URLSearchParams(location.search), yp = /^yp_[0-9a-f]{40}$/.test(q.get('yp') || '') ? q.get('yp') : '';
  takeRoom();
  if (/^t_[0-9a-f]{40}$/.test(t)) { S.tok = t; ss.set('admTok', t); }
  if (t || yp || h.get('room')) { try { history.replaceState(null, '', location.pathname); } catch (e) { } }
  render();
  // 율곡FEVER!에서 열면 1회용 통행증(yp)으로 들어온다
  if (yp) {
    try { const r = await call('adm_pass', yp); S.tok = r.token; ss.set('admTok', r.token); return load().then(openRoom); }
    catch (e) { S.tok = ss.get('admTok') || ''; if (!S.tok && !(await miraeAuto())) return loginScreen(e.message); }
  }
  if (S.tok) return load().then(openRoom);
  const ms = await miraeAuto();
  if (ms) {
    try { const r = await call('mir_login', ms).catch(async e => { const s2 = await miraeAuto(true); if (!s2) throw e; return call('mir_login', s2); }); S.tok = r.token; ss.set('admTok', r.token); return load().then(openRoom); }
    catch (e) { return loginScreen(e.message); }
  }
  loginScreen();
}
function loginScreen(why) {
  S.login = true;
  $('#app').innerHTML = '<div class="login"><h1>강사 업무 포털</h1><p>율곡FEVER!에서 열면 바로 들어와요.</p>' + (why ? '<p class="bad">' + esc(why) + '</p>' : '') +
    '<a class="btn pri" href="' + HUB_GO + '">율곡FEVER!에서 열기</a>' +
    '<a class="btn" href="../mirae/?pc=1" target="_blank" rel="noopener">일정 관리 열어 로그인하기</a>' +
    '<button class="btn" data-act="retry">로그인했어요, 다시 열기</button></div>';
}
function lost(e) {   // 포털 접속이 만료되면 일정 로그인으로 다시
  if (!/만료|다시 들어/.test(e.message || '')) return false;
  S.tok = ''; ss.del('admTok'); boot(); return true;
}

// ── 불러오기 ──
let GEN = 0;
async function load(quiet) {
  const g = ++GEN; S.login = false; S.err = '';
  if (!quiet) { S.loading = !S.rooms.length; render(); }
  try {
    const [rooms, set] = await Promise.all([call('adm_rooms', S.tok), S.me ? null : call('adm_settings', S.tok)]);
    if (g !== GEN) return;
    if (set) S.me = set.me || {};
    S.rooms = rooms; S.loading = false; S.at = Date.now(); render();
  } catch (e) { if (g !== GEN || lost(e)) return; S.err = e.message; S.loading = false; return render(); }
  loadMarks(g); loadSchedule(g); loadDetails(g); loadPhones(g);
}
const live = r => r.status !== 'cancelled' && r.status !== 'declined';
const recent = r => !isDate(r.firstDate) || (r.sessions || []).some(x => x.date >= addDay(today(), -60)) || r.firstDate >= addDay(today(), -60);
const cand = () => S.rooms.filter(r => live(r) && recent(r));
async function loadDetails(g) {
  const q = cand().slice().sort((a, b) => String(a.firstDate).localeCompare(String(b.firstDate)));
  S.detLeft = q.length; S.detBad = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (q.length && g === GEN) {
      const r = q.shift();
      try { S.det[r.id] = slim(await call('adm_room', S.tok, r.id, true)); } catch (e) { S.detBad++; }
      S.detLeft--; if (g === GEN && !(S.detLeft % 6)) render();
    }
  }));
}
// 개인정보는 화면 메모리에도 필요한 것만
const slim = d => ({ pumui: d.pumui || {}, link: d.link || '', cardFile: (d.files || []).some(f => f.slot === 'card'), msAt: (d.files || []).filter(f => f.slot === 'manuscript').map(f => f.at).sort()[0] || '', cardDue: ((d.docs || []).find(x => x.key === 'card') || {}).due || '', noCard: !!(d.docs || []).length && !d.docs.some(x => x.key === 'card'), cardOnFile: !!d.cardOnFile, cardPurged: !!d.cardPurged, sent: (d.msgs || []).some(m => m.tag === 'sent') });
async function loadPhones(g) {
  const ids = cand().map(r => ({ id: r.id }));
  for (let i = 0; i < ids.length && g === GEN; i += 100) {
    try { const x = await call('adm_msInfo', S.tok, ids.slice(i, i + 100)); Object.keys(x || {}).forEach(k => { S.phone[k] = x[k].phone || ''; }); } catch (e) { break; }
  }
  if (g === GEN) render();
}
const MK = /^공통\|\|업무 (.+) ([a-z2]+)$/;
async function loadMarks(g) {
  try {
    const x = await mirae('apiPlanGet') || {}, o = {};
    for (const k in x) if (MK.test(k)) o[k] = x[k];
    if (g !== GEN) return;
    S.marks = o; S.markErr = ''; S.marksOk = true;
  } catch (e) { if (g !== GEN) return; S.markErr = e.message; S.marksOk = false; }
  render();
}
// 일정 관리를 안 보이는 창으로 열어 그 앱의 계산을 그대로 읽는다(2순위 명단·선정 결재·아직 초빙이 없는 강좌)
let SCH_FR = null;
function schWin() {
  return SCH_FR || (SCH_FR = new Promise((ok, no) => {
    const fr = document.createElement('iframe'); fr.title = ''; fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1; fr.className = 'hid'; fr.src = '../mirae/?pc=1'; document.body.appendChild(fr);
    let n = 0; const t = setInterval(() => { let w = null; try { w = fr.contentWindow; if (!w.MIRPREP) w = null; } catch (e) { w = null; } if (w) { clearInterval(t); ok(w); } else if (++n > 150) { clearInterval(t); fr.remove(); no(new Error('slow')); } }, 400);
  }).catch(e => { SCH_FR = null; throw e; }));
}
async function loadSchedule(g) {
  if (!(await miraeAuto())) { S.schErr = 'login'; S.lec = null; return render(); }
  try {
    const w = await schWin(), err = (await w.MIRPREP.load()).err; if (err) throw new Error(err);
    if (!w.MIRPREP.lectures) throw new Error('old'); const list = JSON.parse(JSON.stringify(w.MIRPREP.lectures())); if (g !== GEN) return;
    S.lec = list; S.schErr = '';
  } catch (e) { if (g !== GEN) return; S.schErr = e.message === 'login' ? 'login' : 'fail'; }
  render();
}

// ── 할 일 판정 ──
// 순서: 2순위 → 선정 결재 → 초빙 → 카드 → 취합 보고 → 품의 → 원고 → 메모보고 → 지급 요청 → 설문 보고
const STEPS = [['s2', '2순위', '2순위 명단'], ['fix', '선정\n결재', '선정 결재'], ['inv', '초빙', '초빙'], ['card', '카드', '강사카드'], ['rep', '취합\n보고', '취합 보고'], ['pum', '품의', '품의'], ['ms', '원고', '원고'], ['memo', '메모\n보고', '메모보고'], ['pay', '지급\n요청', '지급 요청'], ['svy', '설문\n보고', '설문 보고']];
const SNAME = Object.fromEntries(STEPS.map(s => [s[0], s[2]]));
const MISS_TXT = { s2: '2순위 후보 적기', fix: '선정 결재 받기', inv: '초빙 보내기', card: '강사카드 받기', rep: '취합 보고하기', pum: '품의 올리기', ms: '원고 받기', memo: '원고 메모보고하기', pay: '지급 요청하기', svy: '설문 보고하기' };   // (1.2 사용자 '뭔 뜻인지 모르겠어') 상태가 아니라 할 일로 적는다
// 이 화면을 쓰기 전에 기한이 지난 일은, 사람이 눌러 남기는 기록이 없을 뿐일 수 있어 '빠짐'이 아니라 '확인'으로 따로 보인다
const START = '2027-01-02';
const NEAR = 3;   // 기한이 이 날수 안이거나 지났으면 '빠짐'
const mkey = (row, step) => '공통||업무 ' + row.key + ' ' + step;
const altKey = row => row.alt ? '공통||업무 ' + row.alt + ' ' : '';
const markOf = (row, step) => { const m = S.marks[mkey(row, step)] || (row.alt ? S.marks[altKey(row) + step] : null); return m && m.v ? m.v : null; };
const schKey = (L, name) => L.g + '-' + L.id + (name ? '-' + String(name).replace(/[\s|]+/g, '').slice(0, 24) : '');
function due(row, step) {
  const f = row.first, l = row.last || row.first; if (!isDate(f)) return '';
  if (step === 's2' || step === 'fix' || step === 'inv') return workBack(addDay(f, -21));
  if (step === 'card') return row.d && row.d.cardDue || workBack(addDay(f, 3 - (dt(f).getDay() + 6) % 7 - 14));   // 전전주 목요일
  if (step === 'rep') return workBack(addDay(due(row, 'card'), 7));
  if (step === 'pum') return workBack(addDay(f, -7));
  if (step === 'ms') return row.msDue || workBack(addDay(f, -7));
  if (step === 'memo') return row.msAt ? workBack(addDay(row.msAt, 3)) : '';
  if (step === 'pay') return workBack(addDay(l, 4 - (dt(l).getDay() + 6) % 7 + 7));   // 다음 주 금요일
  if (step === 'svy') { const d = dt(l); return workBack(ymd(new Date(d.getFullYear(), d.getMonth() + 1, 10))); }   // 다음 달 10일
  return '';
}
// 상태: ok 끝남 · na 해당 없음 · miss 빠짐 · wait 아직 때가 아님 · unk 확인 못 함
function judge(row) {
  const r = row.r, d = row.d, st = {};
  const set = (k, state, how) => { st[k] = { s: state, how, due: due(row, k) }; };
  const open = k => { const u = due(row, k); return u && diff(u) <= NEAR ? 'miss' : 'wait'; };
  const auto = (k, done, how) => set(k, done ? 'ok' : open(k), done ? how : '');
  // 초빙·선정
  const sent = !!r && (r.status !== 'proposed' || !!r.sent || !!r.opened || !!(d && d.sent));
  const inv = sent || !!(row.p && row.p.snd);
  // 2순위: 이미 초빙한 분, 여러 분이 함께하는 강좌에는 묻지 않는다(1.2)
  if (!row.L) set('s2', 'na'); else if (row.L.rank.length > 1) set('s2', 'ok', row.L.rank.length + '순위까지 있음'); else if (inv) set('s2', 'na', '이미 초빙한 분이라 필요 없어요'); else if (row.L.ppl.length > 1) set('s2', 'na', '여러 분이 함께하는 강좌'); else auto('s2', false, '');
  auto('inv', inv, !r ? '보냄 표시' : r.status === 'docs_submitted' ? '수락·서류 받음' : r.status === 'proposed' ? (r.opened ? '강사가 열어 봄' : '보냄') : '수락');
  if (row.p) auto('fix', row.p.fix, '일정 체크'); else if (!S.lec && !S.schErr) set('fix', 'unk'); else set('fix', 'na', S.lec ? '일정에 이어지지 않은 초빙' : '일정을 못 읽음');
  // 강사카드
  if (d && (d.noCard || d.cardPurged)) set('card', d.cardPurged ? 'ok' : 'na', '받았다가 보관 기간이 지남');
  else if (r && (r.status === 'docs_submitted' || d && d.cardFile && r.status !== 'proposed' || r.status === 'confirmed' && d && d.cardOnFile)) set('card', 'ok', '받음');
  else if (r && !d) set('card', 'unk');
  else set('card', inv ? open('card') : 'wait');
  set('rep', st.card.s === 'ok' ? open('rep') : st.card.s === 'na' ? 'na' : 'wait');
  // 품의
  if (r && !d) set('pum', 'unk');
  else if (d && d.pumui.done) set('pum', 'ok', [d.pumui.date && md(d.pumui.date), d.pumui.no].filter(Boolean).join(' ') || '올림');
  else set('pum', open('pum'));
  // 원고: 원고료를 책정했거나 안내·접수가 있는 강의만 챙긴다(12.29)
  const ms = r && r.ms || [], care = ms.some(l => !l.no) && (!!(r.fee || {}).msType || ms.some(l => !l.no && (l.set || l.ask || l.ok)));
  const need = ms.filter(l => !l.no), got = need.filter(l => l.ok);
  row.msDue = need.filter(l => !l.ok).map(l => l.due).sort()[0] || '';
  row.msAt = d && d.msAt ? ymd(new Date(d.msAt)) : '';
  if (need.length && got.length === need.length) set('ms', 'ok', '받음');
  else if (!care) set('ms', 'na', '원고 없음(원고료 책정 안 함)');
  else set('ms', inv ? open('ms') : 'wait');
  if (r && !d && got.length) set('memo', 'unk'); else set('memo', got.length || row.msAt ? (row.msAt ? open('memo') : 'miss') : st.ms.s === 'na' ? 'na' : 'wait');
  // 지급·설문: 강의가 끝난 뒤
  const ended = isDate(row.last || row.first) && diff(row.last || row.first) < 0;
  set('pay', ended ? open('pay') : 'wait'); set('svy', ended ? open('svy') : 'wait');
  if (ended) ['s2', 'fix', 'inv'].forEach(k => { if (st[k].s !== 'ok') set(k, 'na', '지난 강의'); });
  // 손으로 표시한 것이 먼저
  STEPS.forEach(([k]) => { const m = markOf(row, k); if (m && st[k].s !== 'ok') st[k] = { s: m.na ? 'na' : 'ok', how: (m.na ? '해당 없음' : '표시') + ' ' + md(m.at) + (m.by ? ' ' + m.by : ''), due: st[k].due, mark: true }; });
  ['s2', 'fix', 'rep', 'pum', 'memo', 'pay', 'svy'].forEach(k => { const x = st[k]; if (x.s === 'miss' && x.due && x.due < START && (k !== 's2' && k !== 'fix' || st.inv.s === 'ok')) x.s = 'ask'; });
  row.st = st; row.miss = STEPS.map(s => s[0]).filter(k => st[k].s === 'miss'); row.ask = STEPS.map(s => s[0]).filter(k => st[k].s === 'ask');
  return row;
}

// ── 줄: 초빙 하나 + 아직 초빙이 없는 일정 강좌 ──
function rows() {
  const byRoom = {};
  (S.lec || []).forEach(L => L.ppl.forEach(p => { if (p.room) (byRoom[p.room] = byRoom[p.room] || []).push([L, p]); }));
  // 일정과 아직 이어지지 않은 초빙(포털에서 바로 만든 것 등)은 이름과 날짜가 같으면 그 강좌로 본다 → '초빙 안 함'이 한 줄 더 생기지 않게
  const same = (a, b) => { a = String(a || '').trim(); b = String(b || '').trim(); return !!a && !!b && (a === b || a.endsWith(' ' + b) || b.endsWith(' ' + a)); };
  const linked = new Set();
  cand().forEach(r => {
    if (byRoom[r.id]) return;
    const days = (r.sessions || []).map(x => x.date).concat(r.firstDate);
    for (const L of S.lec || []) {
      if (!days.some(d => d && d >= L.first && d <= L.last)) continue;
      const p = L.ppl.find(p => !p.room && same(p.name, r.lecName) && !linked.has(L.g + L.id + p.name));
      if (p) { linked.add(L.g + L.id + p.name); byRoom[r.id] = [[L, Object.assign({}, p, { loose: true })]]; break; }
    }
  });
  const out = cand().map(r => {
    const hit = (byRoom[r.id] || []).slice().sort((a, b) => a[0].first.localeCompare(b[0].first)), h = hit.find(x => x[0].last >= today()) || hit[hit.length - 1];
    const ses = (r.sessions || []).map(x => x.date).filter(isDate).sort();
    const first = ses[0] || (isDate(r.firstDate) ? r.firstDate : ''), last = ses[ses.length - 1] || first, s0 = (r.sessions || [])[0] || {};
    return judge({ key: r.id, r, d: S.det[r.id], L: h && h[0], p: h && h[1], first, last, time: s0.start ? s0.start + '~' + (s0.end || '') : '', place: r.place || '',
      alt: h ? schKey(h[0], h[1].name) : '', unread: r.unread || 0, name: r.lecName || '(이름 없음)', org: r.lecOrg || '', course: r.courseName || '', train: r.trainingName || '', phone: S.phone[r.id] || '', owner: String(r.ownerEmail || '').toLowerCase(), ownerName: r.ownerName || '총괄' });
  });
  const known = new Set(S.rooms.map(r => r.id)), dead = new Map(S.rooms.filter(r => !live(r)).map(r => [r.id, r]));
  const covered = new Set();   // 일정 강좌로 이미 한 줄이 된 거절 초빙
  (S.lec || []).forEach(L => {
    if (L.past || L.done || L.last < today() || diff(L.first) > 45) return;
    const ppl = L.ppl.length ? L.ppl : [{ name: '' }];
    if (!L.ppl.length && L.rank.length && L.rank.every(v => /^(교수요원|자치회|연수생 주도|원격 콘텐츠)/.test(v))) return;
    const alive = p => p.room && !dead.has(p.room);
    ppl.forEach(p => {
      if (alive(p)) return;   // 초빙이 있음(다른 담당자의 것 포함)
      if (p.name && /교수요원|자치회|연수생|콘텐츠/.test(p.name)) return;
      if (p.name && linked.has(L.g + L.id + p.name)) return;
      const gone = p.room && dead.get(p.room);
      // 어렵다고 한 분은 대신할 분이 이미 초빙돼 있으면 더 챙기지 않는다
      if ((p.bad || gone) && ppl.some(q => q !== p && alive(q))) return;
      const row = { key: schKey(L, p.name), r: null, d: null, L, p: p.bad || gone ? Object.assign({}, p, { snd: false }) : p, first: L.first, last: L.last, time: L.st ? L.st + '~' + L.en : '', place: L.place,
        name: p.name || '(강사 없음)', org: '', course: L.title, train: L.g + '기', phone: '', owner: '', ownerName: '', gone: p.bad || !!gone };
      if (gone) covered.add(gone.id);
      judge(row); ['card', 'rep', 'pum', 'ms', 'memo', 'pay', 'svy'].forEach(k => { if (row.st[k].s !== 'ok') row.st[k].s = 'wait'; });
      if (row.gone && !markOf(row, 'inv')) row.st.inv = { s: 'miss', how: '', due: due(row, 'inv') };
      row.miss = STEPS.map(s => s[0]).filter(k => ['s2', 'fix', 'inv'].includes(k) && row.st[k].s === 'miss'); row.ask = [];
      out.push(row);
    });
  });
  // 일정에 안 이어진 초빙을 강사가 어렵다고 한 경우: 같은 강좌·날짜에 다른 초빙이 없으면 '다시 정해야 함'
  S.rooms.forEach(r => {
    if (r.status !== 'declined' || covered.has(r.id) || byRoom[r.id] || !isDate(r.firstDate) || r.firstDate < today()) return;
    if (out.some(x => x.course === r.courseName && x.first === r.firstDate)) return;
    const row = { key: r.id, r, d: null, L: null, p: null, first: r.firstDate, last: r.firstDate, time: '', place: r.place || '', name: r.lecName || '(이름 없음)', org: r.lecOrg || '', course: r.courseName || '', train: r.trainingName || '', phone: '', owner: String(r.ownerEmail || '').toLowerCase(), ownerName: r.ownerName || '총괄', gone: true };
    judge(row); STEPS.forEach(([k]) => { if (row.st[k].s !== 'ok' || k === 'inv') row.st[k] = { s: k === 'inv' ? 'miss' : 'wait', how: '', due: due(row, k) }; });
    if (markOf(row, 'inv')) row.st.inv.s = 'na';
    row.miss = row.st.inv.s === 'miss' ? ['inv'] : []; row.ask = [];
    out.push(row);
  });
  return out.sort((a, b) => (a.first || '9999').localeCompare(b.first || '9999') || a.name.localeCompare(b.name, 'ko'));
}
const VIEWS = [['miss', '할 일', null], ['inv', '초빙', ['s2', 'fix', 'inv']], ['card', '강사카드', ['card', 'rep']], ['pum', '품의', ['pum']], ['ms', '원고', ['ms', 'memo']], ['pay', '지급', ['pay']], ['svy', '설문 보고', ['svy']]];
const viewSteps = () => (VIEWS.find(v => v[0] === S.view) || VIEWS[0])[2];
const hit = (list, v) => v ? list.some(k => v.includes(k)) : list.length > 0;
const inView = (row, v) => hit(row.miss, v) || hit(row.ask, v);
const mine = row => !(S.me && S.me.super) || S.own === 'all' || !row.r || !row.owner || row.owner === String(S.me.email || '').toLowerCase();
const weekEnd = () => { const d = new Date(); return addDay(today(), ((7 - d.getDay()) % 7) + (d.getDay() === 6 || d.getDay() === 0 ? 7 : 0)); };
function shown(all) {
  const v = viewSteps(), q = S.q.trim().toLowerCase();
  return all.filter(x => mine(x) && (!q || (x.name + ' ' + x.org + ' ' + x.course + ' ' + x.train).toLowerCase().includes(q)) &&
    (q ? true : S.scope === 'miss' ? inView(x, v) : S.scope === 'week' ? x.first && x.last >= today() && x.first <= weekEnd() : S.scope === 'ahead' ? !x.last || x.last >= today() : true));
}
const group = x => !x.first ? '날짜 미정' : x.last < today() ? '지난 강의' : x.first <= weekEnd() ? '이번 주까지 (' + md(weekEnd()) + '까지)' : '그 뒤';
const GORDER = g => g.startsWith('이번') ? 0 : g === '그 뒤' ? 1 : g === '날짜 미정' ? 2 : 3;
const missText = x => [x.miss.length ? '할 일: ' + x.miss.map(k => k === 'inv' && x.gone ? '강사 못 옴, 다시 초빙' : MISS_TXT[k]).join(', ') : '', x.ask.length ? '확인 필요: ' + x.ask.map(k => SNAME[k]).join(', ') : ''].filter(Boolean).join(' · ');

// ── 그리기 ──
const cell = s => s.s === 'ok' ? '<i class="ok" title="' + esc(s.how || '') + '">✓</i>' : s.s === 'miss' ? '<i class="no">할 일</i>' : s.s === 'ask' ? '<i class="ask" title="했다는 표시가 없어요. 확인해 주세요">확인</i>' : s.s === 'na' ? '<i class="na" title="해당 없음">–</i>' : s.s === 'unk' ? '<i class="na" title="아직 확인 중">…</i>' : '<i class="na">·</i>';
function notes() {
  const n = [];
  if (S.err) n.push('<b>' + esc(S.err) + '</b> <button class="link" data-act="reload">다시 불러오기</button>');
  if (S.schErr === 'login') n.push('일정 관리에 로그인되어 있지 않아 2순위·선정 결재·아직 초빙 안 한 강좌가 빠져 보일 수 있어요. <a href="../mirae/?pc=1" target="_blank" rel="noopener">일정 관리 로그인</a> 뒤 <button class="link" data-act="reload">다시 불러오기</button>');
  else if (S.schErr) n.push('일정 관리에서 불러오지 못해 2순위·선정 결재·아직 초빙 안 한 강좌가 빠져 있어요. <button class="link" data-act="reload">다시 불러오기</button>');
  if (S.markErr && S.markErr !== 'login') n.push('손으로 표시한 ‘했어요’를 불러오지 못했어요. <button class="link" data-act="reload">다시 불러오기</button>');
  if (S.detBad) n.push(S.detBad + '건은 자세한 내용을 못 받았어요(…로 표시). <button class="link" data-act="reload">다시 불러오기</button>');
  return n.map(x => '<div class="note">' + x + '</div>').join('');
}
const busyNow = () => S.detLeft > 0 || (S.lec === null && !S.schErr) || (!S.marksOk && !S.markErr);
function render() {
  if (S.login) return;
  if (isPhone()) return renderM();
  const app = $('#app');
  if (!$('#main')) {
    app.className = 'pc';
    app.innerHTML = '<header><h1>강사 업무 포털</h1><span id="sub"></span><span class="grow"></span><button class="btn ghost" data-act="reload">새로 받기</button><a class="btn ghost" href="../instructor/?admin=1" data-act="old">예전 화면</a><button class="btn gold" data-act="newInv">+ 새 초빙</button></header>' +
      '<nav id="side"></nav><main id="main"><div id="bar"></div><div id="notes"></div><div id="list"></div><footer><span><i class="ok">✓</i> 끝남</span><span><i class="no">할 일</i> 기한이 지났거나 3일 안</span><span><i class="ask">확인 필요</i> 1.2. 전 일이라 했다는 표시가 없음</span><span><i class="na">·</i> 아직 때가 아님</span><span class="grow"></span><span>↑↓ 강사 이동 · Esc 닫기</span><span>Prompted by kidsreturn_79</span></footer></main><aside id="panel" hidden></aside><div id="bulk" hidden></div>';
    $('#bar').innerHTML = '<div id="tabs"></div><span class="grow"></span><input id="q" type="search" placeholder="강사·강좌 찾기" autocomplete="off"><select id="own" hidden><option value="all">담당자 전체</option><option value="mine">내 담당만</option></select>';
    $('#q').addEventListener('input', e => { S.q = e.target.value; drawList(); });
    $('#own').addEventListener('change', e => { S.own = e.target.value; drawList(); drawSide(); });
  }
  $('#sub').textContent = mdw(today()) + (busyNow() ? ' · 확인하는 중…' : '');
  $('#own').hidden = !(S.me && S.me.super && S.rooms.some(r => r.ownerEmail));
  $('#notes').innerHTML = notes();
  drawSide(); drawList(); drawPanel();
}
function drawSide() {
  const all = (S.cache = rows()).filter(mine);
  $('#side').innerHTML = VIEWS.map(([k, t, v]) => { const n = all.filter(x => hit(x.miss, v)).length, a = all.filter(x => inView(x, v)).length - n; return '<button data-view="' + k + '" class="' + (S.view === k ? 'on' : '') + '">' + t + '<b>' + (a ? '<s title="기록이 없어 확인할 것">+' + a + '</s> ' : '') + (n || '') + '</b></button>'; }).join('') +
    '<hr><h2>도구</h2>' + [['docOpen', '초빙 공문'], ['zipOpen', '강사카드 취합보고'], ['msOpen', '미제출 관리'], ['matOpen', '강의자료 공개'], ['periodOpen', '강사료 품의'], ['stdOpen', '강사료 단가']].map(x => '<button data-tool="' + x[0] + '">' + x[1] + '</button>').join('') +
    '<button data-act="svy">설문 모아 보고</button><button data-act="whole">알림함·설정·삭제</button>' +
    '<a href="../mirae/?pc=1" target="_blank" rel="noopener">일정 관리 ↗</a>';
}
function drawList() {
  const all = S.cache || rows(), list = shown(all), v = viewSteps(), el = $('#list'); if (!el) return;
  $('#main').classList.toggle('inv', S.view === 'inv');
  if (S.view === 'inv') return drawInv(all, el);
  const cnt = s => { const k = S.scope; S.scope = s; const n = shown(all).length; S.scope = k; return n; };
  $('#tabs').innerHTML = [['miss', '할 일'], ['week', '이번 주'], ['ahead', '앞으로 강의'], ['all', '전체']].map(([k, t]) => '<button data-scope="' + k + '" class="' + (S.scope === k ? 'on' : '') + '">' + t + ' <b>' + (S.q ? '' : cnt(k)) + '</b></button>').join('');
  if (S.loading) return void (el.innerHTML = '<p class="empty">불러오는 중…</p>');
  if (!list.length) return void (el.innerHTML = '<p class="empty">' + (S.q ? '찾는 강사·강좌가 없어요.' : S.err && !S.rooms.length ? '불러오지 못했어요.' : S.scope === 'miss' ? (busyNow() ? '확인하는 중…' : '지금 할 일이 없어요.') : '해당하는 강의가 없어요.') + '</p>');
  const groups = {}; list.forEach(x => (groups[group(x)] = groups[group(x)] || []).push(x));
  const head = '<div class="tr th"><span><input type="checkbox" id="all" aria-label="모두 고르기"' + (list.every(x => S.picked.has(x.key)) ? ' checked' : '') + '></span><span>강의일</span><span>남은 날</span><span>강사</span><span>강좌</span>' + STEPS.map(s => '<span class="c' + (v && v.includes(s[0]) ? ' hi' : '') + '">' + s[1].replace('\n', '<br>') + '</span>').join('') + '<span>할 일</span></div>';
  el.innerHTML = head + Object.keys(groups).sort((a, b) => GORDER(a) - GORDER(b)).map(g => '<div class="grp">' + g + '</div>' + groups[g].map(x => {
    const soon = x.first && x.miss.length && diff(x.first) <= 7;
    return '<div class="tr row' + (S.sel === x.key ? ' sel' : '') + '" data-key="' + esc(x.key) + '"><span><input type="checkbox" class="pick" data-key="' + esc(x.key) + '" aria-label="' + esc(x.name) + ' 고르기"' + (S.picked.has(x.key) ? ' checked' : '') + '></span><span class="date">' + (x.first ? mdw(x.first) : '미정') + '</span><span class="dd' + (soon ? ' red' : '') + '">' + dd(x.first) + '</span>' +
      '<span class="who" title="' + esc(x.name + ' ' + x.org) + '">' + (x.unread ? '<i class="new" title="새 소식 ' + x.unread + '건">' + x.unread + '</i>' : '') + '<b>' + esc(x.name) + '</b> <small>' + esc(x.org) + '</small></span><span class="crs" title="' + esc(x.course + ' · ' + x.train) + '">' + esc(x.course) + '</span>' +
      STEPS.map(s => '<span class="c' + (v && v.includes(s[0]) ? ' hi' : '') + '">' + cell(x.st[s[0]]) + '</span>').join('') + '<span class="why' + (x.miss.length ? '' : ' askonly') + '" title="' + esc(missText(x)) + '">' + esc(missText(x)) + '</span></div>';
  }).join('')).join('');
  drawBulk();
}
const find = k => (S.cache || rows()).find(x => x.key === k);

// ── [초빙]: 만들기 → 보내기 → 서류 받기 ──
const INV = [['todo', '할 일'], ['none', '초빙 만들기'], ['made', '보내기'], ['sent', '답 기다림'], ['docs', '서류 기다림'], ['done', '다 됨']];
const INV_TXT = { none: '아직 안 만듦', made: '만들었고 안 보냄', sent: '보냄 · 답 기다림', docs: '수락 · 서류 기다림', done: '서류 받음' };
const INV_BTN = { none: '초빙 만들기', made: '보내기', sent: '열기', docs: '열기', done: '열기' };
function stage(x) {
  const r = x.r;
  if (!r || !live(r)) return 'none';
  if (r.status === 'docs_submitted' || r.status === 'confirmed') return 'done';
  if (r.status !== 'proposed') return 'docs';
  return r.sent || r.opened || (x.d && x.d.sent) || (x.p && x.p.snd) ? 'sent' : 'made';
}
const invRows = all => all.filter(x => mine(x) && (!x.last || x.last >= today()));
const inStage = (x, k) => k === 'todo' ? ['none', 'made'].includes(stage(x)) : stage(x) === k;
function drawInv(all, el) {
  const q = S.q.trim().toLowerCase(), base = invRows(all).filter(x => !q || (x.name + ' ' + x.org + ' ' + x.course + ' ' + x.train).toLowerCase().includes(q));
  $('#tabs').innerHTML = INV.map(([k, t]) => '<button data-stage="' + k + '" class="' + (S.stage === k ? 'on' : '') + '">' + t + ' <b>' + base.filter(x => inStage(x, k)).length + '</b></button>').join('');
  $('#bulk').hidden = true;
  if (S.loading) return void (el.innerHTML = '<p class="empty">불러오는 중…</p>');
  const list = q ? base : base.filter(x => inStage(x, S.stage));
  const top = '<div class="invtop"><button class="btn pri" data-act="newInv">+ 새 초빙 적기</button><span class="sub">' + (S.lec ? '일정에 있는 강좌는 [초빙 만들기]를 누르면 강사·날짜·장소가 채워져요.' : S.schErr ? '일정을 읽지 못해 아직 안 만든 강좌는 안 보여요.' : '일정을 읽는 중…') + '</span></div>';
  if (!list.length) return void (el.innerHTML = top + '<p class="empty">' + (S.err && !S.rooms.length ? '불러오지 못했어요.' : busyNow() ? '확인하는 중…' : '해당하는 강의가 없어요.') + '</p>');
  const groups = {}; list.forEach(x => (groups[group(x)] = groups[group(x)] || []).push(x));
  el.innerHTML = top + '<div class="iv th"><span>강의일</span><span>남은 날</span><span>강사</span><span>강좌</span><span>지금 상태</span><span></span></div>' +
    Object.keys(groups).sort((a, b) => GORDER(a) - GORDER(b)).map(g => '<div class="grp">' + g + '</div>' + groups[g].map(x => {
      const k = stage(x), late = (k === 'none' || k === 'made') && x.first && diff(due(x, 'inv')) <= NEAR;
      return '<div class="iv row' + (S.sel === x.key ? ' sel' : '') + '" data-key="' + esc(x.key) + '"><span class="date">' + (x.first ? mdw(x.first) : '미정') + '</span><span class="dd' + (late ? ' red' : '') + '">' + dd(x.first) + '</span><span class="who">' + (x.unread ? '<i class="new">' + x.unread + '</i>' : '') + '<b>' + esc(x.name) + '</b> <small>' + esc(x.org) + '</small></span><span class="crs" title="' + esc(x.course + ' · ' + x.train) + '">' + esc(x.course) + '</span>' +
        '<span class="st' + (late ? ' late' : '') + '">' + (x.gone && k === 'none' ? '강사 못 옴 · 다시 정하기' : INV_TXT[k]) + '</span><span><button class="btn sm' + (k === 'none' || k === 'made' ? ' pri' : '') + '" data-go="' + esc(x.key) + '">' + INV_BTN[k] + '</button></span></div>';
    }).join('')).join('');
}
// 초빙 열기·만들기: 초빙이 있으면 그 화면, 없으면 일정의 강사·날짜로 새 초빙을 만들어 그 화면을 연다(강사에게는 아직 아무것도 안 감)
let making = false;
async function goInvite(x) {
  if (x.r && live(x.r)) return portal({ room: x.r.id, title: x.name + ' · ' + x.course });
  const L = x.L; if (!L) return newInvite(x);
  if (!x.p || !x.p.name || x.gone) return newInvite(x);
  if (making) return;
  making = true; toast('초빙을 만드는 중…', 30000);
  try {
    const rows = await call('led_course', S.tok, L.g, L.id), hitRow = (rows || []).find(a => a.name === x.p.name && a.t);
    if (!hitRow) { making = false; toast('대장에 아직 없는 강사예요. 내용을 확인하고 저장해 주세요.', 5000); return newInvite(x); }
    const role = hitRow.role && hitRow.role !== '강사' ? ' (' + hitRow.role + ')' : '';
    const o = await call('inv_create', S.tok, { a: hitRow.a, trainingName: trainName(L.g), courseName: L.title + role, sessions: sesOf(L).map(s => Object.assign({ note: '' }, s)), method: '', place: L.place ? '율곡연수원 ' + L.place : '', expected: usualN(trainName(L.g)) });
    making = false; toast(o.exists ? '이미 만든 초빙이 있어 그것을 열어요' : '초빙을 만들었어요. 강사에게는 아직 안 갔어요. 빈칸을 채우고 보내 주세요.', 6000);
    portal({ room: o.room.id, title: x.name + ' · ' + x.course, changed: true });
  } catch (e) { making = false; if (!lost(e)) toast('초빙을 만들지 못했어요. ' + e.message, 7000); }
}
const trainName = g => '2027 6급 미래인재 성장과정 ' + g + '기';
// 같은 연수명의 초빙에 가장 많이 적힌 수강생 수(예전 포털의 새 초빙과 같은 규칙)
function usualN(tr) { const n = {}; S.rooms.forEach(r => { const x = String(r.expected || '').trim(); if (x && r.trainingName === tr && r.status !== 'cancelled') n[x] = (n[x] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ''; }
const sesOf = L => (L.ses && L.ses.length ? L.ses : [{ date: L.first, start: L.st, end: L.en }]);
function newInvite(x) {
  const L = x && x.L;
  portal({ tool: 'newOpen', title: '새 초빙', changed: true, fill: L ? { trainingName: trainName(L.g), courseName: L.title, lecName: (x.p && !x.gone && x.p.name) || '', place: L.place ? '율곡연수원 ' + L.place : '', sessions: sesOf(L) } : null });
}

// ── 오른쪽: 한 강사 ──
function stepRows(x) {
  const login = !miraeSess() || !S.marksOk;
  return STEPS.map(([k, , name]) => {
    const s = x.st[k], m = markOf(x, k);
    const late = s.s === 'miss' || s.s === 'ask';
    let info = s.s === 'ask' ? md(s.due) + '까지였음 · 했다는 표시 없음' : s.s === 'ok' ? (s.how || '') : s.s === 'na' ? (s.how || '해당 없음') : s.s === 'unk' ? (k === 'fix' ? (x.r ? '일정에 이어지지 않음' : '') : '확인 중') : s.due ? (md(s.due) + '까지' + (diff(s.due) < 0 ? ' · 지남' : diff(s.due) === 0 ? ' · 오늘' : '')) : k === 'memo' ? '원고를 받은 뒤' : '';
    // 앞 단계가 안 된 일은 지난 기한을 보여 주지 않고 무엇 뒤인지 적는다
    const before = s.s === 'wait' && s.due && diff(s.due) < 0 ? (k === 'rep' ? '강사카드를 받은 뒤' : k === 'memo' ? '원고를 받은 뒤' : '초빙한 뒤') : '';
    if (before) info = before;
    const btn = [];
    const noRoom = !x.r && !['s2', 'fix', 'inv'].includes(k);   // 초빙 전인 강좌는 초빙까지의 일만
    if (noRoom) info = '초빙한 뒤';
    const b = (act, t) => btn.push('<button class="btn sm" data-do="' + act + '" data-step="' + k + '">' + t + '</button>');
    if (x.r && k === 'inv' && s.s !== 'ok') b('room', '보내기');
    if (x.r && (k === 'card' || k === 'ms') && s.s !== 'na') b('room', s.s === 'ok' ? '보기' : '받기·알림');
    if (!x.r && k === 'inv') b('room', '초빙 만들기');
    if (k === 'rep' && s.s !== 'wait' && x.r) b('zip', '본문 만들기');
    if (k === 'pum' && x.r && s.s !== 'ok') b('xlsx', '엑셀·본문');
    if (k === 'memo' && (late || s.s === 'wait') && x.msAt) b('memoText', '글 복사');
    if (k === 'pay' && late) b('payText', '글 복사');
    if (k === 'svy' && x.r && x.last && x.last < today()) b('svyText', '보고 글');
    const manual = !['s2', 'card', 'ms'].includes(k) && !(k === 'fix' && x.p) && !(k === 'inv' && !x.r);
    if (noRoom) { /* 단추 없음 */ }
    else if (m) b('unmark', '되돌리기');
    else if (k === 'pum' && s.s === 'ok' && x.r) b('unpum', '되돌리기');
    else if (s.s !== 'ok' && s.s !== 'na') {
      // 아직 할 수 없는 일에는 단추를 두지 않는다(강의 전의 지급·설문, 카드 없는 취합, 원고 없는 메모보고)
      const now = late || ['fix', 'inv', 'pum'].includes(k) || (k === 'rep' && x.st.card.s === 'ok') || (k === 'memo' && !!x.msAt) || ((k === 'pay' || k === 'svy') && x.last && x.last < today());
      if (k === 'pum' && x.r) b('pum', '올렸어요');
      else if (manual && now) btn.push('<button class="btn sm" data-do="mark" data-step="' + k + '"' + (login ? ' disabled title="일정 관리 로그인이 필요해요"' : '') + '>' + (k === 'memo' ? '돌렸어요' : '했어요') + '</button>');
      if (late && !login) b('na', '해당 없음');
    }
    return '<li class="' + s.s + '"><i>' + (s.s === 'ok' ? '✓' : s.s === 'miss' ? '!' : s.s === 'ask' ? '?' : s.s === 'na' ? '–' : '·') + '</i><div><b>' + name + '</b><small>' + esc(info) + '</small></div><div class="bt">' + btn.join('') + '</div></li>';
  }).join('');
}
function head(x) {
  return '<h3>' + esc(x.name) + ' <small>' + esc(x.org) + '</small></h3><p class="sub">' + esc(x.course) + ' · ' + esc(x.train) + '<br>' + (x.first ? mdw(x.first) : '날짜 미정') + (x.last && x.last !== x.first ? '~' + md(x.last) : '') + ' ' + esc(x.time) + (x.place ? ' · ' + esc(x.place) : '') + (x.r && S.me && S.me.super && x.owner ? ' · 담당 ' + esc(x.ownerName) : '') + '</p>';
}
function drawPanel() {
  const p = $('#panel'); if (!p) return;
  const x = S.sel && find(S.sel); p.hidden = !x; $('#app').classList.toggle('open', !!x); if (!x) return;
  const top = p.scrollTop;
  p.innerHTML = '<button class="x" data-do="close" aria-label="닫기">✕</button>' + head(x) +
    '<div class="acts"><span class="dd big' + (x.miss.length ? ' red' : '') + '">' + dd(x.first) + '</span>' + '<button class="btn pri" data-do="room">' + (x.r && live(x.r) ? '초빙 열기' : '초빙 만들기') + '</button>' +
    (x.phone ? '<button class="btn" data-do="tel">' + phoneFmt(x.phone) + ' 복사</button>' : '') + '</div><ul class="steps">' + stepRows(x) + '</ul>' +
    (x.L && x.L.rank.length ? '<h4>강사 후보(일정표)</h4><ol class="rank">' + x.L.rank.map(v => '<li>' + esc(v) + '</li>').join('') + '</ol>' : '');
  p.scrollTop = top;
}
function drawBulk() {
  const el = $('#bulk'); if (!el) return;
  const sel = (S.cache || []).filter(x => S.picked.has(x.key)); el.hidden = !sel.length; if (!sel.length) return;
  const rooms = sel.filter(x => x.r), n = rooms.length, login = miraeSess() && S.marksOk;
  el.innerHTML = '<b>' + sel.length + '명 골랐어요</b>' +
    (n ? '<button class="btn" data-bulk="xlsx">품의 엑셀·본문</button><button class="btn" data-bulk="pum">품의 올렸어요</button><button class="btn" data-bulk="zip">취합 보고 본문</button>' : '') +
    (login ? '<button class="btn" data-bulk="rep">취합 보고했어요</button><button class="btn" data-bulk="memo">메모보고 돌렸어요</button><button class="btn" data-bulk="pay">지급 요청했어요</button><button class="btn" data-bulk="svy">설문 보고했어요</button>' : '') +
    '<button class="btn" data-bulk="svyText">설문 보고 글</button><button class="btn" data-bulk="memoText">메모보고 글</button><button class="btn" data-bulk="payText">지급 요청 글</button><span class="grow"></span><button class="link" data-bulk="clear">고른 것 풀기</button>';
}

// ── 글 ──
const lineOf = (x, i) => (i + 1) + '. ' + mdw(x.first) + ' ' + x.course + ' - ' + (x.org ? x.org + ' ' : '') + x.name;
const memoText = list => '□ 강사 원고 메모보고\n\n- 연수: ' + [...new Set(list.map(x => x.train))].join(', ') + '\n- 원고 ' + list.length + '건\n\n' + list.map(lineOf).join('\n') + '\n\n붙임  강의 원고 각 1부.  끝.';
const payText = list => '□ 강사료 지급 요청\n\n- 연수: ' + [...new Set(list.map(x => x.train))].join(', ') + '\n- 강의 기간: ' + md(list.map(x => x.first).sort()[0]) + ' ~ ' + md(list.map(x => x.last).sort().pop()) + '\n- 대상: ' + list.length + '명\n\n' + list.map(lineOf).join('\n') + '\n\n붙임  1. 강사료 품의서 1부.\n      2. 강의 원고 각 1부.  끝.';
// 설문 모아 보고: 지난 기안(14기 10월 1단계 반응평가 보고, 2025 하반기 11~12월 보고)의 제목·본문 틀. 문서번호는 적는 칸으로 둔다
const courseTitle = tn => { const n = (/(\d+)\s*기/.exec(tn) || [])[1], name = String(tn).replace(/^\s*\d{4}(학년도|년)?\s*/, '').replace(/제?\s*\d+\s*기\s*/, '').trim() || '6급 미래인재 성장과정'; return (n ? '제' + n + '기 ' : '') + name; };
const monthsTxt = (a, b) => a === b ? +a.slice(5) + '월' : a.slice(0, 4) === b.slice(0, 4) ? +a.slice(5) + '~' + +b.slice(5) + '월' : a.slice(0, 4) + '년 ' + +a.slice(5) + '월~' + b.slice(0, 4) + '년 ' + +b.slice(5) + '월';
function svyDoc(course, a, b) {
  const m = monthsTxt(a, b), head = course + ' ' + m + ' 1단계 반응평가(만족도) 조사 결과';
  return { title: head + ' 보고', body: '1. 관련: 행정연수부-      (      .    .    .)\n2. ' + head + '(종합)를 붙임과 같이 보고합니다.\n\n붙임  ' + course + ' 사후 만족도조사(' + m + ') 1부.  끝.' };
}
function openSvy(list) {
  const src = (list.length ? list : (S.cache || [])).filter(x => x.r && x.first && x.last < today());
  if (!src.length) return toast('끝난 강의가 아직 없어요', 5000);
  const courses = [...new Set(src.map(x => courseTitle(x.train)))], months = [...new Set((S.cache || []).filter(x => x.first && x.last < today()).map(x => x.last.slice(0, 7)).concat(src.map(x => x.last.slice(0, 7))))].sort();
  const sm = src.map(x => x.last.slice(0, 7)).sort(), last = sm[sm.length - 1];
  const opt = (v, cur, t) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(t || v) + '</option>';
  const mopt = cur => months.map(v => opt(v, cur, v.slice(0, 4) + '년 ' + +v.slice(5) + '월')).join('');
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = '<div class="box"><h3>설문 모아 보고</h3><div class="acts"><select id="sv_c">' + courses.map(c => opt(c, courses[0])).join('') + '</select><select id="sv_a" aria-label="시작 달">' + mopt(list.length ? sm[0] : last) + '</select>~<select id="sv_b" aria-label="끝 달">' + mopt(last) + '</select></div>' +
    '<label class="lb">제목</label><textarea id="sv_t" rows="2"></textarea><label class="lb">본문</label><textarea id="sv_x" rows="8"></textarea>' +
    '<p class="sub">지난 기안의 틀입니다. 관련 문서번호를 채우고, 설문 결과 파일은 붙임으로 넣어 주세요.</p><div class="acts"><button class="btn pri" data-m="t">제목 복사</button><button class="btn pri" data-m="x">본문 복사</button><button class="btn" data-m="close">닫기</button></div></div>';
  const q = s => m.querySelector(s);
  const fill = () => { let a = q('#sv_a').value, b = q('#sv_b').value; if (a > b) [a, b] = [b, a]; const d = svyDoc(q('#sv_c').value, a, b); q('#sv_t').value = d.title; q('#sv_x').value = d.body; };
  m.addEventListener('change', e => { if (e.target.tagName === 'SELECT') fill(); });
  m.addEventListener('click', e => { const a = e.target.dataset.m; if (e.target === m || a === 'close') return m.remove(); if (a) copy(q(a === 't' ? '#sv_t' : '#sv_x').value, a === 't' ? '제목을 복사했어요' : '본문을 복사했어요'); });
  document.body.appendChild(m); fill();
}
function openText(title, text) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="box"><h3>' + esc(title) + '</h3><textarea rows="16">' + esc(text) + '</textarea><div class="acts"><button class="btn pri" data-m="copy">복사</button><button class="btn" data-m="close">닫기</button></div></div>';
  m.addEventListener('click', e => { const a = e.target.dataset.m; if (e.target === m || a === 'close') return m.remove(); if (a === 'copy') { const t = m.querySelector('textarea'); t.select(); navigator.clipboard.writeText(t.value).then(() => toast('복사했어요')).catch(() => { document.execCommand('copy'); toast('복사했어요'); }); } });
  document.body.appendChild(m); m.querySelector('[data-m=copy]').focus();
}

// ── 표시 저장 ──
let saving = false;
async function mark(list, step, val) {   // val: {at,by} | {na,at,by} | null(되돌리기)
  if (saving) return toast('앞의 저장이 끝나면 다시 눌러 주세요');
  if (!S.marksOk) return toast('일정 관리 로그인이 필요해요');
  saving = true; toast('저장하는 중…', 30000);
  try {
    for (let i = 0; i < list.length; i += 50) {
      const ch = {}; list.slice(i, i + 50).forEach(x => { const k = mkey(x, step); ch[k] = { v: val, n: (S.marks[k] || {}).n || 0 }; });
      const r = await mirae('apiPlanSave', JSON.stringify(ch), false);
      Object.keys(r.done || {}).forEach(k => { S.marks[k] = { v: ch[k].v, n: r.done[k] }; });
      const cl = Object.keys(r.clash || {});
      if (cl.length) { cl.forEach(k => { S.marks[k] = r.clash[k]; }); throw new Error('다른 분이 먼저 바꾼 것이 있어 그 내용으로 다시 보여 드려요. 확인하고 다시 눌러 주세요.'); }
    }
    toast(val ? '표시했어요' : '되돌렸어요');
  } catch (e) { toast('저장하지 못했어요. ' + (e.message === 'login' ? '일정 관리에 다시 로그인해 주세요.' : e.message), 7000); }
  saving = false; render();
}
const stamp = extra => Object.assign({ at: today(), by: (S.me && S.me.name) || '' }, extra);
async function pumui(list, done) {
  const ids = list.filter(x => x.r).map(x => x.r.id); if (!ids.length) return toast('초빙이 있는 강사만 표시할 수 있어요');
  if (saving) return toast('앞의 저장이 끝나면 다시 눌러 주세요');
  saving = true; toast('저장하는 중…', 30000);
  try { await call('adm_setPumui', S.tok, ids, done ? { done: true, date: today() } : { done: false }); ids.forEach(id => { if (S.det[id]) S.det[id].pumui = done ? { done: true, date: today() } : {}; }); toast(done ? ids.length + '건 품의 올림으로 표시했어요' : '품의 표시를 풀었어요'); }
  catch (e) { if (!lost(e)) toast('저장하지 못했어요. ' + e.message, 7000); }
  saving = false; render();
}

// ── 기존 포털을 창으로 ──
function portal(opt) {   // opt: {room} | {tool, ids} | {}
  closePortal();
  const w = document.createElement('div'); w.id = 'over';
  w.innerHTML = '<div class="win"><div class="wh"><button class="btn sm" data-over="close">‹ 목록</button><b>' + esc(opt.title || '초빙') + '</b><span class="grow"></span></div><div class="wait">여는 중…</div><iframe title="초빙"></iframe></div>';
  const fr = w.querySelector('iframe');
  w.addEventListener('click', e => { if (e.target === w || e.target.dataset.over === 'close') closePortal(true); });
  document.body.appendChild(w);
  fr.addEventListener('load', () => {
    const win = fr.contentWindow; let n = 0;
    const t = setInterval(() => {
      let ready = false;
      try { win.document; ready = opt.room || win.eval('typeof Adm!=="undefined"&&!!Adm.got&&!!document.querySelector("#newBox")'); } catch (e) { }
      if (!ready && ++n < 150) return;
      clearInterval(t); w.querySelector('.wait').remove();
      try { skin(win); } catch (e) { }
      try {
        win.addEventListener('keydown', e => { if (e.key === 'Escape' && !win.document.querySelector('.modal') && !e.target.closest('input,textarea,select') && win.eval('!Object.keys(Adm.ed||{}).length')) closePortal(true); });
        if (ready && opt.tool) {
          win.eval('Adm.picked=new Set(' + JSON.stringify(opt.ids || []) + ');A.' + opt.tool + '();');
          if (opt.fill) prefill(win, opt.fill);
          if (BOXTOOL.test(opt.tool)) boxOnly(win, opt);
        }
      } catch (e) { toast('창에서 단추를 한 번 더 눌러 주세요'); }
    }, 200);
  });
  fr.src = '../instructor/?admin=1#t=' + S.tok + (opt.room ? '&room=' + encodeURIComponent(opt.room) : '');
}
// 안에 띄운 화면을 이 화면과 같은 모양으로(머리 띠는 감추고 색을 맞춤)
// (1.2 사용자 "흰 줄 아래 진한 파랑 줄이 또 들어가니 이상해") 남색은 맨 위 머리 하나만. 초빙 화면은 안쪽 제목 줄을 밝게 바꾸고 [‹ 목록]을 거기에 붙여, 위에 덧대던 줄은 감춘다
function skin(win) {
  const d = win.document, css = d.createElement('style'), w = $('#over');
  d.documentElement.removeAttribute('data-hd');   // 남색 머리 모양(common/head.css)은 이 안에서는 쓰지 않는다
  css.textContent = '#ybrand,#ypill{display:none!important}:root{--ybh:0px!important}@media (prefers-color-scheme:light){:root{--pri:#14213d;--bg:#fff}}' +
    '.a-head{border-bottom:1px solid var(--line)!important;padding-top:9px!important;padding-bottom:9px!important}' +
    '.dhead .tt{display:flex;align-items:baseline;gap:10px;min-width:0}.dhead .l{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '@media(max-width:700px){.dhead .tt{display:block}}' +
    '.dhead [data-act=back]{width:auto!important;padding:0 11px!important;font-size:0!important;white-space:nowrap;align-self:center}.dhead [data-act=back]::before{content:"‹ 목록";font-size:13.5px}';
  d.head.appendChild(css);
  win.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-act=back]')) { e.preventDefault(); e.stopPropagation(); closePortal(true); } }, true);
  const solo = () => { if (w) w.classList.toggle('solo', !!d.querySelector('.a-head .dhead [data-act=back]')); };
  new win.MutationObserver(solo).observe(d.body, { childList: true, subtree: true }); solo();
}
// 새 초빙 서식에 일정의 내용을 미리 적어 둔다(저장 전에는 아무것도 만들지 않음)
function prefill(win, f) {
  win.__fill = JSON.stringify(f);
  win.eval('(function(){var f=JSON.parse(window.__fill),tr=f.trainingName;lstore.del(IV_DR);admShow(ivBlank({trainingName:tr,expected:usualN(tr),courseName:f.courseName,place:f.place}));edSet("trainingName",tr);edSet("courseName",f.courseName);edSet("place",f.place);edSet("sessions",f.sessions);if(f.lecName){edSet("lecName",f.lecName);Adm.lk=lkOf("",f.lecName)}ivSheet();admRenderLive(true)})()');
}
// 창 안에서는 그 도구 하나만 보이게(아래 예전 목록·머리는 감춤). 도구의 [닫기]를 누르면 창도 닫힘
const BOXTOOL = /^(zipOpen|periodOpen|stdOpen)$/;
function boxOnly(win, opt) {
  const d = win.document, box = d.querySelector('#newBox'); if (!box) return;
  const css = d.createElement('style'); css.textContent = '#ybrand,#app>.a-head,#app>.ltools,#app>.msbar,#app>.rl,#app>.pager,#dock,#ypill{display:none!important}'; d.head.appendChild(css);
  if (opt.tool === 'periodOpen' && opt.ids && opt.ids.length) {
    const days = win.eval('Adm.list.filter(r=>Adm.picked.has(r.id)).flatMap(r=>(r.sessions||[]).map(x=>x.date)).filter(Boolean).sort()');
    if (days.length) { d.querySelector('#zp_a').value = days[0]; d.querySelector('#zp_b').value = days[days.length - 1]; }
    const row = d.createElement('div'); row.style.cssText = 'margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap';
    const btn = d.createElement('button'); btn.className = 'pri'; btn.id = 'dkPick'; btn.textContent = '고른 ' + opt.ids.length + '명만 품의 엑셀 받기';
    const tip = d.createElement('span'); tip.className = 'sub'; tip.textContent = '위 [품의 엑셀 받기]는 기간 안 모든 강사분이에요.';
    btn.addEventListener('click', () => win.eval('feeXlsx(Adm.list.filter(r=>Adm.picked.has(r.id)))'));
    row.append(btn, tip); box.querySelector('.card').appendChild(row);
  }
  new win.MutationObserver(() => { if (!box.firstElementChild) setTimeout(() => closePortal(true), 0); }).observe(box, { childList: true });
}
function closePortal(refresh) {
  const w = $('#over'); if (!w) return;
  if (refresh) { try { const win = w.querySelector('iframe').contentWindow; if (win.eval('Object.keys(Adm.ed||{}).length') && !confirm('저장 안 한 내용이 있어요. 그냥 닫을까요?')) return; } catch (e) { } }
  w.remove(); if (refresh) load(true);
}

// ── 폰 ──
function renderM() {
  const app = $('#app');
  if (!$('#mlist')) {
    app.className = 'ph';
    app.innerHTML = '<header><h1>강사 업무</h1><span id="sub"></span><span class="grow"></span><button class="btn ghost sm" data-act="reload">새로 받기</button></header><div id="tabs"></div><input id="q" type="search" placeholder="강사·강좌 찾기" autocomplete="off"><div id="notes"></div><div id="mlist"></div><footer>Prompted by kidsreturn_79</footer><div id="sheet" hidden></div>';
    $('#q').addEventListener('input', e => { S.q = e.target.value; renderM(); });
  }
  if (S.scope !== 'miss' && S.scope !== 'week' && S.scope !== 'ahead') S.scope = 'miss';
  S.view = 'miss';
  const all = (S.cache = rows()), list = shown(all);
  $('#sub').textContent = mdw(today()) + (busyNow() ? ' · 확인 중…' : '');
  const cnt = s => { const k = S.scope; S.scope = s; const n = shown(all).length; S.scope = k; return n; };
  $('#tabs').innerHTML = [['miss', '할 일'], ['week', '이번 주'], ['ahead', '앞으로']].map(([k, t]) => '<button data-scope="' + k + '" class="' + (S.scope === k ? 'on' : '') + '">' + t + (S.q ? '' : ' <b>' + cnt(k) + '</b>') + '</button>').join('');
  $('#notes').innerHTML = notes();
  $('#mlist').innerHTML = S.loading ? '<p class="empty">불러오는 중…</p>' : !list.length ? '<p class="empty">' + (S.q ? '찾는 강사·강좌가 없어요.' : S.err ? '불러오지 못했어요.' : S.scope === 'miss' ? (busyNow() ? '확인하는 중…' : '지금 할 일이 없어요.') : '해당하는 강의가 없어요.') + '</p>' :
    mList(list);
  drawSheet();
}
const mRow = x => '<div class="mr" data-key="' + esc(x.key) + '" role="button" tabindex="0"><span class="dd' + (x.miss.length && x.first && diff(x.first) <= 7 ? ' red' : '') + '">' + (dd(x.first) || '미정') + '<small>' + md(x.first) + '</small></span><span class="tx">' + (x.unread ? '<i class="new">' + x.unread + '</i>' : '') + '<b>' + esc(x.name) + '</b> <small>' + esc(x.course) + '</small><em class="' + (x.miss.length ? '' : x.ask.length ? 'askonly' : 'fine') + '">' + esc(x.miss.length || x.ask.length ? missText(x) : '할 일 없음') + '</em></span></div>';
// (1.2) 같은 강좌·같은 날·같은 할 일인 분들은 한 줄로 묶고, 펼치면 한 분씩과 [모두 했어요]
const GBULK = { pum: '품의 올렸어요', rep: '취합 보고했어요', memo: '메모보고 돌렸어요', pay: '지급 요청했어요', svy: '설문 보고했어요' };
function mList(list) {
  const sorted = list.slice().sort((a, b) => GORDER(group(a)) - GORDER(group(b)));
  S.groups = {};
  const hint = S.scope === 'miss' ? '<p class="mhint">줄을 누르면 한 일을 표시할 수 있어요.</p>' : '';
  if (S.scope !== 'miss' || S.q) return hint + sorted.map(mRow).join('');
  const by = new Map();
  sorted.forEach(x => { const k = [x.course, x.first, x.miss, x.ask, x.gone ? x.key : ''].join('|'); (by.get(k) || by.set(k, []).get(k)).push(x); });
  return hint + [...by].map(([k, g]) => {
    if (g.length < 2) return mRow(g[0]);
    S.groups[k] = g.map(x => x.key);
    const x = g[0], open = S.openG === k, login = miraeSess() && S.marksOk;
    const btns = x.miss.concat(x.ask).filter(st => GBULK[st] && (st === 'pum' ? g.every(y => y.r) : login)).map(st => '<button class="btn sm" data-gbulk="' + st + '" data-g="' + esc(k) + '">' + g.length + '명 모두 ' + GBULK[st] + '</button>').join('');
    return '<div class="mr mg' + (open ? ' open' : '') + '" data-g="' + esc(k) + '" role="button" tabindex="0" aria-expanded="' + open + '"><span class="dd' + (x.miss.length && x.first && diff(x.first) <= 7 ? ' red' : '') + '">' + (dd(x.first) || '미정') + '<small>' + md(x.first) + '</small></span><span class="tx"><b>' + esc(x.course) + '</b> <small>' + g.length + '명 ' + (open ? '▴' : '▾') + '</small><span class="nm">' + esc(g.map(y => y.name).join(', ')) + '</span><em class="' + (x.miss.length ? '' : 'askonly') + '">' + esc(missText(x)) + '</em></span></div>' +
      (open ? '<div class="mkids">' + (btns ? '<div class="gb">' + btns + '</div>' : '') + g.map(mRow).join('') + '</div>' : '');
  }).join('');
}
function drawSheet() {
  const el = $('#sheet'); if (!el) return;
  const x = S.sel && find(S.sel); el.hidden = !x; document.body.classList.toggle('lock', !!x); if (!x) return;
  const top = el.scrollTop, no = String(x.phone).replace(/\D/g, '');
  el.innerHTML = '<div class="sh"><button class="back" data-do="close">‹ 목록</button></div><div class="in">' + head(x) + (no ? '<div class="acts"><a class="btn pri" href="tel:' + no + '">전화</a><a class="btn" href="sms:' + no + '">문자</a></div>' : '') +
    '<ul class="steps">' + stepRows(x) + '</ul>' + '<button class="btn wide" data-do="room">' + (x.r && live(x.r) ? '초빙 화면 열기(안내 보내기)' : '초빙 만들기') + '</button>' + '</div>';
  el.scrollTop = top;
}
function openSel(k) {
  S.sel = k;
  if (isPhone()) { history.pushState({ sheet: 1 }, ''); drawSheet(); } else { $$('.tr.row,.iv.row').forEach(e => e.classList.toggle('sel', e.dataset.key === k)); drawPanel(); const el = $$('.tr.row,.iv.row').find(e => e.dataset.key === k); if (el) el.scrollIntoView({ block: 'nearest' }); }
}
function closeSel() { if (!S.sel) return; if (isPhone() && history.state && history.state.sheet) return history.back(); S.sel = null; render(); }
addEventListener('popstate', () => { if ($('#over')) return closePortal(true); if (S.sel) { S.sel = null; render(); } });

// ── 누르기 ──
function doStep(x, act, step) {
  if (act === 'room') return goInvite(x);
  if (act === 'zip') return portal({ tool: 'zipOpen', ids: [x.r.id], title: '강사카드 취합보고' });
  if (act === 'xlsx') return portal({ tool: 'periodOpen', ids: [x.r.id], title: '강사료 품의' });
  if (act === 'memoText') return openText('메모보고 글', memoText([x]));
  if (act === 'payText') return openText('지급 요청 글', payText([x]));
  if (act === 'svyText') return openSvy([x]);
  if (act === 'pum') return pumui([x], true);
  if (act === 'unpum') return pumui([x], false);
  if (act === 'mark') return mark([x], step, stamp());
  if (act === 'na') return mark([x], step, stamp({ na: true }));
  if (act === 'unmark') return mark([x], step, null);
  if (act === 'tel') return copy(phoneFmt(x.phone), '전화번호를 복사했어요');
}
function doBulk(a, only) {
  const sel = (S.cache || []).filter(x => only ? only.includes(x.key) : S.picked.has(x.key)), ids = sel.filter(x => x.r).map(x => x.r.id);
  if (a === 'clear') { S.picked.clear(); return drawList(); }
  if (a === 'xlsx') return portal({ tool: 'periodOpen', ids, title: '강사료 품의 · 고른 ' + ids.length + '명' });
  if (a === 'zip') return portal({ tool: 'zipOpen', ids, title: '강사카드 취합보고 · 고른 ' + ids.length + '명' });
  if (a === 'pum') return pumui(sel, true);
  if (a === 'memoText') return openText('메모보고 글', memoText(sel));
  if (a === 'svyText') return openSvy(sel);
  if (a === 'payText') return openText('지급 요청 글', payText(sel));
  // 아직 때가 아닌 줄(강의 전의 지급·설문, 카드 없는 취합)은 빼고 표시한다
  const ok = sel.filter(x => x.st[a].s === 'miss' || x.st[a].s === 'ask' || (x.st[a].s === 'wait' && (a === 'pay' || a === 'svy' ? x.last < today() : a === 'memo' ? !!x.msAt : x.st.card.s === 'ok')));
  if (!ok.length) return toast('고른 줄에는 지금 표시할 ' + SNAME[a] + '가 없어요', 5000);
  if (ok.length < sel.length) toast((sel.length - ok.length) + '명은 아직 때가 아니라 빼고 ' + ok.length + '명만 표시해요', 5000);
  mark(ok, a, stamp());
}
document.addEventListener('click', e => {
  const t = e.target; if (t.closest('.modal,#over')) return;
  // 작업 영역이 열린 채 왼쪽 메뉴를 누르면 먼저 닫는다(저장 안 한 것이 있으면 물어봄)
  if ($('#over') && t.closest('[data-view],[data-tool],[data-act]')) { closePortal(true); if ($('#over')) return; }
  const a = t.closest('[data-act]'), v = t.closest('[data-view]'), sc = t.closest('[data-scope]'), tool = t.closest('[data-tool]'), dob = t.closest('[data-do]'), bk = t.closest('[data-bulk]');
  if (a) {
    const k = a.dataset.act;
    if (k === 'retry') { S.login = false; $('#app').innerHTML = ''; return boot(); }
    if (k === 'reload') { SCH_FR && SCH_FR.then(() => { const f = $('iframe.hid'); if (f) f.remove(); }).catch(() => { }); SCH_FR = null; S.me = null; S.lec = null; S.schErr = ''; S.marksOk = false; S.markErr = ''; return load(); }
    if (k === 'newInv') return newInvite();
    if (k === 'svy') return openSvy([]);
    if (k === 'whole') return portal({ title: '초빙 포털 전체(알림함·설정·삭제·불가·취소)' });
    if (k === 'old') { a.href = '../instructor/?admin=1' + (S.tok ? '#t=' + S.tok : ''); return; }
  }
  const go = t.closest('[data-go]'), st = t.closest('[data-stage]');
  if (go) { const x = find(go.dataset.go); return x && goInvite(x); }
  if (st) { S.stage = st.dataset.stage; return drawList(); }
  if (v) { S.view = v.dataset.view; S.scope = 'miss'; return render(); }
  if (sc) { S.scope = sc.dataset.scope; return render(); }
  if (tool) { const n = tool.dataset.tool, ids = (S.cache || []).filter(x => x.r && S.picked.has(x.key)).map(x => x.r.id); return portal({ tool: n, ids, title: tool.textContent }); }
  if (bk) return doBulk(bk.dataset.bulk);
  if (dob) { if (dob.dataset.do === 'close') return closeSel(); const x = find(S.sel); return x && !dob.disabled && doStep(x, dob.dataset.do, dob.dataset.step); }
  if (t.id === 'all') { shown(S.cache).forEach(x => t.checked ? S.picked.add(x.key) : S.picked.delete(x.key)); return drawList(); }
  if (t.classList.contains('pick')) { t.checked ? S.picked.add(t.dataset.key) : S.picked.delete(t.dataset.key); return drawBulk(); }
  const gb = t.closest('[data-gbulk]'), mg = t.closest('.mr.mg');
  if (gb) { const keys = (S.groups || {})[gb.dataset.g]; if (keys && confirm(keys.length + '명을 모두 ‘' + GBULK[gb.dataset.gbulk] + '’로 표시할까요?')) doBulk(gb.dataset.gbulk, keys); return; }
  if (mg) { S.openG = S.openG === mg.dataset.g ? '' : mg.dataset.g; return render(); }
  const row = t.closest('.tr.row,.iv.row,.mr'); if (row && !t.closest('input')) openSel(row.dataset.key);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { const m = $$('.modal').pop(); if (m) return m.remove(); if ($('#over')) return closePortal(true); if (S.sel) return closeSel(); if (S.picked.size) { S.picked.clear(); drawList(); } return; }
  if ($('#over') || $('.modal') || S.login) return;
  if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('mg')) return e.target.click();
  if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('mr')) return openSel(e.target.dataset.key);
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !isPhone() && !/TEXTAREA|SELECT/.test(e.target.tagName)) {
    const els = $$('.tr.row,.iv.row'); if (!els.length) return; e.preventDefault();
    let i = els.findIndex(x => x.dataset.key === S.sel); i = i < 0 ? 0 : Math.max(0, Math.min(els.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
    openSel(els[i].dataset.key);
  }
});
let wasPhone = isPhone();
addEventListener('resize', () => { if (isPhone() !== wasPhone && !S.login) { wasPhone = isPhone(); $('#app').innerHTML = ''; render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !S.login && S.tok && !$('#over') && !saving && Date.now() - S.at > 3e5) load(true); });
boot();

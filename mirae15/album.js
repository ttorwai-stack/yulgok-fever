/* (12.29) 앨범: 앨범마다 여러 사람이 올린 사진을 한데 모아 봄. 원본은 구글 드라이브 「연수생 자료·과제」/<기수>/앨범/<앨범 이름>.
   올리기 = 서버가 만들어 준 '올릴 주소'로 브라우저가 구글에 바로 보냄(서버를 오래 안 붙잡아 출석과 안 부딪힘).
   보기·내려받기 = 서버가 로그인한 사람에게만 내려 주는 몇 시간짜리 그림 주소로 바로 받음. 오래된 주소는 목록을 다시 받아 바꿈.
   연수생 화면 [앨범]과 담당자 PC 화면 [앨범] 탭이 같은 코드를 씀. 서버 함수 apiAlb…, 메뉴 보이기 = HOME.alb(1 열림, 2 담당자에게만, 0 안 보임) */
(() => {
  'use strict';
  const LH = 'https://lh3.googleusercontent.com/', LINK_MS = 50 * 6e4, BATCH = 12, MAXB = 50 * 1048576;
  const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', heif: 'image/heif' };
  const UA = navigator.userAgent, IOS = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  const PAR = /Mobi|Android/.test(UA) || IOS ? 2 : 3;
  const wait = ms => new Promise(r => setTimeout(r, ms)), two = n => String(n).padStart(2, '0');
  const stamp = d => d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + two(d.getHours()) + two(d.getMinutes()) + two(d.getSeconds());
  const dayTxt = t => (t.slice(0, 4) === String(new Date().getFullYear()) ? '' : t.slice(0, 4) + '. ') + fmtD(t.slice(0, 4) + '-' + t.slice(4, 6) + '-' + t.slice(6, 8));
  const spanTxt = (a, b) => !a ? '' : a === b ? dayTxt(a) : dayTxt(a) + ' ~ ' + (a.slice(0, 4) === b.slice(0, 4) ? fmtD(b.slice(0, 4) + '-' + b.slice(4, 6) + '-' + b.slice(6, 8)) : dayTxt(b));
  const spanShort = (a, b) => a === b ? dayTxt(a) : (dayTxt(a) + ' ~ ' + (a.slice(0, 4) === b.slice(0, 4) ? '' : b.slice(0, 4) + '. ') + fmtD(b.slice(0, 4) + '-' + b.slice(4, 6) + '-' + b.slice(6, 8))).replace(/\([^)]*\)/g, '');
  const mb = n => n >= 1048576 * 10 ? Math.round(n / 1048576) + 'MB' : (n / 1048576).toFixed(1) + 'MB';
  const src = (x, sfx) => (/^https?:/.test(x.l) ? x.l : LH + x.l) + sfx;
  const cut = u => { u = String(u || '').replace(/=[^=/]*$/, ''); return u.startsWith(LH) ? u.slice(LH.length) : u; };
  const adm = () => $('#stu').hidden && !$('#adm').hidden;
  const box = () => adm() ? $('#aBody') : $('#pg');
  const on = () => adm() ? ADM_TAB === 'album' : !$('#stu').hidden && TAB === 'album';
  const pick = () => ADM_GEN || '';
  const bySort = (a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.id < b.id ? -1 : 1;

  let L = null, LAT = 0, LY = 0;                 // 앨범 목록, 받은 때, 목록에서 보던 자리
  let A = null, SEL = null, LAST = '';           // 열어 둔 앨범, 고른 사진(고르는 중일 때만), 마지막으로 고른 사진
  let V = null, DLG = null, ROOT = null;         // 크게 보기, 작은 창, 화면 뿌리
  const MEM = {}, GONE = new Set(), TI = new Map(), BAD = new Map();

  /* ---------- 서버 ---------- */
  /** 뒤에서 조용히(bg) 부르는 일은 화면을 잠그지 않음. 접속이 몰려 거절되면 잠시 뒤 다시 */
  async function call(fn, args, bg) {
    if (!bg) return api(fn, ...args);
    for (let n = 0; ; n++) {
      let o;
      try {
        const r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ sess: SESS, fn, args }, PVGEN ? { pv: PVGEN } : {})), ybg: true });
        try { o = JSON.parse(await r.text()); } catch (e) { o = { pre: 1 }; }
      } catch (e) { o = { pre: 1, net: 1 }; }
      if (o.ok) return o.data;
      if (o.relogin) { LS.del('stu_sess'); SESS = null; login(o.err); throw new Error(o.err); }
      if ((o.pre || BUSY_RE.test(o.err || '')) && n < 4) { await wait([1500, 3000, 5000, 9000][n] + Math.random() * 1500); continue; }
      const e = new Error(o.err || (o.net ? '인터넷 연결을 확인해 주세요.' : '지금 접속이 몰리고 있어요. 잠시 뒤에 다시 해 주세요.')); e.srv = !!o.err; throw e;
    }
  }
  const key = k => 'alb_' + k + ':' + (ME && ME.email || '') + ':' + pick();
  const load = k => { try { return JSON.parse(LS.get(k) || 'null'); } catch (e) { return null; } };
  function saveA(a) {
    const k = key('a:' + a.id); let u = load('alb_lru') || []; u = [k].concat(u.filter(x => x !== k)); u.splice(8).forEach(x => LS.del(x));
    LS.set(k, JSON.stringify({ id: a.id, n: a.n, by: a.by, own: a.own, adm: a.adm, ro: a.ro, who: a.who, f: a.f.map(x => [x.id, x.l, x.lt, x.w, x.h, x.t, x.z, x.n, x.me ? 1 : 0]) })); LS.set('alb_lru', JSON.stringify(u));
  }
  function readA(id) { const a = load(key('a:' + id)); if (a && a.f) a.f = a.f.map(x => ({ id: x[0], l: x[1], lt: x[2], w: x[3], h: x[4], t: x[5], z: x[6], n: x[7], me: !!x[8] })); return a && a.f ? a : null; }
  /** 서버 답 → 화면용. 아직 쓸 만한 그림 주소는 그대로 둬서 이미 받은 사진을 다시 받지 않음 */
  function take(r) {
    const old = {}, now = Date.now(), ids = new Set(); (MEM[r.id] && MEM[r.id].f || []).forEach(x => { old[x.id] = x; });
    const f = r.f.filter(x => !GONE.has(x[0])).map(x => {
      const o = old[x[0]], keep = o && o.l && now - o.lt < LINK_MS && !BAD.has(x[0]); ids.add(x[0]);
      return { id: x[0], l: keep ? o.l : x[1], lt: keep ? o.lt : r.lt, w: x[2], h: x[3], t: x[4], z: x[5], n: r.p[x[6]][0], me: r.p[x[6]][1] };
    });
    Object.values(old).forEach(x => { if (x.loc && now - x.loc < 9e4 && !ids.has(x.id)) f.push(x); }); // 방금 올려 서버 목록에 아직 안 잡힌 것
    return { id: r.id, n: r.n, by: r.by, own: r.own, adm: r.adm, ro: r.ro, who: r.who, f: f.sort(bySort), at: now };
  }
  async function refresh(id, fresh, loud) {
    const a = take(await call('apiAlb', [pick(), id, !!fresh], !loud)); MEM[id] = a; saveA(a);
    if (A && A.id === id && on()) { const y = A.f; A = a; if (!y) draw(); else { head(); layout(); } if (V) vFit(); }
    return a;
  }

  /* ---------- 앨범 목록 ---------- */
  async function list(fresh) {
    if (!ROOT || A) LY = LY || 0; A = null; SEL = null; const k = key('l');
    if (!L || L.k !== k) { L = load(k); if (L) L.k = k; LAT = 0; }
    drawList(); if (LY) { scrollTo(0, LY); LY = 0; }
    if (!fresh && Date.now() - LAT < 15000) return;
    try {
      const r = await call('apiAlbs', [pick(), !!fresh], !!L); if (key('l') !== k) return;
      r.k = k; L = r; LAT = Date.now(); LS.set(k, JSON.stringify(r)); if (on() && !A) drawList();
    } catch (e) { if (!on() || A) return; if (L) toast(e.message, 3500); else drawList(e.message); }
  }
  const pvBar = () => { const b = prevBar(); return ME.admin && !ME.st ? b.replace('내기·바꾸기는 안 돼요', "올린 사진에는 '담당자'로 표시돼요") : b; };
  function page(html, cls) { const B = box(); B.innerHTML = (adm() ? '' : pvBar()) + `<div class="alb ${cls || ''}">${html}</div>` + (adm() ? '' : `<p class="stamp">${STAMP}</p>`); ROOT = B.querySelector('.alb'); return ROOT; }
  function drawList(err) {
    if (!adm()) tbUser();
    const d = L, ro = d && d.ro, H = adm() ? '' : '<h1>📷 앨범</h1>';
    const pub = d && d.adm ? (d.open ? `<p class="small muted al-pub">${esc(d.gen)} 연수생에게 보이는 중이에요. <button class="al-lk" data-m="pub0">숨기기</button></p>`
      : `<div class="card al-pub"><span><b>${esc(d.gen)} 연수생에게는 아직 안 보여요.</b> 사진을 올려 보고 괜찮으면 열어 주세요.</span><button class="b3" data-m="pub1">연수생에게 보이기</button></div>`) : ro && !d.open ? '<p class="small muted al-pub">연수생에게는 아직 안 보여요.</p>' : '';
    const R = page(`<div class="al-hd al-top"><div>${H}<p class="muted">앨범을 만들고 각자 찍은 사진을 올리면 한 앨범에 모여요.</p></div>
      <div class="al-bt">${d && d.dir ? `<a class="small" href="https://drive.google.com/drive/folders/${esc(d.dir)}" target="_blank" rel="noopener">드라이브에서 보기</a>` : ''}${ro ? '' : '<button class="b3" data-m="new">앨범 만들기</button>'}</div></div>${pub}
      ${err ? `<p class="empty">${esc(err)}</p><p><button class="b2" data-re>다시 불러오기</button></p>` : !d ? '<p class="empty">불러오는 중…</p>' : !d.list.length ? `<p class="empty">아직 앨범이 없어요.${ro ? '' : ' 첫 앨범을 만들어 보세요.'}</p>` : `<div class="al-grid">${d.list.map(card).join('')}</div>`}`);
    R.onclick = e => {
      const c = e.target.closest('[data-al]'); if (c) { LY = scrollY; open(c.dataset.al); return; }
      const m = e.target.closest('[data-m]'); if (!m) return;
      if (m.dataset.m === 'new') make(); else if (m.dataset.m === 'pub1') publish(true); else if (m.dataset.m === 'pub0') publish(false);
    };
    R.addEventListener('error', e => { if (e.target.tagName === 'IMG') { e.target.style.visibility = 'hidden'; if (Date.now() - LAT > 6e4) { LAT = Date.now(); list(true); } } }, true);
    R.onkeydown = e => gridKey(e, '.al-card');
  }
  const card = a => `<button class="al-card" data-al="${esc(a.id)}"><span class="cv">${a.s.v ? `<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false" src="${esc(src({ l: a.s.v[0] }, '=w560-h420-c-rw'))}">` : '<i>📷</i>'}</span><b>${esc(a.n)}</b><small>${a.s.c ? esc(spanShort(a.s.a, a.s.b)) + ' · ' + a.s.c + '장' : '아직 사진이 없어요'}</small></button>`;
  async function publish(to) {
    if (!confirm(to ? `${L.gen} 연수생 모두에게 앨범 메뉴가 보입니다. 열까요?` : `${L.gen} 연수생 화면에서 앨범 메뉴를 숨길까요? 사진은 그대로 남아 있어요.`)) return;
    try { await api('apiAlbPub', L.gen, to); L.open = to; LS.set(L.k, JSON.stringify(Object.assign({}, L))); if (HOME && HOME.gen === L.gen) HOME.alb = to ? 1 : 2; navShow(); if (on() && !A) drawList(); toast(to ? '이제 연수생에게 앨범 메뉴가 보여요' : '연수생 화면에서 숨겼어요', 3000); } catch (e) { toast(e.message, 4000); }
  }

  /* ---------- 작은 창(이름 적기·안내) ---------- */
  function dlg(html, cls) {
    shut(); const d = document.createElement('dialog'); d.className = 'al-dlg ' + (cls || ''); d.innerHTML = `<div class="in0">${html}</div>`; document.body.append(d); DLG = d; YNav.go('ad');
    d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) shut(); }; d.oncancel = e => { e.preventDefault(); shut(); };
    d.showModal ? d.showModal() : d.setAttribute('open', ''); return d;
  }
  function shut(quiet) { const d = DLG; if (!d) return; DLG = null; try { d.close(); } catch (e) { } d.remove(); if (d.end) d.end(); if (!quiet) YNav.done('ad'); }
  /** 앨범 이름 한 칸 창. go(이름)이 실패하면 창 안에 까닭을 보임 */
  function askName(title, val, okTxt, go) {
    const d = dlg(`<form><h3>${esc(title)}</h3><input class="in" maxlength="40" value="${esc(val)}" placeholder="예: 입교식, 현장 탐방" aria-label="앨범 이름" autocomplete="off"><p class="small c-no" hidden></p><div class="al-dr"><button type="button" class="b3 gh" data-x>취소</button><button class="b3">${okTxt}</button></div></form>`);
    const i = d.querySelector('input'), er = d.querySelector('.c-no'), say = t => { er.textContent = t; er.hidden = !t; }; i.focus(); i.select(); i.oninput = () => say('');
    d.querySelector('form').onsubmit = async e => { e.preventDefault(); const n = i.value.trim(); if (!n) { say('앨범 이름을 적어 주세요.'); i.focus(); return; } const b = d.querySelector('.al-dr .b3:not(.gh)'); b.disabled = true; try { await go(n); if (DLG === d) shut(); } catch (x) { say(x.message); b.disabled = false; i.focus(); } };
  }
  function make(files) {
    askName(files ? `사진 ${files.length}장을 올릴 새 앨범` : '앨범 만들기', '', files ? '만들고 올리기' : '만들기', async n => {
      const r = await api('apiAlbSave', pick(), { n }); LAT = 0; shut();
      MEM[r.id] = { id: r.id, n: r.n, own: true, adm: !!(ME.admin), ro: false, who: L && L.who, f: [], at: 0 }; open(r.id); if (files) add(files, { id: r.id, n: r.n, g: pick() });
    });
  }

  /* ---------- 앨범 한 권 ---------- */
  async function open(id, hist) {
    const a = L && L.list && L.list.find(x => x.id === id); SEL = null; TI.clear(); BAD.clear();
    if (!MEM[id]) { const c = readA(id); if (c) MEM[id] = c; }
    A = MEM[id] || { id, n: a ? a.n : '', f: null }; if (hist !== false) YNav.go('al:' + id); draw(); scrollTo(0, 0);
    if (A.at && Date.now() - A.at < 10000) return;
    try { await refresh(id, false, !A.f); } catch (e) { if (!A || A.id !== id || !on()) return; if (/찾을 수 없어요/.test(e.message)) { toast(e.message, 3500); delete MEM[id]; LS.del(key('a:' + id)); back(true); } else if (A.f) toast(e.message, 3500); else { const G = ROOT.querySelector('.al-ph'); if (G) G.innerHTML = `<p class="empty">${esc(e.message)}</p>`; } }
  }
  function back(fresh) { if (YNav.top().startsWith('al:')) YNav.done(YNav.top()); list(fresh); }
  const canDel = x => A.adm || x.me;
  function draw() {
    if (!adm()) tbUser();
    const R = page(`<a class="gback" href="#" data-m="back">‹ 앨범</a><div class="al-hd al-one"><div><h1></h1><p class="muted al-meta"></p></div><div class="al-bt"></div></div><div class="al-ph"></div><button class="al-fab" data-m="up" hidden>＋ 사진 올리기</button>
      <div class="al-sel" hidden><b></b><button class="al-lk" data-m="all">모두</button><span></span><button class="b3 gh no" data-m="del">지우기</button><button class="b3" data-m="get">내려받기</button><button class="al-x" data-m="end" aria-label="고르기 끝내기">✕</button></div>`, 'one');
    R.dataset.noswipe = '1'; head(); layout();
    R.onclick = e => {
      if (R.lp) { R.lp = 0; e.preventDefault(); return; }
      const m = e.target.closest('[data-m]');
      if (m) { e.preventDefault(); const k = m.dataset.m; if (k === 'back') back(); else if (k === 'up') choose(); else if (k === 'sel') pickOn(); else if (k === 'end') pickOff(); else if (k === 'all') all(); else if (k === 'day') day(m.dataset.d); else if (k === 'get') save(chosen()); else if (k === 'del') del(chosen()); else if (k === 'ren') rename(); else if (k === 'rm') remove(); return; }
      const p = e.target.closest('.ph'); if (!p) return; const id = p.dataset.p;
      if (SEL || e.target.closest('.ck')) tog(id, e.shiftKey); else view(id);
    };
    R.onkeydown = e => gridKey(e, '.ph');
    R.addEventListener('error', e => { const p = e.target.closest && e.target.tagName === 'IMG' && e.target.closest('.ph'); if (p) heal(p.dataset.p); }, true);
    /* 폰: 사진을 길게 누르면 고르기 시작 */
    let lt = 0, x0 = 0, y0 = 0; const stop = () => { clearTimeout(lt); lt = 0; };
    R.addEventListener('pointerdown', e => { stop(); R.lp = 0; const p = e.pointerType !== 'mouse' && !SEL && e.target.closest('.ph'); if (!p) return; x0 = e.clientX; y0 = e.clientY; lt = setTimeout(() => { R.lp = 1; setTimeout(() => { R.lp = 0; }, 900); pickOn(p.dataset.p); if (navigator.vibrate) navigator.vibrate(15); }, 450); });
    R.addEventListener('pointermove', e => { if (lt && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); }); ['pointerup', 'pointercancel'].forEach(t => R.addEventListener(t, stop));
    R.addEventListener('contextmenu', e => { if (R.lp || (SEL && e.target.closest('.ph') && matchMedia('(hover:none)').matches)) e.preventDefault(); });
  }
  /** 제목 줄: 이름, 기간·사람·장수, 단추 */
  function head() {
    const h = ROOT.querySelector('.al-one'); if (!h || !A) return; const f = A.f, ro = A.ro, n = f ? f.length : 0;
    h.querySelector('h1').textContent = A.n || '앨범'; const who = f ? new Set(f.map(x => x.n + (x.me ? '|' : ''))).size : 0;
    h.querySelector('.al-meta').textContent = !f ? '불러오는 중…' : n ? `${spanTxt(f[0].t.slice(0, 8), f[n - 1].t.slice(0, 8))} · ${who > 1 ? who + '명이 올린 ' : ''}사진 ${n}장` : '아직 사진이 없어요';
    const ed = !ro && f && (A.adm || A.own), rm = ed && (A.adm || f.every(x => x.me));
    h.querySelector('.al-bt').innerHTML = (ed ? `<button class="al-lk" data-m="ren">이름 바꾸기</button>${rm ? '<button class="al-lk" data-m="rm">앨범 지우기</button>' : ''}` : '') + (n ? '<button class="b3 gh" data-m="sel">고르기</button>' : '') + (ro || !f ? '' : '<button class="b3 al-upb" data-m="up">사진 올리기</button>');
    const fab = ROOT.querySelector('.al-fab'); if (fab) fab.hidden = !!(ro || !f || SEL); pickSync();
  }
  /** 날짜 글자(와 고를 때 나오는 '모두')가 들어갈 폭 */
  const DW = {}; function dayW(t) { if (!DW[t]) { const c = document.createElement('canvas').getContext('2d'), f = getComputedStyle(document.body); c.font = '700 ' + getComputedStyle(document.documentElement).fontSize + ' ' + f.fontFamily; DW[t] = Math.ceil(c.measureText(dayTxt(t)).width) + 46; } return DW[t]; }
  /** 사진 늘어놓기: 원래 비율 그대로, 줄마다 높이를 맞춰 화면 폭을 채움. 날이 여럿이면 그날 첫 사진 위에 날짜를 적고, 사진이 적은 날은 한 줄에 나란히 놓음 */
  function layout() {
    const G = ROOT && ROOT.querySelector('.al-ph'); if (!G || !A || !A.f) return;
    if (!A.f.length) { TI.clear(); G.innerHTML = A.ro ? '' : Q.run && Q.it.some(x => x.al.id === A.id && x.st < 3) ? '<p class="empty">올라가는 대로 여기에 하나씩 보여요.</p>' : `<button class="al-empty" data-m="up"><b>첫 사진을 올려 주세요</b><span class="pc">사진을 여기에 끌어다 놓거나, 눌러서 고르세요.</span><span class="mo">눌러서 여러 장을 한 번에 고를 수 있어요.</span></button>`; return; }
    const W = Math.floor(G.clientWidth), S = W < 560, gap = S ? 3 : 6, gd = S ? 10 : 22, dpr = Math.min(devicePixelRatio || 1, S ? 2.5 : 2), F = document.createDocumentFragment(), live = new Set(A.f.map(x => x.id));
    if (W < 50) return; G.w = W;
    const P = A.f.map(x => ({ x, d: x.t.slice(0, 8), r: Math.min(2.4, Math.max(.56, x.w / x.h || 1)) })), n = P.length, days = P.some(p => p.d !== P[0].d); let H = S ? Math.min(170, W * .43) : W < 900 ? 190 : 226;
    const few = P.reduce((s, p) => s + p.r, 0) * H < W * 2.6; if (few) H *= S ? 1.1 : 1.2; P.forEach((p, i) => { p.nw = days && (!i || P[i - 1].d !== p.d); }); // 몇 장 안 되면 조금 크게
    /** i번째부터 j번째 앞까지 한 줄에 놓아 봄: 날마다 묶고(g), 폭이 꽉 차는 높이(h)를 구함. 날짜 글자보다 좁은 묶음은 글자만큼 넓힘 */
    const fit = (i, j) => {
      const g = []; for (let a = i; a < j; a++) { if (a === i || P[a].nw) g.push({ a, s: 0, n: 0, nw: P[a].nw, lw: P[a].nw ? dayW(P[a].d) + (S && a === i ? 14 : 0) : 0 }); const t = g[g.length - 1]; t.s += P[a].r; t.n++; }
      if (g.length > 1 && !g[0].nw) g[0].lw = dayW(P[i].d) + (S ? 14 : 0); // 앞줄에서 이어진 날이 새 날짜와 나란히 놓이면 날짜를 흐리게 한 번 더 적음
      let R = W - gd * (g.length - 1) - gap * (j - i - g.length), left = g.slice(), h = 0;
      while (left.length) { h = R / left.reduce((s, t) => s + t.s, 0); if (h <= 0) return { g, h: 0 }; const v = left.filter(t => t.s * h + gap * (t.n - 1) < t.lw); if (!v.length) return { g, h }; v.forEach(t => { t.fx = t.lw - gap * (t.n - 1); R -= t.fx; }); left = left.filter(t => !v.includes(t)); }
      return { g, h: 0 };
    };
    /** 줄 나누기: 줄 높이가 고르고, 한 날이 두 줄에 걸치거나 맨 끝 줄이 비는 일이 적은 나눔을 고름 */
    const best = [0], from = [0], lim = i => (i && !few ? 1.3 : 1.7) * H;
    for (let j = 1; j <= n; j++) {
      best[j] = 1e9; from[j] = j - 1;
      for (let i = j - 1; i >= 0; i--) {
        const { g, h } = fit(i, j), q = h / H; if (q < .5 && i < j - 1) break; let c = Math.log(Math.max(q, .1)) ** 2 * (q < 1 ? 1.7 : few ? .7 : .9);
        if (j === n && h > lim(i) * 1.1) c = Math.min(c, Math.log(lim(i) / H) ** 2 + .6 * (1 - lim(i) / h));
        if (g.length > 1) c += (P[i].nw ? 0 : .13) + (j < n && !P[j].nw ? .07 : 0);
        if (best[i] + c < best[j]) { best[j] = best[i] + c; from[j] = i; }
      }
    }
    const rows = []; for (let j = n; j; j = from[j]) rows.unshift([from[j], j]);
    rows.forEach(([i, j]) => {
      const { g, h: f } = fit(i, j), full = j < n || f <= lim(i) * 1.1, h = full ? f : lim(i), r = document.createElement('div');
      r.className = 'al-r' + (full ? ' full' : '') + (g.some(t => t.nw) ? ' hd' : ''); r.style.cssText = `gap:${gd}px;margin-bottom:${gap}px`;
      g.forEach(t => {
        const b = document.createElement('section'), k = t.fx && full ? t.fx / t.s : Math.max(h, (t.lw - gap * (t.n - 1)) / t.s), d = P[t.a].d; b.className = 'al-g';
        b.innerHTML = (t.nw ? `<h2 class="al-d">${esc(dayTxt(d))}<button class="al-lk" data-m="day" data-d="${d}">모두</button></h2>` : t.lw ? `<p class="al-d ct">${esc(dayTxt(d))}</p>` : '') + `<div class="al-t" style="height:${Math.round(h)}px;gap:${gap}px"></div>`;
        P.slice(t.a, t.a + t.n).forEach(o => { const e = tile(o.x), w = Math.floor(o.r * k), need = Math.max(w, h, w / Math.max(.3, o.x.w / o.x.h)) * dpr, z = [256, 384, 512, 640, 800, 1024].find(v => v >= need * .92) || 1280; e.style.width = w + 'px'; img(e, o.x, z); b.lastChild.append(e); }); r.append(b);
      }); F.append(r);
    });
    G.replaceChildren(F); TI.forEach((e, id) => { if (!live.has(id)) TI.delete(id); });
  }
  function tile(x) {
    let e = TI.get(x.id);
    if (!e) { e = document.createElement('button'); e.type = 'button'; e.className = 'ph'; e.dataset.p = x.id; e.innerHTML = '<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false"><i class="ck"></i><span></span>'; TI.set(x.id, e); }
    e.lastChild.textContent = x.n; e.setAttribute('aria-label', x.n + ', ' + dayTxt(x.t) + ' ' + x.t.slice(8, 10) + ':' + x.t.slice(10, 12) + ' 사진'); mark(e, x.id); return e;
  }
  function img(e, x, z) { const i = e.firstChild; if (!x.l || e.srv || (e.l === x.l && e.z >= z * .7)) return; if (e.l && e.l !== x.l && i.complete && i.naturalWidth && !BAD.has(x.id)) return; e.l = x.l; e.z = z; i.src = src(x, '=s' + z + '-rw'); }
  /** 그림이 안 열리면: ① 주소가 오래된 것 → 목록을 새로 받아 바꿈 ② 그래도 안 되면(그림 주소가 막힌 곳) 서버를 거쳐 받음 */
  let healT = 0, healAt = 0, healing = 0;
  function heal(id) { BAD.set(id, (BAD.get(id) || 0) + 1); clearTimeout(healT); healT = setTimeout(healGo, 500); }
  async function healGo() {
    const a = A; if (!a || !a.f || healing) return; healing = 1;
    try {
      if (Date.now() - healAt > 6e4) { healAt = Date.now(); await refresh(a.id, true); [...BAD.keys()].forEach(id => { const e = TI.get(id), x = A && A.f && A.f.find(y => y.id === id); if (e && x && x.l) { e.l = x.l; e.firstChild.src = src(x, '=s' + (e.z || 512) + '-rw'); } }); }
      else for (;;) {
        const ids = [...BAD.keys()].filter(id => BAD.get(id) > 1 && TI.get(id) && !TI.get(id).srv).slice(0, 12); if (!ids.length || A !== a && (!A || A.id !== a.id)) break;
        ids.forEach(id => { TI.get(id).srv = 1; }); (await call('apiAlbBytes', [pick(), a.id, ids, 400], true)).forEach(b => { const e = TI.get(b.id); if (e) e.firstChild.src = 'data:' + b.m + ';base64,' + b.b; });
      }
    } catch (e) { } finally { healing = 0; }
  }
  /** 화살표로 옆·위아래 사진(앨범)으로 */
  function gridKey(e, q) {
    const c = e.target.closest(q); if (!c || e.isComposing || !/^Arrow/.test(e.key)) return; const T = [...ROOT.querySelectorAll(q)], i = T.indexOf(c); let n = null;
    if (e.key === 'ArrowLeft') n = T[i - 1]; else if (e.key === 'ArrowRight') n = T[i + 1];
    else { const r = c.getBoundingClientRect(), x = r.left + r.width / 2, up = e.key === 'ArrowUp'; let ty = null, b = 1e9; for (let j = i + (up ? -1 : 1); T[j]; j += up ? -1 : 1) { const s = T[j].getBoundingClientRect(); if (Math.abs(s.top - r.top) < 4) continue; if (ty === null) ty = s.top; if (Math.abs(s.top - ty) > 4) break; const g = Math.abs(s.left + s.width / 2 - x); if (g < b) { b = g; n = T[j]; } } }
    e.preventDefault(); if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); }
  }
  function rename() { const a = A; askName('앨범 이름 바꾸기', a.n, '저장', async n => { if (n !== a.n) { const r = await api('apiAlbSave', pick(), { id: a.id, n }); a.n = r.n; if (A && A.id === a.id) A.n = r.n; const l = L && L.list && L.list.find(x => x.id === a.id); if (l) l.n = r.n; LAT = 0; saveA(a); head(); } }); }
  async function remove() {
    const a = A; if (!confirm(`「${a.n}」 앨범을 지울까요?${a.f.length ? ` 사진 ${a.f.length}장도 함께 지워져요.` : ''}${a.adm ? '\n(드라이브 휴지통에 30일 동안 남아 있어 되돌릴 수 있어요.)' : ''}`)) return;
    try { await api('apiAlbDel', pick(), a.id); delete MEM[a.id]; LS.del(key('a:' + a.id)); if (L && L.list) L.list = L.list.filter(x => x.id !== a.id); LAT = 0; toast('앨범을 지웠어요'); back(); } catch (e) { toast(e.message, 4500); }
  }

  /* ---------- 고르기 ---------- */
  const chosen = () => A.f.filter(x => SEL && SEL.has(x.id));
  function mark(e, id) { const s = !!(SEL && SEL.has(id)); e.classList.toggle('on', s); if (SEL) e.setAttribute('aria-pressed', s); else e.removeAttribute('aria-pressed'); }
  function pickOn(id) { SEL = new Set(id ? [id] : []); LAST = id || ''; pickSync(); }
  function pickOff() { SEL = null; LAST = ''; pickSync(); }
  function pickSync() {
    if (!ROOT || !A) return; const b = ROOT.querySelector('.al-sel'); if (!b) return; ROOT.classList.toggle('picking', !!SEL); b.hidden = !SEL; const fab = ROOT.querySelector('.al-fab'); if (fab) fab.hidden = !!(A.ro || !A.f || SEL);
    TI.forEach((e, id) => mark(e, id)); if (!SEL) return; const C = chosen(), n = C.length;
    b.querySelector('b').innerHTML = n ? `${n}장 <small>${mb(C.reduce((s, x) => s + x.z, 0))}</small>` : '사진을 눌러 고르세요'; b.querySelector('[data-m=all]').textContent = n && n === A.f.length ? '모두 풀기' : '모두';
    b.querySelector('[data-m=get]').disabled = !n; const d = b.querySelector('[data-m=del]'); d.hidden = !(n && !A.ro && C.every(canDel));
    ROOT.querySelectorAll('[data-m=day]').forEach(t => { const D = A.f.filter(x => x.t.startsWith(t.dataset.d)); t.textContent = D.every(x => SEL.has(x.id)) ? '풀기' : '모두'; });
  }
  function tog(id, range) {
    if (!SEL) SEL = new Set(); const add = !SEL.has(id);
    if (range && LAST) { const i = A.f.findIndex(x => x.id === LAST), j = A.f.findIndex(x => x.id === id); if (i >= 0) A.f.slice(Math.min(i, j), Math.max(i, j) + 1).forEach(x => SEL.add(x.id)); } else if (add) SEL.add(id); else SEL.delete(id);
    LAST = id; pickSync();
  }
  function all() { const a = A.f; if (SEL.size === a.length) SEL.clear(); else a.forEach(x => SEL.add(x.id)); pickSync(); }
  function day(t) { const D = A.f.filter(x => x.t.startsWith(t)), y = D.every(x => SEL.has(x.id)); D.forEach(x => y ? SEL.delete(x.id) : SEL.add(x.id)); pickSync(); }
  async function del(C) {
    if (!C.length || !confirm(C.length > 1 ? `고른 사진 ${C.length}장을 지울까요?` : '이 사진을 지울까요?')) return false; const a = A;
    let n = 0, bad = ''; try { for (let i = 0; i < C.length; i += 100) { const done = await api('apiAlbPicDel', pick(), a.id, C.slice(i, i + 100).map(x => x.id)); done.forEach(id => { GONE.add(id); n++; }); } } catch (e) { bad = e.message; }
    /* (12.30) 100장씩 나눠 지우다 중간에 끊겨도, 이미 지워진 사진은 화면에서 빼고 못 지운 것만 고른 채로 남김 */
    if (n) { a.f = a.f.filter(x => !GONE.has(x.id)); if (MEM[a.id]) MEM[a.id].f = MEM[a.id].f.filter(x => !GONE.has(x.id)); if (A && A.id === a.id) A.f = A.f.filter(x => !GONE.has(x.id)); saveA(a); LAT = 0; }
    if (!bad) SEL = null; else if (SEL) GONE.forEach(id => SEL.delete(id));
    if (on() && A && (n || !bad)) { head(); layout(); }
    const m = bad ? (n ? `${n}장을 지웠고, 나머지는 지우지 못했어요. ${bad}` : bad) : n + '장을 지웠어요'; toast(m, bad ? 4500 : undefined); if (bad && V) say(m); return !bad;
  }

  /* ---------- 크게 보기 ---------- */
  function view(id) {
    const d = document.createElement('dialog'); d.className = 'al-v'; d.setAttribute('aria-label', '사진 크게 보기');
    d.innerHTML = '<div class="vw"><div class="vk"></div></div><div class="vt"><div class="vc"><b></b><span></span></div><em></em><button data-v="get">내려받기</button><button data-v="del">지우기</button><button data-v="x" class="vx" aria-label="닫기">✕</button></div><button class="va l" data-v="p" aria-label="이전 사진">‹</button><button class="va r" data-v="n" aria-label="다음 사진">›</button><p class="vm" role="status"></p>';
    document.body.append(d); const i = A.f.findIndex(x => x.id === id);
    V = { d, i, b: i, id, s: 1, x: 0, y: 0, dx: 0, W: innerWidth, k: d.querySelector('.vk'), S: new Map() }; YNav.go('av'); d.showModal ? d.showModal() : d.setAttribute('open', ''); d.tabIndex = -1; d.focus();
    d.oncancel = e => { e.preventDefault(); vShut(); };
    d.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const k = b.dataset.v, x = A.f[V.i]; if (k === 'x') vShut(); else if (k === 'p') vGo(-1); else if (k === 'n') vGo(1); else if (k === 'get') save([x]); else if (k === 'del') vDel(x); };
    vHand(d.querySelector('.vw')); vSet();
  }
  document.addEventListener('keydown', e => { if (!V || DLG || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowLeft') vGo(-1); else if (e.key === 'ArrowRight') vGo(1); else if (e.key === 'Home') vGo(-V.i); else if (e.key === 'End') vGo(A.f.length - 1 - V.i); else return; e.preventDefault(); });
  function say(t) { const m = V && V.d.querySelector('.vm'); if (!m) return; m.textContent = t; m.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => m.classList.remove('on'), 4200); }
  const vBig = () => Math.max(innerWidth, innerHeight) * (devicePixelRatio || 1) > 1700 && innerWidth > 760 ? 2048 : 1600;
  function vSlide(j) {
    const x = A.f[j]; if (!x) return null; let e = V.S.get(x.id);
    if (!e) {
      e = document.createElement('div'); e.className = 'vs'; e.innerHTML = '<div class="vz"><img alt="" draggable="false" referrerpolicy="no-referrer"><img alt="" class="hi" draggable="false" referrerpolicy="no-referrer"></div>'; const [lo, hi] = e.querySelectorAll('img'), t = TI.get(x.id);
      lo.onerror = () => { lo.style.visibility = 'hidden'; }; lo.src = t && t.firstChild.src || (x.l ? src(x, '=s512-rw') : ''); V.S.set(x.id, e); V.k.append(e);
      hi.onload = () => { hi.classList.add('ok'); }; hi.onerror = async () => { if (e.bad) return; e.bad = 1; try { const r = await call('apiAlbBytes', [pick(), A.id, [x.id], 1600], true); if (r[0]) hi.src = 'data:' + r[0].m + ';base64,' + r[0].b; } catch (z) { } };
    }
    e.style.left = (j - V.b) * 100 + '%'; return e;
  }
  const vHi = (j, z) => { const x = A.f[j], e = x && V.S.get(x.id); if (!e || !x.l || (e.z || 0) >= z) return null; const hi = e.querySelector('.hi'), go = () => { hi.src = src(x, '=s' + z + '-rj'); }; if (e.z) { const p = new Image(); p.referrerPolicy = 'no-referrer'; p.onload = go; p.src = src(x, '=s' + z + '-rj'); } else go(); e.z = z; return hi; };
  function vSet(anim) {
    const x = A.f[V.i]; if (!x) { vShut(); return; } V.id = x.id; V.s = 1; V.x = V.y = V.dx = 0; [V.i - 1, V.i, V.i + 1].forEach(vSlide); vMove(anim); V.S.forEach(e => { const z = e.firstChild; z.style.transition = ''; z.style.transform = ''; });
    const q = s => V.d.querySelector(s), n = A.f.length; q('.vc b').textContent = x.n; q('.vc span').textContent = dayTxt(x.t) + ' ' + x.t.slice(8, 10) + ':' + x.t.slice(10, 12); q('em').textContent = (V.i + 1) + ' / ' + n; q('[data-v=del]').hidden = A.ro || !canDel(x); q('.va.l').hidden = V.i === 0; q('.va.r').hidden = V.i === n - 1;
    const h = vHi(V.i, vBig()), next = () => { if (V && V.id === x.id) { vHi(V.i + 1, vBig()); vHi(V.i - 1, vBig()); } }; if (h && !h.complete) h.addEventListener('load', next, { once: true }); else next();
    clearTimeout(V.t); V.t = setTimeout(() => { if (!V) return; const keep = [V.i - 1, V.i, V.i + 1].map(j => A.f[j] && A.f[j].id); V.S.forEach((e, id) => { if (!keep.includes(id)) { e.remove(); V.S.delete(id); } }); }, 420);
  }
  function vMove(anim) { V.k.style.transition = anim ? 'transform .28s cubic-bezier(.2,.75,.25,1)' : 'none'; V.k.style.transform = `translate3d(${-(V.i - V.b) * V.W + V.dx}px,0,0)`; }
  function vGo(n) { if (!V) return; const j = V.i + n; if (!n || j < 0 || j >= A.f.length) { V.dx = 0; vMove(true); return; } if (Math.abs(n) > 1) { V.S.forEach(e => e.remove()); V.S.clear(); V.b = j; } V.i = j; vSet(Math.abs(n) === 1); }
  /** 목록이 바뀌었을 때(새 사진이 들어옴·지워짐) 보던 사진 그대로 두기 */
  function vFit() { const p = V.i - V.b, i = A.f.findIndex(x => x.id === V.id), same = i >= 0; V.i = same ? i : Math.min(V.i, A.f.length - 1); if (V.i < 0) { vShut(); return; } V.b = V.i - p; V.S.forEach((e, id) => { if (!same || id !== V.id) { e.remove(); V.S.delete(id); } }); if (same && V.s > 1) { [V.i - 1, V.i, V.i + 1].forEach(vSlide); vMove(); } else vSet(); }
  async function vDel(x) { if (await del([x]) && V) { vFit(); if (V) V.d.focus(); } }
  function vShut(quiet) { const v = V; if (!v) return; V = null; clearTimeout(v.t); try { v.d.close(); } catch (e) { } v.d.remove(); if (!quiet) YNav.done('av'); const t = TI.get(v.id); if (t && t.isConnected) { t.scrollIntoView({ block: 'nearest' }); t.focus({ preventScroll: true }); } }
  /** 손가락·마우스: 옆으로 넘기기, 두 손가락으로 벌려 확대, 두 번 눌러 확대, 아래로 끌어 닫기, 휠로 확대 */
  function vHand(w) {
    const P = new Map(); let m = null, tapAt = 0, tapX = 0, tapY = 0, tapT = 0;
    const z = () => { const e = V.S.get(V.id); return e && e.firstChild; }, mid = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2 - innerWidth / 2, y: (a.y + b.y) / 2 - innerHeight / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    const lim = () => { const x = A.f[V.i], r = x.w / x.h, iw = Math.min(innerWidth, innerHeight * r), ih = iw / r, mx = Math.max(0, (iw * V.s - innerWidth) / 2), my = Math.max(0, (ih * V.s - innerHeight) / 2); V.x = Math.min(mx, Math.max(-mx, V.x)); V.y = Math.min(my, Math.max(-my, V.y)); };
    const put = an => { const e = z(); if (!e) return; e.style.transition = an ? 'transform .22s ease-out' : 'none'; e.style.transform = V.s === 1 && !V.x && !V.y ? '' : `translate3d(${V.x}px,${V.y}px,0) scale(${V.s})`; V.d.classList.toggle('zm', V.s > 1); };
    const zoom = (s, px, py, an) => { s = Math.min(6, Math.max(1, s)); const k = s / V.s; V.x = px - (px - V.x) * k; V.y = py - (py - V.y) * k; V.s = s < 1.03 ? 1 : s; if (V.s === 1) V.x = V.y = 0; lim(); put(an); if (V.s > 1.4) vHi(V.i, 4096); };
    const onPic = (x, y) => { const p = A.f[V.i], r = p.w / p.h, iw = Math.min(innerWidth, innerHeight * r), ih = iw / r; return Math.abs(x - innerWidth / 2) <= iw / 2 && Math.abs(y - innerHeight / 2) <= ih / 2; };
    w.onpointerdown = e => { if (e.button || !V) return; try { w.setPointerCapture(e.pointerId); } catch (x) { } P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 1) m = { k: '', x: e.clientX, y: e.clientY, at: performance.now(), px: V.x, py: V.y }; else if (P.size === 2) { const c = mid(); V.dx = 0; vMove(); m = { k: 'pinch', d: c.d, s: V.s, x: c.x, y: c.y, px: V.x, py: V.y }; } };
    w.onpointermove = e => {
      if (!V || !P.has(e.pointerId) || !m) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (m.k === 'pinch') { if (P.size < 2) return; const c = mid(), s = Math.min(6, Math.max(.8, m.s * c.d / m.d)), k = s / m.s; V.s = s; V.x = c.x - (m.x - m.px) * k; V.y = c.y - (m.y - m.py) * k; put(); return; }
      const dx = e.clientX - m.x, dy = e.clientY - m.y; if (!m.k) { if (Math.hypot(dx, dy) < 8) return; m.k = V.s > 1 ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'swipe' : 'down'; }
      if (m.k === 'pan') { V.x = m.px + dx; V.y = m.py + dy; lim(); put(); } else if (m.k === 'swipe') { const end = dx > 0 ? V.i === 0 : V.i === A.f.length - 1; V.dx = end ? dx * .3 : dx; vMove(); } else if (m.k === 'down') { V.y = Math.max(0, dy); const t = z(); if (t) { t.style.transition = 'none'; t.style.transform = `translate3d(0,${V.y}px,0) scale(${1 - Math.min(.25, V.y / 1600)})`; } V.d.style.setProperty('--bg', 1 - Math.min(.7, V.y / 500)); }
    };
    const up = e => {
      if (!P.delete(e.pointerId) || !V || !m) return; const g = m, dt = performance.now() - g.at, dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (g.k === 'pinch') { if (P.size) { const [a] = P.values(); lim(); if (V.s < 1.03) { V.s = 1; V.x = V.y = 0; } put(true); m = { k: V.s > 1 ? 'pan' : 'x', x: a.x, y: a.y, at: 0, px: V.x, py: V.y }; if (V.s > 1.4) vHi(V.i, 4096); } else m = null; return; }
      m = null; if (e.type === 'pointercancel') { V.dx = 0; vMove(true); V.y = V.s > 1 ? V.y : 0; put(true); V.d.style.removeProperty('--bg'); return; }
      if (g.k === 'swipe') { const v = dx / Math.max(1, dt); vGo(dx < 0 && (dx < -innerWidth * .22 || v < -.45) ? 1 : dx > 0 && (dx > innerWidth * .22 || v > .45) ? -1 : 0); return; }
      if (g.k === 'down') { if (dy > 120 || dy / Math.max(1, dt) > .7 && dy > 40) { vShut(); return; } V.y = 0; put(true); V.d.style.removeProperty('--bg'); return; }
      if (g.k || dt > 500) return; const now = performance.now(), cx = e.clientX - innerWidth / 2, cy = e.clientY - innerHeight / 2;
      if (now - tapAt < 320 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 30) { clearTimeout(tapT); tapAt = 0; zoom(V.s > 1 ? 1 : 2.6, cx, cy, true); return; }
      tapAt = now; tapX = e.clientX; tapY = e.clientY; const mouse = e.pointerType === 'mouse', off = !onPic(e.clientX, e.clientY); tapT = setTimeout(() => { if (!V) return; if (mouse) { if (off && V.s === 1) vShut(); } else V.d.classList.toggle('bare'); }, mouse && off ? 0 : 320);
    };
    w.onpointerup = up; w.onpointercancel = up;
    V.d.addEventListener('wheel', e => { e.preventDefault(); if (V) zoom(V.s * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0022)), e.clientX - innerWidth / 2, e.clientY - innerHeight / 2); }, { passive: false });
  }

  /* ---------- 내려받기 ---------- */
  const shareOk = () => { try { return IOS && !!navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array(4)], 'a.jpg', { type: 'image/jpeg' })] }); } catch (e) { return false; } };
  const fname = x => x.t.slice(4, 8) + '_' + x.t.slice(8) + '_' + x.n + '.jpg';
  async function save(C) {
    if (!C.length) return; const a = A, tell = t => V ? say(t) : toast(t, 5000);
    if (shareOk()) { shareSave(C, a); return; }
    if (C.some(x => !x.l || Date.now() - x.lt > LINK_MS)) { try { await refresh(a.id, true, true); const M = {}; MEM[a.id].f.forEach(x => { M[x.id] = x; }); C = C.map(x => M[x.id]).filter(Boolean); } catch (e) { tell(e.message); return; } }
    C = C.filter(x => x.l); if (!C.length) { tell('사진을 아직 준비하고 있어요. 잠시 뒤에 다시 해 주세요.'); return; }
    if (SEL) pickOff(); tell(C.length > 1 ? `사진 ${C.length}장을 내려받습니다. 브라우저가 여러 파일 받기를 물으면 [허용]을 눌러 주세요.` : '사진을 내려받습니다.');
    for (const x of C) { const f = document.createElement('iframe'); f.hidden = true; f.referrerPolicy = 'no-referrer'; f.src = src(x, '=d'); document.body.append(f); setTimeout(() => f.remove(), 12e4); await wait(C.length > 1 ? 450 : 0); }
  }
  /** 아이폰·아이패드: 사진을 모아 '이미지 저장' 창을 띄움(30장씩). 저장 창은 손으로 누른 직후에만 뜨므로 준비가 끝나면 단추를 한 번 더 누름 */
  async function shareSave(C, a) {
    const d = dlg('<h3></h3><div class="al-bar"><i></i></div><p class="small muted"></p><div class="al-dr"><button class="b3 gh" data-x>닫기</button><button class="b3" data-go disabled>저장하기</button></div>'), h = d.querySelector('h3'), p = d.querySelector('p'), bar = d.querySelector('i'), go = d.querySelector('[data-go]'), N = C.length; let at = 0, F = [], live = true; d.end = () => { live = false; };
    const prep = async () => {
      const G = C.slice(at, at + 30), T = [], todo = []; F = []; go.disabled = true; h.textContent = `사진을 준비하고 있어요`; p.textContent = N > 30 ? `모두 ${N}장이라 30장씩 저장해요.` : ''; bar.style.width = '4%';
      for (let i = 0; i < G.length; i += 4) T.push(G.slice(i, i + 4)); let n = 0; const got = {};
      const run = async () => { while (T.length && live) { const S = T.shift(), r = await call('apiAlbBytes', [pick(), a.id, S.map(x => x.id), 2560], true); r.forEach(b => { got[b.id] = Uint8Array.from(atob(b.b), c => c.charCodeAt(0)); }); n += S.length; bar.style.width = Math.round(n / G.length * 100) + '%'; } };
      todo.push(run(), run()); await Promise.all(todo); if (!live) return; const seen = {};
      F = G.filter(x => got[x.id]).map(x => { let k = fname(x); if (seen[k]) k = k.replace('.jpg', '_' + (++seen[k]) + '.jpg'); else seen[k] = 1; return new File([got[x.id]], k, { type: 'image/jpeg' }); });
      if (!F.length) throw new Error('사진을 준비하지 못했어요. 잠시 뒤에 다시 해 주세요.'); h.textContent = N > 30 ? `사진 ${at + 1}~${at + G.length}번째 준비됐어요` : `사진 ${F.length}장이 준비됐어요`; p.textContent = '[저장하기]를 누르고, 열리는 창에서 [이미지 저장]을 골라 주세요.'; go.disabled = false; go.focus();
    };
    const run = () => prep().catch(e => { if (live) { h.textContent = '사진을 준비하지 못했어요'; p.textContent = e.message; } });
    go.onclick = async () => { try { await navigator.share({ files: F }); } catch (e) { if (e.name !== 'AbortError') p.textContent = '저장 창을 열지 못했어요. 한 번 더 눌러 주세요.'; return; } at += 30; if (at < N) run(); else { shut(); if (SEL) pickOff(); } };
    run();
  }

  /* ---------- 올리기 ---------- */
  const Q = { it: [], run: false, stop: false, via: '', ok: 0 }; let pill = null, lock = null, bad = 0;
  function choose() { const a = { id: A.id, n: A.n, g: pick() }, i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = IOS ? 'image/jpeg,image/png,image/webp,image/gif' : 'image/*,.heic,.heif' + (matchMedia('(hover:hover)').matches ? ',.zip' : ''); i.style.display = 'none'; document.body.append(i); i.onchange = async () => { const F = [...i.files]; i.remove(); add(await unpack(F), a); }; i.oncancel = () => i.remove(); i.click(); }
  function add(files, al, quiet) {
    let no = 0, big = 0; const N = [];
    files.forEach(f => { const m = Object.values(MIME).includes(f.type) ? f.type : MIME[(f.name.split('.').pop() || '').toLowerCase()]; if (!m || !f.size) no++; else if (f.size > MAXB) big++; else N.push({ f, m, al, st: 0, tr: 0, p: 0 }); }); if (quiet) no = 0;
    if (!N.length) { if (!files.bad) toast(big ? '한 장에 50MB가 넘는 사진은 올릴 수 없어요' : '올릴 사진이 없어요. 사진 파일만 올릴 수 있어요', 3500); return; }
    if (!Q.run) { Q.it = Q.it.filter(x => x.st === 9 && false); bad = 0; } bad += no + big; Q.it.push(...N); Q.stop = false; paint(); pump(); if (A && A.f && !A.f.length && on()) layout();
  }
  /** 구글 포토 등에서 여러 장을 받으면 묶음(zip) 하나로 옴 → 풀지 않고 그대로 놓아도 안의 사진을 꺼내 올림 */
  const isZip = f => /\.zip$/i.test(f.name) || /zip/.test(f.type);
  async function unpack(L) { const o = []; for (const f of L) { if (!isZip(f)) o.push(f); else try { o.push(...await unzip(f)); } catch (e) { o.bad = 1; toast('묶음 파일(zip)을 열지 못했어요. 압축을 푼 뒤 사진을 올려 주세요.', 5000); } } return o; }
  /** 묶음의 목록만 읽음. 사진은 올리기 직전에 한 장씩 꺼냄(get) */
  async function unzip(f) {
    const rd = async (a, n) => new DataView(await f.slice(a, a + n).arrayBuffer()), u64 = (D, i) => Number(D.getBigUint64(i, true)), M = 0xFFFFFFFF, tl = Math.min(f.size, 65577), T = await rd(f.size - tl, tl), out = [];
    let e = tl - 22; while (e > 0 && T.getUint32(e, true) !== 0x06054b50) e--; if (T.getUint32(e, true) !== 0x06054b50) throw new Error('zip');
    let sz = T.getUint32(e + 12, true), at = T.getUint32(e + 16, true); if (e >= 20 && T.getUint32(e - 20, true) === 0x07064b50) { const Z = await rd(u64(T, e - 12), 56); sz = u64(Z, 40); at = u64(Z, 48); }
    const C = await rd(at, sz), u16 = i => C.getUint16(i, true), u32 = i => C.getUint32(i, true);
    for (let p = 0; p + 46 <= C.byteLength && u32(p) === 0x02014b50;) {
      const lock = u16(p + 8) & 1, how = u16(p + 10), tm = u16(p + 12), dt = u16(p + 14), nl = u16(p + 28), xl = u16(p + 30), path = new TextDecoder().decode(new Uint8Array(C.buffer, p + 46, nl)), n = path.split('/').pop(), type = MIME[(n.split('.').pop() || '').toLowerCase()] || '';
      let cs = u32(p + 20), us = u32(p + 24), lo = u32(p + 42), lastModified = new Date(1980 + (dt >> 9), (dt >> 5 & 15) - 1, dt & 31, tm >> 11, tm >> 5 & 63, (tm & 31) * 2).getTime();
      for (let x = p + 46 + nl, z = x + xl; x + 4 <= z; x += 4 + u16(x + 2)) { let q = x + 4; if (u16(x) === 1) { if (us === M) { us = u64(C, q); q += 8; } if (cs === M) { cs = u64(C, q); q += 8; } if (lo === M) lo = u64(C, q); } else if (u16(x) === 0x5455 && C.getUint8(q) & 1) lastModified = C.getInt32(q + 1, true) * 1000; }
      p += 46 + nl + xl + u16(p + 32); if (!n || n[0] === '.' || /^__MACOSX\//.test(path)) continue;
      out.push({ name: n, type, size: us, lastModified, get: async () => { if (lock || (how && how !== 8)) throw new Error('zip'); const h = await rd(lo, 30), a = lo + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = f.slice(a, a + cs); return new File([how ? await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : b], n, { type, lastModified }); } });
    }
    return out;
  }
  /* 상태 st: 0 기다림, 1 주소 받음, 2 보내는 중, 3 올림, 4 이미 있던 사진(건너뜀), 9 실패 */
  async function pump() {
    if (Q.run) return; Q.run = true; Q.t0 = Date.now(); try { lock = await navigator.wakeLock.request('screen'); } catch (e) { }
    do { await Promise.all([feed()].concat(Array.from({ length: PAR }, work))); } while (!Q.stop && Q.it.some(x => x.st < 2));
    Q.run = false; try { if (lock) lock.release(); } catch (e) { } lock = null;
    const n = s => Q.it.filter(x => x.st === s).length, ok = n(3), dup = n(4), err = n(9), als = [...new Map(Q.it.map(x => [x.al.id, x.al])).values()], tail = (dup ? ` 이미 올린 ${dup}장은 건너뛰었어요.` : '') + (bad ? ` 사진이 아니거나 너무 큰 ${bad}개는 뺐어요.` : '');
    if (Q.stop) toast(`올리기를 멈췄어요. ${ok}장은 올라갔어요.`, 4000); else if (!err) toast(ok ? `사진 ${ok}장을 올렸어요.${tail}` : dup ? `모두 이미 올린 사진이에요.` : '올릴 사진이 없어요', tail ? 5000 : 3000);
    if (Q.stop) Q.it = []; paint(); LAT = 0; if (ok) for (const a of als) { try { if (a.g === pick()) await refresh(a.id, true); } catch (e) { } }
  }
  /** 다 올린(건너뛴) 사진은 더 붙들고 있지 않음. 크기만 남김 */
  const letGo = x => { x.f = { size: x.f.size }; x.b = { size: x.b.size }; };
  /** 사진 정보를 읽고 올릴 주소를 한꺼번에 받아 둠 */
  async function feed() {
    while (!Q.stop) {
      const W = Q.it.filter(x => x.st === 0); if (!W.length) { if (Q.it.some(x => x.st === 1 || x.st === 2)) { await wait(200); continue; } break; }
      if (Q.it.filter(x => x.st === 1).length > PAR) { await wait(200); continue; }
      const al = W[0].al, B = W.filter(x => x.al.id === al.id).slice(0, BATCH);
      if (!MEM[al.id] || !MEM[al.id].f) { try { MEM[al.id] = take(await call('apiAlb', [al.g, al.id, false], true)); } catch (e) { W.forEach(x => { if (e.srv || ++x.tr > 1) { x.st = 9; x.e = e.message; } }); paint(); await wait(1000); continue; } }
      const have = MEM[al.id] && MEM[al.id].f || [];
      for (const x of B) { if (!x.b) { try { await prep(x); } catch (e) { x.st = 9; x.e = '사진을 읽지 못했어요'; continue; } } if (have.some(y => y.me && y.t === x.t && y.z === x.b.size) || Q.it.some(y => y !== x && y.al.id === al.id && y.b && y.t === x.t && y.b.size === x.b.size && y.st > 0 && y.st < 4)) x.st = 4; }
      const seen = new Set(), G = B.filter(x => { if (x.st) return false; const k = x.t + '|' + x.b.size; if (seen.has(k)) { x.st = 4; return false; } seen.add(k); return true; }); B.forEach(x => { if (x.st === 4) letGo(x); }); paint(); if (!G.length) continue; if (Q.via) { G.forEach(x => { x.st = 1; }); continue; }
      try { const u = await call('apiAlbUp', [al.g, al.id, G.map(x => ({ m: x.m, z: x.b.size, t: x.t, w: x.w, h: x.h }))], true); G.forEach((x, i) => { if (u[i]) { x.u = u[i]; x.st = 1; } else if (++x.tr > 4) x.st = 9; }); }
      catch (e) { G.forEach(x => { if (e.srv || ++x.tr > 1) { x.st = 9; x.e = e.message; } }); paint(); await wait(1500); }
    }
  }
  async function work() {
    while (!Q.stop) {
      const x = Q.it.find(y => y.st === 1); if (!x) { if (!Q.it.some(y => y.st < 1 || y.st === 2)) break; await wait(150); continue; }
      x.st = 2; x.p = 0;
      try { const r = Q.via ? await viaSrv(x) : await put(x); if (!r || !r.id) throw {}; x.st = 3; Q.ok++; done(x, r); letGo(x); }
      catch (e) { if (Q.stop) break; x.p = 0; x.u = ''; x.tr++; if (e && e.net && !Q.ok && x.tr >= 2) Q.via = 'srv'; if (x.tr > 4 || e && e.srv) { x.st = 9; x.e = e.message; } else { await wait(900 * x.tr + Math.random() * 900); x.st = 0; } }
      paint();
    }
  }
  const put = x => new Promise((ok, no) => {
    const r = new XMLHttpRequest(); let t = Date.now(); x.x = r; const w = setInterval(() => { if (Date.now() - t > 6e4) r.abort(); }, 5000), end = f => { clearInterval(w); x.x = null; f(); };
    r.open('PUT', x.u); r.setRequestHeader('Content-Type', x.m); r.upload.onprogress = e => { t = Date.now(); x.p = e.loaded; paint(); };
    r.onload = () => end(() => { if (r.status === 200 || r.status === 201) { try { ok(JSON.parse(r.responseText)); } catch (e) { no({}); } } else no({ code: r.status }); }); r.onabort = () => end(() => no({ net: 1 }));
    r.onerror = () => end(() => { fetch(x.u, { method: 'PUT', headers: { 'Content-Range': 'bytes */' + x.b.size }, ybg: true }).then(q => q.ok ? q.json().then(ok) : no({ net: 1 })).catch(() => no({ net: 1 })); }); /* 다 보냈는데 답만 못 받은 것인지 확인 → 두 번 올라가지 않게 */
    r.send(x.b);
  });
  /** 구글로 바로 보내는 길이 막힌 곳: 서버를 거쳐 한 장씩 */
  async function viaSrv(x) { if (x.b.size > 25e6) { const e = new Error('이 인터넷에서는 25MB가 넘는 사진을 올릴 수 없어요'); e.srv = 1; throw e; } const b = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(x.b); }); return call('apiAlbPut', [x.al.g, x.al.id, { m: x.m, t: x.t, w: x.w, h: x.h }, b], true); }
  let laterT = 0;
  function done(x, r) {
    const B = MEM[x.al.id], m = r.imageMediaMetadata || {}, q = (m.rotation || 0) % 2; if (!B || !B.f) return;
    B.f.push({ id: r.id, l: cut(r.thumbnailLink), lt: Date.now(), w: x.w || (q ? m.height : m.width) || 4, h: x.h || (q ? m.width : m.height) || 3, t: x.t, z: x.b.size, n: B.who || L && L.who || (ME.st ? ME.st.name : '담당자'), me: true, loc: Date.now() }); B.f.sort(bySort);
    if (A && A.id === x.al.id) { A = B; if (!laterT) laterT = setTimeout(() => { laterT = 0; if (on() && A) { head(); layout(); if (V) vFit(); } }, 700); }
  }
  let raf = 0; const paint = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint1(); }); };
  function paint1() {
    const T = Q.it.filter(x => x.st !== 4), n = T.length, ok = T.filter(x => x.st === 3).length, er = T.filter(x => x.st === 9);
    if (!Q.run && !er.length) { if (pill) { pill.remove(); pill = null; document.documentElement.style.removeProperty('--alup'); } return; }
    if (!pill) { pill = document.createElement('div'); pill.id = 'albUp'; pill.setAttribute('role', 'status'); pill.innerHTML = '<div><span><b></b><small></small></span><button data-u="a"></button><button data-u="x" aria-label="닫기">✕</button><i><s></s></i></div>'; document.body.append(pill);
      pill.onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; if (b.dataset.u === 'x') { Q.it = []; paint(); } else if (Q.run) { if (!confirm('사진 올리기를 멈출까요? 이미 올라간 사진은 남아 있어요.')) return; Q.stop = true; Q.it.forEach(x => { if (x.x) x.x.abort(); }); } else { Q.it = Q.it.filter(x => x.st === 9); Q.it.forEach(x => { x.st = 0; x.tr = 0; x.p = 0; }); Q.stop = false; bad = 0; pump(); paint(); } }; }
    const q = s => pill.querySelector(s), sz = T.reduce((s, x) => s + x.f.size, 0) || 1, up = T.reduce((s, x) => s + (x.st === 3 ? x.f.size : Math.min(x.p, x.f.size)), 0);
    q('b').textContent = Q.run ? `사진 올리는 중 ${ok}/${n}` : `${er.length}장을 올리지 못했어요`; q('small').textContent = Q.run ? '' : er[0].e || ''; q('[data-u=a]').textContent = Q.run ? '멈추기' : '다시 올리기'; q('[data-u=x]').hidden = Q.run; q('i').hidden = !Q.run; q('s').style.width = Math.max(2, Math.round(up / sz * 100)) + '%'; const H = pill.offsetHeight - 6 + 'px'; if (H !== pill.H) { pill.H = H; document.documentElement.style.setProperty('--alup', H); }
  }

  /* 사진 정보 읽기: 찍은 시각·방향·크기. 찍은 곳(위치) 정보는 지우고 올림(다른 사람이 원본을 내려받으므로) */
  async function prep(x) {
    if (x.f.get) x.f = await x.f.get(); const f = x.f, hv = /hei[cf]/.test(x.m), u = new Uint8Array(await f.slice(0, hv ? f.size : Math.min(f.size, 786432)).arrayBuffer()), r = { t: '', w: 0, h: 0, o: 1, dirty: false }, D = new DataView(u.buffer), be = i => D.getUint16(i), str = (i, n) => String.fromCharCode(...u.subarray(i, i + n));
    try {
      if (x.m === 'image/jpeg' && be(0) === 0xFFD8) {
        for (let i = 2; i + 9 < u.length;) {
          if (u[i] !== 0xFF) break; const k = u[i + 1]; if (k === 0xFF) { i++; continue; } if (k === 1 || (k >= 0xD0 && k <= 0xD8)) { i += 2; continue; } const n = be(i + 2);
          if (k === 0xE1 && str(i + 4, 6) === 'Exif\0\0') tiff(u, D, i + 10, Math.min(u.length, i + 2 + n), r); else if (k === 0xE1 && str(i + 4, 28) === 'http://ns.adobe.com/xap/1.0/') xmp(u, i + 33, Math.min(u.length, i + 2 + n), r);
          if (k >= 0xC0 && k <= 0xCF && k !== 0xC4 && k !== 0xC8 && k !== 0xCC) { r.h = be(i + 5); r.w = be(i + 7); break; } if (k === 0xDA) break; i += 2 + n;
        }
        if (r.o > 4) [r.w, r.h] = [r.h, r.w];
      } else if (x.m === 'image/png') { r.w = D.getUint32(16); r.h = D.getUint32(20); } else if (x.m === 'image/gif') { r.w = D.getUint16(6, true); r.h = D.getUint16(8, true); }
      else if (x.m === 'image/webp') { const k = str(12, 4); if (k === 'VP8X') { r.w = 1 + u[24] + (u[25] << 8) + (u[26] << 16); r.h = 1 + u[27] + (u[28] << 8) + (u[29] << 16); } else if (k === 'VP8 ') { r.w = D.getUint16(26, true) & 0x3FFF; r.h = D.getUint16(28, true) & 0x3FFF; } else if (k === 'VP8L') { const v = D.getUint32(21, true); r.w = (v & 0x3FFF) + 1; r.h = (v >> 14 & 0x3FFF) + 1; } }
      else if (hv) { for (let i = 0; i + 14 < u.length; i++) if (u[i] === 0x45 && u[i + 1] === 0x78 && u[i + 2] === 0x69 && u[i + 3] === 0x66 && !u[i + 4] && !u[i + 5] && ((u[i + 6] === 0x49 && u[i + 7] === 0x49 && u[i + 8] === 42) || (u[i + 6] === 0x4D && u[i + 7] === 0x4D && u[i + 9] === 42))) { tiff(u, D, i + 6, Math.min(u.length, i + 6 + 65536), r); break; } }
    } catch (e) { }
    const now = new Date(), lm = new Date(f.lastModified || now); let t = r.t.replace(/\D/g, ''); if (!/^(199|20\d)\d{11}$/.test(t)) t = stamp(lm.getFullYear() > 1990 ? lm : now); x.t = t; x.w = r.w; x.h = r.h; x.b = r.dirty ? new Blob([u, f.slice(u.length)], { type: x.m }) : f.type === x.m ? f : f.slice(0, f.size, x.m);
  }
  function tiff(u, D, b, end, r) {
    const le = u[b] === 0x49, u16 = i => D.getUint16(i, le), u32 = i => D.getUint32(i, le), asc = (i, n) => String.fromCharCode(...u.subarray(i, i + n)); let ex = 0, gp = 0, t2 = '';
    const each = (at, fn) => { if (!at || b + at + 2 > end) return; const n = u16(b + at); for (let k = 0; k < n && b + at + 14 + k * 12 <= end; k++) { const e = b + at + 2 + k * 12; fn(u16(e), e); } }, date = e => { const p = b + u32(e + 8); return p + 19 <= end ? asc(p, 19) : ''; };
    each(u32(b + 4), (g, e) => { if (g === 0x112) r.o = u16(e + 8); else if (g === 0x8769) ex = u32(e + 8); else if (g === 0x8825) gp = u32(e + 8); else if (g === 0x132) t2 = date(e); });
    each(ex, (g, e) => { if (g === 0x9003) r.t = date(e); else if (g === 0x9004 && !r.t) r.t = date(e); }); if (!/\d{4}.\d\d/.test(r.t)) r.t = t2;
    if (gp && b + gp + 2 <= end) { const n = Math.min(u16(b + gp), 64), Z = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8]; each(gp, (g, e) => { const s = (Z[u16(e + 2)] || 1) * u32(e + 4), p = b + u32(e + 8); if (s > 4 && p + s <= end) u.fill(0, p, p + s); }); u.fill(0, b + gp, Math.min(end, b + gp + 6 + n * 12)); r.dirty = true; }
  }
  function xmp(u, a, z, r) { let s = ''; for (let i = a; i < z; i += 8192) s += String.fromCharCode(...u.subarray(i, Math.min(z, i + 8192))); const re = /exif:GPS\w+(?:="|>)([^"<]+)/g; let m; while ((m = re.exec(s))) { const p = a + m.index + m[0].length - m[1].length; u.fill(32, p, p + m[1].length); r.dirty = true; } }

  /* ---------- 끌어다 놓기 ---------- */
  let dropT = 0, over = null, own = false, curtain = null;
  const hasFiles = e => !own && e.dataTransfer && [...e.dataTransfer.types].includes('Files'), canDrop = () => on() && !DLG && !V && $('#sheet').hidden && !(A ? A.ro : L && L.ro) && (!A || A.f);
  /** 다른 웹페이지에서 끌어 온 것: 브라우저가 사진 대신 주소만 넘겨줌(구글 포토 목록 등) */
  const isLink = e => !own && e.dataTransfer && [...e.dataTransfer.types].includes('text/uri-list') && !hasFiles(e);
  function dropOff() { clearTimeout(dropT); if (over) over.classList.remove('drop'); over = null; if (curtain) { curtain.remove(); curtain = null; } }
  document.addEventListener('dragstart', () => { own = true; }); document.addEventListener('dragend', () => { own = false; });
  document.addEventListener('dragover', e => {
    const ln = isLink(e); if (!hasFiles(e) && !(ln && canDrop())) return; if (!canDrop()) { if (on() || Q.run) { e.preventDefault(); e.dataTransfer.dropEffect = 'none'; } return; } e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; clearTimeout(dropT); dropT = setTimeout(dropOff, 260);
    const c = A || ln ? null : e.target.closest && e.target.closest('.al-card'); if (c !== over) { if (over) over.classList.remove('drop'); over = c; if (c) c.classList.add('drop'); }
    if (!curtain) { curtain = document.createElement('div'); curtain.id = 'albDrop'; document.body.append(curtain); } curtain.className = A && !ln ? 'full' : 'tip'; const t = ln ? '내려받은 사진 파일을 끌어다 놓아 주세요' : A ? `「${A.n}」에 올리기` : c ? `「${c.querySelector('b').textContent}」에 올리기` : '새 앨범을 만들어 올리기'; if (curtain.textContent !== t) curtain.textContent = t;
  });
  document.addEventListener('drop', async e => {
    if (isLink(e) && canDrop()) { e.preventDefault(); dropOff(); toast(/^https:\/\/(photos\.|[\w.-]+\.(googleusercontent|usercontent\.google)\.com)/.test(e.dataTransfer.getData('text/uri-list')) ? '구글 포토에서 바로 끌어 올 수는 없어요. 사진을 골라 내려받은 뒤, 받은 파일을 여기에 놓아 주세요.' : '웹페이지에서 바로 끌어 올 수는 없어요. 사진을 내려받은 뒤, 받은 파일을 여기에 놓아 주세요.', 7000); return; }
    if (!hasFiles(e)) { own = false; return; } if (on() || Q.run) e.preventDefault(); if (!canDrop()) { dropOff(); return; } const c = over, to = A ? { id: A.id, n: A.n, g: pick() } : c ? { id: c.dataset.al, n: c.querySelector('b').textContent, g: pick() } : null; dropOff();
    const ent = [...e.dataTransfer.items || []].filter(i => i.kind === 'file').map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()), plain = [...e.dataTransfer.files]; let F = plain, dir = ent.some(x => x && x.isDirectory);
    if (dir) { F = []; const walk = async x => { if (!x) return; if (x.isFile) F.push(await new Promise((r, j) => x.file(r, j))); else { const rd = x.createReader(); for (;;) { const b = await new Promise((r, j) => rd.readEntries(r, j)); if (!b.length) break; for (const y of b) await walk(y); } } }; try { for (const x of ent) await walk(x); } catch (x) { } } F = await unpack(F);
    if (to) { if (!A) { LY = scrollY; open(to.id); } add(F, to, dir); } else { const pic = F.filter(f => /^image\//.test(f.type) || MIME[(f.name.split('.').pop() || '').toLowerCase()]); if (pic.length) make(pic); else if (!F.bad) toast('사진 파일만 올릴 수 있어요', 3000); }
  });

  /* ---------- 나머지 연결 ---------- */
  addEventListener('beforeunload', e => { if (Q.run) { e.preventDefault(); e.returnValue = ''; } });
  let rsT = 0; addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { if (V) { V.W = innerWidth; vMove(); } const G = on() && A && ROOT && ROOT.querySelector('.al-ph'); if (G && Math.abs(G.clientWidth - (G.w || 0)) > 1) layout(); }, 120); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !SESS || !ME || !on()) return; if (Q.run && !lock && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => { }); if (A) { if (A.at && Date.now() - A.at > 6e4) refresh(A.id).catch(() => { }); } else if (Date.now() - LAT > 6e4) list(); });
  document.addEventListener('keydown', e => { if (e.isComposing || !on() || !A || DLG || V || !$('#sheet').hidden || !SEL) return; if (e.key === 'Escape') { e.preventDefault(); pickOff(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); A.f.forEach(x => SEL.add(x.id)); pickSync(); } });
  /** 메뉴 보이기: 서버가 알려 준 대로(연수생은 담당자가 연 뒤에만) */
  function navShow() {
    const s = !!(HOME && HOME.alb), b = document.querySelector('#tbm [data-t=album]'); if (b) b.style.display = s ? '' : 'none'; const n = $('#nav'), m = n.querySelector('[data-t=album]');
    if (s && !m) { const x = document.createElement('button'); x.dataset.t = 'album'; x.innerHTML = '<i>📷</i>앨범'; const p = n.querySelector('[data-t=board]'); p ? p.after(x) : n.append(x); } else if (!s && m) m.remove();
  }
  /** 뒤로 가기: 작은 창 → 크게 보기 → 앨범 → 목록 순서로 한 단계씩. 앨범이 처리했으면 true */
  window.albNav = k => {
    const was = !!(DLG || V); if (DLG) shut(true); if (V && k !== 'av') vShut(true);
    if (k === 'ad' || k === 'av') { if (!was) history.back(); return true; }
    if (k.startsWith('al:')) { const id = k.slice(3); if (!adm() && !(HOME && HOME.alb)) return false; if (was && A && A.id === id && on()) return true; if (!adm() && TAB !== 'album') { TAB = 'album'; $('#pg').dataset.t = 'album'; document.querySelectorAll('#nav button,#tbm button').forEach(b => b.classList.toggle('on', b.dataset.t === 'album')); } if (adm() && ADM_TAB !== 'album') return false; if (!A || A.id !== id) open(id, false); return true; }
    if (on() && (adm() ? !!A : k === 't:album')) { if (A || !ROOT || !ROOT.isConnected) list(); return true; } return was;
  };
  window.renderAlbum = () => { if (YNav.top().startsWith('al:')) YNav.done(YNav.top()); if (A) LY = 0; list(); };
  window.aAlbum = () => { if (YNav.top().startsWith('al:')) YNav.done(YNav.top()); LY = 0; list(); };
  window.albNavShow = navShow;
  if (!SESS) try { Object.keys(localStorage).filter(k => /^alb_/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) { }

  const st = document.createElement('style');
  st.textContent = `.al-hd{display:flex;align-items:flex-end;justify-content:space-between;gap:10px 20px;flex-wrap:wrap;margin-bottom:18px}.al-hd>div:first-child{min-width:0;flex:1 1 16em}.al-hd p{margin:0}.al-hd h1{overflow-wrap:anywhere}
.al-bt{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap}.al-lk{border:0;background:none;padding:4px 2px;color:var(--muted);font-size:.88rem;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.al-lk:hover{color:var(--ink)}
.al-pub.card{display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;margin-bottom:18px}.al-pub.card span{flex:1 1 16em}p.al-pub{margin:-8px 0 16px}
.al-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:26px 18px}
.al-card{display:block;align-self:start;width:100%;min-width:0;border:0;background:none;padding:0;text-align:left;color:inherit;cursor:pointer}.al-card .cv{display:grid;place-items:center;aspect-ratio:4/3;border-radius:14px;overflow:hidden;background:var(--acc-t);margin-bottom:9px}
.al-card .cv img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .25s}.al-card .cv i{font-style:normal;font-size:1.9rem;opacity:.35}.al-card b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.4;font-size:1rem;overflow-wrap:anywhere}.al-card small{display:block;color:var(--muted);font-size:.84rem;line-height:1.5}
.al-card.drop .cv{outline:3px solid var(--gold);outline-offset:3px}.al-card:focus-visible{outline:none}.al-card:focus-visible .cv{outline:3px solid var(--acc);outline-offset:3px}
@media (hover:hover){.al-card:hover .cv img{transform:scale(1.03)}}
.alb .gback{margin-bottom:2px}.al-one h1{margin:0 0 2px}.al-ph{min-height:200px}
.al-d{display:flex;align-items:center;gap:8px;font-size:1rem;margin:0 0 8px;white-space:nowrap}.al-d.ct{color:var(--muted);font-weight:500}.al-d .al-lk{display:none;margin:-4px 0}.picking .al-d .al-lk{display:inline}
.al-r{display:flex;align-items:flex-end}.al-r.hd{margin-top:20px}.al-r:first-child{margin-top:0}.al-g{flex:none}.al-t{display:flex}.ph{position:relative;flex:none;height:100%;border:0;padding:0;background:var(--acc-t);border-radius:6px;overflow:hidden;cursor:pointer;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}.al-r.full .al-g:last-child,.al-r.full .al-g:last-child .ph:last-child{flex:1 1 0;min-width:0}
.ph img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}.ph span{position:absolute;left:0;right:0;bottom:0;padding:22px 9px 5px;color:#fff;font-size:.8rem;font-weight:600;line-height:1.3;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(transparent,rgba(10,14,28,.62));pointer-events:none}
.ph .ck{position:absolute;left:0;top:0;width:42px;height:42px;opacity:0}.ph .ck::before{content:'';position:absolute;left:8px;top:8px;width:22px;height:22px;border-radius:50%;border:2px solid #fff;background:rgba(10,14,28,.34);box-shadow:0 0 3px rgba(0,0,0,.35)}.ph .ck::after{content:'';position:absolute;left:16px;top:12px;width:6px;height:11px;border:solid #14213d;border-width:0 2.5px 2.5px 0;transform:rotate(45deg);opacity:0}
.picking .ph .ck,.ph:focus-visible .ck{opacity:1}@media (hover:hover){.ph:hover .ck{opacity:1}}.ph.on .ck::before{background:#e6c784;border-color:#fff}.ph.on .ck::after{opacity:1}.ph.on::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 4px #e6c784;pointer-events:none}.ph.on img{opacity:.82}.ph:focus-visible{outline:3px solid var(--acc);outline-offset:2px;z-index:1}
.al-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:100%;min-height:240px;border:2px dashed var(--line);border-radius:16px;background:var(--card);color:inherit;cursor:pointer;padding:20px}.al-empty b{font-size:1.1rem}.al-empty span{color:var(--muted);font-size:.92rem}.al-empty .mo{display:none}.al-empty:hover{border-color:var(--gold)}
.al-fab{display:none}.al-sel{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + var(--alup,0px) + env(safe-area-inset-bottom));z-index:21;display:flex;align-items:center;gap:12px;width:min(620px,calc(100vw - 24px));background:var(--card);border:1px solid var(--line);border-radius:16px;box-shadow:0 8px 28px rgba(15,21,36,.2);padding:9px 10px 9px 18px}.al-sel span{flex:1}.al-sel b{white-space:nowrap}.al-sel b small{font-weight:500;color:var(--muted);margin-left:4px}.al-sel .b3:disabled{opacity:.4}.al-sel .no{border-color:var(--no);color:var(--no)}.al-x{border:0;background:none;color:var(--muted);font-size:1.05rem;padding:8px 10px}
.picking .al-ph{padding-bottom:90px}
.al-dlg{position:fixed;inset:0;height:fit-content;z-index:81;border:0;border-radius:16px;padding:0;width:min(400px,calc(100vw - 32px));margin:14vh auto auto;background:var(--card);color:var(--ink);box-shadow:0 18px 50px rgba(15,21,36,.32)}.al-dlg::backdrop{background:rgba(15,21,36,.45)}.al-dlg .in0{padding:20px}.al-dlg h3{margin:0 0 12px}.al-dlg .in{font-size:16px}.al-dlg p{margin:10px 0 0}.al-dr{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}.al-dr .b3:disabled{opacity:.45}.al-bar{height:6px;border-radius:3px;background:var(--line);overflow:hidden}.al-bar i{display:block;height:100%;width:0;background:var(--gold);transition:width .3s}
#albUp{position:fixed;left:50%;transform:translateX(-50%);bottom:0;z-index:22;padding-bottom:calc(16px + env(safe-area-inset-bottom));max-width:calc(100vw - 24px)}#albUp>div{position:relative;display:flex;align-items:center;gap:14px;background:#16213d;color:#fff;border-radius:14px;padding:10px 14px 12px 18px;overflow:hidden;box-shadow:0 6px 22px rgba(0,0,0,.26);font-size:.92rem}#albUp b{display:block;font-weight:600;font-variant-numeric:tabular-nums;min-width:9.5em}#albUp small{display:block;font-size:.8rem;line-height:1.4;color:#c8d0e2}#albUp small:empty{display:none}#albUp button{border:0;background:none;color:#e6c784;font-weight:700;padding:3px 4px;white-space:nowrap}#albUp i{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.14)}#albUp s{display:block;height:100%;background:#e6c784;transition:width .2s}
#albDrop{position:fixed;z-index:70;pointer-events:none;display:grid;place-items:center;font-weight:700;color:#fff;text-align:center}#albDrop.full{inset:14px;border:3px dashed #e6c784;border-radius:20px;background:rgba(20,33,61,.86);font-size:1.5rem;padding:20px}#albDrop.tip{left:50%;bottom:34px;transform:translateX(-50%);background:#14213d;border:2px dashed #e6c784;border-radius:14px;padding:14px 26px;font-size:1.05rem}
.al-v{position:fixed;inset:0;z-index:80;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;border:0;padding:0;overflow:hidden;background:rgba(9,12,22,var(--bg,1));color:#fff;user-select:none;-webkit-user-select:none;outline:0}.al-v::backdrop{background:none}.al-v .vw{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:default}.al-v.zm .vw{cursor:grab}.al-v .vk{position:absolute;inset:0}.al-v .vs{position:absolute;top:0;width:100%;height:100%;overflow:hidden}.al-v .vz{position:absolute;inset:0;transform-origin:50% 50%}
.al-v img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:contain;-webkit-touch-callout:default}.al-v .hi{opacity:0;transition:opacity .18s}.al-v .hi.ok{opacity:1}
.al-v .vt{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:6px;padding:calc(10px + env(safe-area-inset-top)) 12px 26px 20px;background:linear-gradient(rgba(9,12,22,.72),transparent);pointer-events:none;transition:opacity .2s}.al-v .vt>*{pointer-events:auto}.al-v .vc{flex:1;min-width:0;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}.al-v .vc b{margin-right:8px}.al-v .vc span{font-size:.86rem;opacity:.8}.al-v em{font-style:normal;font-size:.86rem;opacity:.8;font-variant-numeric:tabular-nums;margin-right:10px;white-space:nowrap}
.al-v button{border:0;background:rgba(255,255,255,.12);color:#fff;border-radius:10px;padding:8px 14px;font-weight:600;font-size:.92rem;white-space:nowrap}.al-v .vx{background:none;font-size:1.25rem;padding:6px 12px}.al-v button:focus-visible{outline:2px solid #e6c784}.al-v .va{position:absolute;top:50%;transform:translateY(-50%);width:54px;height:86px;padding:0 0 6px;font-size:2.5rem;line-height:1;font-weight:300;background:none;opacity:.75}.al-v .va:hover{opacity:1;background:rgba(255,255,255,.1)}.al-v .va.l{left:10px}.al-v .va.r{right:10px}.al-v.bare .vt{opacity:0}.al-v.bare .vt>*{pointer-events:none}
.al-v .vm{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:90vw;margin:0;background:rgba(30,36,48,.94);padding:11px 20px;border-radius:14px;font-weight:600;font-size:.93rem;text-align:center;opacity:0;pointer-events:none;transition:opacity .2s}.al-v .vm.on{opacity:1}
@media (hover:none){.al-v .va{display:none}}
@media (max-width:760px){.al-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 12px}.al-card .cv{border-radius:12px;margin-bottom:7px}.al-card b{font-size:.95rem}.al-card small{font-size:.79rem}.al-hd{margin-bottom:14px;gap:10px 12px}.al-top{position:relative}.al-top>div:first-child{flex:1 1 100%}.al-top .al-bt{position:absolute;right:0;top:0}.adm .al-top .al-bt{position:static}.al-one>div:first-child{flex:1 1 100%}.al-one .al-bt{gap:4px 14px}.al-one .al-bt .b3{position:absolute;right:0;top:0;padding:7px 14px}.al-top .al-bt .b3{padding:8px 14px}.al-top p{margin-top:8px}.picking .al-one .al-bt .b3{display:none}.alb.one{position:relative}
.alb.one{padding-bottom:70px}.al-ph{margin-left:-16px;margin-right:-16px}.al-d{margin:0 0 6px 2px}.al-g:first-child .al-d{margin-left:16px}.al-r.hd{margin-top:15px}.ph{border-radius:0}.ph span{font-size:.74rem;padding:18px 6px 3px}.al-upb{display:none}.al-empty{width:auto;margin:0 16px;min-height:200px;width:calc(100% - 32px)}.al-empty .pc{display:none}.al-empty .mo{display:block}
.al-fab{display:block;position:fixed;right:16px;bottom:calc(18px + var(--alup,0px) + env(safe-area-inset-bottom));z-index:20;border:0;border-radius:999px;background:#14213d;color:#fff;font-weight:700;font-size:1rem;padding:14px 22px;box-shadow:0 6px 20px rgba(15,21,36,.32)}body:has(.al-fab:not([hidden])) #toast{bottom:calc(84px + var(--alup,0px) + env(safe-area-inset-bottom))}.al-sel{gap:8px;padding:8px 6px 8px 14px;bottom:calc(12px + var(--alup,0px) + env(safe-area-inset-bottom))}.al-sel b small{display:none}.al-sel .b3{padding:8px 12px}
.al-v .vt{padding-left:14px;gap:5px}.al-v .vt button{padding:7px 11px;font-size:.86rem}.al-v .vt .vx{padding:4px 8px;font-size:1.2rem}.al-v .vc b,.al-v .vc span{display:block;overflow:hidden;text-overflow:ellipsis}.al-v .vc span{font-size:.78rem}.al-v em{margin-right:4px;font-size:.8rem}}
@media (max-width:760px) and (prefers-color-scheme:dark){:root:not([data-theme="light"]) .al-fab{background:#e6c784;color:#14213d}}
@media print{#albUp,.al-fab,.al-sel{display:none}}`;
  document.head.append(st);
  navShow(); if (on()) list();
})();

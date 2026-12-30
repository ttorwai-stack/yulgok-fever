
/* ═════════ 생활관 방 배정(12.19) — 10월 「율곡연수원 숙소 배정」(roomassign)을 연수생 앱에 옮김 ═════════
   관리자: 미래인재 운영 [생활관] 탭(PC) — 설정 · 신청 현황 · 배정(배치도 끌어 옮기기, 한글 배치도·카드키 수불부)
   연수생: [생활관] 화면 — 성별 → 숙박/출퇴근·유형 → 같은 방 희망 → 확정 뒤 내 방 */
(function () {
  const css = `
.rmw{--m:#2b6cb0;--m-bg:#e6f0fb;--f:#b83280;--f-bg:#fbe8f3;--ok:#1f8a4c;--ok-bg:#e4f5ea;--warn:#a26a10;--warn-bg:#fdf3dc;--bad:#c0392b;--bad-bg:#fbe9e7}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .rmw{--m:#7fb2f0;--m-bg:#1c2c3f;--f:#f08fc3;--f-bg:#3b2232;--ok:#5fd18d;--ok-bg:#1b3326;--warn:#e7b85c;--warn-bg:#382e17;--bad:#ff8a7a;--bad-bg:#3d2320}}
:root[data-theme="dark"] .rmw{--m:#7fb2f0;--m-bg:#1c2c3f;--f:#f08fc3;--f-bg:#3b2232;--ok:#5fd18d;--ok-bg:#1b3326;--warn:#e7b85c;--warn-bg:#382e17;--bad:#ff8a7a;--bad-bg:#3d2320}
.rmw .rsub{display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap}
.rmw .rsub button{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:5px 14px;font-weight:700;color:var(--ink)}
.rmw .rsub button.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}
.rmw .rstat{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.rmw .rstat b{font-size:1.05rem}
.rmw .pill{display:inline-block;border-radius:999px;padding:2px 10px;font-size:.8rem;font-weight:700;background:var(--paper);border:1px solid var(--line);color:var(--muted);white-space:nowrap}
.rmw .pill.ok{background:var(--ok-bg);color:var(--ok);border-color:transparent}.rmw .pill.warn{background:var(--warn-bg);color:var(--warn);border-color:transparent}
.rmw .rrow{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.rmw .rrow label{display:inline-flex;gap:6px;align-items:center}
.rmw .rsec{margin:0 0 14px}.rmw .rsec h3{font-size:1rem;margin:0 0 8px}
.rmw table{border-collapse:collapse;width:100%}.rmw th,.rmw td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;font-size:.9rem;vertical-align:middle}
.rmw th{font-weight:700;color:var(--muted);white-space:nowrap}.rmw td select.in{min-height:32px;padding:3px 6px}
.rmw tr.dirty td{background:var(--warn-bg)}
.rmw .optrow{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid var(--line)}
.rmw .in{width:auto;min-height:34px;padding:5px 9px}.rmw #rmQ{width:100%}.rmw td select.in{min-width:84px}.rmw .optrow input.in{min-width:0}.rmw .optrow select.in{flex:0 0 auto}.rmw .b2.mini{min-height:30px;padding:2px 9px}
.rmw .warnlist{margin:6px 0 0;padding-left:18px;font-size:.88rem;color:var(--warn)}
.rmw .rtag{display:inline-flex;align-items:center;gap:3px;padding:3px 9px;margin:2px;border-radius:999px;border:1px solid var(--line);background:var(--paper);cursor:grab;user-select:none;-webkit-user-select:none;font-size:.85rem;touch-action:manipulation;white-space:nowrap;color:var(--ink)}
.rmw .rtag.M{border-color:var(--m);color:var(--m)}.rmw .rtag.F{border-color:var(--f);color:var(--f)}
.rmw .rtag.pin::before{content:"📌";font-size:.7rem}.rmw .rtag small{color:var(--muted);font-size:.7rem}
.rmw .rtag.sel{outline:2px solid var(--acc)}.rmghost{position:fixed;z-index:9999;pointer-events:none;transform:translate(-50%,-60%);opacity:.9}
.rmw .pool{min-height:40px;border:1px dashed var(--line);border-radius:10px;padding:6px}.rmw .pool.over{background:var(--acc-t)}
.rmw .floorbox{margin-bottom:14px}.rmw .floorbox h3{margin:0 0 6px;font-size:1rem}
.rmw .plan{--wall:#6b7580;--gray:#dfe3e8;--yellow:#fff1a8;--cw:86px;--ch:118px;overflow-x:auto;padding:2px 2px 4px}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .rmw .plan{--wall:#9aa5b1;--gray:#2c3540;--yellow:#4d4519}}
:root[data-theme="dark"] .rmw .plan{--wall:#9aa5b1;--gray:#2c3540;--yellow:#4d4519}
.rmw .plan.sm{--cw:24px;--ch:52px}
.rmw .pgrid{display:grid;grid-template-columns:repeat(11,var(--cw));grid-template-rows:var(--ch) 26px var(--ch);gap:4px;width:max-content}
.rmw .pfix{min-width:0;overflow:hidden;font-size:12px;color:var(--muted);display:flex;align-items:flex-start;justify-content:flex-start;padding:4px 5px}
.rmw .pfix .plabel{font-weight:600}
.rmw .pfix.pbox{border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}
.rmw .pfix.pbox.M{background:var(--m-bg)}.rmw .pfix.pbox.F{background:var(--f-bg)}
.rmw .pfix.pbox.off{background:var(--gray);color:var(--muted)}.rmw .pfix.pbox.yellow{background:var(--yellow);color:var(--ink)}
.rmw .pfix.popen .plabel{font-weight:400}.rmw .pfix.popen.entr{align-items:flex-end;justify-content:center;font-size:13px}
.rmw .pfix.plain{align-items:center;padding:0 6px}.rmw .pfix.plain .lift{font-style:italic;font-size:12px}
.rmw .pfix.stairs{padding:2px 6px}.rmw .stairsvg{width:100%;height:100%;display:block}.rmw .stairsvg line{stroke:var(--wall);stroke-width:1.2;vector-effect:non-scaling-stroke}
.rmw .room{border:1px solid var(--line);border-radius:8px;padding:4px 5px;background:var(--card);overflow:hidden;min-width:0}
.rmw .room.over{outline:2px solid var(--acc)}.rmw .room.off{background:var(--gray)}
.rmw .room.gM{background-color:var(--m-bg)}.rmw .room.gF{background-color:var(--f-bg)}
.rmw .room.warn{border-color:var(--bad);box-shadow:0 0 0 1px var(--bad)}
.rmw .room.ondol .roomno::after{content:" 온돌";font-size:10px;color:var(--muted);font-weight:400}
.rmw .room.mine{outline:3px solid var(--acc);background-color:var(--acc-t)}.rmw .room.dim{opacity:.55}
.rmw .roomno{font-weight:700;font-size:13px;white-space:nowrap}.rmw .room .rcnt{float:right;font-size:11px;color:var(--muted)}
.rmw .room .rtag{display:flex;width:100%;margin:3px 0 0;padding:1px 7px;font-size:12px}.rmw .room .rtag small{display:none}
.rmw .room input[type=number]{width:44px;padding:1px 4px;min-height:0;border:1px solid var(--line);border-radius:6px;background:var(--paper);color:var(--ink)}
.rmw .plan.sm .ho,.rmw .plan.sm .metxt{display:none}.rmw .plan .me{font-size:13px;color:var(--acc);font-weight:800;margin-top:2px}.rmw .plan.sm .me{font-size:13px;text-align:center}
.rmw .plan.sm .pfix{font-size:7px;padding:1px;line-height:1.1}.rmw .plan.sm .plabel{font-weight:400;word-break:keep-all}.rmw .plan.sm .room{padding:1px;text-align:center}
.rmw .plan.sm .roomno{font-size:9px}.rmw .plan.sm .room.ondol .roomno::after{content:""}.rmw .plan.sm .pfix.plain .lift{font-size:7px}.rmw .plan.sm .pgrid{gap:2px}.rmw .plan.sm .room,.rmw .plan.sm .pfix.pbox{border-radius:4px}
/* 연수생 화면 */
.rmw .ropt{display:block;width:100%;text-align:left;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:12px;padding:12px 14px;margin:0 0 8px}
.rmw .ropt b{display:block;font-size:1rem}.rmw .ropt span{font-size:.85rem;color:var(--muted)}
.rmw .ropt.on{border:2px solid var(--acc);background:var(--acc-t)}
.rmw .rg2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.rmw .rg2 .btn{margin:0}
.rmw .cand{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}
.rmw .cand .why{font-size:.8rem;color:var(--muted)}.rmw .cand.dis{opacity:.5}.rmw .cand.choseMe .why{color:var(--ok)}
.rmw .rbig{font-size:2rem;font-weight:800;letter-spacing:-.01em;margin:2px 0 4px}
.rmw .rnote{border-radius:10px;padding:9px 12px;margin:0 0 10px;font-size:.9rem;background:var(--paper);border:1px solid var(--line)}
.rmw .rnote.ok{background:var(--ok-bg);border-color:transparent}.rmw .rnote.warn{background:var(--warn-bg);border-color:transparent}
.rmw .rchk{display:flex;gap:8px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}
.rmhome .rbig{font-size:1.4rem}
@media print{.rmw .noprint,#aTabs,.ahead,.ybrand{display:none!important}}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();

const RM_GN = { M: '남', F: '여', '': '미입력' };
const RM_STATUS = { none: '미응답', commute: '출퇴근', mate: '숙박(같은 방)', stay: '숙박', style: '숙박(유형)' };
const RM_SHORT = { snore: '코', sensitive: '예', late: '늦', early: '일', quiet: '조' };
const RM_KINDS = [['commute', '출퇴근(방 없음)'], ['stay', '숙박'], ['pick', '숙박 + 같은 방 고르기'], ['style', '숙박 + 생활 유형']];
const RM_TPL = { plan: 'room_plan.hwpx', key: 'room_cardkey.xlsx' };
const rmCap = (r, c) => r.cap || (r.type === 'ondol' ? c.ondolCap : c.perRoom);

/* 배치도(율곡연수원 생활관 숙소배치도 기준) */
function rmStair(wide) {
  let s = '';
  if (wide) { for (let i = 0; i < 7; i++) { const y = (6 + i * 10.5).toFixed(1); s += `<line x1="3" y1="${y}" x2="48" y2="${y}"/><line x1="52" y1="${y}" x2="97" y2="${y}"/>`; } s += '<line x1="50" y1="6" x2="50" y2="69"/>'; }
  else { for (let i = 0; i < 7; i++) { const x = (6 + i * 9.5).toFixed(1); s += `<line x1="${x}" y1="3" x2="${x}" y2="47"/><line x1="${x}" y1="53" x2="${x}" y2="97"/>`; } s += '<line x1="6" y1="50" x2="63" y2="50"/>'; }
  return `<svg class="stairsvg" viewBox="0 0 100 100" preserveAspectRatio="none"><title>계단</title>${s}</svg>`;
}
function rmPlan(f, cfg, cellFn, opt) {
  opt = opt || {};
  const byId = {}; cfg.rooms.forEach(r => { byId[r.id] = r; });
  const g = (cfg.floorGender && cfg.floorGender[f]) || ((f === 1 || f === 3) ? 'M' : 'F'), gn = g === 'M' ? '남자' : g === 'F' ? '여자' : '';
  const out = [], used = new Set();
  const cell = (col, span, row, rspan, inner, cls) => out.push(`<div class="pfix ${cls || ''}" style="grid-column:${col}/span ${span};grid-row:${row}/span ${rspan}">${inner}</div>`);
  const lab = t => `<span class="plabel">${t}</span>`;
  const room = (id, col, row) => {
    id = String(id); used.add(id); const r = byId[id];
    out.push(r ? cellFn(r).replace('<div class="room', `<div style="grid-column:${col};grid-row:${row}" class="room`) : `<div class="pfix pbox off" style="grid-column:${col};grid-row:${row}">${lab(id + '호')}</div>`);
  };
  const lift = '<span class="lift">◀ 승강기</span>';
  if (f === 1) {
    cell(1, 1, 1, 1, lab('남자 화장실'), 'pbox M'); cell(2, 1, 1, 1, lab('남자 샤워실'), 'pbox M'); cell(3, 3, 1, 2, '', 'popen');
    for (let j = 0; j < 5; j++) room(110 - j, 6 + j, 1);
    cell(11, 1, 1, 1, lab('준비실'), 'pbox off'); cell(1, 2, 2, 1, lift, 'plain');
    cell(1, 2, 3, 1, rmStair(true), 'stairs'); cell(3, 2, 3, 1, lab('▼ 현관'), 'popen entr'); cell(5, 1, 3, 1, lab('사감실'), 'pbox yellow');
    for (let j = 0; j < 5; j++) room(101 + j, 6 + j, 3);
    cell(11, 1, 3, 1, rmStair(false), 'stairs');
  } else {
    cell(1, 1, 1, 1, lab(gn + ' 화장실'), 'pbox ' + g); cell(2, 1, 1, 1, lab(gn + ' 샤워실'), 'pbox ' + g);
    cell(3, 1, 1, 2, lab(f === 4 ? '외부 출입구' : '이야기 나눔방'), 'popen');
    for (let n = 15; n >= 9; n--) room(f * 100 + n, 4 + (15 - n), 1);
    cell(11, 1, 1, 1, lab('준비실'), 'pbox off'); cell(1, 2, 2, 1, lift, 'plain'); cell(1, 2, 3, 1, rmStair(true), 'stairs');
    for (let n = 1; n <= 8; n++) room(f * 100 + n, 2 + n, 3);
    cell(11, 1, 3, 1, rmStair(false), 'stairs');
  }
  const extra = cfg.rooms.filter(r => r.floor === f && !used.has(r.id));
  extra.forEach((r, i) => out.push(cellFn(r).replace('<div class="room', `<div style="grid-column:${3 + i};grid-row:4" class="room`)));
  return `<div class="plan ${opt.sm ? 'sm' : ''}"><div class="pgrid" style="${extra.length ? 'grid-template-rows:var(--ch) 26px var(--ch) var(--ch)' : ''}">${out.join('')}</div></div>`;
}
/* 화면 폭에 맞춰 배치도 칸 크기 맞추기(폰은 한 화면에) */
function rmFit(root) {
  (root || document).querySelectorAll('.rmw .plan.fit').forEach(p => {
    const w = p.clientWidth - 4; let cw = Math.floor((w - 40) / 11); if (cw < 50) cw = Math.floor((w - 20) / 11);
    cw = Math.max(22, Math.min(cw, 86)); p.style.setProperty('--cw', cw + 'px'); p.style.setProperty('--ch', Math.round(Math.max(48, Math.min(cw * 1.4, 118))) + 'px'); p.classList.toggle('sm', cw < 50);
  });
}
addEventListener('resize', () => rmFit());

/* 끌어 옮기기(마우스·터치) + 눌러 고른 뒤 칸 누르기 */
const RmDnD = (() => {
  let s = null, ghost = null, over = null, sel = null;
  const clr = () => { document.querySelectorAll('.rmw .over').forEach(e => e.classList.remove('over')); over = null; };
  function begin(x, y) { s.dragging = true; ghost = s.el.cloneNode(true); ghost.classList.add('rmghost'); document.querySelector('.rmw').appendChild(ghost); move(x, y); }
  function move(x, y) {
    ghost.style.left = x + 'px'; ghost.style.top = y + 'px'; ghost.style.display = 'none'; const t = document.elementFromPoint(x, y); ghost.style.display = '';
    const d = t && t.closest('[data-rmdrop]'); if (d !== over) { clr(); if (d) { d.classList.add('over'); over = d; } }
    if (y < 70) scrollBy(0, -14); else if (y > innerHeight - 70) scrollBy(0, 14);
  }
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-rmdrag]'); if (!el || e.button > 0) return;
    s = { el, id: el.dataset.rmdrag, x: e.clientX, y: e.clientY, dragging: false, touch: e.pointerType === 'touch' };
    if (s.touch) s.timer = setTimeout(() => { if (s && !s.dragging) begin(s.x, s.y); }, 260);
  });
  document.addEventListener('pointermove', e => {
    if (!s) return;
    if (!s.dragging) { const d = Math.hypot(e.clientX - s.x, e.clientY - s.y); if (s.touch) { if (d > 10) { clearTimeout(s.timer); s = null; } return; } if (d > 5) begin(e.clientX, e.clientY); else return; }
    move(e.clientX, e.clientY);
  });
  document.addEventListener('touchmove', e => { if (s && s.dragging) e.preventDefault(); }, { passive: false });
  const fin = (e, cancel) => {
    if (!s) return; clearTimeout(s.timer); const t = s; s = null;
    if (t.dragging) { ghost.style.display = 'none'; const u = document.elementFromPoint(e.clientX, e.clientY), tg = (u && u.closest('[data-rmdrop]')) || over; ghost.remove(); ghost = null; clr(); if (!cancel && tg) { setSel(null); rmAdmDrop(t.id, tg.dataset.rmdrop); } }
    else if (!cancel) setSel(t.el);
  };
  document.addEventListener('pointerup', e => fin(e, false));
  document.addEventListener('pointercancel', e => fin(e, true));
  function setSel(el) {
    document.querySelectorAll('.rmw .rtag.sel').forEach(e => e.classList.remove('sel'));
    if (el && sel && sel.dataset.rmdrag === el.dataset.rmdrag && el.classList.contains('sel')) el = null;
    sel = el; if (el) { el.classList.add('sel'); toast('옮길 방(또는 미배정 칸)을 누르세요. 끌어다 놓아도 돼요'); }
  }
  document.addEventListener('click', e => {
    const z = e.target.closest('[data-rmdrop]'); if (!z || !sel || e.target.closest('[data-rmdrag],button,input,select')) return;
    const id = sel.dataset.rmdrag; setSel(null); rmAdmDrop(id, z.dataset.rmdrop);
  });
  return { clear() { setSel(null); } };
})();

/* ───────── 관리자 [생활관] 탭 ───────── */
let RMA = null, RMT = 'assign', RM_EDIT = null, RM_BASE = null, RM_PCH = {}, RM_MGRS = [], RM_UMODE = 'mine'; /* (12.21) RM_MGRS = 방 배정 맡은 사람(못 받았으면 null: 빈 명단으로 보이면 저장할 때 맡긴 사람이 모두 빠지므로 칸을 열지 않음, 12.30), RM_UMODE = 맡은 연수생 화면 '내 신청'|'방 배정' */
const rmIsAdm = () => !!(ME && ME.admin);
const rmDirty = () => !!RM_EDIT || Object.keys(RM_PCH).length > 0;
async function aRoom(fresh) {
  const B = $('#aBody');
  if (RMA && RMA.gen !== ADM_GEN) { RMA = null; RM_EDIT = null; RM_PCH = {}; }
  if (!RMA || fresh) {
    if (!RMA) B.innerHTML = '<p class="muted">불러오는 중…</p>';
    const at = ADM_TAB + '|' + ADM_GEN, gone = () => at !== ADM_TAB + '|' + ADM_GEN || !B || !B.isConnected; let r; // (12.30) 메뉴나 기수를 바꾼 뒤 늦게 온 답은 버림
    try { r = await Promise.all([api('apiRoomState', ADM_GEN), rmIsAdm() ? api('apiRoomMgrs', ADM_GEN).catch(() => null) : Promise.resolve([])]); } catch (e) { if (!gone()) B.innerHTML = `<p class="c-no">${esc(e.message)}${RE_BTN}</p>`; return; }
    if (gone()) return; [RMA, RM_MGRS] = r;
  }
  rmADraw();
}
function rmADraw() {
  if (!rmIsAdm() && RMT === 'cfg') RMT = 'assign';
  const S = RMA, c = S.config, ps = S.people, ch = S.choices, cnt = k => ps.filter(p => ((ch[p.id] || {}).status || 'none') === k).length;
  const stay = cnt('mate') + cnt('stay') + cnt('style'), assigned = Object.keys(S.assign).length;
  const head = `<div class="rstat noprint">
    <span class="pill ${c.open ? 'ok' : ''}">${c.open ? '신청 받는 중' : '신청 닫힘'}</span>
    <span class="pill ${S.published ? 'ok' : 'warn'}">${S.published ? '배정 공개 중' : '배정 비공개'}</span>
    ${c.deadline ? `<span class="small muted">마감 ${esc(c.deadline.replace('T', ' '))}${S.closed ? ' (지남)' : ''}</span>` : ''}
    <span class="small">명단 <b>${ps.length}</b> · 숙박 <b>${stay}</b> · 출퇴근 <b>${cnt('commute')}</b> · 미응답 <b>${cnt('none')}</b> · 배정 <b>${assigned}</b> · 성별 미입력 <b>${ps.filter(p => !p.gender).length}</b></span></div>
    <div class="rsub noprint">${[['assign', '배정'], ['status', '신청 현황'], ['cfg', '설정']].filter(x => rmIsAdm() || x[0] !== 'cfg').map(([k, l]) => `<button data-rt="${k}" class="${RMT === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const B = $('#aBody'); if (!B) return;
  B.innerHTML = `<div class="rmw">${head}<div id="rmIn">${RMT === 'cfg' ? rmVCfg() : RMT === 'status' ? rmVStatus() : rmVAssign()}</div></div>`;
  B.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { if (rmDirty() && !confirm('저장하지 않은 변경이 있어요. 버리고 옮길까요?')) return; RM_EDIT = null; RM_PCH = {}; RMT = b.dataset.rt; rmADraw(); });
  rmBind();
}
/* 설정 */
function rmVCfg() {
  const c = RM_EDIT || (RM_EDIT = null, RMA.config), floors = [...new Set(c.rooms.map(r => r.floor))].sort((a, b) => b - a);
  const gsel = f => `<select class="in" data-fg="${f}">${[['M', '남자 층'], ['F', '여자 층'], ['', '남녀 혼용']].map(([v, l]) => `<option value="${v}" ${(c.floorGender[f] || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const circ = '①②③④⑤⑥⑦⑧⑨⑩';
  return `<div class="rrow noprint" style="margin-bottom:12px"><button class="b2 pri" id="rmSave" ${rmDirty() ? '' : 'disabled'}>저장</button><span class="small muted" id="rmDirtyMsg">${rmDirty() ? '저장하지 않은 변경이 있어요' : '바꾼 뒤 저장을 누르세요'}</span></div>
  <div class="card rsec"><h3>방 배정 맡기기</h3>
    ${!RM_MGRS ? '<p class="small c-no" style="margin:0">맡긴 사람을 불러오지 못했어요. <button class="b2" id="rmMgRe">다시 불러오기</button></p>' : `<div class="rrow">${RMA.people.map(p => `<label><input type="checkbox" data-mg="${esc(p.id)}" ${RM_MGRS.includes(p.id) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('') || '<span class="small muted">명단이 없어요</span>'}</div>
    <div class="rrow" style="margin-top:8px"><button class="b2" id="rmMgSave">맡기기 저장</button><span class="small muted">고른 사람은 연수생 화면 [생활관]에서 배정·신청 현황·공개를 할 수 있어요. 설정과 지우기는 관리자만.</span></div>`}</div>
  <div class="grid2"><div>
   <div class="card rsec"><h3>신청</h3>
    <div class="rrow"><label><input type="checkbox" id="rmOpen" ${c.open ? 'checked' : ''}> 연수생에게 생활관 신청 화면 열기</label>
     <label>마감 <input type="datetime-local" class="in" id="rmDl" value="${esc(c.deadline || '')}"></label><button class="b2" id="rmDlX">마감 없음</button></div>
    <p class="small muted" style="margin:6px 0 0">열면 연수생 앱 첫 화면에 생활관 칸이 생겨요. 마감 뒤에는 연수생이 못 바꾸고, 담당자는 계속 고칠 수 있어요.</p></div>
   <div class="card rsec"><h3>배정 기준</h3>
    <div class="rrow"><label>방당 인원 <select class="in" id="rmPer">${[1, 2, 3, 4, 5, 6].map(n => `<option ${c.perRoom === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
     <label>온돌방 정원 <select class="in" id="rmOnd">${[1, 2, 3, 4, 5, 6, 8].map(n => `<option ${c.ondolCap === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
     <label><input type="checkbox" id="rmCross" ${c.allowCross ? 'checked' : ''}> 자리가 모자라면 다른 성별 층 빈방도 씀</label></div>
    <div class="rrow" style="margin-top:6px">미응답자 <label><input type="radio" name="rmUnd" value="exclude" ${c.undecided !== 'stay' ? 'checked' : ''}> 배정에서 빼기</label><label><input type="radio" name="rmUnd" value="stay" ${c.undecided === 'stay' ? 'checked' : ''}> 숙박으로 보고 배정</label></div>
    <p class="small muted" style="margin:6px 0 0">모든 방을 같은 인원으로 채우고, 나누어떨어지지 않는 인원만 작은 방으로 묶어요(3인실 기준 남는 1명은 2인실 둘). 그 안에서 생활 유형이 맞는 분끼리 같은 방이 돼요.</p></div>
   <div class="card rsec"><h3>연수생이 고르는 선택지</h3>
    ${c.options.map((o, i) => `<div class="optrow" data-oi="${i}"><label><input type="checkbox" data-ou ${o.use ? 'checked' : ''}> ${circ[i] || i + 1}</label>
     <input class="in" data-ot value="${esc(o.title)}" maxlength="40" style="flex:2;min-width:180px"><input class="in" data-od value="${esc(o.desc)}" maxlength="80" placeholder="설명" style="flex:3;min-width:160px">
     <select class="in" data-ok>${RM_KINDS.map(([v, l]) => `<option value="${v}" ${o.kind === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
     <button class="b2 mini" data-oa="up" ${i === 0 ? 'disabled' : ''}>↑</button><button class="b2 mini" data-oa="down" ${i === c.options.length - 1 ? 'disabled' : ''}>↓</button><button class="b2 mini" data-oa="del">빼기</button>
     ${o.kind === 'style' ? `<div class="rrow small" style="flex-basis:100%;padding-left:34px;gap:12px"><span class="muted">유형</span>${c.traits.map(t => `<label><input type="checkbox" data-tid="${t.id}" ${o.traits.includes(t.id) ? 'checked' : ''}>${esc(t.short)}</label>`).join('')}</div>` : ''}</div>`).join('')}
    <div class="rrow" style="margin-top:8px"><button class="b2" id="rmOptAdd">+ 선택지 추가</button></div></div>
  </div><div class="side">
   <div class="card rsec"><h3>층별</h3><table><thead><tr><th>층</th><th>성별</th><th>채움 순서</th><th>쓰는 방</th></tr></thead><tbody>
    ${floors.map(f => { const rs = c.rooms.filter(r => r.floor === f); return `<tr><td><b>${f}층</b></td><td>${gsel(f)}</td><td><input type="number" class="in" min="1" max="9" style="width:60px" data-fo="${f}" value="${c.floorOrder.indexOf(f) + 1}"></td><td>${rs.filter(r => r.use).length}/${rs.length}</td></tr>`; }).join('')}</tbody></table>
    <p class="small muted">채움 순서가 작은 층부터 채워요.</p></div></div></div>
  <div class="card rsec"><h3>방별 사용·정원</h3><div class="rrow" style="margin-bottom:6px"><button class="b2" data-ond="1">온돌방 모두 쓰기</button><button class="b2" data-ond="0">온돌방 모두 안 쓰기</button><span class="small muted">호수를 체크하면 사용. 정원을 비우면 기본값을 따라요.</span></div>
   ${floors.map(f => `<div class="floorbox"><h3>${f}층</h3>${rmPlan(f, c, r => `<div class="room ${r.use ? '' : 'off'} ${r.type === 'ondol' ? 'ondol' : ''}" data-rid="${r.id}"><label style="display:flex;gap:3px;align-items:center"><input type="checkbox" data-ru ${r.use ? 'checked' : ''}><span class="roomno">${r.id}호</span></label><div class="small" style="margin-top:4px;font-size:11px">정원 <input type="number" min="1" max="8" data-rc value="${r.cap || ''}" placeholder="${rmCap(r, c)}"></div></div>`)}</div>`).join('')}</div>`;
}
/* 신청 현황 */
function rmVStatus() {
  const S = RMA, ps = S.people, byId = {}; ps.forEach(p => { byId[p.id] = p; });
  const tl = id => (S.config.traits.find(t => t.id === id) || {}).short || id;
  return `<div class="rrow noprint" style="margin-bottom:12px"><button class="b2 pri" id="rmSave" ${rmDirty() ? '' : 'disabled'}>저장</button><span class="small muted" id="rmDirtyMsg">${rmDirty() ? '저장하지 않은 변경이 있어요' : '성별·선택을 대신 고친 뒤 저장을 누르세요'}</span>
   <span style="flex:1"></span>${rmIsAdm() ? '<button class="b2" id="rmResetAll">신청·배정 모두 지우기</button>' : ''}</div>
   <div class="card"><div class="scroll" style="max-height:calc(100vh - 300px)"><table><thead><tr><th>번호</th><th>이름</th><th>소속</th><th>성별</th><th>선택</th><th>같은 방 희망</th><th>생활 유형</th><th>메모</th><th>고친 때</th></tr></thead><tbody>
   ${ps.map(p => { const k = Object.assign({ status: 'none', mates: [], traits: [] }, S.choices[p.id] || {}), pc = RM_PCH[p.id] || {}, g = pc.gender !== undefined ? pc.gender : p.gender, s = pc.status !== undefined ? pc.status : k.status;
     const mates = (k.mates || []).map(id => { const o = S.choices[id] || {}; const mu = ['mate', 'stay', 'style'].includes(o.status) && (o.mates || []).includes(p.id); return esc((byId[id] || {}).name || '?') + (mu ? ' ✔' : ' ⏳'); }).join(', ');
     return `<tr data-pid="${esc(p.id)}" class="${RM_PCH[p.id] ? 'dirty' : ''}"><td>${esc(p.no)}</td><td><b>${esc(p.name)}</b></td><td class="small">${esc(p.org)}</td>
      <td><select class="in" data-pg>${['', 'M', 'F'].map(v => `<option value="${v}" ${g === v ? 'selected' : ''}>${RM_GN[v]}</option>`).join('')}</select></td>
      <td><select class="in" data-ps>${Object.entries(RM_STATUS).map(([v, l]) => `<option value="${v}" ${s === v ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
      <td class="small">${mates}</td><td class="small">${(k.traits || []).map(tl).join(', ')}${k.sameWish ? ' · 같은 유형 희망' : ''}</td><td class="small">${esc(k.note || '')}</td><td class="small muted" style="white-space:nowrap">${esc((k.updatedAt || '').slice(5, 16))}</td></tr>`; }).join('') || '<tr><td colspan="9" class="muted">명단이 없습니다. [명단·대표 지정]에서 먼저 넣어 주세요.</td></tr>'}
   </tbody></table></div><p class="small muted">✔ 서로 고름(같은 방 확정) · ⏳ 상대가 아직 안 고름. 연수생이 신청하지 않으면 여기서 대신 정해 줄 수 있어요.</p></div>`;
}
/* 배정 */
function rmChip(p) {
  const k = RMA.choices[p.id] || {}, tr = (k.traits || []).map(t => RM_SHORT[t] || t[0]).join('');
  return `<span class="rtag ${p.gender} ${RMA.pins[p.id] ? 'pin' : ''}" data-rmdrag="${esc(p.id)}" title="${esc(p.org)}${tr ? ' · ' + tr : ''}">${esc(p.name)}${tr ? `<small>${tr}</small>` : ''}</span>`;
}
function rmVAssign() {
  const S = RMA, c = S.config, byId = {}; S.people.forEach(p => { byId[p.id] = p; });
  const rooms = {}; Object.keys(S.assign).forEach(id => { (rooms[S.assign[id]] = rooms[S.assign[id]] || []).push(id); });
  const floors = [...new Set(c.rooms.map(r => r.floor))].sort((a, b) => b - a), bad = {}; S.warnings.forEach(w => { if (w.room) bad[w.room] = 1; });
  const un = S.unplaced.map(id => byId[id]).filter(Boolean);
  return `<div class="card noprint"><div class="rrow">
    <button class="b2 pri" id="rmRun">자동 배정(📌 고정 유지)</button><button class="b2" id="rmRunAll">처음부터 다시(고정 풀기)</button>${rmIsAdm() ? '<button class="b2" id="rmClear">배정 지우기</button>' : ''}
    <button class="b2 ${S.published ? '' : 'pri'}" id="rmPub">${S.published ? '공개 취소' : '확정·연수생에게 공개'}</button>
    <span style="flex:1"></span><button class="b2" id="rmCsv">CSV</button><button class="b2" id="rmPrint">인쇄</button><button class="b2" id="rmHwpx">숙소배치도 한글</button><button class="b2" id="rmKey">카드키 수불부 엑셀</button></div>
    <p class="small muted" style="margin:8px 0 0">이름표를 끌어 다른 방에 놓으면 📌 고정돼서 자동 배정을 다시 해도 그대로예요. 자동 배정을 다시 하면 공개가 풀려요. 이름표를 누른 뒤 방을 눌러도 옮겨져요.</p></div>
   <div class="card"><b>배정 ${Object.keys(S.assign).length}명</b> / 숙박 대상 ${S.stayers.length}명
    ${S.warnings.length ? `<ul class="warnlist">${S.warnings.map(w => `<li>${esc(w.text)}</li>`).join('')}</ul>` : '<span class="small muted"> · 점검 결과 문제 없음</span>'}</div>
   <div class="card noprint"><h3 style="margin:0 0 6px;font-size:1rem">미배정 ${un.length}명</h3><div class="pool" data-rmdrop="pool">${un.map(rmChip).join('') || '<span class="small muted">없음 · 방에서 빼려면 이름표를 여기로 끌어 놓으세요</span>'}</div></div>
   ${floors.map(f => `<div class="card floorbox"><h3>${f}층 <span class="pill">${({ M: '남자 층', F: '여자 층', '': '혼용' })[c.floorGender[f] || '']}</span></h3>${rmPlan(f, c, r => {
     const occ = (rooms[r.id] || []).map(id => byId[id]).filter(Boolean), g = occ[0] ? occ[0].gender : '';
     return `<div class="room ${r.use ? '' : 'off'} ${r.type === 'ondol' ? 'ondol' : ''} ${g ? 'g' + g : ''} ${bad[r.id] ? 'warn' : ''}" data-rmdrop="room:${r.id}"><span class="roomno">${r.id}호</span><span class="rcnt">${occ.length}/${rmCap(r, c)}</span><div>${occ.map(rmChip).join('')}</div></div>`;
   })}</div>`).join('')}`;
}
async function rmAct(fn, ...a) { try { RMA = await api(fn, ADM_GEN, ...a); rmADraw(); return true; } catch (e) { toast(e.message, 4000); return false; } }
async function rmAdmDrop(id, target) {
  if (!RMA || ADM_TAB !== 'room') return;
  if (target === 'pool') { if (RMA.assign[id]) await rmAct('apiRoomMove', id, ''); return; }
  const rid = String(target).replace(/^room:/, ''); if (RMA.assign[id] === rid) return;
  const r = RMA.config.rooms.find(x => x.id === rid), occ = Object.keys(RMA.assign).filter(k => RMA.assign[k] === rid).length;
  if (r && occ >= rmCap(r, RMA.config) && !confirm(rid + '호는 정원(' + rmCap(r, RMA.config) + '명)이 찼어요. 그래도 넣을까요?')) return;
  await rmAct('apiRoomMove', id, rid);
}
function rmMark() { const b = $('#rmSave'), m = $('#rmDirtyMsg'); if (b) b.disabled = !rmDirty(); if (m) m.textContent = rmDirty() ? '저장하지 않은 변경이 있어요' : '바꾼 뒤 저장을 누르세요'; }
function rmEditCfg() { if (!RM_EDIT) { RM_EDIT = JSON.parse(JSON.stringify(RMA.config)); RM_BASE = JSON.parse(JSON.stringify(RMA.config)); } return RM_EDIT; }
/* (12.30) 설정은 통째로 저장되므로, 보내기 직전에 지금 설정을 다시 받아 칸마다 합침(TW). 같은 칸을 둘이 고쳤으면 물어보고, 그만두면 null */
async function rmMixCfg() {
  const b = RM_BASE, m = RM_EDIT, n = (await api('apiRoomState', ADM_GEN)).config, hit = [];
  const K = { open: '신청 화면 열기', courseName: '과정명', deadline: '마감', perRoom: '방당 인원', ondolCap: '온돌방 정원', allowCross: '다른 성별 층 빈방 쓰기', undecided: '미응답자', floorOrder: '층 채움 순서' }, ks = Object.keys(K);
  const r = TW.mix(TW.mark(b, ks), m, n, ks), v = r.v; r.hit.forEach(k => hit.push(K[k] + (k === 'floorOrder' ? '' : TW.cut(k === 'undecided' ? (n[k] === 'stay' ? '숙박으로 보고 배정' : '배정에서 빼기') : typeof n[k] === 'string' ? n[k].replace('T', ' ') : n[k]))));
  const fg = [b, m, n].map(c => c.floorGender || {}), fs = [...new Set(fg.flatMap(Object.keys))], g = TW.mix(TW.mark(fg[0], fs), fg[1], fg[2], fs); v.floorGender = g.v; g.hit.forEach(f => hit.push(f + '층 ' + ({ M: '남자 층', F: '여자 층' }[fg[2][f]] || '남녀 혼용')));
  const R = TW.list(b.rooms, m.rooms, n.rooms, ['use', 'cap', 'note']); v.rooms = R.v; R.hit.forEach(h => hit.push(h.n.id + '호 ' + ({ use: '사용', cap: '정원', note: '메모' })[h.k] + TW.cut(h.n[h.k])));
  const O = TW.list(b.options, m.options, n.options, ['title', 'desc', 'kind', 'traits', 'use']); v.options = O.v; if (O.hit.length) [...new Set(O.hit.map(h => h.n.title))].forEach(t => hit.push('선택지' + TW.cut(t)));
  return hit.length && !TW.ask('다른 사람이', '생활관 설정을', hit, '저장') ? null : v;
}
function rmBind() {
  const B = $('#aBody'), on = (id, f) => { const e = B.querySelector('#' + id); if (e) e.onclick = f; };
  on('rmSave', async () => {
    if (RMT === 'cfg' && RM_EDIT) await YBusy.track((async () => { let c; try { c = await rmMixCfg(); } catch (e) { toast(e.message, 4000); return; } if (c && await rmAct('apiRoomSaveCfg', c)) { const more = TW.h(c) !== TW.h(RM_EDIT); RM_EDIT = null; rmADraw(); toast(more ? '저장했어요. 그사이 다른 사람이 고친 것도 함께 남겼어요' : '저장했어요', more ? 5000 : 0); } })());
    else if (RMT === 'status') { const L = Object.keys(RM_PCH).map(id => Object.assign({ email: id }, RM_PCH[id])), was = RM_PCH; RM_PCH = {}; if (await rmAct('apiRoomSetChoices', L)) toast(L.length + '명 저장했어요'); else { RM_PCH = was; rmMark(); } /* 저장이 안 되면 바꾼 것을 그대로 두고 다시 저장할 수 있게 */ }
  });
  /* 설정 화면 */
  if (RMT === 'cfg') {
    const upd = f => { f(rmEditCfg()); rmMark(); };
    B.querySelectorAll('#rmIn input,#rmIn select').forEach(el => el.addEventListener('change', () => {
      if (el.hasAttribute('data-mg')) return;
      const c = rmEditCfg(), oi = el.closest('[data-oi]'), rr = el.closest('[data-rid]');
      if (el.id === 'rmOpen') c.open = el.checked; else if (el.id === 'rmDl') c.deadline = el.value; else if (el.id === 'rmPer') c.perRoom = +el.value; else if (el.id === 'rmOnd') c.ondolCap = +el.value;
      else if (el.id === 'rmCross') c.allowCross = el.checked; else if (el.name === 'rmUnd') c.undecided = el.value;
      else if (el.dataset.fg !== undefined) c.floorGender[el.dataset.fg] = el.value;
      else if (el.dataset.fo !== undefined) { const fl = [...new Set(c.rooms.map(r => r.floor))]; const ord = fl.map(f => [f, +(B.querySelector(`[data-fo="${f}"]`).value) || 9]); c.floorOrder = ord.sort((a, b) => a[1] - b[1]).map(x => x[0]); }
      else if (oi) { const o = c.options[+oi.dataset.oi]; if (el.hasAttribute('data-ou')) o.use = el.checked; else if (el.hasAttribute('data-ot')) o.title = el.value; else if (el.hasAttribute('data-od')) o.desc = el.value; else if (el.hasAttribute('data-ok')) { o.kind = el.value; if (o.kind !== 'style') o.traits = []; rmADraw(); } else if (el.dataset.tid) o.traits = [...oi.querySelectorAll('[data-tid]:checked')].map(x => x.dataset.tid); }
      else if (rr) { const r = c.rooms.find(x => x.id === rr.dataset.rid); if (el.hasAttribute('data-ru')) { r.use = el.checked; rr.classList.toggle('off', !r.use); } else if (el.hasAttribute('data-rc')) r.cap = el.value ? +el.value : null; }
      rmMark();
    }));
    on('rmMgRe', () => { if (rmDirty() && !confirm('저장하지 않은 변경이 있어요. 버리고 다시 불러올까요?')) return; RM_EDIT = null; RM_PCH = {}; aRoom(true); });
    on('rmMgSave', async () => { const L = [...B.querySelectorAll('[data-mg]')].filter(x => x.checked).map(x => x.dataset.mg); try { await YBusy.track((async () => { /* 명단을 통째로 저장 → 그사이 다른 사람이 넣거나 뺀 사람은 그대로 두고 내가 바꾼 것만 */ const was = RM_MGRS, n = await api('apiRoomMgrs', ADM_GEN); RM_MGRS = await api('apiRoomSetMgrs', ADM_GEN, n.filter(x => L.includes(x) || !was.includes(x)).concat(L.filter(x => !was.includes(x) && !n.includes(x)))); })()); B.querySelectorAll('[data-mg]').forEach(x => { x.checked = RM_MGRS.includes(x.dataset.mg); }); toast(RM_MGRS.length ? RM_MGRS.length + '명에게 맡겼어요' : '맡긴 사람을 모두 뺐어요'); } catch (e) { toast(e.message, 4000); } });
    on('rmDlX', () => { upd(c => { c.deadline = ''; }); $('#rmDl').value = ''; });
    on('rmOptAdd', () => { upd(c => c.options.push({ id: 'o' + Date.now().toString(36), title: '새 선택지', desc: '', kind: 'stay', traits: [], use: true })); rmADraw(); });
    B.querySelectorAll('[data-oa]').forEach(b => b.onclick = () => { const i = +b.closest('[data-oi]').dataset.oi; upd(c => { const o = c.options, a = b.dataset.oa; if (a === 'del') o.splice(i, 1); else { const j = a === 'up' ? i - 1 : i + 1; [o[i], o[j]] = [o[j], o[i]]; } }); rmADraw(); });
    B.querySelectorAll('[data-ond]').forEach(b => b.onclick = () => { upd(c => c.rooms.forEach(r => { if (r.type === 'ondol') r.use = b.dataset.ond === '1'; })); rmADraw(); });
  }
  if (RMT === 'status') {
    B.querySelectorAll('tr[data-pid] select').forEach(el => el.onchange = () => { const id = el.closest('tr').dataset.pid; const o = RM_PCH[id] || (RM_PCH[id] = {}); if (el.hasAttribute('data-pg')) o.gender = el.value; else o.status = el.value; el.closest('tr').classList.add('dirty'); rmMark(); });
    on('rmResetAll', async () => { if (confirm('이 기수의 생활관 신청과 배정을 모두 지울까요? (성별은 남겨요)')) { if (await rmAct('apiRoomReset', 'all')) toast('지웠어요'); } });
  }
  if (RMT === 'assign') {
    on('rmRun', async () => { if (!RMA.stayers.length) { toast('숙박 신청한 사람이 없어요'); return; } if (await rmAct('apiRoomRun', true)) toast('자동 배정했어요. 확인 뒤 공개해 주세요'); });
    on('rmRunAll', async () => { if (confirm('📌 고정을 모두 풀고 처음부터 다시 배정할까요?')) await rmAct('apiRoomRun', false); });
    on('rmClear', async () => { if (confirm('이 기수의 방 배정을 모두 지울까요? (신청 내용은 남아요)')) await rmAct('apiRoomReset', 'assign'); });
    on('rmPub', async () => { const v = !RMA.published; if (v && !Object.keys(RMA.assign).length) { toast('배정된 사람이 없어요'); return; } if (await rmAct('apiRoomPublish', v)) toast(v ? '공개했어요. 연수생 앱에서 자기 방이 보여요' : '공개를 취소했어요'); });
    on('rmCsv', rmCsv); on('rmPrint', () => print()); on('rmHwpx', rmHwpx); on('rmKey', rmKey);
  }
}
function rmName() { return '미래인재 ' + RMA.gen; }
function rmCsv() {
  const S = RMA, rows = [['방', '층', '번호', '성명', '성별', '소속']], rid = id => S.assign[id];
  S.people.filter(p => rid(p.id)).sort((a, b) => Number(rid(a.id)) - Number(rid(b.id)) || a.name.localeCompare(b.name, 'ko'))
    .forEach(p => rows.push([rid(p.id), (S.config.rooms.find(r => r.id === rid(p.id)) || {}).floor || '', p.no, p.name, RM_GN[p.gender], p.org]));
  const t = '\ufeff' + rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  YSave.file(new Blob([t], { type: 'text/csv' }), '생활관배정_' + rmName() + '.csv');
}
function rmZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  return YBusy.track(new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = () => ok(window.JSZip); s.onerror = () => no(new Error('파일 만드는 도구를 불러오지 못했어요')); document.head.appendChild(s); }), '준비 중');
}
async function rmHwpx() {
  const S = RMA, rooms = {};
  S.people.forEach(p => { const rid = S.assign[p.id]; if (!rid) return; const r = rooms[rid] || (rooms[rid] = { names: [], g: '' }); r.names.push(p.name); if (!r.g && p.gender) r.g = p.gender; });
  if (!Object.keys(rooms).length) { toast('배정된 사람이 없어요'); return; }
  if (!S.published && !confirm('아직 공개 전이에요. 지금 배정으로 파일을 만들까요?')) return;
  try {
    const Z = await rmZip(), res = await fetch(RM_TPL.plan); if (!res.ok) throw new Error('배치도 틀 파일을 불러오지 못했어요');
    const out = await PlanDoc.build(Z, await res.arrayBuffer(), { title: rmName(), subtitle: '연수생 ' + Object.keys(S.assign).length + '명', rooms });
    YSave.file(new Blob([out.bytes], { type: 'application/hwp+zip' }), '숙소배치도_' + rmName() + '.hwpx');
    toast(out.report.missing.length ? '만들었어요. 배치도에 없는 호실: ' + out.report.missing.join(', ') : '한글 파일을 만들었어요');
  } catch (e) { toast(e.message, 4000); }
}
async function rmKey() {
  const S = RMA, c = S.config;
  if (!S.people.length) { toast('명단이 없어요'); return; }
  let blank = 0;
  const rows = S.people.slice().sort((a, b) => (+a.no || 0) - (+b.no || 0) || a.name.localeCompare(b.name, 'ko')).map((p, i) => {
    const room = S.assign[p.id] ? String(S.assign[p.id]) : '', sc = (S.choices[p.id] || {}).status || 'none';
    const commute = !room && (sc === 'commute' || (sc === 'none' && c.undecided !== 'stay')); if (!room && !commute) blank++;
    return { num: p.no || i + 1, org: p.org, name: p.name, room: commute ? '출퇴근' : room };
  });
  if (!S.published && !confirm('아직 공개 전이에요. 지금 배정으로 수불부를 만들까요?')) return;
  try {
    const Z = await rmZip(), res = await fetch(RM_TPL.key); if (!res.ok) throw new Error('수불부 틀 파일을 불러오지 못했어요');
    const out = await CardKey.build(Z, await res.arrayBuffer(), { title: rmName() + ' 생활관 카드키 수불부', rows });
    YSave.file(new Blob([out.bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), '카드키수불부_' + rmName() + '.xlsx');
    toast('수불부를 만들었어요(' + out.rowsCount + '명)' + (blank ? ' · 방이 없는 숙박자 ' + blank + '명은 빈칸' : ''));
  } catch (e) { toast(e.message, 4000); }
}

/* ───────── 연수생 [생활관] 화면 ───────── */
let RMV = null, RMV_AT = 0, RMV_STEP = '', RMV_Q = '';
async function rmLoad(fresh) { if (!RMV || fresh || Date.now() - RMV_AT > 60000) { RMV = await api('apiRoomMine', ADM_GEN || ''); RMV_AT = Date.now(); } return RMV; }
function rmNavShow() { const b = document.querySelector('#tbm [data-t=room]'); if (b) b.style.display = RMV && (RMV.open || (ME && ME.rmMgr)) ? '' : 'none'; }
/* 첫 화면 칸(신청 열렸을 때만) */
async function roomHome() {
  try { await rmLoad(); } catch (e) { return; }
  const mg = !!(ME && ME.rmMgr && ME.st); rmNavShow(); if ((!RMV.open && !mg) || TAB !== 'home') return;
  const cols = document.querySelectorAll('#pg .hcol'), col = matchMedia('(max-width:760px)').matches ? cols[0] : cols[1]; /* 폰은 맨 위, PC는 오른쪽 칸 맨 위 */
  if (!col || document.querySelector('#pg .rmhome')) return;
  const v = RMV, c = v.choice || {};
  let body;
  if (!v.open) body = '<p class="small muted">방 배정을 맡았어요.</p>';
  else if (v.published) body = v.room ? `<p class="rbig">${v.room.floor}층 ${esc(v.room.id)}호</p><p class="small muted">${v.room.mates.length ? '같은 방 ' + v.room.mates.map(m => esc(m.name)).join(', ') : '혼자 써요'}</p>` : `<p>${c.status === 'commute' ? '출퇴근이라 배정된 방이 없어요.' : '배정된 방이 없어요. 담당자에게 문의해 주세요.'}</p>`;
  else if (!c.status || c.status === 'none') body = `<p>숙박 여부를 알려 주세요.${v.deadline ? ` <span class="small muted">마감 ${esc(v.deadline.replace('T', ' '))}</span>` : ''}</p>`;
  else body = `<p><b>${c.status === 'commute' ? '출퇴근' : '숙박'}</b>으로 신청했어요. <span class="small muted">배정이 확정되면 여기에 방이 보여요.</span></p>`;
  const s = document.createElement('section'); s.className = 'bx rmw rmhome';
  s.innerHTML = `<h2>🛏️ 생활관<button class="lk" data-go="room"${!v.open ? ' data-rmadm' : ''}>${!v.open ? '방 배정' : v.published ? '배치도 보기' : (!c.status || c.status === 'none') ? '신청하기' : '바꾸기'} ›</button></h2>${body}`;
  const ra = s.querySelector('[data-rmadm]'); if (ra) ra.addEventListener('click', () => { RM_UMODE = 'adm'; });
  col.insertBefore(s, col.firstChild);
}
async function renderRoom(fresh) {
  tbUser();
  const P = $('#pg');
  if (!RMV || fresh) P.innerHTML = `${prevBar()}<h1>🛏️ 생활관</h1><p class="empty">불러오는 중…</p>`;
  try { await rmLoad(fresh); } catch (e) { if (TAB === 'room') pgFail('🛏️ 생활관', e); return; }
  if (TAB !== 'room') return;
  rmNavShow();
  const mgr = !!(ME && ME.rmMgr && ME.st), bar = mgr ? `<div class="rsub noprint">${[['mine', '내 신청'], ['adm', '방 배정']].map(([k, l]) => `<button data-um="${k}" class="${RM_UMODE === k ? 'on' : ''}">${l}</button>`).join('')}</div>` : '';
  if (mgr && RM_UMODE === 'adm') { /* (12.21) 방 배정을 맡은 연수생: 관리자 배정 화면을 자기 기수로 */
    P.innerHTML = `${prevBar()}<div class="rmw"><h1>🛏️ 생활관</h1>${bar}</div><div id="aBody"></div><p class="stamp">${STAMP}</p>`;
    rmUModeBind(P); ADM_GEN = ME.st.gen; ADM_TAB = 'room'; aRoom(!!fresh); return;
  }
  P.innerHTML = `${prevBar()}<div class="rmw"><h1>🛏️ 생활관</h1>${bar}${rmUView()}</div><p class="stamp">${STAMP}</p>`;
  if (mgr) rmUModeBind(P);
  rmUBind(); rmFit(P);
}
function rmUModeBind(P) { P.querySelectorAll('[data-um]').forEach(b => b.onclick = () => { if (RM_UMODE === b.dataset.um) return; if (RM_UMODE === 'adm' && rmDirty() && !confirm('저장하지 않은 변경이 있어요. 버리고 옮길까요?')) return; RM_PCH = {}; RM_UMODE = b.dataset.um; renderRoom(b.dataset.um === 'adm'); }); }
function rmUView() {
  const v = RMV;
  if (!v.open) return '<p class="empty">아직 생활관 신청 기간이 아니에요. 열리면 첫 화면에 알려 드려요.</p>';
  const c = v.choice, pv = v.preview ? '<div class="rnote warn">관리자 미리보기예요. 신청은 연수생 계정에서만 돼요.</div>' : '';
  if (v.published) return pv + rmURoom();
  const dl = v.deadline ? `<div class="rnote ${v.closed ? 'warn' : ''}">신청 마감 <b>${esc(v.deadline.replace('T', ' '))}</b>${v.closed ? ' · 마감되어 바꿀 수 없어요. 배정이 확정되면 여기서 방을 볼 수 있어요.' : ' · 마감 뒤에는 바꿀 수 없어요'}</div>` : '';
  if (v.closed) return pv + dl + rmUDone(true);
  if (!v.me.gender) return pv + dl + `<section class="bx"><h2>성별을 골라 주세요</h2><p class="small muted">방을 나누는 데만 써요. 한 번 고르면 담당자만 바꿀 수 있어요.</p><div class="rg2"><button class="btn" data-rg="M">남</button><button class="btn" data-rg="F">여</button></div></section>`;
  if (RMV_STEP === 'cand') return pv + dl + rmUCand();
  if (RMV_STEP === 'choose' || c.status === 'none') return pv + dl + rmUChoose();
  return pv + dl + rmUDone(false);
}
function rmCurKey() {
  const c = RMV.choice, os = RMV.options; if (c.status === 'none') return '';
  const k = kind => (os.find(o => o.kind === kind) || {}).id || '';
  if (c.status === 'commute') return k('commute');
  const hit = os.find(o => o.kind === 'style' && o.traits.length === c.traits.length && o.traits.every(t => c.traits.includes(t)));
  return hit ? hit.id : k(c.mates.length ? 'pick' : 'stay');
}
function rmUChoose() {
  const cur = rmCurKey();
  return `<section class="bx"><h2>${esc(RMV.me.name)}님, 해당하는 것을 골라 주세요</h2><p class="small muted">생활 유형은 방을 나눌 때만 쓰고 다른 연수생에게는 보이지 않아요.</p>
   ${RMV.options.map(o => `<button class="ropt ${cur === o.id ? 'on' : ''}" data-ro="${esc(o.id)}"><b>${esc(o.title)}</b>${o.desc ? `<span>${esc(o.desc)}</span>` : ''}</button>`).join('')}
   ${RMV.choice.status !== 'none' ? '<button class="btn ghost" data-rs="done">취소</button>' : ''}</section>`;
}
function rmCandList() {
  const v = RMV, q = RMV_Q.trim(), mates = v.choice.mates, order = { choseMe: 0, stay: 1, undecided: 1, otherPending: 2, full: 3, commute: 4 };
  const L = v.candidates.filter(x => !q || x.name.includes(q) || x.org.includes(q)).sort((a, b) => order[a.state] - order[b.state] || a.name.localeCompare(b.name, 'ko'));
  return L.map(x => { const dis = ['full', 'commute'].includes(x.state), on = mates.includes(x.id);
    return `<div class="cand ${x.state} ${dis ? 'dis' : ''}"><div><b>${esc(x.name)}</b> <span class="small muted">${esc(x.org)}</span><div class="why">${x.state === 'choseMe' ? '💚 ' : ''}${esc(x.note)}</div></div>${dis ? '' : on ? `<button class="b3 gh" data-rum="${esc(x.id)}">취소</button>` : `<button class="b3" data-rm="${esc(x.id)}">고르기</button>`}</div>`; }).join('') || '<p class="empty">보여 줄 분이 없어요.</p>';
}
function rmUCand() {
  const v = RMV, by = {}; v.candidates.forEach(x => { by[x.id] = x; });
  const picked = v.choice.mates.map(id => by[id]).filter(Boolean);
  return `<section class="bx"><h2>같은 방을 쓰고 싶은 분이 있나요?</h2><p class="small muted">상대도 나를 골라야 같은 방이 확정돼요. 최대 ${v.maxMates}명, 같은 성별만 보여요. 없으면 바로 '다 골랐어요'를 누르세요.</p>
   ${picked.map(x => `<div class="rnote ${x.state === 'choseMe' ? 'ok' : ''}"><b>${esc(x.name)}</b> ${x.state === 'choseMe' ? '✔ 서로 골라서 같은 방 확정' : '⏳ 상대가 아직 나를 고르지 않았어요. 직접 알려 주세요'}</div>`).join('')}
   ${v.incoming.some(i => !v.choice.mates.includes(i)) ? '<div class="rnote ok">나를 고른 분이 있어요. 💚 표시된 분을 고르면 같은 방이 확정돼요.</div>' : ''}
   <input class="in" id="rmQ" placeholder="이름 찾기" value="${esc(RMV_Q)}" style="margin:6px 0"><div id="rmCand">${rmCandList()}</div>
   <div class="rg2" style="margin-top:12px"><button class="btn ghost" data-rs="choose">다시 고르기</button><button class="btn" data-rs="done">다 골랐어요</button></div></section>`;
}
function rmUDone(locked) {
  const v = RMV, c = v.choice, by = {}; v.candidates.forEach(x => { by[x.id] = x; });
  const stay = c.status !== 'commute' && c.status !== 'none', tl = id => (v.traits.find(t => t.id === id) || {}).label || id;
  const inc = v.incoming.filter(i => !c.mates.includes(i));
  if (c.status === 'none') return '<section class="bx"><p>신청하지 않고 마감되었어요. 방 배정은 담당자가 정해요.</p></section>';
  return `<section class="bx"><h2>✔ 신청했어요</h2><p class="rbig" style="font-size:1.5rem">${stay ? '숙박' : '출퇴근'}</p>
   ${stay && c.traits.length ? `<p class="small">생활 유형: ${c.traits.map(tl).map(esc).join(', ')}</p>` : ''}
   ${stay ? c.mates.map(id => { const x = by[id]; return x ? `<p class="small">같은 방 희망 <b>${esc(x.name)}</b> ${x.state === 'choseMe' ? '✔ 확정' : '⏳ 상대 대기'}</p>` : ''; }).join('') : ''}
   ${inc.length && !locked ? '<div class="rnote ok">나를 같은 방으로 고른 분이 있어요. [같은 방 고르기]에서 확인해 주세요.</div>' : ''}
   <p class="small muted">배정이 확정되면 이 화면과 첫 화면에서 내 방을 볼 수 있어요.</p>
   ${locked ? '' : `<div class="rg2"><button class="btn ghost" data-rs="choose">바꾸기</button>${stay ? '<button class="btn ghost" data-rs="cand">같은 방 고르기</button>' : ''}</div>`}</section>`;
}
function rmURoom() {
  const v = RMV;
  if (!v.room) return `<section class="bx"><p>${v.choice.status === 'commute' ? '출퇴근을 골라서 배정된 방이 없어요.' : '배정된 방이 없어요. 담당자에게 문의해 주세요.'}</p></section>`;
  return `<section class="bx"><p class="small muted">${esc(v.me.name)}님의 방</p><p class="rbig">${v.room.floor}층 ${esc(v.room.id)}호${v.room.type === 'ondol' ? ' <span class="pill">온돌</span>' : ''}</p>
   <p>같은 방 ${v.room.mates.length ? v.room.mates.map(m => `<b>${esc(m.name)}</b> <span class="small muted">${esc(m.org)}</span>`).join(', ') : '없음(혼자 써요)'}</p></section>
   <section class="bx" style="margin-top:14px"><h2>${v.room.floor}층 배치도</h2>${rmPlan(v.room.floor, { rooms: v.rooms }, r => `<div class="room ${r.id === v.room.id ? 'mine' : 'dim'} ${r.type === 'ondol' ? 'ondol' : ''}"><span class="roomno">${r.id}<span class="ho">호</span></span>${r.id === v.room.id ? '<div class="me">★<span class="metxt"> 내 방</span></div>' : ''}</div>`).replace('class="plan ', 'class="plan fit ')}</section>`;
}
async function rmSubmit(patch, msg) {
  if (RMV.preview) { toast('미리보기에서는 신청할 수 없어요'); return false; }
  const ch = Object.assign({}, RMV.choice, patch);
  try { RMV = await api('apiRoomSubmit', ch, ADM_GEN || ''); RMV_AT = Date.now(); if (msg) toast(msg); return true; } catch (e) { toast(e.message, 4000); return false; }
}
function rmUBind() {
  const P = $('#pg');
  P.querySelectorAll('[data-rg]').forEach(b => b.onclick = async () => { const g = b.dataset.rg; if (!confirm((g === 'M' ? '남' : '여') + '으로 저장할까요? 한 번 고르면 담당자만 바꿀 수 있어요.')) return; RMV_STEP = 'choose'; if (await rmSubmit({ gender: g })) renderRoom(); });
  P.querySelectorAll('[data-ro]').forEach(b => b.onclick = async () => {
    const o = RMV.options.find(x => x.id === b.dataset.ro); if (!o) return; const keep = RMV.choice;
    let patch, step = '';
    if (o.kind === 'commute') patch = { status: 'commute', mates: [], traits: [], sameWish: false };
    else if (o.kind === 'stay') patch = { status: 'stay', mates: keep.mates, traits: [], sameWish: false };
    else if (o.kind === 'pick') { patch = { status: 'stay', mates: keep.mates, traits: [], sameWish: false }; step = 'cand'; }
    else patch = { status: 'style', mates: [], traits: o.traits, sameWish: true };
    if (await rmSubmit(patch, step ? '' : '신청했어요')) { RMV_STEP = step; RMV_Q = ''; renderRoom(); }
  });
  P.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => { RMV_STEP = b.dataset.rs === 'done' ? '' : b.dataset.rs; renderRoom(); });
  const q = P.querySelector('#rmQ'); if (q) q.oninput = () => { RMV_Q = q.value; P.querySelector('#rmCand').innerHTML = rmCandList(); rmCandBind(); };
  rmCandBind();
}
function rmCandBind() {
  const P = $('#pg');
  P.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { const m = RMV.choice.mates; if (m.length >= RMV.maxMates) { toast('같은 방 희망은 최대 ' + RMV.maxMates + '명까지예요'); return; } if (await rmSubmit({ mates: m.concat(b.dataset.rm) })) renderRoom(); });
  P.querySelectorAll('[data-rum]').forEach(b => b.onclick = async () => { if (await rmSubmit({ mates: RMV.choice.mates.filter(x => x !== b.dataset.rum) })) renderRoom(); });
}

/* ───────── 숙소배치도 한글·카드키 수불부 엑셀 만들기(roomassign에서 그대로) ───────── */
// 숙소배치도 한글(hwpx) 만들기 — 원본 배치도 hwpx를 틀로 쓰고, 방 칸에 이름만 넣고 성별 색을 칠한다.
// 브라우저(Index.html에 같은 코드가 들어 있음)와 Node(시험)에서 같이 쓴다. JSZip 필요.
//
// 틀 규칙(숙소배치도.hwpx): 층마다 표 하나. 호실 칸("415호")과 그 아래 2개의 빈 칸(이름 칸)이 한 방.
// 색: 화장실(남)/화장실(여) 칸의 배경색을 그대로 호실 칸(호수 칸+이름 칸)에 칠한다.
var PlanDoc = (function () {
  'use strict';

  function escXml(s) { return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // 같은 태그가 중첩될 수 있는 요소의 최상위 범위
  function topLevel(xml, tag) {
    var re = new RegExp('<' + tag + '[\\s>]|</' + tag + '>', 'g'), out = [], depth = 0, start = -1, m;
    while ((m = re.exec(xml))) {
      if (m[0].charAt(1) !== '/') { if (depth === 0) start = m.index; depth++; }
      else { depth--; if (depth === 0) out.push([start, m.index + m[0].length]); }
    }
    return out;
  }
  function textOf(x) { return (x.match(/<hp:t>[^<]*<\/hp:t>/g) || []).map(function (t) { return t.replace(/<\/?hp:t>/g, ''); }).join(''); }
  function num(x, re) { var m = x.match(re); return m ? +m[1] : 0; }

  // 호실 칸의 배경색을 칠한 새 테두리 모양(borderFill)을 header.xml에 추가 → 새 id. 대각선은 지운다.
  function addFill(ctx, baseId, color) {
    var key = baseId + '|' + color; ctx.fills = ctx.fills || {};
    if (ctx.fills[key]) return ctx.fills[key];
    var m = ctx.header.match(new RegExp('<hh:borderFill id="' + baseId + '"[\\s\\S]*?</hh:borderFill>'));
    if (!m) return baseId;
    var ids = (ctx.header.match(/<hh:borderFill id="(\d+)"/g) || []).map(function (s) { return +s.match(/\d+/)[0]; });
    var nid = Math.max.apply(null, ids) + 1;
    var nb = m[0].replace(/id="\d+"/, 'id="' + nid + '"')
      .replace(/<hh:slash type="\w+"/, '<hh:slash type="NONE"').replace(/<hh:backSlash type="\w+"/, '<hh:backSlash type="NONE"')
      .replace(/<hc:fillBrush>[\s\S]*?<\/hc:fillBrush>/, '')
      .replace('</hh:borderFill>', '<hc:fillBrush><hc:winBrush faceColor="' + color + '" hatchColor="#999999" alpha="0"/></hc:fillBrush></hh:borderFill>');
    ctx.header = ctx.header.replace('</hh:borderFills>', nb + '</hh:borderFills>')
      .replace(/(<hh:borderFills itemCnt=")(\d+)(")/, function (x, a, v, b) { return a + (+v + 1) + b; });
    ctx.fills[key] = nid;
    return nid;
  }
  function faceColorOf(header, id, fallback) {
    var m = header.match(new RegExp('<hh:borderFill id="' + id + '"[\\s\\S]*?</hh:borderFill>'));
    var c = m && m[0].match(/faceColor="(#[0-9A-Fa-f]{6})"/);
    return c ? c[1] : fallback;
  }
  function setBorderFill(cell, id) { return cell.replace(/^(<hp:tc\b[^>]*borderFillIDRef=")\d+(")/, '$1' + id + '$2'); }

  // 칸의 첫 문단을 틀로 줄 수만큼 문단을 새로 만든다(줄 모양 정보는 한글이 다시 계산)
  function setCellLines(cell, lines) {
    var sl = cell.match(/<hp:subList\b[^>]*>/), slEnd = cell.indexOf('</hp:subList>');
    var inner = cell.slice(sl.index + sl[0].length, slEnd);
    var proto = inner.slice.apply(inner, topLevel(inner, 'hp:p')[0]);
    var open = proto.match(/^<hp:p\b[^>]*>/)[0];
    var cp = (proto.match(/charPrIDRef="(\d+)"/) || [0, '0'])[1];
    var paras = (lines.length ? lines : ['']).map(function (l) { return open + '<hp:run charPrIDRef="' + cp + '"><hp:t>' + escXml(l) + '</hp:t></hp:run></hp:p>'; }).join('');
    return cell.slice(0, sl.index + sl[0].length) + paras + cell.slice(slEnd);
  }

  function cellsOf(tbl) {
    return topLevel(tbl, 'hp:tc').map(function (r) {
      var x = tbl.slice(r[0], r[1]);
      return { s: r[0], e: r[1], xml: x, col: num(x, /colAddr="(\d+)"/), row: num(x, /rowAddr="(\d+)"/), rs: num(x, /rowSpan="(\d+)"/), cs: num(x, /colSpan="(\d+)"/), bf: num(x, /^<hp:tc\b[^>]*borderFillIDRef="(\d+)"/), text: textOf(x) };
    });
  }

  /**
   * data = { title: '연수명', subtitle: '연수생 N명, 운영자(강사) M명', rooms: { '415': { names: [...], g: 'M'|'F' } } }
   * 반환: { section, header, report: { filled: [호실…], missing: [호실…] } }
   */
  function fill(section, header, data) {
    var ctx = { header: header };
    var tbls = topLevel(section, 'hp:tbl');
    // 남/여 색: 화장실(남)·화장실(여) 칸의 배경색
    var color = { M: '#DFE6F7', F: '#EBDEF1' };
    tbls.forEach(function (r) {
      cellsOf(section.slice(r[0], r[1])).forEach(function (c) {
        var m = c.text.match(/화장실\s*\((남|여)\)/);
        if (m) color[m[1] === '남' ? 'M' : 'F'] = faceColorOf(header, c.bf, color[m[1] === '남' ? 'M' : 'F']);
      });
    });
    var filled = [], seen = {};
    var edits = [];   // [start, end, newText] (section 기준)
    tbls.forEach(function (r) {
      var tbl = section.slice(r[0], r[1]);
      var cells = cellsOf(tbl);
      var repl = [];
      cells.forEach(function (h) {
        var m = h.text.match(/^\s*(\d{3})\s*호/);
        if (!m || h.cs !== 1) return;
        seen[m[1]] = true;
        var room = data.rooms[m[1]];
        if (!room || !room.names || !room.names.length) return;
        var body = cells.filter(function (x) { return x.col === h.col && x.cs === 1 && x.row >= h.row + h.rs && !x.text.trim(); })
          .sort(function (a, b) { return a.row - b.row; }).slice(0, 2);
        var col = color[room.g === 'F' ? 'F' : 'M'];
        if (body.length === 0) {
          // 호실 칸 하나로 된 방(예: 1층 101호): 호수 아래 줄에 이름을 쓴다
          repl.push([h.s, h.e, setCellLines(setBorderFill(h.xml, addFill(ctx, h.bf, col)), [h.text.trim()].concat(room.names))]);
        } else {
          repl.push([h.s, h.e, setBorderFill(h.xml, addFill(ctx, h.bf, col))]);
          // 이름 칸: 첫 칸에 첫 사람, 둘째 칸에 나머지(한 칸에 여러 줄). 칸이 하나뿐이면 모두 그 칸에
          var groups = body.length >= 2 ? [room.names.slice(0, 1), room.names.slice(1)] : [room.names];
          groups.forEach(function (lines, i) {
            var b = body[i];
            repl.push([b.s, b.e, setCellLines(setBorderFill(b.xml, addFill(ctx, b.bf, col)), lines)]);
          });
        }
        filled.push(m[1]);
      });
      // 제목 표(연수명·인원)
      if (/숙소배치도/.test(textOf(tbl)) && data.title !== undefined) {
        var t = tbl.replace(/<hp:t>([^<]*)<\/hp:t>/g, function (x, tx) {
          if (/승진자과정|과정/.test(tx) && !/연수생/.test(tx)) return '<hp:t> ' + escXml(data.title) + '</hp:t>';
          if (/연수생/.test(tx)) return '<hp:t>' + escXml(data.subtitle || '') + '</hp:t>';
          return x;
        });
        repl.push([0, tbl.length, t]);
      }
      // 이 표의 변경을 뒤에서부터 적용
      repl.sort(function (a, b) { return b[0] - a[0]; });
      var out = tbl;
      var applied = [];
      repl.forEach(function (x) {
        if (applied.some(function (a) { return x[0] < a[1] && x[1] > a[0]; })) return;   // 겹치는 변경은 건너뜀(제목 표 전체 교체 vs 칸)
        out = out.slice(0, x[0]) + x[2] + out.slice(x[1]); applied.push(x);
      });
      edits.push([r[0], r[1], out]);
    });
    edits.sort(function (a, b) { return b[0] - a[0]; });
    var sec = section;
    edits.forEach(function (x) { sec = sec.slice(0, x[0]) + x[2] + sec.slice(x[1]); });
    var missing = Object.keys(data.rooms).filter(function (id) { return data.rooms[id].names && data.rooms[id].names.length && filled.indexOf(id) < 0; });
    return { section: sec, header: ctx.header, report: { filled: filled, missing: missing } };
  }

  var STORED = { 'mimetype': 1, 'version.xml': 1, 'Preview/PrvImage.png': 1 };

  // 틀 hwpx(ArrayBuffer/Uint8Array) + 데이터 → 새 hwpx(Uint8Array). 원본의 항목 순서·압축 방식을 그대로 따른다.
  function build(JSZip, templateBytes, data) {
    return JSZip.loadAsync(templateBytes).then(function (zip) {
      var names = Object.keys(zip.files).filter(function (n) { return !zip.files[n].dir; });
      return Promise.all([zip.file('Contents/section0.xml').async('string'), zip.file('Contents/header.xml').async('string')]).then(function (xs) {
        var r = fill(xs[0], xs[1], data);
        var out = new JSZip();
        var jobs = names.map(function (n) {
          if (n === 'Contents/section0.xml') return Promise.resolve(r.section);
          if (n === 'Contents/header.xml') return Promise.resolve(r.header);
          if (n === 'Preview/PrvText.txt') return Promise.resolve((data.title || '') + '\n' + (data.subtitle || ''));
          return zip.file(n).async('uint8array');
        });
        return Promise.all(jobs).then(function (datas) {
          names.forEach(function (n, i) { out.file(n, datas[i], { compression: STORED[n] ? 'STORE' : 'DEFLATE', createFolders: false }); });
          return out.generateAsync({ type: 'uint8array', createFolders: false, mimeType: 'application/hwp+zip' }).then(function (bytes) { return { bytes: bytes, report: r.report }; });
        });
      });
    });
  }

  return { build: build, fill: fill, topLevel: topLevel, cellsOf: cellsOf, textOf: textOf };
})();
// </PlanDoc>
// <CardKey>
// 생활관 카드키 수불부(엑셀) 만들기 — 실제 수불부 서식(template/카드키수불부_틀.xlsx)을 틀로 쓰고 제목·행만 채운다. JSZip 필요.
// 틀 구조: 1행 제목(A1:G1 병합), 2행 머리글, 3행~ 연수생별 행(연수번호·소속기관·이름·생활관 방번호·키수령·반납·비고). 서식(글꼴·테두리·열 너비·인쇄 설정)은 틀 그대로.
var CardKey = (function () {
  'use strict';
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function txt(ref, style, text) {
    return text === '' || text === undefined || text === null ? '<c r="' + ref + '" s="' + style + '"/>'
      : '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' + esc(text) + '</t></is></c>';
  }
  // rows: [{ num, org, name, room }] — 이미 정렬된 순서대로 들어간다. 방 번호는 문자열(칸이 텍스트 서식).
  function build(JSZip, templateBytes, data) {
    var rows = data.rows || [], last = Math.max(3, rows.length + 2);
    return JSZip.loadAsync(templateBytes, { createFolders: false }).then(function (zip) {
      return zip.file('xl/worksheets/sheet1.xml').async('string').then(function (sheet) {
        var head = /<row r="1"[\s\S]*?<\/row><row r="2"[\s\S]*?<\/row>/.exec(sheet);
        if (!head) throw new Error('수불부 틀 파일의 모양이 달라요');
        var h = head[0].replace(/<c r="A1" s="(\d+)" t="s"><v>\d+<\/v><\/c>/, function (m, s) { return txt('A1', s, data.title || '생활관 카드키 수불부'); });
        var body = '';
        rows.forEach(function (p, i) {
          var r = i + 3, isLast = i === rows.length - 1, s = isLast ? [11, 12, 12, 13, 14, 12, 15] : [6, 7, 7, 8, 10, 7, 9];
          body += '<row r="' + r + '" spans="1:7" ht="' + (p.room === '출퇴근' ? '24.75' : '21') + '" customHeight="1"' + (isLast ? ' thickBot="1"' : '') + '>' +
            '<c r="A' + r + '" s="' + s[0] + '"><v>' + p.num + '</v></c>' + txt('B' + r, s[1], p.org) + txt('C' + r, s[2], p.name) + txt('D' + r, s[3], p.room) +
            txt('E' + r, s[4], '') + txt('F' + r, s[5], '') + txt('G' + r, s[6], '') + '</row>';
        });
        sheet = sheet.replace(/<sheetData>[\s\S]*<\/sheetData>/, function () { return '<sheetData>' + h + body + '</sheetData>'; })
          .replace(/<dimension ref="[^"]*"\/>/, '<dimension ref="A1:G' + last + '"/>');
        zip.file('xl/worksheets/sheet1.xml', sheet, { createFolders: false });
        return zip.file('xl/workbook.xml').async('string').then(function (wb) {
          zip.file('xl/workbook.xml', wb.replace(/\$G\$70/g, '$G$' + last), { createFolders: false }); // 필터·인쇄 영역을 실제 행 수에 맞춘다
          return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        });
      });
    }).then(function (bytes) { return { bytes: bytes, rowsCount: rows.length }; });
  }
  return { build: build };
})();

/* 첫 화면이 먼저 그려졌으면 생활관 칸 붙이기 */
if (typeof ME !== "undefined" && ME && TAB === "home" && document.querySelector("#pg .hcol")) roomHome();

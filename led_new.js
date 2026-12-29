/* LEDUI-START 강사 대장 창(12.16) — 미래인재 일정 앱·강사 초빙 포털 공용. 대장 = 「강좌·강사 대장」 구글 시트(포털 서버 led_*)
   LedUI.open({ call:(fn,...a)=>Promise, q:'처음 검색어', t:'T번호(바로 열기)', title:'창 위 설명', via:'등록 경로',
                pickLabel:'이 강사로 정하기', onPick:async person=>{}, extra:(person)=>[{label, cls, run:async person=>{}}] }) */
const LedUI = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KINDS = ['현재', '겸직', '이전', ''];
  const css = `.ledm-ov{position:fixed;inset:0;background:rgba(10,14,22,.45);z-index:9000;display:flex;align-items:center;justify-content:center}
.ledm{background:var(--panel,var(--card,#fff));color:var(--ink,#1c2230);width:min(1040px,96vw);height:min(720px,92vh);border-radius:10px;display:flex;flex-direction:column;border:1px solid var(--line,#e2e5eb);font-size:13px}
.ledm-h{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid var(--line,#e2e5eb)}.ledm-h b{font-size:15px}.ledm-h .sp{flex:1}
.ledm .sub{color:var(--sub,#5b6476);font-size:12px}
.ledm-b{flex:1;display:grid;grid-template-columns:330px 1fr;min-height:0}
.ledm-l{border-right:1px solid var(--line,#e2e5eb);display:flex;flex-direction:column;min-height:0}
.ledm-q{display:flex;gap:6px;padding:10px}.ledm-q input{flex:1}
.ledm-list{flex:1;overflow:auto;padding:0 6px 6px}
.ledm-it{display:block;width:100%;text-align:left;padding:7px 8px;border:0;border-bottom:1px solid var(--line,#e2e5eb);background:none;color:inherit;cursor:pointer;font:inherit}
.ledm-it:hover{background:color-mix(in srgb,var(--acc,var(--pri,#2456d6)) 8%,transparent)}.ledm-it.on{background:color-mix(in srgb,var(--acc,var(--pri,#2456d6)) 15%,transparent)}
.ledm-it .n{font-weight:600}.ledm-it .t{float:right;color:var(--sub,#5b6476);font-size:11px}
.ledm-r{overflow:auto;padding:12px 16px}
.ledm-g{display:grid;grid-template-columns:72px 1fr 72px 1fr;gap:6px 10px;align-items:center;margin-bottom:10px}
.ledm-g label{color:var(--sub,#5b6476);font-size:12px}
.ledm input,.ledm select,.ledm textarea{font:inherit;color:inherit;background:transparent;border:1px solid var(--line,#e2e5eb);border-radius:6px;padding:5px 7px;min-width:0}
.ledm textarea{width:100%;resize:vertical}
.ledm button.b{font:inherit;color:inherit;background:transparent;border:1px solid var(--line,#e2e5eb);border-radius:6px;padding:5px 10px;cursor:pointer;white-space:nowrap}
.ledm button.b.pri{background:var(--acc,var(--pri,#2456d6));border-color:var(--acc,var(--pri,#2456d6));color:var(--accInk,var(--pri-ink,#fff));font-weight:600}
.ledm button.b:disabled{opacity:.5;cursor:default}
.ledm h4{margin:14px 0 6px;font-size:13px}
.ledm table{width:100%;border-collapse:collapse}.ledm td,.ledm th{border-bottom:1px solid var(--line,#e2e5eb);padding:4px 5px;text-align:left;font-size:12px;vertical-align:top}.ledm th{color:var(--sub,#5b6476);font-weight:500}
.ledm td input,.ledm td select{width:100%}
.ledm-f{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px;border-top:1px solid var(--line,#e2e5eb)}.ledm-f .msg{flex:1 1 280px;color:var(--sub,#5b6476)}#ledm-act{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;align-items:center}#ledm-role{padding:5px 6px;border:1px solid var(--line,#e2e5eb);border-radius:6px;background:transparent;color:inherit;font:inherit}.ledm-f .msg.bad{color:var(--bad,#c62828)}
.ledm-sp tr.on td{background:color-mix(in srgb,var(--acc,var(--pri,#2456d6)) 10%,transparent)}.ledm-sp tr{cursor:pointer}.ledm-sp td:first-child,.ledm-sp th:first-child{width:28px}.ledm-sp input[type=checkbox]{width:auto}
.ledm-mg{border:1px solid var(--acc,var(--pri,#2456d6));border-radius:6px;padding:8px 10px;margin:8px 0;display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}.ledm-mg input{flex:1 1 220px}.ledm-o input[type=checkbox]{width:auto;margin-top:7px}.ledm-o .gr{cursor:grab;color:var(--sub,#5b6476);user-select:none;padding-top:9px;touch-action:none}.ledm-o tr.drag td{background:color-mix(in srgb,var(--acc,var(--pri,#2456d6)) 14%,transparent)}.ledm-h2 td{vertical-align:middle}.ledm-h2 td input{border-color:transparent;padding:3px 5px;font-size:12px}.ledm-h2 td input:hover,.ledm-h2 td input:focus{border-color:var(--line,#e2e5eb)}
.ledm-dup{border:1px solid var(--warn,#b45309);border-radius:6px;padding:8px 10px;margin-bottom:10px}
@media (max-width:760px){.ledm-b{grid-template-columns:1fr}.ledm-l{max-height:40%}.ledm-g{grid-template-columns:64px 1fr}}`;
  let S = null;
  // 전화번호: 숫자만 쳐도 하이픈 자동(010-1234-5678, 02-123-4567, 031-123-4567, 1588-0000)
  function ledTel(raw) {
    const n = String(raw || '').replace(/[^0-9]/g, '').slice(0, 12);
    const sp = (a, b) => [n.slice(0, a), n.slice(a, a + b), n.slice(a + b)].filter(Boolean).join('-');
    if (/^1[5-9]/.test(n)) return n.length > 4 ? n.slice(0, 4) + '-' + n.slice(4, 8) : n;
    if (n.startsWith('02')) return n.length <= 2 ? n : n.length <= 9 ? sp(2, 3) : sp(2, 4);
    if (/^050/.test(n)) return n.length <= 4 ? n : n.length <= 11 ? sp(4, 3) : sp(4, 4);
    if (n.startsWith('0')) return n.length <= 3 ? n : n.length <= 10 ? sp(3, 3) : sp(3, 4);
    return n;
  }
  function open(o) {
    if (!document.getElementById('ledm-css')) { const st = document.createElement('style'); st.id = 'ledm-css'; st.textContent = css; document.head.appendChild(st); }
    close();
    S = { o, list: [], cur: null, form: null, dirty: false, busy: 0 };
    const ov = document.createElement('div'); ov.className = 'ledm-ov'; ov.id = 'ledm-ov';
    ov.innerHTML = `<div class="ledm" role="dialog" aria-label="강사 대장" tabindex="-1" style="outline:none"><div class="ledm-h"><b>강사 대장</b><span class="sub">${esc(o.title || '')}</span><span class="sp"></span><a class="sub" href="https://docs.google.com/spreadsheets/d/1LZL19YnDOeSllVNtRWhs0b161MypLj2fdBCDLRYo-tI/edit" target="_blank" rel="noopener">대장 시트 열기</a><button class="b" data-l="x">닫기</button></div>
<div class="ledm-b"><div class="ledm-l"><div class="ledm-q"><input id="ledm-q" placeholder="이름·소속·휴대폰 뒷자리" autocomplete="off"><button class="b" data-l="find">찾기</button></div><div class="ledm-list" id="ledm-list"><div class="sub" style="padding:8px">이름이나 소속으로 찾으세요.</div></div><div style="padding:8px 10px;border-top:1px solid var(--line,#e2e5eb)"><button class="b" data-l="new" style="width:100%">+ 대장에 없는 새 강사 등록</button></div></div>
<div class="ledm-r" id="ledm-r"><div class="sub">왼쪽에서 강사를 고르면 대장 정보가 여기 나옵니다. ${o.auto ? '맞는지 보고 [저장]이나 엔터를 누르면 대장과 일정에 한꺼번에 저장되고 창이 닫힙니다.' : '고친 내용은 [대장에 저장]을 눌러야 대장(구글 시트)에 들어가고, 일정 앱·초빙 포털이 모두 이 정보를 씁니다.'}</div></div></div>
<div class="ledm-f"><span class="msg" id="ledm-msg"></span><span id="ledm-act"></span></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', onClick); ov.addEventListener('change', e => { if (S && S.split && e.target.type === 'checkbox') { if (e.target.dataset.so) document.querySelectorAll('#ledm-r [data-sa]').forEach(x => { if (x.dataset.on === e.target.dataset.so) x.checked = e.target.checked; }); spMark(); } if (e.target.id === 'ledm-role' && S) { S.pk = +e.target.value; foot(); } }); ov.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.k === 'phone') { const v = ledTel(e.target.value); if (v !== e.target.value) e.target.value = v; } if (S && S.split) return; if (e.target.dataset.o === 'ck') { hint(); return; } if (e.target.closest('#ledm-mg')) return; if (e.target.id === 'ledm-q') { if (S && S.o.later && S.o.later.ready() && e.target.value.trim()) live(e.target.value.trim()); return; } if (e.target.closest('#ledm-r')) { S.dirty = true; if (e.target.dataset.o === 'kind') orgSort(); foot(); } }); ov.addEventListener('pointerdown', orgDrag);
    ov.addEventListener('keydown', e => { e.stopPropagation(); onKey(e); });
    // 창이 떠 있는 동안은 뒤 화면으로 키가 새지 않게(글자 칸 밖에서 누른 엔터·Esc도 이 창이 받음)
    if (!open.key) { open.key = 1; window.addEventListener('keydown', e => { const v = document.getElementById('ledm-ov'); if (!v || !S || v.contains(e.target)) return; e.stopImmediatePropagation(); onKey(e); }, true); }
    const q = ov.querySelector('#ledm-q'); q.value = o.q || ''; q.focus();
    if (o.t) load(o.t); else if (q.value.trim()) find();
    foot();
  }
  function onKey(e) {
    if (e.key === 'Escape') return askClose();
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || !S) return;
    const t = e.target, id = t && t.id;
    if (id === 'ledm-q') { e.preventDefault(); return find(); }
    if (id === 'ledm-mgn') { e.preventDefault(); return mgGo(); }
    if (S.split || S.busy || !S.cur || (t && t.closest && t.closest('button,a'))) return;
    e.preventDefault(); if (S.o.auto) use(); else save(false);
  }
  const focusBox = () => { const b = document.querySelector('#ledm-ov .ledm'); if (b) b.focus({ preventScroll: true }); };
  function close() { const ov = document.getElementById('ledm-ov'); if (ov) ov.remove(); S = null; }
  function askClose() { if (S && S.dirty && !confirmDirty()) return; close(); }
  function confirmDirty() { const m = $m(); if (S._armClose) return true; S._armClose = 1; setTimeout(() => { if (S) S._armClose = 0; }, 3000); m.className = 'msg bad'; m.textContent = '저장 안 한 내용이 있어요. 한 번 더 누르면 버리고 닫습니다.'; return false; }
  const $m = () => document.getElementById('ledm-msg');
  function msg(t, bad) { const m = $m(); if (m) { m.className = 'msg' + (bad ? ' bad' : ''); m.textContent = t || ''; } }
  async function run(label, fn) {
    if (!S) return; S.busy++; foot(); msg(label + '…');
    try { const r = await fn(); return r; } catch (e) { msg((e && e.message) || String(e), true); throw e; } finally { if (S) { S.busy--; foot(); } }
  }
  async function find() {
    const q = document.getElementById('ledm-q').value.trim(); if (!q) return;
    const L = await run('찾는 중', () => S.o.call('led_find', q)).catch(() => null); if (!L || !S) return;
    S.list = L; if (S.o.auto && !S.dirty) { if (L.length === 1) { list(); return load(L[0].t); } if (!L.length) { list(); newForm(q); msg('대장에 없는 강사입니다. 저장하면 새로 등록하고 넣습니다.'); return; } }
    msg(L.length ? L.length + '명 찾았어요' + (L.length >= 40 ? '(앞 40명만)' : '') : '대장에 없어요. 아래 [새 강사 등록]으로 넣으세요.');
    list();
  }
  // 대장을 미리 받아 두었으면 치는 대로 바로 목록이 나옴
  function live(q) { Promise.resolve(S.o.call('led_find', q)).then(L => { const i = document.getElementById('ledm-q'); if (!S || !i || i.value.trim() !== q) return; S.list = L; list(); if (!S.busy) msg(L.length ? L.length + '명' + (L.length >= 40 ? '(앞 40명만)' : '') : '대장에 없습니다. 엔터를 누르면 새 강사로 적습니다.'); }).catch(() => { }); }
  function list() {
    const el = document.getElementById('ledm-list'); if (!el) return;
    el.innerHTML = S.list.map(p => `<button class="ledm-it${S.cur && S.cur.t === p.t ? ' on' : ''}" data-l="pick" data-t="${esc(p.t)}"><span class="t">${esc(p.t)}${p.st === '임시' ? ' · 임시' : ''}</span><span class="n">${esc(p.name)}</span> <span class="sub">${esc([p.org, p.pos].filter(Boolean).join(' '))}</span><br><span class="sub">${p.phone ? '☎ ' + esc(p.phone) + ' · ' : ''}강의 ${p.n}건${p.last ? ' · 마지막 ' + esc(p.last) : ''}</span></button>`).join('') || '<div class="sub" style="padding:8px">찾은 강사가 없어요.</div>';
  }
  async function load(t) {
    const p = await run('불러오는 중', () => S.o.call('led_get', t)).catch(() => null); if (!p || !S) return;
    show(p); msg(''); focusBox();
  }
  // 대장에 없는 강사: 찾은 말에서 이름(맨 뒤 낱말)과 소속(앞)을 미리 채움
  function newForm(q) { const w = /\d/.test(q) ? [] : q.replace(/\(.*?\)/g, ' ').trim().split(/\s+/).filter(Boolean), name = w.pop() || ''; show({ t: '', name, phone: '', email: '', memo: '', orgs: w.length ? [{ org: w.join(' '), pos: '', kind: '현재' }] : [] }); focusBox(); }
  function show(p, dup) {
    S.split = null; S.cur = p; S.dirty = false; S.dup = dup || null;
    const isNew = !p.t, orgs = (p.orgs && p.orgs.length ? p.orgs : []).concat(isNew && !(p.orgs || []).length ? [{ org: '', pos: '', kind: '현재' }] : []);
    let h = '';
    if (dup) h += `<div class="ledm-dup"><b>${dup.exact ? '이름·휴대폰이 같은 강사가 이미 있어요.' : '이름이 같은 강사가 대장에 있어요. 같은 분인가요?'}</b><table>${dup.list.map(d => `<tr><td>${esc(d.t)}</td><td>${esc(d.name)}</td><td>${esc([d.org, d.pos].filter(Boolean).join(' '))}</td><td>${esc(d.phone || '휴대폰 없음')}</td><td>${d.last ? '마지막 ' + esc(d.last) : ''}</td><td><button class="b" data-l="pick" data-t="${esc(d.t)}">이 분이에요</button></td></tr>`).join('')}</table>${dup.exact ? '' : '<div style="margin-top:6px"><button class="b" data-l="force">다른 사람이에요 · 새로 등록</button></div>'}</div>`;
    // 메일 칸에 type·inputmode를 email(또는 url)로 두지 말 것: 윈도우 한글 입력기가 영어로 바뀌고 다음 소속 칸까지 영어로 남음(12.29 실측)
    h += `<div class="sub" style="margin-bottom:8px">${isNew ? '<b>새 강사</b> · 저장하면 T번호가 붙습니다' : `<b>${esc(p.t)}</b> · ${esc(p.st)}${p.first ? ' · 처음 등록 ' + esc(p.first) : ''}${p.via ? ' (' + esc(p.via) + ')' : ''}${p.keep ? ' · 보관 기한 ' + esc(p.keep) : ''}${p.upd ? ' · 고친 날 ' + esc(p.upd) : ''}`}</div>
<div class="ledm-g"><label>이름 *</label><input data-k="name" value="${esc(p.name)}"><label>휴대폰</label><input data-k="phone" inputmode="numeric" value="${esc(p.phone)}" placeholder="숫자만 입력 (같은 사람 확인용)"><label>메일</label><input data-k="email" value="${esc(p.email)}" placeholder="초빙 알림 메일"><label>메모</label><input data-k="memo" value="${esc(p.memo)}"></div>
<h4>소속·직위 <span class="sub">(현직이 맨 위, 그 아래로 최근 순. ⠿를 끌어 차례를 바꿉니다)</span></h4><div id="ledm-hint"></div><table class="ledm-o"><thead><tr><th style="width:22px"></th><th style="width:26px"></th><th style="width:44%">소속</th><th>직위</th><th style="width:84px">구분</th><th style="width:34px"></th></tr></thead><tbody id="ledm-orgs">${orgs.map(orgRow).join('')}</tbody></table><div id="ledm-mg"></div><button class="b" data-l="org+" style="margin-top:6px">+ 소속 더하기</button> <button class="b" data-l="mg" id="ledm-mgb" style="margin-top:6px" disabled title="같은 소속인데 이름이 조금 달라 갈라진 줄을 골라 하나로 합칩니다. 강의 이력은 그대로 따라갑니다">고른 소속 합치기</button>`;
    if (!isNew && (p.orgs || []).length + (p.hist || []).length > 1) h += ` <button class="b" data-l="split" style="margin-top:6px" title="이름이 같은 다른 분의 소속·강의가 섞여 있을 때, 그분 것만 골라 다른 강사 번호로 옮깁니다">동명이인 나누기</button>`;
    if (!isNew) h += `<h4>강의 이력 ${p.hist && p.hist.length ? p.hist.length + '건' : ''}</h4>` + (p.hist && p.hist.length ? `<table class="ledm-h2"><thead><tr><th style="width:96px">날짜</th><th>과정·기수</th><th>강좌</th><th style="width:24%">그때 소속 <span title="강의할 때의 소속입니다. 위에서 소속을 지워도 여기에는 남습니다. 눌러서 고칠 수 있습니다">ⓘ</span></th><th style="width:86px">상태</th></tr></thead><tbody>${p.hist.map(x => `<tr><td>${dt(x)}</td><td>${esc(crs(x))}</td><td>${esc(x.title || x.c)}</td><td><input data-ha="${esc(x.a)}" data-on="${esc(x.on || '')}" data-v="${esc(x.onT || '')}" value="${esc(x.onT || '')}" title="${esc(x.onT || '')}" list="ledm-ol" aria-label="그때 소속"></td><td>${esc(x.st)}</td></tr>`).join('')}</tbody></table><datalist id="ledm-ol">${(p.orgs || []).map(o => `<option value="${esc(o.org)}">`).join('')}</datalist>` : '<div class="sub">아직 없어요.</div>');
    document.getElementById('ledm-r').innerHTML = h;
    list(); foot(); hint();
  }
  // 동명이인 나누기(12.24): 다른 분의 소속·강의를 골라 새 번호(또는 같은 이름의 기존 번호)로 옮김. 소속을 고르면 그 소속의 강의도 함께 골라짐
  async function split() {
    const p = await run('불러오는 중', async () => { const [a, L] = await Promise.all([S.o.call('led_get', S.cur.t), S.o.call('led_find', S.cur.name)]); a._same = L.filter(x => x.t !== a.t && x.name.replace(/\s+/g, '') === a.name.replace(/\s+/g, '')); return a; }).catch(() => null); if (!p || !S) return;
    show(p); msg(''); S.split = p; const on = {}; p.orgs.forEach(o => { on[o.no] = o.org; });
    document.getElementById('ledm-r').innerHTML = `<div class="ledm-sp"><b>${esc(p.name)} ${esc(p.t)} · 동명이인 나누기</b><div class="sub" style="margin:4px 0 8px">다른 분의 것만 고르세요. 소속을 고르면 그 소속으로 배정된 강의도 함께 골라집니다. 휴대폰·메일·계좌는 ${esc(p.t)}에 남습니다.</div>
<h4>소속</h4><table><tbody>${p.orgs.map(o => `<tr><td><input type="checkbox" data-so="${esc(o.no)}" aria-label="${esc(o.org)}"></td><td>${esc([o.org, o.pos].filter(Boolean).join(' ') || '(빈칸)')}</td><td style="width:70px">${esc(o.kind)}</td></tr>`).join('')}</tbody></table>
<h4>강의 이력</h4><table><thead><tr><th></th><th style="width:90px">날짜</th><th>과정·기수</th><th>강좌</th><th>그때 소속</th><th style="width:90px">상태</th></tr></thead><tbody>${p.hist.map(x => `<tr><td><input type="checkbox" data-sa="${esc(x.a)}" data-on="${esc(x.on || '')}" aria-label="${esc(x.title || x.c)}"></td><td>${dt(x)}</td><td>${esc(crs(x))}</td><td>${esc(x.title || x.c)}</td><td>${esc(x.onT || on[x.on] || '')}</td><td>${esc(x.st)}</td></tr>`).join('')}</tbody></table>
<h4>옮길 곳</h4><select id="ledm-to"><option value="">새 강사 번호 만들기</option>${p._same.map(x => `<option value="${esc(x.t)}">${esc([x.t, x.name, x.org, x.pos].filter(Boolean).join(' '))}</option>`).join('')}</select></div>`;
    foot();
  }
  const spSel = k => [...document.querySelectorAll(`#ledm-r [data-${k}]:checked`)].map(x => x.dataset[k]);
  function spMark() { document.querySelectorAll('#ledm-r .ledm-sp tbody tr').forEach(r => { const c = r.querySelector('input[type=checkbox]'); if (c) r.classList.toggle('on', c.checked); }); const a = spSel('so').length, b = spSel('sa').length; msg(a || b ? `소속 ${a}곳·강의 ${b}건을 옮깁니다` : ''); foot(); }
  async function splitGo() {
    const r = await run('나누는 중', () => S.o.call('led_splitMove', { t: S.split.t, orgs: spSel('so'), as: spSel('sa'), to: document.getElementById('ledm-to').value })).catch(() => null); if (!r || !S) return;
    const br = x => ({ t: x.t, st: x.st, name: x.name, org: x.org, pos: x.pos, phone: x.phone, n: x.n, last: x.last });
    S.list = [br(r.to), br(r.from)].concat(S.list.filter(x => x.t !== r.to.t && x.t !== r.from.t));
    show(r.to); if (S.o.onSplit) { try { await S.o.onSplit(r); } catch (e) { } } if (!S) return; foot();
    msg(`나눴어요. ${r.from.t} ${r.from.org || ''}(강의 ${r.from.n}건) / ${r.to.t} ${r.to.org || ''}(강의 ${r.to.n}건)`);
  }
  // 날짜 없는 이력은 연도만. 과정명에 기수가 이미 있으면 되풀이하지 않음
  const dt = x => x.date ? esc(x.date) : x.when ? `<span class="sub">${esc(x.when)}년</span>` : '';
  const crs = x => { const c = String(x.course || ''), g = String(x.g || ''); return g && !new RegExp('(^|[^0-9])' + g + '\\)?$').test(c) ? c + ' ' + g : c; };
  // ── 소속 합치기(12.25): 같은 곳인데 점·띄어쓰기 등으로 갈라진 줄을 하나로. 저장할 때 강의 이력도 남는 줄로 옮겨짐 ──
  const okey = s => { s = String(s || '').replace(/\(주\)|㈜|주식회사/g, '').replace(/[\s.,·․・\-_()&]/g, '').toLowerCase().replace(/초등학교$/, '초').replace(/고등학교$/, '고').replace(/중학교$/, '중'); if (s.length > 6) s = s.replace(/^경기도교육청/, ''); const r = s.replace(/^경기도?/, ''); return r.length > 2 ? r : s; };
  const alike = (a, b) => { a = okey(a); b = okey(b); if (!a || !b) return false; if (a === b) return true; if (a.length > b.length) [a, b] = [b, a]; return a.length >= 4 && !/교육청$/.test(a) && (b.endsWith(a) || b.startsWith(a)); };
  const orgTrs = () => [...document.querySelectorAll('#ledm-orgs tr')].filter(t => t.dataset.del !== '1' && !t.dataset.into);
  const oval = (tr, k) => tr.querySelector(`[data-o=${k}]`).value.trim();
  function hint() {
    const el = document.getElementById('ledm-hint'); if (!el) return; const ts = orgTrs(); let g = null;
    for (const t of ts) { const s = ts.filter(x => x === t || alike(oval(x, 'org'), oval(t, 'org'))); if (s.length > 1) { g = s; break; } }
    el.innerHTML = g ? `<div class="ledm-mg"><span style="flex:1 1 260px"><b>같은 곳으로 보입니다.</b> ${g.map(t => esc(oval(t, 'org'))).join(' / ')}</span><button type="button" class="b" data-l="mgh">합치기</button></div>` : ''; el._g = g;
    const b = document.getElementById('ledm-mgb'); if (b) b.disabled = ts.filter(t => t.querySelector('[data-o=ck]').checked).length < 2;
  }
  function mgAsk(ts) {
    const nm = [...new Set(ts.map(t => oval(t, 'org')).filter(Boolean))].sort((a, b) => b.length - a.length), el = document.getElementById('ledm-mg'); S.mg = ts;
    document.getElementById('ledm-hint').innerHTML = '';
    el.innerHTML = `<div class="ledm-mg"><b>남길 소속 이름</b><input id="ledm-mgn" value="${esc(nm[0] || '')}" list="ledm-mgl"><datalist id="ledm-mgl">${nm.map(n => `<option value="${esc(n)}">`).join('')}</datalist><button type="button" class="b" data-l="mg0">취소</button><button type="button" class="b pri" data-l="mg1">${ts.length}줄을 하나로 합치기</button><span class="sub" style="flex-basis:100%">강의 이력은 하나도 지워지지 않고 합친 소속으로 따라갑니다. [${S.o.auto ? '저장' : '대장에 저장'}]을 눌러야 반영됩니다.</span></div>`;
    document.getElementById('ledm-mgn').focus();
  }
  function mgGo() {
    const ts = S.mg || [], name = document.getElementById('ledm-mgn').value.trim(); if (ts.length < 2) return; if (!name) { msg('남길 소속 이름을 적어 주세요.', true); return; }
    const keep = ts.find(t => t.dataset.no) || ts[0], rk = ['현재', '겸직', '', '이전'], nos = [keep.dataset.no || ''];
    const pos = ts.map(t => oval(t, 'pos')).find(Boolean) || '', kind = ts.map(t => oval(t, 'kind')).sort((a, b) => rk.indexOf(a) - rk.indexOf(b))[0];
    ts.forEach(t => { if (t === keep) return; if (t.dataset.no) { nos.push(t.dataset.no); keep.dataset.merge = [keep.dataset.merge, t.dataset.no, t.dataset.merge].filter(Boolean).join(','); t.dataset.into = '1'; t.style.display = 'none'; } else t.remove(); });
    (keep.dataset.merge || '').split(',').forEach(n => { if (n) nos.push(n); });
    ts[0].before(keep); keep.querySelector('[data-o=org]').value = name; keep.querySelector('[data-o=pos]').value = pos; keep.querySelector('[data-o=kind]').value = kind; keep.querySelector('[data-o=ck]').checked = false;
    document.querySelectorAll('#ledm-r [data-ha]').forEach(i => { if (i.dataset.on && nos.includes(i.dataset.on) && i.value === i.dataset.v) { i.value = name; i.dataset.v = name; } });
    document.getElementById('ledm-mg').innerHTML = ''; S.mg = null; S.dirty = true; hint(); foot(); msg(`합쳤습니다. [${S.o.auto ? '저장' : '대장에 저장'}]을 누르면 반영됩니다.`);
  }
  // 구분을 바꾸거나 새로 더하면 현직이 늘 위로
  function orgSort() { const tb = document.getElementById('ledm-orgs'), rk = ['현재', '겸직', '', '이전']; [...tb.children].map((t, i) => [t, rk.indexOf(oval(t, 'kind')), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).forEach(x => tb.appendChild(x[0])); }
  function orgDrag(e) {
    const h = e.target.closest && e.target.closest('.ledm-o .gr'); if (!h || !S) return; e.preventDefault(); const tr = h.closest('tr'), tb = tr.parentNode; tr.classList.add('drag');
    const mv = ev => { const t = orgTrs().find(x => { const r = x.getBoundingClientRect(); return x !== tr && ev.clientY > r.top && ev.clientY < r.bottom; }); if (!t) return; const r = t.getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) t.before(tr); else t.after(tr); };
    const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); tr.classList.remove('drag'); if (S && tb.isConnected) { orgSort(); S.dirty = true; foot(); } };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  }
  const orgRow = x => `<tr data-no="${esc(x.no || '')}"${(x.merge || []).length ? ` data-merge="${esc(x.merge.join(','))}"` : ''}><td class="gr" title="끌어서 차례 바꾸기">⠿</td><td><input type="checkbox" data-o="ck" aria-label="합칠 소속으로 고르기"></td><td><input data-o="org" value="${esc(x.org)}"></td><td><input data-o="pos" value="${esc(x.pos)}"></td><td><select data-o="kind">${KINDS.map(k => `<option value="${k}"${(x.kind || '') === k ? ' selected' : ''}>${k || '(빈칸)'}</option>`).join('')}</select></td><td><button type="button" class="b" data-l="org-" title="이 소속만 지웁니다. 강의 이력은 그대로 남습니다" aria-label="이 소속 지우기" style="padding:2px 8px">✕</button></td></tr>`;
  function readForm() {
    const r = document.getElementById('ledm-r'), v = k => (r.querySelector(`[data-k="${k}"]`) || {}).value || '';
    return { t: S.cur.t || '', name: v('name').trim(), phone: v('phone').trim(), email: v('email').trim(), memo: v('memo').trim(), via: S.o.via || '',
      hist: [...r.querySelectorAll('[data-ha]')].filter(i => i.value.trim() !== i.dataset.v).map(i => ({ a: i.dataset.ha, on: i.value.trim() })),
      orgs: [...r.querySelectorAll('#ledm-orgs tr')].filter(tr => !tr.dataset.into).map(tr => ({ no: tr.dataset.no || '', merge: (tr.dataset.merge || '').split(',').filter(Boolean), org: tr.querySelector('[data-o=org]').value.trim(), pos: tr.querySelector('[data-o=pos]').value.trim(), kind: tr.querySelector('[data-o=kind]').value, del: tr.dataset.del === '1' })).filter(x => x.del ? x.no : (x.no || x.org || x.pos)) };
  }
  // 저장 한 번(12.25): 대장 → 연 자리(순위·차시)와 강좌까지 저장하고 창을 닫음
  async function use(force) {
    if (!S || S.busy) return; let p = S.cur; if (S.mg) mgGo(); if (S.mg) return;
    if (S.o.later && ((!S.dirty && p.t) || S.o.later.ready())) return later(force === true);
    if (S.dirty || !p.t) { p = await save(force === true); if (!p) return; }
    const ps = S.o.picks || [{}], pk = ps[Math.min(S.pk || 0, ps.length - 1)] || {}, o = S.o;
    try { const m = await run('저장하는 중', () => Promise.resolve(o.onPick(p, pk.role))); if (!S || S.o !== o) return; if (o.auto) return close(); foot(); msg(typeof m === 'string' ? m : '반영했어요'); } catch (err) { }
  }
  // (12.25 속도) 기다리지 않는 저장: 창에서 바로 확인할 것만 보고 닫은 뒤 뒤에서 저장. 실패하면 적은 내용 그대로 창을 다시 열어 이유를 알림
  // o.later = { ready:()=>대장을 미리 받아 두었나, same:이름=>같은 이름 강사들, fail:(글)=>창을 다시 열 수 없을 때 알림, alive:()=>창을 다시 열어도 되나 }
  function later(force) {
    const o = S.o, base = S.cur, pk = S.pk || 0, ps = o.picks || [{}], role = (ps[Math.min(pk, ps.length - 1)] || {}).role, need = S.dirty || !base.t, f = need ? readForm() : null, dg = x => String(x || '').replace(/\D/g, '');
    let p = base;
    if (need) {
      if (force) f.force = true;
      if (!f.name) return msg('강사 이름을 적어 주세요.', true);
      if (f.phone && !/^01\d-\d{3,4}-\d{4}$/.test(f.phone) && dg(f.phone).length < 9) return msg('휴대폰 번호를 확인해 주세요.', true);
      if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) return msg('메일 형식을 확인해 주세요.', true);
      if (!f.t) { const same = o.later.same(f.name), ex = f.phone ? same.filter(x => dg(x.phone) === dg(f.phone)) : []; if (ex.length || (same.length && !force)) return dupShow(f, { dup: ex.length ? ex : same, exact: !!ex.length }); }
      const rk = ['현재', '겸직', '', '이전'], os = f.orgs.filter(x => !x.del && (x.org || x.pos)).map((x, i) => [x, rk.indexOf(x.kind), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]), top = os.find(x => x.kind !== '이전') || os[0] || {};
      p = Object.assign({}, base, { name: f.name, phone: f.phone, email: f.email, memo: f.memo, orgs: os, org: top.org || '', pos: top.pos || '' });
    }
    let done = need ? null : base;
    const job = need ? o.call('led_save', f).then(r => { if (r.dup) { const e = new Error(r.exact ? '같은 분이 이미 있어요. 그 분을 고르세요.' : '이름이 같은 강사가 있어요. 확인해 주세요.'); e.dup = r; throw e; } done = r; return r; }) : Promise.resolve(base);
    job.catch(() => { });
    close();
    new Promise(ok => ok(o.onPick(p, role, job))).catch(err => {
      const t = `${p.name} 님 저장 실패: ${(err && err.message) || err}`;
      if (document.getElementById('ledm-ov') || !o.later.alive()) return o.later.fail(t);
      open(Object.assign({}, o, { q: '', t: '' })); S.pk = pk;
      if (done) show(done); else {
        if (err && err.dup) return dupShow(f, err.dup, base);
        show(Object.assign({}, base, { name: f.name, phone: f.phone, email: f.email, memo: f.memo, orgs: f.orgs })); S.dirty = true;
        const tr = [...document.querySelectorAll('#ledm-orgs tr')]; f.orgs.forEach((x, i) => { if (x.del && tr[i]) { tr[i].dataset.del = '1'; tr[i].style.display = 'none'; } });
        f.hist.forEach(h => { const el = [...document.querySelectorAll('#ledm-r [data-ha]')].find(x => x.dataset.ha === h.a); if (el) el.value = h.on; });
      }
      foot(); msg(t + (/다시/.test(t) ? '' : ' · [저장]을 다시 눌러 주세요.'), true); focusBox();
    });
  }
  function dupShow(f, r, base) { show(Object.assign({}, base || S.cur, f, { orgs: f.orgs, hist: [] }), { list: r.dup, exact: !!r.exact }); S.dirty = true; foot(); msg(r.exact ? '같은 분이 이미 있어요. 그 분을 고르세요.' : '이름이 같은 강사가 있어요. 확인해 주세요.', true); }
  // 뒤에서 새로 받은 대장 내용이 지금 보는 것과 다르면 바꿔 보여 줌(고치는 중이면 알리기만)
  function sync(p) {
    if (!S || !S.cur || !p || S.cur.t !== p.t || S.split || S.busy) return;
    const k = x => JSON.stringify([x.name, x.phone, x.email, x.memo, (x.orgs || []).map(o => [o.no, o.org, o.pos, o.kind]), (x.hist || []).map(h => [h.a, h.onT, h.st])]);
    if (k(S.cur) === k(p)) return; if (S.dirty) return msg('그사이 대장에서 이 강사 정보가 바뀌었습니다. 저장하면 지금 적은 내용으로 덮어씁니다.', true); show(p);
  }
  async function save(force) {
    const f = readForm(); if (force) f.force = true;
    const r = await run('대장에 저장하는 중', () => S.o.call('led_save', f)).catch(() => null); if (!r || !S) return null;
    if (r.dup) { show(Object.assign({}, S.cur, f, { orgs: f.orgs }), { list: r.dup, exact: !!r.exact }); S.dirty = true; foot(); msg(r.exact ? '같은 분이 이미 있어요. 그 분을 고르세요.' : '이름이 같은 강사가 있어요. 확인해 주세요.', true); return null; }
    show(r); msg('대장에 저장했어요 (' + r.t + ')'); focusBox();
    if (!S.list.some(x => x.t === r.t)) S.list.unshift({ t: r.t, st: r.st, name: r.name, org: r.org, pos: r.pos, phone: r.phone, n: r.n, last: r.last }); else S.list = S.list.map(x => x.t === r.t ? Object.assign(x, { name: r.name, org: r.org, pos: r.pos, phone: r.phone, st: r.st }) : x);
    list(); return r;
  }
  function foot() {
    const el = document.getElementById('ledm-act'); if (!el || !S) return;
    const p = S.cur, dis = S.busy ? ' disabled' : '';
    if (S.split) { el.innerHTML = `<button class="b" data-l="split0"${dis}>취소</button> <button class="b pri" data-l="split1"${S.busy || !(spSel('so').length + spSel('sa').length) ? ' disabled' : ''}>고른 것을 옮기기</button>`; return; }
    const had = el.contains(document.activeElement);
    let h = p && !S.o.auto ? `<button class="b" data-l="save"${dis}>${p.t ? '대장에 저장' : '대장에 등록'}${S.dirty ? ' *' : ''}</button>` : '';
    if (p && S.o.onPick) {
      const ps = S.o.picks || [{ label: S.o.pickLabel || '이 강사로 정하기' }], k = Math.min(S.pk || 0, ps.length - 1);
      if (ps.length > 1) h += ` <select id="ledm-role" title="이 강사의 역할"${dis}>${ps.map((x, i) => `<option value="${i}"${i === k ? ' selected' : ''}>${esc(x.opt || x.label)}</option>`).join('')}</select>`;
      h += ` <button class="b pri" data-l="use"${dis}${S.o.auto ? ' title="대장과 일정에 한꺼번에 저장하고 창을 닫습니다(엔터)"' : ''}>${S.o.auto ? '저장' : esc(ps[k].label)}</button>`;
    }
    if (p && p.t && S.o.extra) (S.o.extra(p) || []).forEach((x, i) => { if (S.o.auto && x.disabled) return; h += ` <button class="b${x.cls ? ' ' + x.cls : ''}" data-l="ex" data-i="${i}"${dis || x.disabled ? ' disabled' : ''} title="${esc(x.title || '')}">${esc(x.label)}</button>`; });
    el.innerHTML = h; if (had) focusBox();
  }
  async function onClick(e) {
    if (e.target.id === 'ledm-ov') return askClose();
    if (S && S.split && !S.busy) { const tr = e.target.closest('.ledm-sp tbody tr'); if (tr && e.target.type !== 'checkbox') { const c = tr.querySelector('input[type=checkbox]'); if (c) c.click(); return; } }
    const b = e.target.closest('[data-l]'); if (!b || !S) return;
    const l = b.dataset.l;
    if (l === 'x') return askClose();
    if (l === 'find') return find();
    if (l === 'pick') { if (S.dirty && S.cur && S.cur.t !== b.dataset.t && !confirmDirty()) return; return load(b.dataset.t); }
    if (l === 'new') { if (S.dirty && !confirmDirty()) return; const q = document.getElementById('ledm-q').value.trim(); show({ t: '', name: /\d/.test(q) ? '' : q, phone: '', email: '', memo: '', orgs: [] }); S.dirty = true; foot(); const n = document.querySelector('#ledm-r [data-k=name]'); if (n) n.focus(); return; }
    if (l === 'org-') { const tr = b.closest('tr'); if (!tr) return; if (tr.dataset.no) { tr.dataset.del = '1'; tr.style.display = 'none'; } else tr.remove(); S.dirty = true; hint(); foot(); msg('저장하면 이 소속만 지워지고 강의 이력은 남습니다.'); return; }
    if (l === 'mg') return mgAsk(orgTrs().filter(t => t.querySelector('[data-o=ck]').checked));
    if (l === 'mgh') return mgAsk(document.getElementById('ledm-hint')._g);
    if (l === 'mg0') { document.getElementById('ledm-mg').innerHTML = ''; S.mg = null; hint(); return; }
    if (l === 'mg1') return mgGo();
    if (l === 'org+') { document.getElementById('ledm-orgs').insertAdjacentHTML('afterbegin', orgRow({ org: '', pos: '', kind: '현재' })); S.dirty = true; foot(); document.querySelector('#ledm-orgs [data-o=org]').focus(); return; }
    if (l === 'split') return split();
    if (l === 'split0') { show(S.split); msg(''); return; }
    if (l === 'split1') return splitGo();
    if (l === 'save') return save(false);
    if (l === 'force') return S.o.auto ? use(true) : save(true);
    if (l === 'use') return use();
    if (l === 'ex') {
      const x = (S.o.extra(S.cur) || [])[+b.dataset.i]; if (!x) return;
      let p = S.cur; if (S.dirty) { p = await save(false); if (!p) return; }
      try { const m = await run(x.busy || '처리하는 중', () => Promise.resolve(x.run(p))); if (S) { foot(); msg(typeof m === 'string' ? m : ''); } } catch (err) { }
    }
  }
  return { open, close, msg, sync, refresh: () => foot(), reload: () => S && S.cur && S.cur.t && load(S.cur.t), get cur() { return S && S.cur; } };
})();

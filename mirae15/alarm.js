/* 미래인재 운영 [알림](12.30): 달별 일정 확정 알림 관리. PC 담당자 화면의 탭과 폰 담당자 화면이 같은 코드를 씀.
   일정 앱에서 달을 확정하면 그 기수 연수생 폰 알림이 저절로 대기에 걸리고(일정 시트 '확정알림' 탭), 때가 되면 서버가 보냄(pushClassTick, 5분마다).
   여기서는 지금 보내기·시각 바꾸기·보내지 않기. 서버 apiAlarms(목록)·apiAlarmSet(기수, 달, 'now'|'at'|'stop', 시각, 보고 있던 상태) */
(() => {
  'use strict';
  let A = null, OP = null; // 받은 목록, 펼친 칸 { k: '15|2027-02', act: 'now'|'at', d, t, o: 처음 시각 }
  const phone = () => document.body.classList.contains('admm'), on = () => !$('#adm').hidden && (phone() ? MTAB : ADM_TAB) === 'alm';
  const key = x => x.g + '|' + x.ym, mon = x => +x.ym.slice(5) + '월', was = x => [x.st, x.due, x.at].join('|');
  const who = s => { const m = /^(.*?)\s*(?:\([^()]*\))?\s+(\d{4}-\d\d-\d\d \d\d:\d\d)$/.exec(s || ''); return m ? m[1] + ' ' + dueTxt(m[2]) : s || ''; };
  const old = x => x.ym < A.now.slice(0, 7);
  /* 상태: 글, 표 색, 보내는(보낸) 때, 덧붙이는 말, 할 수 있는 일 */
  function st(x) {
    if (x.at) return x.st === '시험' ? { t: '시험', w: dueTxt(x.at), n: '폰으로는 보내지 않음' } : { t: '보냄', c: 'done', w: dueTxt(x.at), p: x.all + '명 중 ' + x.on + '명' };
    if (!x.fix) return { t: '확정 풀림', n: '다시 확정하면 새로 대기에 걸립니다' };
    const can = old(x) ? '' : 'nas';
    if (x.st === '대기' && x.due) {
      const late = Date.parse(A.now.replace(' ', 'T')) - Date.parse(x.due.replace(' ', 'T')) > 9e5;
      return { t: '대기 중', c: 'res', w: dueTxt(x.due), wait: 1, can: can, n: x.why ? '보내지 못해 다시 보냅니다(' + x.why + ')' : late ? '보낼 때가 지났는데 아직 나가지 않았습니다' : x.ed ? who(x.ed) + '에 바꿈' : '' };
    }
    if (x.st === '못 보냄') return { t: '못 보냄', c: 'bad', n: x.why, can: can };
    return { t: '보내지 않음', n: x.st === '취소' ? who(x.ed) + '에 멈춤' : x.st === '안 보냄' ? '알림 없이 확정' : '', can: can };
  }
  const sorted = () => A.list.slice().sort((a, b) => { const p = st(a), q = st(b); return (q.wait || 0) - (p.wait || 0) || (p.wait ? (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) : a.ym < b.ym ? 1 : a.ym > b.ym ? -1 : 0) || +b.g - +a.g; });
  const tag = s => `<span class="hwhid ${s.c || ''}">${s.t}</span>`;
  const btns = (x, s) => !s.can ? '' : `<button type="button" class="b2 mini pri" data-al="now">지금 보내기</button> <button type="button" class="b2 mini" data-al="at">${s.wait ? '시각 바꾸기' : '시각 정하기'}</button>${s.wait ? ' <button type="button" class="b2 mini" data-al="stop">보내지 않기</button>' : ''}`;
  function panel(x) {
    if (OP.act === 'now') return `<div class="pubp" tabindex="-1"><div><b>지금 보내기</b><span>${esc(x.g)}기 연수생 가운데 폰 알림을 켜 둔 사람에게 바로 갑니다. 보낸 뒤에는 거둘 수 없습니다.</span></div><div><button type="button" class="b2 mini pri" data-ag="go">보내기</button><button type="button" class="b2 mini" data-ag="x">닫기</button></div></div>`;
    if (!OP.d) { const n = new Date(); if (n.getHours() >= 9) n.setDate(n.getDate() + 1); OP.d = x.st === '대기' && x.due ? x.due.slice(0, 10) : n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); OP.t = x.st === '대기' && x.due ? x.due.slice(11) : '09:00'; OP.o = OP.d + ' ' + OP.t; }
    return `<div class="pubp" tabindex="-1"><div><b>보낼 시각</b><input type="date" class="in" data-ad value="${esc(OP.d)}" min="${todayStr()}" aria-label="보낼 날짜"><input type="time" class="in" data-at value="${esc(OP.t)}" min="07:00" max="22:00" aria-label="보낼 시각"></div><div><button type="button" class="b2 mini pri" data-ag="go">이 시각에 보내기</button><button type="button" class="b2 mini" data-ag="x">닫기</button></div><div class="ah small muted">07:00~22:00 사이, 정한 시각부터 5분 안에 나갑니다.</div></div>`;
  }
  function draw(foc, k) { // foc = 그린 뒤 초점: 'p' 펼친 칸, 아니면 k 줄의 그 단추
    const B = $('#aBody'), L = sorted(), o = OP && L.find(x => key(x) === OP.k && (st(x).can || '')); if (OP && !o) OP = null;
    const nm = x => `<b>${mon(x)} 세부 일정이 확정되었습니다</b>`, by = x => x.by ? `${esc(x.by)}${x.ask ? ' · ' + dueTxt(x.ask) : ''}` : '';
    B.innerHTML = phone()
      ? (L.length ? `<ul class="mlist almm">${L.map(x => { const s = st(x); return `<li data-k="${esc(key(x))}"><div class="mn">${nm(x)}<span>${esc(x.g)}기${by(x) ? ' · ' + by(x) : ''}</span></div>${tag(s)}${s.w || s.p || s.n ? `<div class="aw">${s.w ? `<b>${s.w}</b>${s.wait ? '에 나갑니다' : s.p ? '에 보냈습니다 (' + s.p + ')' : ''}` : ''}${s.n ? `<span>${esc(s.n)}</span>` : ''}</div>` : ''}${s.can ? `<div class="ab">${btns(x, s)}</div>` : ''}${o === x ? `<div class="ap">${panel(x)}</div>` : ''}</li>`; }).join('')}</ul>` : '<p class="muted mpad">확정한 달이 아직 없습니다.</p>')
      : `<div class="tools" style="margin-bottom:10px"><span class="small muted">일정 앱에서 달을 확정하면 그 기수 연수생 폰 알림이 저절로 대기에 걸립니다. 평일 09:00~18:00에 확정하면 30분 뒤, 그 밖에는 다음 근무일 09:00에 나갑니다.</span></div>
      <div class="scroll"><table class="hwt almt"><thead><tr><th>기수</th><th>알림</th><th>상태</th><th>보내는 때</th><th>받은 사람</th><th></th></tr></thead><tbody>${L.length ? L.map(x => { const s = st(x); return `<tr data-k="${esc(key(x))}"><td>${esc(x.g)}기</td><td>${nm(x)}${by(x) ? `<br><span class="small muted">${by(x)}</span>` : ''}</td><td>${tag(s)}${s.n ? `<br><span class="small ${s.c === 'bad' ? 'c-no' : 'muted'}">${esc(s.n)}</span>` : ''}</td><td class="nw">${s.w || '<span class="muted">-</span>'}</td><td class="nw">${s.p || '<span class="muted">-</span>'}</td><td class="nw">${btns(x, s)}</td></tr>${o === x ? `<tr class="pubr"><td colspan="6">${panel(x)}</td></tr>` : ''}`; }).join('') : '<tr><td colspan="6" class="muted">확정한 달이 아직 없습니다.</td></tr>'}</tbody></table></div>`;
    badge();
    B.querySelectorAll('[data-al]').forEach(b => b.onclick = () => { const x = L.find(y => key(y) === b.closest('[data-k]').dataset.k), a = b.dataset.al; if (a === 'stop') { act(x, 'stop', ''); return; } OP = OP && OP.k === key(x) && OP.act === a ? null : { k: key(x), act: a }; draw(OP ? 'p' : a, key(x)); });
    if (o) {
      const P = B.querySelector('.pubp'), D = P.querySelector('[data-ad]'), T = P.querySelector('[data-at]'), shut = () => { const a = OP; OP = null; draw(a.act, a.k); };
      const go = () => { if (OP.act === 'at' && (!OP.d || !OP.t)) { toast('보낼 날짜와 시각을 정해 주세요', 4000); return; } act(o, OP.act, OP.act === 'at' ? OP.d + ' ' + OP.t : ''); };
      P.querySelectorAll('[data-ag]').forEach(b => b.onclick = () => b.dataset.ag === 'go' ? go() : shut());
      if (D) { D.oninput = () => { OP.d = D.value; }; T.oninput = () => { OP.t = T.value; }; }
      P.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } else if (e.key === 'Enter' && e.target.matches('[data-ad],[data-at]')) { e.preventDefault(); go(); } };
      if (foc === 'p') { P.focus({ preventScroll: true }); if (P.scrollIntoView) P.scrollIntoView({ block: 'nearest' }); }
    } else if (foc) { const r = [...B.querySelectorAll('[data-k]')].find(z => z.dataset.k === k), c = r && r.querySelector(`[data-al="${foc}"]`); if (c) c.focus(); }
  }
  async function act(x, a, at) {
    const at0 = admAt(), dis = v => document.querySelectorAll('#aBody [data-al],#aBody [data-ag]').forEach(b => { b.disabled = v; }); if ($('#aBody [data-al][disabled]')) return; dis(true);
    try {
      const r = await api('apiAlarmSet', x.g, x.ym, a, at, was(x)); A = r; OP = null; if (at0 === admAt()) draw(); const s = r.sent;
      toast(a === 'stop' ? '보내지 않도록 했습니다' : a === 'at' ? dueTxt(at) + '에 나갑니다' : s && s.dup ? '조금 전에 이미 나간 알림입니다' : `${x.g}기 연수생 ${s ? s.on : 0}명에게 보냈습니다`, 4000);
    } catch (e) { if (at0 === admAt()) dis(false); toast(e.message, 6000); if (!e.relogin) fresh(); } /* 다른 사람이 먼저 바꿨으면 지금 상태를 다시 보임(적던 시각은 그대로) */
  }
  /* 뒤에서 조용히 새로 받기: 달라졌을 때만 다시 그림 */
  async function fresh() {
    const at0 = admAt(), a0 = A; let r; try { r = await apiBg('apiAlarms'); } catch (e) { return; }
    if (at0 !== admAt() || !on() || A !== a0) return; const same = JSON.stringify(r.list) === JSON.stringify(A.list); A = r; if (!same) draw(); else badge();
  }
  function badge(n) { const b = document.querySelector('#aTabs [data-t=alm]'); if (n == null) n = A ? A.list.filter(x => st(x).wait).length : 0; if (b) b.innerHTML = '알림' + (n ? ` <span class="dcnt">${n}</span>` : ''); }
  window.almBadge = () => apiBg('apiAlarms').then(r => { if (!on()) A = r; badge(); }).catch(() => { });
  window.aAlm = async () => {
    const B = $('#aBody'), at0 = admAt(); clearInterval(ADM_POLL); OP = null; UNS.alm = () => !!OP && OP.act === 'at' && on() && OP.d + ' ' + OP.t !== OP.o; /* 시각을 고르고 [이 시각에 보내기]를 안 누른 채 나가면 먼저 물음 */ B.innerHTML = `<p class="muted${phone() ? ' mpad' : ''}">불러오는 중…</p>`; let r;
    try { r = await api('apiAlarms'); } catch (e) { if (at0 === admAt()) B.innerHTML = `<p class="c-no${phone() ? ' mpad' : ''}">${esc(e.message)}${RE_BTN}</p>`; return; }
    if (at0 !== admAt()) return; A = r; draw();
    ADM_POLL = setInterval(() => { if (document.visibilityState === 'visible' && on() && !OP) fresh(); }, 60000);
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && A && on() && !OP) fresh(); });
  /* 로그인해 둔 담당자는 이 파일보다 화면이 먼저 뜸 */
  if (!$('#adm').hidden && ME && ME.admin) { if (on()) window.aAlm(); else if (!phone()) window.almBadge(); }
})();

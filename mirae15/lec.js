/* (12.25) 연수생 대표용 [강사 안내]: 확정된 강의의 강사 소개 자료. 대표(명단 역할)와 관리자·담당자 미리보기만 탭이 보임.
   연락처는 강사가 강사카드에서 동의한 경우만, 강의 3일 전부터 당일까지 서버가 보내 줌. */
let LG = null, LG_AT = 0, LG_GEN = '', LG_PAST = false;
function lecCan() { return !!(ME && ((ME.st && ME.st.role === '대표') || (!ME.st && (ME.pv || ME.admin)))); }
function lecNavShow() { const b = document.querySelector('#tbm [data-t=lec]'); if (b) b.style.display = lecCan() ? '' : 'none'; }
function lgWhen(x) {
  const ss = x.sessions, d0 = ss[0], dl = ss[ss.length - 1], tm = s => s.start ? ' ' + s.start + (s.end ? '~' + s.end : '') : '';
  if (ss.length === 1) return fmtD(d0.date) + tm(d0);
  const days = [...new Set(ss.map(s => s.date))];
  return days.length === 1 ? fmtD(d0.date) + tm(d0) + ' 외 ' + (ss.length - 1) + '회' : fmtD(d0.date) + ' ~ ' + fmtD(dl.date) + ' (' + days.length + '일)';
}
function lgCard(x, today) {
  const who = [x.org, x.pos].filter(Boolean).join(' '), on = x.sessions.some(s => s.date === today);
  const tel = x.tel ? `<a class="lgtel" href="tel:${esc(x.tel.replace(/[^0-9+]/g, ''))}">📞 ${esc(x.tel)}</a>`
    : x.telState === 'later' ? `<span class="small muted">연락처는 강의 ${LG.telDays}일 전부터 보여요</span>`
      : x.telState === 'none' ? `<span class="small muted">연락처는 담당자에게 문의</span>` : '';
  return `<div class="card lg${on ? ' today' : ''}">
    <p class="lgw">${on ? '<span class="tag new">오늘</span>' : ''}${esc(lgWhen(x))}${x.place ? ' · ' + esc(x.place) : ''}</p>
    <h3>${esc(x.course)}</h3>
    <p class="lgn"><b>${esc(x.name)}</b>${who ? ' <span class="muted">' + esc(who) + '</span>' : ''}</p>
    ${x.career.length ? `<ul class="lgc">${x.career.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    ${x.intro ? `<p class="lgi">“${esc(x.intro)}”</p>` : ''}
    ${tel ? `<div class="lgt">${tel}</div>` : ''}</div>`;
}
async function renderLec(fresh) {
  tbUser(); lecNavShow();
  const P = $('#pg'), gen = ADM_GEN || '';
  if (!LG || fresh || LG_GEN !== gen || Date.now() - LG_AT > 120000) {
    P.innerHTML = `${prevBar()}<h1>🎤 강사 안내</h1><p class="empty">불러오는 중…</p>`;
    try { LG = await api('apiLecGuide', gen); LG_AT = Date.now(); LG_GEN = gen; }
    catch (e) { P.innerHTML = `${prevBar()}<h1>🎤 강사 안내</h1><p class="empty">${esc(e.message)}</p>`; return; }
  }
  if (TAB !== 'lec') return;
  const t = LG.today || todayStr(), up = LG.list.filter(x => !x.past), past = LG.list.filter(x => x.past).reverse();
  P.innerHTML = `${prevBar()}<h1>🎤 강사 안내</h1>
    ${up.length ? `<div class="lgl">${up.map(x => lgCard(x, t)).join('')}</div>` : '<p class="empty">다가오는 확정 강의가 없어요.</p>'}
    ${past.length ? `<button class="b2" id="lgPast">${LG_PAST ? '지난 강의 접기' : '지난 강의 ' + past.length + '건'}</button>${LG_PAST ? `<div class="lgl" style="margin-top:12px">${past.map(x => lgCard(x, t)).join('')}</div>` : ''}` : ''}
    <p class="stamp">${STAMP}</p>`;
  const pb = $('#lgPast'); if (pb) pb.onclick = () => { LG_PAST = !LG_PAST; renderLec(); };
}
(() => {
  const s = document.createElement('style');
  s.textContent = `.lgl{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}.lgl .card{margin:0}
.lg h3{margin:4px 0 6px;font-size:1.05rem}.lg .lgw{margin:0;font-size:.85rem;color:var(--muted)}.lg .lgw .tag{margin:0 6px 0 0}
.lg .lgn{margin:0 0 6px}.lg .lgc{margin:6px 0;padding-left:18px;font-size:.92rem}.lg .lgc li{margin:2px 0}
.lg .lgi{margin:6px 0;font-size:.92rem;color:var(--muted)}.lg .lgt{margin-top:8px}.lgtel{font-weight:700;text-decoration:none;color:inherit}
.lg.today{border-color:#c9a227}
@media (max-width:760px){.lgl{grid-template-columns:1fr}}`;
  document.head.appendChild(s);
})();

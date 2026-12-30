/* (12.29) [안내·자료] 맨 위 '날짜별 강의자료': 강사가 보낸 원고가 강의 날짜마다 저절로 정리되어 나옴(강사 초빙 포털이 정리).
   다음 주 한 주 치는 금요일 주간 설문이 열릴 때 함께 공개되고, 그 전에는 서버가 목록에 넣지 않음.
   파일·폴더 주소는 로그인한 사람에게 서버가 내려 줄 때만 있음 → 이 파일에 적지 않고 기기에도 저장하지 않음.
   (12.30) 누르면 구글 화면으로 열지 않고 바로 내려받음. drive.google.com 주소는 휴대폰에서 구글 슬라이드·드라이브 앱이 가로채 열므로 내려받기 전용 주소(drive.usercontent.google.com)를 씀. 보기만 할 때는 '폴더로 모두 보기'. */
let LM = null, LM_AT = 0, LM_GEN = null, LM_ERR = '', LM_PAST = false, LM_N = 0;
const LM_KIND = { pdf: 'PDF', ppt: 'PPT', pptx: 'PPT', hwp: '한글', hwpx: '한글', doc: 'Word', docx: 'Word', xls: '엑셀', xlsx: '엑셀', csv: '엑셀', jpg: '사진', jpeg: '사진', png: '사진', gif: '사진', webp: '사진', mp4: '영상', mov: '영상', mp3: '소리', m4a: '소리', txt: '글' };
const lmCnt = a => a.reduce((n, x) => n + x.items.length, 0);
function lmCut() { const t = LM.today || todayStr(), D = LM.days || []; return { t, on: D.filter(x => x.d === t), next: D.filter(x => x.d > t), past: D.filter(x => x.d < t).reverse() }; }
function lmSum() {
  if (LM_ERR) return '지금은 불러오지 못했어요';
  if (!LM) return '강의 날짜별로 모아 드려요';
  const c = lmCut(), a = lmCnt(c.on), b = lmCnt(c.next), p = lmCnt(c.past);
  return a || b ? [a ? '오늘 ' + a + '개' : '', b ? '다가오는 강의 ' + b + '개' : ''].filter(Boolean).join(' · ') : p ? '지난 강의 ' + p + '개' : '매주 금요일 오후에 다음 주 자료가 공개돼요';
}
function lmItem(x) {
  const ext = (/\.([a-z0-9]+)$/i.exec(x.n || '') || [])[1] || '', no = (/_(\d+)\.[a-z0-9]+$/i.exec(x.n || '') || [])[1], kind = x.link ? '링크' : LM_KIND[ext.toLowerCase()] || ext.toUpperCase() || '파일';
  const u = x.link ? (/^https?:\/\//i.test(x.link) ? x.link : '') : 'https://drive.usercontent.google.com/download?id=' + encodeURIComponent(x.id) + '&export=download&confirm=t';
  return `<a class="lmf"${u ? ` href="${esc(u)}"` : ''} target="_blank" rel="noopener noreferrer"><i>${esc(kind)}</i><span><b>${esc(x.course)}${no ? ' (' + no + ')' : ''}</b><em>${[esc(x.lec) + ' 강사님', x.size && !x.link ? kb(x.size) : ''].filter(Boolean).join(' · ')}</em></span><u>${x.link ? '열기' : '내려받기'}</u></a>`;
}
function lmDay(x, t) {
  const n = Math.round((new Date(x.d + 'T00:00:00') - new Date(t + 'T00:00:00')) / 864e5);
  return `<h3 class="lmd">${fmtD(x.d)}${n === 0 ? '<span class="tag new">오늘</span>' : n === 1 ? '<span class="tag">내일</span>' : ''}</h3>${x.items.map(lmItem).join('')}`;
}
function lmPaint() {
  const d = document.querySelector('#pg details[data-gid="lecmat"]'), bx = document.getElementById('lmBox'); if (!d || !bx) return;
  const em = d.querySelector('summary em'); if (em) em.textContent = lmSum();
  let h;
  if (!LM) h = LM_ERR ? `<p class="lmn">${esc(LM_ERR)}</p><button type="button" class="b2" data-lm="re">다시 불러오기</button>` : '<p class="lmn muted">불러오는 중…</p>';
  else {
    const c = lmCut(), now = c.on.concat(c.next);
    h = (now.length ? now.map(x => lmDay(x, c.t)).join('') : `<p class="lmn">${c.past.length ? '다가오는 강의의 자료는 아직 없어요.' : '아직 공개된 강의자료가 없어요.'}</p>`) +
      `<p class="lmn small muted">다음 주 강의자료는 매주 금요일 오후에 한꺼번에 공개돼요.${LM.url && LM.days.length ? ` <a href="${esc(LM.url)}" target="_blank" rel="noopener noreferrer">폴더로 모두 보기</a>` : ''}</p>` +
      (c.past.length ? `<button type="button" class="b2" data-lm="past" aria-expanded="${LM_PAST}">지난 강의자료 ${c.past.length}일 치 ${LM_PAST ? '접기' : '보기'}</button>${LM_PAST ? c.past.map(x => lmDay(x, c.t)).join('') : ''}` : '');
  }
  if (bx._h === h) return; bx._h = h; bx.innerHTML = h;
}
async function lmLoad(force) {
  const gen = ADM_GEN || '';
  if (LM_GEN !== gen) { LM = null; LM_ERR = ''; LM_PAST = false; } else if (LM && !force && Date.now() - LM_AT < 60000) return;
  LM_GEN = gen; const my = ++LM_N;
  try { const v = await api('apiLecMat', gen); if (my !== LM_N) return; LM = v; LM_AT = Date.now(); LM_ERR = ''; }
  catch (e) { if (my !== LM_N) return; if (!LM) LM_ERR = e.message || '강의자료를 불러오지 못했어요.'; }
  lmPaint();
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#lmBox [data-lm]'); if (!b) return;
  if (b.dataset.lm === 'past') { LM_PAST = !LM_PAST; lmPaint(); const n = document.querySelector('#lmBox [data-lm=past]'); if (n) n.focus({ preventScroll: true }); }
  else { LM_ERR = ''; lmPaint(); lmLoad(true); } });
document.addEventListener('keydown', e => { const bx = document.getElementById('lmBox'); if (!bx || !bx.contains(e.target)) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const d = bx.closest('details'); d.open = false; d.querySelector('summary').focus(); return; }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const a = [...bx.querySelectorAll('a.lmf,button')], i = a.indexOf(e.target), n = a[i + (e.key === 'ArrowDown' ? 1 : -1)]; if (i >= 0 && n) { e.preventDefault(); n.focus(); } });
(() => {
  const s = document.createElement('style');
  s.textContent = `.lmd{font-size:.98rem;margin:16px 0 2px}#lmBox .lmd:first-child{margin-top:10px}.lmn{margin:12px 0}
.lmf{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line);color:var(--ink);text-decoration:none}
.lmf i{font-style:normal;font-size:.75rem;font-weight:700;color:var(--muted);flex:none;width:2.4rem;text-align:center;border:1px solid var(--line);border-radius:6px;padding:3px 0}
.lmf span{flex:1;min-width:0;display:flex;flex-direction:column}.lmf b{line-height:1.4;overflow-wrap:anywhere}.lmf em{font-style:normal;font-size:.82rem;color:var(--muted)}
.lmf u{flex:none;text-decoration:none;font-size:.88rem;font-weight:700;color:var(--acc)}.lmf:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:6px}
@media(hover:hover){.lmf:hover b{text-decoration:underline;text-underline-offset:3px}}`;
  document.head.appendChild(s);
})();

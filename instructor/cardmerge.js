/* (1.1 사용자) 강사카드 합본: 카드 앞면을 먼저 모두 모으고 「유의사항 확인서」는 그 뒤에 몰아 붙인다.
   강사가 따로 스캔해 낸 것은 한 장·세 장일 수 있어, 쪽 그림을 보이고 담당자가 쪽마다 고친다. 원본 파일은 바꾸지 않는다.
   index.html 의 A, Adm, call, lib2, load, toast, saveBlob, esc, csExt, csPick, csN, csDay, csList, today, admErr 를 그대로 쓴다. */
const CS = (() => {
  const MIRAE_API = 'https://script.google.com/macros/s/AKfycbwXqRMaXli8l0NCgIjOeR6aSbnSwdOueuuqVUXiFhrY_n1Jc2Xd-XVBbgR7xAtb6lkL/exec';
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const KINDS = [['card', '카드 앞면'], ['note', '확인서'], ['both', '한 쪽에 둘 다'], ['out', '빼기']];
  const KEY = 'ins_cardpages';   // 담당자가 정한 쪽 구분(이 컴퓨터에 기억). '초빙/파일/쪽' → 구분
  const memo = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const remember = pages => { try { const m = memo(); pages.forEach(g => { delete m[g.key]; m[g.key] = g.kind; }); const ks = Object.keys(m); ks.slice(0, Math.max(0, ks.length - 2000)).forEach(k => delete m[k]); localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } };
  // 글자가 들어 있는 PDF(포털로 낸 카드, 한글에서 바로 저장한 것)는 글자로 안다. 스캔·사진은 ''
  function byText(t) {
    t = String(t || '').replace(/\s/g, '');
    const f = /계좌번호|주민등록|주요경력/.test(t), n = /유의사항확인서|주요안내사항/.test(t);
    return f && n ? 'both' : f ? 'card' : n ? 'note' : '';
  }
  // 한 강사의 쪽들에 처음 구분을 붙인다. 두 장이면 1쪽 카드·2쪽 확인서(글자로 알면 그대로). 한 장·세 장 이상은 담당자가 정한 적이 없으면 확인을 받는다
  function guess(pages, saved) {
    const done = pages.every(g => saved[g.key]);
    pages.forEach(g => { g.kind = saved[g.key] || g.text || ''; });
    if (pages.length === 2) { const a = pages[0], b = pages[1]; if (!a.kind) a.kind = b.kind === 'card' ? 'note' : 'card'; if (!b.kind) b.kind = a.kind === 'note' ? 'card' : 'note'; }
    pages.forEach((g, i) => { if (!g.kind) g.kind = i ? 'note' : 'card'; });
    return done || pages.length === 2;
  }
  const shrink = (src, w, h) => { const k = Math.min(1, 360 / w), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); };
  // 파일 하나를 쪽들로. 열 수 없으면(암호·깨짐) 오류
  async function open(f, bytes) {
    const L = window.PDFLib;
    if (csExt(f) !== 'pdf') {
      const im = await createImageBitmap(new Blob([bytes]), { imageOrientation: 'from-image' });
      return { im, pages: [{ i: 0, thumb: shrink(im, im.width, im.height), text: '' }] };
    }
    const src = await L.PDFDocument.load(bytes), out = src.getPageIndices().map(i => ({ i, thumb: '', text: '' }));
    try {   // 그림을 못 그려도 쪽은 넣을 수 있다
      const P = window.pdfjsLib;
      const d = await P.getDocument({ data: bytes.slice(), isEvalSupported: false, cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/', cMapPacked: true }).promise;
      try {
        for (const o of out) {
          const pg = await d.getPage(o.i + 1), v1 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: 360 / v1.width }), c = document.createElement('canvas');
          c.width = Math.round(v.width); c.height = Math.round(v.height);
          await pg.render({ canvasContext: c.getContext('2d'), viewport: v, intent: 'print' }).promise;
          o.thumb = c.toDataURL('image/jpeg', 0.8);
          o.text = byText((await pg.getTextContent()).items.map(x => x.str).join(''));
        }
      } finally { d.destroy(); }
    } catch (e) { }
    return { src, pages: out };
  }
  // 사진은 A4 한 쪽에 맞춰 넣는다(폰 사진의 돌아간 방향은 바로잡힘)
  async function photo(doc, im) {
    const k = Math.min(1, 2200 / Math.max(im.width, im.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
    const jpg = await doc.embedJpg(cv.toDataURL('image/jpeg', 0.9)), wide = cv.width > cv.height, W = wide ? 841.89 : 595.28, H = wide ? 595.28 : 841.89, m = Math.min(W / cv.width, H / cv.height);
    doc.addPage([W, H]).drawImage(jpg, { x: (W - cv.width * m) / 2, y: (H - cv.height * m) / 2, width: cv.width * m, height: cv.height * m });
  }

  // 파일을 받아 쪽 그림을 펼친다
  async function review() {
    const c = Adm.cs, box = $('#csDone'); if (!c || !box) return;
    const live = () => Adm.cs === c && box.isConnected;
    load(1);
    try {
      await lib('pdflib');
      await lib2(CDN + 'pdf.min.js'); window.pdfjsLib.GlobalWorkerOptions.workerSrc = CDN + 'pdf.worker.min.js';
      const seen = {}, bad = [], groups = [], saved = memo();
      for (const p of c.plan) {
        const pages = []; let fail = false;
        const add = async f => {
          const key = p.from + '/' + f.id; if (seen[key]) return;   // 같은 강사의 다른 초빙에서 빌려 온 같은 파일은 한 번만
          toast('파일을 여는 중… ' + p.r.lecName);
          const got = await call('adm_getFile', Adm.tok, p.from, f.id), bytes = Uint8Array.from(atob(got.b64), ch => ch.charCodeAt(0));
          try {
            const o = await open(f, bytes); seen[key] = true;
            o.pages.forEach(x => pages.push({ key: key + '/' + x.i, i: x.i, src: o.src, im: o.im, thumb: x.thumb, text: x.text }));
          } catch (e) { fail = true; }
        };
        for (const f of p.files) await add(f);
        if (!live()) return;
        if (fail) bad.push(p);
        if (pages.length) groups.push({ p, pages, sure: guess(pages, saved) });
      }
      c.groups = groups; c.bad = bad;
      draw();
    } catch (e) { admErr(e); } finally { load(-1); }
  }
  const cell = (g, gi, pi) => '<figure style="margin:0;width:150px">' +
    (g.thumb ? '<button type="button" data-act="csZoom" data-g="' + gi + '" data-p="' + pi + '" title="크게 보기" style="padding:0;width:150px;height:212px;background:#fff;overflow:hidden"><img src="' + g.thumb + '" alt="' + (pi + 1) + '쪽" style="width:100%;height:100%;object-fit:contain;display:block"></button>'
      : '<div class="sub" style="width:150px;height:212px;border:1px solid var(--line);display:flex;align-items:center;justify-content:center">' + (pi + 1) + '쪽<br>그림 없음</div>') +
    '<select data-g="' + gi + '" data-p="' + pi + '" aria-label="' + (pi + 1) + '쪽 구분" style="width:150px;margin-top:4px">' + KINDS.map(k => '<option value="' + k[0] + '"' + (g.kind === k[0] ? ' selected' : '') + '>' + k[1] + '</option>').join('') + '</select></figure>';
  const has = (g, k) => g.pages.some(x => x.kind === k || x.kind === 'both');
  const head = (g, gi) => '<b>' + esc(g.p.r.lecName) + '</b> <span class="sub">' + csDay(g.p.day) + ' · ' + g.pages.length + '장</span>' +
    (has(g, 'card') ? '' : ' <span class="chip warn">카드 앞면 없음</span>') + (has(g, 'note') ? '' : ' <span class="chip warn">확인서 없음</span>') +
    (g.sure ? '' : ' <span class="chip bad">확인 필요</span> <button type="button" data-act="csOk" data-g="' + gi + '">이대로 맞아요</button>');
  const foot = () => {
    const G = Adm.cs.groups, left = G.filter(g => !g.sure).length, n = k => G.reduce((a, g) => a + g.pages.filter(x => k.indexOf(x.kind) >= 0).length, 0);
    const front = n(['card', 'both']), back = n(['note']);
    return '<p style="margin:14px 0 0"><button class="pri" data-act="csMake"' + (left || !(front + back) ? ' disabled' : '') + '>합본 PDF 받기</button> <span class="sub">' +
      (left ? '「확인 필요」 ' + left + '명을 먼저 확인해 주세요. ' : '') + '카드 앞면 ' + front + '쪽 다음에 확인서 ' + back + '쪽. 각각 강의일 순(같은 날은 이름순)이에요.</span></p>';
  };
  function draw() {
    const c = Adm.cs, box = $('#csDone'); if (!c || !box) return;
    // 확인이 필요한 강사를 위로 보인다(합본 순서는 그대로 강의일 순)
    const order = c.groups.map((g, i) => i).sort((a, b) => (c.groups[a].sure - c.groups[b].sure) || a - b);
    box.innerHTML = '<p class="sub" style="margin:14px 0 0">쪽마다 구분이 맞는지 보고 틀린 것만 바꿔 주세요. 그림을 누르면 크게 보여요. 정한 것은 이 컴퓨터가 기억해요.</p>' +
      order.map(gi => '<div data-cg="' + gi + '" style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px"><div data-h>' + head(c.groups[gi], gi) + '</div><div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-start;margin-top:6px">' + c.groups[gi].pages.map((x, pi) => cell(x, gi, pi)).join('') + '</div></div>').join('') +
      csList('파일을 열지 못해 빠졌거나 일부만 들어가는 강사(암호 걸린 PDF, 깨진 파일 등)', c.bad) + '<div id="csFoot">' + foot() + '</div><div id="csMsg"></div>';
    $$('select[data-g]', box).forEach(s => { s.onchange = () => { const g = c.groups[+s.dataset.g]; g.pages[+s.dataset.p].kind = s.value; settle(+s.dataset.g); }; });
  }
  function settle(gi) {   // 담당자가 손댄 강사는 확인한 것으로 치고 기억한다
    const g = Adm.cs.groups[gi], el = $('#csDone [data-cg="' + gi + '"] [data-h]');
    g.sure = true; remember(g.pages); el.innerHTML = head(g, gi); $('#csFoot').innerHTML = foot(); $('#csMsg').innerHTML = '';
  }
  A.csOk = b => settle(+b.dataset.g);
  A.csZoom = b => { const g = Adm.cs.groups[+b.dataset.g].pages[+b.dataset.p]; pop((+b.dataset.p + 1) + '쪽', '<img src="' + g.thumb + '" alt="" style="width:100%;display:block">'); };
  A.csMake = async () => {
    const c = Adm.cs; if (!c || !c.groups) return;
    load(1);
    try {
      const L = window.PDFLib, doc = await L.PDFDocument.create(), failed = new Set();
      for (const want of [['card', 'both'], ['note']]) for (const g of c.groups) for (const x of g.pages) {
        if (want.indexOf(x.kind) < 0) continue;
        try { if (x.src) (await doc.copyPages(x.src, [x.i])).forEach(pg => doc.addPage(pg)); else await photo(doc, x.im); } catch (e) { failed.add(g.p); }
      }
      const pages = doc.getPageCount(), box = $('#csMsg');
      if (pages) saveBlob(new Blob([await doc.save()], { type: 'application/pdf' }), ('강사카드 합본' + (c.title ? '_' + c.title : '') + '_' + today()).replace(/[\\/:*?"<>|]/g, '_') + '.pdf');
      const inn = c.groups.filter(g => g.pages.some(x => x.kind !== 'out')).map(g => g.p), names = new Set(inn.map(p => p.r.lecName)), out = [...new Set(c.plan.map(p => p.r.lecName).filter(n => !names.has(n)))];
      const lack = k => [...new Set(c.groups.filter(g => !has(g, k)).map(g => g.p.r.lecName))];
      if (box) box.innerHTML = '<p style="margin:14px 0 0"><b>' + (pages ? csN(inn) + '명, ' + pages + '쪽 합본을 내려받았어요.' : '합본에 넣은 쪽이 없어요.') + '</b>' + (out.length ? ' 빠진 강사 ' + out.length + '명: ' + esc(out.join(', ')) : ' 빠진 강사는 없어요.') +
        (lack('card').length ? '<br>카드 앞면이 없는 강사: ' + esc(lack('card').join(', ')) : '') + (lack('note').length ? '<br>확인서가 없는 강사: ' + esc(lack('note').join(', ')) : '') + '</p>' +
        csList('쪽을 옮겨 담지 못한 강사', [...failed]);
    } catch (e) { admErr(e); } finally { load(-1); }
  };
  /* ── 취합 보고 기안 본문(1.1 사용자 "본문 텍스트 복붙만"): 2027. 1. 첫 보고 문구 그대로. 파일은 만들지 않고 글만 보여 주고 복사 ── */
  const dt = (d, noY) => (noY ? '' : d.slice(0, 4) + '. ') + Number(d.slice(5, 7)) + '. ' + Number(d.slice(8)) + '.(' + '일월화수목금토'[new Date(d + 'T12:00:00').getDay()] + ')';
  const span = ds => ds.length < 2 || ds[0] === ds[ds.length - 1] ? dt(ds[0]) : dt(ds[0]) + '~' + dt(ds[ds.length - 1], ds[0].slice(0, 4) === ds[ds.length - 1].slice(0, 4));
  const monthsOf = ds => [...new Set(ds.map(d => d.slice(0, 7)))].sort();
  const monthText = ms => { const m = ms.map(x => Number(x.slice(5))); return m.length > 1 && m.every((v, i) => !i || v === m[i - 1] + 1) ? m[0] + '~' + m[m.length - 1] + '월' : m.join('·') + '월'; };
  // o: {name: 연수명, dates: 강의일들, n: 카드를 넣은 사람 수, rels: 관련 문서들, out: [{date, course, name, cancelled}]}
  function reportBody(o) {
    const ds = [...o.dates].sort(), rels = o.rels.length ? o.rels : ['(기본계획 문서번호와 제목)'], L = [];
    if (rels.length === 1) L.push('1. 관련: ' + rels[0]); else { L.push('1. 관련'); rels.forEach((x, i) => L.push('  ' + '가나다라마바사아자차카타파하'[i] + '. ' + x)); }
    L.push('2. ' + o.name + ' 운영계획 및 강사 선정 결과에 따라 ' + span(ds) + ' 강의분 강사카드를 취합하여 붙임과 같이 보고합니다.');
    o.out.forEach((x, i) => L.push((3 + i) + '. ' + dt(x.date) + ' ' + x.course + '에 초빙한 ' + x.name + ' 강사는 ' + (x.cancelled ? '초빙을 취소하여 ' : '') + '취합 대상에서 제외하였습니다.'));
    L.push('', '붙임  ' + monthText(monthsOf(ds)) + ' 강사카드 각 1부(총 ' + o.n + '부).  끝.');
    return L.join('\n');
  }
  const giOf = r => { const m = /(\d+)\s*기/.exec(r.trainingName || ''), d = ((r.sessions || [])[0] || {}).date || ''; return m ? +m[1] : d ? (+d.slice(0, 4) - 2027) * 2 + 15 + (+d.slice(5, 7) > 6 ? 1 : 0) : 15; };
  // 일정 앱에 로그인해 둔 브라우저면 기본계획 번호·그 달 세부운영계획 번호를 읽어 온다(읽기만. 번호는 공개 저장소에 적지 않음)
  async function mirRels(g, months) {
    if (window.YMirae) await YMirae();
    let sess = ''; try { const o = JSON.parse(localStorage.getItem('mirae_sess') || 'null'); if (o && o.exp > Date.now()) sess = o.s; } catch (e) { }
    if (!sess) return null;
    try {
      let db = await (await fetch(MIRAE_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ sess, fn: 'apiPlanGet', args: [] }), ylight: true })).json();
      if (db && db.ok === false) return null;
      if (db && db.ok === true) db = db.data;
      if (typeof db === 'string') db = JSON.parse(db);
      const val = k => { const c = db[k]; return c && c.v && c.v.x; }, base = val(g + '||관련문서'), plans = new Map(), miss = [];
      months.forEach(ym => {
        const x = val(g + '|' + ym + '|기안번호'); if (!x || !x.no) { miss.push(Number(ym.slice(5)) + '월'); return; }
        const k = x.no + '|' + (x.date || ''); if (!plans.has(k)) plans.set(k, { x, ms: [] }); plans.get(k).ms.push(ym);
      });
      // 두 달을 한 번에 낸 번호는 보고 기간 밖의 달까지 제목에 적는다
      Object.keys(db).forEach(key => { const m = /^(\d+)\|(\d{4}-\d\d)\|기안번호$/.exec(key), x = val(key); if (m && +m[1] === g && x && x.no) { const p = plans.get(x.no + '|' + (x.date || '')); if (p && p.ms.indexOf(m[2]) < 0) p.ms.push(m[2]); } });
      const day = d => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || ''); return m ? '(' + m[1] + '. ' + +m[2] + '. ' + +m[3] + '.)' : ''; };
      const rels = [base].concat([...plans.values()].map(p => p.x.no + day(p.x.date) + '「제' + g + '기 6급 미래인재 성장과정 ' + monthText(p.ms.sort()) + ' 세부운영계획 수립」')).filter(Boolean);
      return { rels, miss: (base ? [] : ['기본계획']).concat(miss.map(m => m + ' 세부운영계획')) };
    } catch (e) { return null; }
  }
  // plan: 합본에 넣을 강사 목록, all: 같은 기간의 모든 초빙(취소 포함), inR: 기간 안 날짜인지
  async function report(box, plan, all, inR) {
    const has = plan.filter(p => p.files.length), tn = {};
    plan.forEach(p => { tn[p.r.trainingName || ''] = (tn[p.r.trainingName || ''] || 0) + 1; });
    const train = Object.keys(tn).sort((a, b) => tn[b] - tn[a])[0], mine = plan.filter(p => (p.r.trainingName || '') === train);
    const daysOf = r => (r.sessions || []).map(x => x.date).filter(d => d && (!inR || inR(d))).sort();
    const dates = mine.flatMap(p => daysOf(p.r));
    if (!box || !dates.length) return;
    const mirae = /미래인재/.test(train), g = mirae ? giOf(mine[0].r) : 0;
    const who = r => r.lecT || r.lecName, live = new Set(plan.map(p => who(p.r))), seen = {};
    const out = all.filter(r => (r.status === 'cancelled' || r.status === 'declined') && (r.trainingName || '') === train && !live.has(who(r)) && daysOf(r).length && !seen[who(r)] && (seen[who(r)] = 1))
      .map(r => ({ date: daysOf(r)[0], course: r.courseName || r.lecName, name: r.lecName, cancelled: r.status === 'cancelled' })).sort((a, b) => a.date.localeCompare(b.date));
    box.innerHTML = '<p class="sub" style="margin:14px 0 0">보고 기안 본문을 만드는 중…</p>';
    const got = mirae ? await mirRels(g, monthsOf(dates)) : null;
    if (!box.isConnected) return;
    const text = reportBody({ name: mirae ? '제' + g + '기 6급 미래인재 성장과정' : train || '연수', dates, n: csN(mine.filter(p => p.files.length)), rels: got ? got.rels : [], out });
    const warn = [];
    if (mirae && !got) warn.push('일정 앱에 로그인돼 있지 않아 1번 관련 문서를 못 가져왔어요. 직접 적거나 일정 앱을 연 뒤 [강사카드 취합보고]를 다시 눌러 주세요.');
    else if (got && got.miss.length) warn.push('일정 앱에 아직 번호가 없어 빠졌어요: ' + got.miss.join(', '));
    else if (!mirae) warn.push('1번 관련 문서를 직접 적어 주세요.');
    if (has.length < plan.length) warn.push('카드가 빠진 강사가 있어요. 위 목록을 확인해 주세요.');
    if (Object.keys(tn).length > 1) warn.push('연수가 여러 개라 「' + train + '」만 적었어요. 연수를 골라 다시 눌러 주세요.');
    box.innerHTML = '<div style="margin-top:14px;border-top:1px solid var(--line);padding-top:10px"><div class="row"><b class="grow">취합 보고 기안 본문</b><button type="button" class="pri" data-act="csCopy">본문 복사</button></div>' +
      warn.map(w => '<div class="sub" style="color:var(--warn,#b45309);margin-top:4px">' + esc(w) + '</div>').join('') +
      '<textarea id="csBody" aria-label="기안 본문" rows="' + (text.split('\n').length + 3) + '" style="width:100%;margin-top:6px">' + esc(text) + '</textarea></div>';
  }
  // ── 강사료 품의 기안 제목·본문(1.2 사용자): 엑셀을 받으면 바로 아래에. 틀은 14기 품의(행정연수부-2179·3436). 금액은 그 엑셀의 줄(L)에서 센다. 모르는 값은 ○○ 로 남긴다
  function pumuiDoc(o) {
    const ms = o.ms, what = o.name + ' ' + o.when + ' 강사비', rels = o.rels.slice(), B = [];
    if (!rels.length || o.miss) rels.push('행정연수부-○○○○(○○○○. ○. ○.)「' + what.replace(/ 강사비$/, '') + ' 세부운영계획 수립」');
    if (rels.length === 1) B.push('1. 관련: ' + rels[0]); else { B.push('1. 관련'); rels.forEach((x, i) => B.push('  ' + '가나다라마바사'[i] + '. ' + x)); }
    B.push('2. ' + what + (ms ? '와 원고료를' : '를') + ' 아래와 같이 품의합니다.', '  가. 기간: ' + span(o.dates).replace(/ ?~ ?/, ' ~ '), '  나. 장소: ' + (o.places.join(', ') || '○○○'),
      '  다. 내역: 강사료' + (ms ? ', 원고료' : ''), '  라. 대상: 연수생 ' + (o.people || '○○명'), '  마. 금액: 금' + o.total.toLocaleString('en-US') + '원',
      '  바. 예산: 지방공무원역량강화연수>강사수당', '', '붙임  1. ' + o.name + ' ' + o.when + ' 강사수당 산출내역 1부.', '      2. ' + o.name + ' ' + o.when + ' 강사카드 각 1부.  끝.');
    return { title: '[품의] ' + what + (ms ? ', 원고료' : ''), body: B.join('\n') };
  }
  // 고른 기간이 한 주 안이면 'n월 n주', 아니면 'n월'(두 달이면 'n~n월')
  function pumuiWhen(dates, range) {
    const m = [...new Set(dates.map(d => +d.slice(5, 7)))];
    if (m.length > 1) return m[0] + '~' + m[m.length - 1] + '월';
    if (range && (new Date(range.b) - new Date(range.a)) / 864e5 <= 6) {
      const d = new Date(dates[0] + 'T00:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
      if (d.getMonth() + 1 === m[0]) return m[0] + '월 ' + (Math.floor((d.getDate() - 1) / 7) + 1) + '주';
    }
    return m[0] + '월';
  }
  A.pumuiText = async (rooms, L, range) => {
    const box0 = $('#csBox'); if (!box0) pop('품의 기안 제목·본문', '<div id="pmBox"></div>', 640, 'pmM'); const box = box0 || $('#pmBox');
    const ids = new Set(L.map(l => l.rid)), mine = rooms.filter(r => ids.has(r.id)), tn = [...new Set(mine.map(r => r.trainingName).filter(Boolean))];
    const dates = L.map(l => l.date).filter(Boolean).sort(), mirae = tn.length && tn.every(t => /미래인재/.test(t)), one = mirae && new Set(mine.map(giOf)).size === 1, g = one ? giOf(mine[0]) : 0;
    box.innerHTML = '<p class="sub" style="margin:14px 0 0">품의 기안 제목과 본문을 만드는 중…</p>';
    const got = one ? await mirRels(g, monthsOf(dates)) : null;
    if (!box.isConnected) return;
    const uniq = a => [...new Set(a.map(x => String(x || '').trim()).filter(Boolean))], nums = mine.map(r => FeeCalc.peopleOf(r)), ppl = uniq(nums.map(n => n ? n + '명' : ''));
    const places = uniq(mine.map(r => r.place).concat(mine.some(r => r.method === '비대면') ? ['비대면'] : []));
    const rels = got ? got.rels.filter(x => /세부운영계획/.test(x)) : [], miss = got ? got.miss.filter(x => /세부운영계획/.test(x)) : [];
    const doc = pumuiDoc({ name: one ? '제' + g + '기 6급 미래인재 성장과정' : tn.join(', ') || '연수', when: pumuiWhen(dates, range), dates, places, people: ppl.length === 1 ? ppl[0] : '', ms: L.some(l => l.ms > 0), total: L.reduce((x, l) => x + l.U, 0), rels, miss: miss.length });
    const warn = [];
    if (!rels.length || miss.length) warn.push('세부운영계획 문서번호를 일정 앱에서 못 읽어 1번에 ○○로 뒀어요.');
    if (ppl.length !== 1 || nums.some(n => !n)) warn.push('수강생 수가 빈 초빙이 있거나 서로 달라요. 2번 라 항목을 확인해 주세요.');
    warn.push('예산 과목은 지난 기수 품의와 같게 적었어요.');
    box.innerHTML = '<div style="margin-top:14px;border-top:1px solid var(--line);padding-top:10px">' + warn.map(w => '<div class="sub" style="color:var(--warn,#b45309);margin-bottom:4px">' + esc(w) + '</div>').join('') +
      '<div class="row" style="margin-top:6px"><b class="grow">제목</b><button type="button" data-act="pmCopy" data-t="pmTitle">제목 복사</button></div><input id="pmTitle" aria-label="품의 제목" value="' + esc(doc.title) + '" style="width:100%;margin-top:4px">' +
      '<div class="row" style="margin-top:10px"><b class="grow">본문</b><button type="button" class="pri" data-act="pmCopy" data-t="pmBody">본문 복사</button></div><textarea id="pmBody" aria-label="품의 본문" rows="' + (doc.body.split('\n').length + 3) + '" style="width:100%;margin-top:4px">' + esc(doc.body) + '</textarea></div>';
  };
  A.pmCopy = b => {
    const el = $('#' + b.dataset.t), ok = () => toast('복사했어요. 기안 화면에 붙여 넣으세요.'), no = () => { el.focus(); el.select(); toast('복사하지 못했어요. 글을 골라 둔 상태이니 Ctrl+C를 눌러 주세요.'); };
    (navigator.clipboard ? navigator.clipboard.writeText(el.value) : Promise.reject()).then(ok, no);
  };
  A.csCopy = () => {
    const el = $('#csBody'), ok = () => toast('복사했어요. 기안 화면에 붙여 넣으세요.'), no = () => { el.focus(); el.select(); toast('복사하지 못했어요. 글을 골라 둔 상태이니 Ctrl+C를 눌러 주세요.'); };
    (navigator.clipboard ? navigator.clipboard.writeText(el.value) : Promise.reject()).then(ok, no);
  };
  A.csGo = review;
  return { byText, guess, report, reportBody };
})();

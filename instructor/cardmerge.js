/* (1.1 사용자) 강사카드 합본: 카드 앞면을 먼저 모두 모으고 「유의사항 확인서」는 그 뒤에 몰아 붙인다.
   강사가 따로 스캔해 낸 것은 한 장·세 장일 수 있어, 쪽 그림을 보이고 담당자가 쪽마다 고친다. 원본 파일은 바꾸지 않는다.
   index.html 의 A, Adm, call, lib2, load, toast, saveBlob, esc, csExt, csPick, csN, csDay, csList, today, admErr 를 그대로 쓴다. */
const CS = (() => {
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
  A.csGo = review;
  return { byText, guess };
})();

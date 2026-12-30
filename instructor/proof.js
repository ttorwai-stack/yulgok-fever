/* (12.30) 원고 증빙 PDF: 강사료 지급 증빙용. PPT는 시간당 9면이 인정되므로 9면을 A4 한 쪽에 모으고,
   강의일마다 강의자료의 몇 쪽~몇 쪽인지 머리에 적는다. 한글·외국어 원고(국문 매수)는 모으지 않고 그대로 1쪽씩.
   index.html 의 A, Adm, call, bg, bigGet, FeeCalc, msPanel 따위를 그대로 쓴다. 원본과 연수생 공개본은 바꾸지 않는다. */
const PF = (() => {
  const ext = f => (String(f.name).match(/\.([^.]*)$/) || ['', ''])[1].toLowerCase();
  const kind = f => (f.url && !Number(f.size)) ? 'link' : /^pptx?$/.test(ext(f)) ? 'ppt' : ext(f) === 'pdf' ? 'pdf' : /^(jpe?g|png)$/.test(ext(f)) ? 'img' : 'other';
  const usable = f => /^(ppt|pdf|img)$/.test(kind(f));
  const KIND_NO = { link: '링크로 낸 원고', other: 'PPT·PDF가 아닌 파일' };
  const md = d => Number(d.slice(5, 7)) + '.' + Number(d.slice(8)) + '.';
  const num = n => Math.round(n * 10) / 10;
  // 강의일마다: 인정 시간과 인정 매수. 담당자가 책정한 매수가 있으면 그것, 없으면 시간당 상한
  function days(r) {
    const fee = r.fee || {}, text = fee.msType === '한글' || fee.msType === '외국어';
    const sess = (r.sessions || []).filter(s => s.date || s.start), set = Array.isArray(fee.msDay) && fee.msDay.some(x => +x > 0), by = {};
    sess.forEach((s, i) => {
      if (!s.date) return;
      const S = FeeCalc.stdOf(r.feeStd || Adm.feeStd, s.date), per = text ? (S.ms[fee.msType] || [0, 0])[1] : (S.ms.PPT || [0, 9])[1] || 9;
      const hr = FeeCalc.hoursOf(s), h = hr ? 1 + FeeCalc.extraH(hr) : 0, cap = per * h;
      const n = set ? Math.min(+fee.msDay[i] || 0, cap) : cap, d = by[s.date] || (by[s.date] = { d: s.date, h: 0, n: 0, per });
      d.h += h; d.n += n;
    });
    return { text, list: Object.keys(by).sort().map(k => by[k]) };
  }
  // 날짜마다 어느 파일의 몇 쪽인지. 같은 파일을 여러 날에 쓰면 이어서 센다. 담당자가 고쳐 둔 값(saved)이 있으면 그것
  function plan(r, files, saved) {
    const ms = files.filter(f => f.slot === 'manuscript').sort((a, b) => String(a.at || '') < String(b.at || '') ? -1 : 1), D = days(r), next = {};
    const rows = D.list.map(x => {
      const mine = ms.filter(f => !(f.days || []).length || f.days.indexOf(x.d) >= 0), can = mine.filter(usable), keep = (saved || {})[x.d] || {};
      const f = can.find(y => y.id === keep.f) || can[can.length - 1] || null, n = Math.ceil(x.n - 1e-9);
      const row = { d: x.d, h: x.h, n, f, opts: can, lost: mine.filter(y => !usable(y)), a: 0, b: 0 };
      if (f && n > 0) {
        const own = keep.f === f.id && keep.a > 0 && keep.b >= keep.a;
        row.a = own ? keep.a : (next[f.id] || 1); row.b = own ? keep.b : row.a + n - 1; next[f.id] = row.b + 1;
      }
      return row;
    });
    return { text: D.text, rows };
  }
  // 한글이 든 머리줄은 그림으로 만들어 얹는다(PDF 기본 글꼴은 한글이 없음)
  async function headImg(doc, left, right, w) {
    const k = 3, cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = 20 * k;
    const x = cv.getContext('2d'), font = px => '600 ' + px * k + 'px Pretendard, "Malgun Gothic", sans-serif';
    x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#111'; x.textBaseline = 'middle';
    x.font = font(10.5); const rw = x.measureText(right).width;
    x.textAlign = 'right'; x.fillText(right, cv.width, cv.height / 2);
    x.textAlign = 'left'; let size = 10.5; const room = cv.width - rw - 14 * k;
    while (size > 6 && x.measureText(left).width > room) { size -= 0.5; x.font = font(size); }
    x.fillText(left, 0, cv.height / 2, room);
    return doc.embedPng(cv.toDataURL('image/png'));
  }
  // 원본을 쪽 목록으로. 쪽마다 { w, h, draw(page, x, y, w, h) }
  async function open(doc, bytes, k) {
    const L = window.PDFLib;
    if (k === 'img') {
      const png = bytes[0] === 0x89, im = png ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      return { n: 1, get: async () => ({ w: im.width, h: im.height, draw: (p, x, y, w, h) => p.drawImage(im, { x, y, width: w, height: h }) }) };
    }
    const src = await L.PDFDocument.load(bytes);
    return {
      n: src.getPageCount(),
      get: async i => {
        const sp = src.getPage(i), rot = ((sp.getRotation().angle % 360) + 360) % 360, box = sp.getCropBox();
        const e = await doc.embedPage(sp, { left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height }), side = rot % 180 !== 0;
        return {
          w: side ? box.height : box.width, h: side ? box.width : box.height,
          draw: (p, x, y, w, h) => {
            const o = { rotate: L.degrees(-rot), width: side ? h : w, height: side ? w : h };
            o.x = x + (rot === 180 || rot === 270 ? w : 0); o.y = y + (rot === 90 || rot === 180 ? h : 0);
            p.drawPage(e, o);
          }
        };
      }
    };
  }
  const fit = (s, w, h) => { const k = Math.min(w / s.w, h / s.h); return [s.w * k, s.h * k]; };
  // 한 강의일 몫(a~b쪽)을 doc 에 붙인다. 돌려주는 값 = 실제로 넣은 마지막 쪽
  async function addDay(doc, font, src, r, row, text) {
    const L = window.PDFLib, last = Math.min(row.b, src.n), list = [];
    for (let i = row.a; i <= last; i++) list.push(i);
    if (!list.length) return 0;
    const unit = text ? '매' : '면';
    const left = '원고 증빙 · ' + [r.trainingName, r.courseName, r.lecName + ' 강사'].filter(Boolean).join(' · ');
    const right = dueText(row.d) + ' ' + num(row.h) + '시간 · 인정 ' + row.n + unit + ' · 강의자료 ' + row.a + '~' + last + '쪽 (전체 ' + src.n + '쪽)';
    const per = text ? 1 : 9, sheets = Math.ceil(list.length / per);
    for (let s = 0; s < sheets; s++) {
      const part = list.slice(s * per, (s + 1) * per), r2 = right + (sheets > 1 ? '  ' + (s + 1) + '/' + sheets : '');
      if (text) {
        const one = await src.get(part[0] - 1), pg = doc.addPage([595.28, 841.89]), M = 22, H = 20;
        const [w, h] = fit(one, 595.28 - M * 2, 841.89 - M * 2 - H - 4);
        const img = await headImg(doc, left, r2, 595.28 - M * 2); pg.drawImage(img, { x: M, y: 841.89 - M - H, width: 595.28 - M * 2, height: H });
        one.draw(pg, (595.28 - w) / 2, 841.89 - M - H - 4 - h, w, h);
        continue;
      }
      const W = 841.89, Ht = 595.28, M = 22, H = 20, G = 9, cw = (W - M * 2 - G * 2) / 3, ch = (Ht - M * 2 - H - G - G * 2) / 3;
      const pg = doc.addPage([W, Ht]), img = await headImg(doc, left, r2, W - M * 2);
      pg.drawImage(img, { x: M, y: Ht - M - H, width: W - M * 2, height: H });
      for (let i = 0; i < part.length; i++) {
        const one = await src.get(part[i] - 1), [w, h] = fit(one, cw - 14, ch), col = i % 3, ln = Math.floor(i / 3);
        const x = M + col * (cw + G) + (cw - w) / 2, y = Ht - M - H - G - (ln + 1) * ch - ln * G + (ch - h) / 2;
        one.draw(pg, x, y, w, h);
        pg.drawRectangle({ x, y, width: w, height: h, borderColor: L.rgb(0.55, 0.55, 0.55), borderWidth: 0.6 });
        pg.drawText(String(part[i]), { x: x + w + 2, y, size: 7, font, color: L.rgb(0.3, 0.3, 0.3) });
      }
    }
    return last;
  }
  // 여러 초빙의 증빙을 PDF 하나로. jobs = [{ r, row, text }] 순서대로. say(글) 진행 알림
  async function build(jobs, say) {
    await lib('pdflib');
    const L = window.PDFLib, doc = await L.PDFDocument.create(), font = await doc.embedFont(L.StandardFonts.Helvetica), cache = {}, out = { bad: [], short: [], done: 0 };
    for (const j of jobs) {
      const key = j.r.id + '/' + j.row.f.id, who = j.r.lecName + ' ' + md(j.row.d);
      try {
        if (!cache[key]) {
          say(j.r.lecName + (kind(j.row.f) === 'ppt' ? ' 원고(PPT)를 PDF로 바꾸는 중… 처음 한 번은 1~2분 걸려요' : ' 원고를 받는 중…'));
          const got = await bigGet(off => bg('adm_proofPart', Adm.tok, j.r.id, j.row.f.id, off), x => say(j.r.lecName + ' 원고를 받는 중… ' + Math.round(x * 100) + '%'));
          cache[key] = await open(doc, new Uint8Array(await got.blob.arrayBuffer()), kind(j.row.f) === 'img' ? 'img' : 'pdf');
        }
        say(who + ' 모아 찍는 중…');
        const last = await addDay(doc, font, cache[key], j.r, j.row, j.text);
        if (last) out.done++;
        if (last < j.row.b) out.short.push(who + ': ' + (j.row.b - j.row.a + 1) + '쪽 중 ' + Math.max(0, last - j.row.a + 1) + '쪽만 있어요');
      } catch (e) { out.bad.push(who + ': ' + ((e && e.message) || e)); }
    }
    out.pages = doc.getPageCount();
    if (out.pages) out.blob = new Blob([await doc.save()], { type: 'application/pdf' });
    return out;
  }
  return { plan, build, kind, usable, md, num, KIND_NO };
})();

const pfFile = s => s.replace(/[\\/:*?"<>|]/g, '_') + '.pdf';
const pfReport = o => '<p style="margin:10px 0 0"><b>' + (o.pages ? o.pages + '쪽짜리 PDF를 내려받았어요.' : '만든 쪽이 없어요.') + '</b></p>' +
  (o.short.length ? '<p class="sub" style="margin:6px 0 0"><b>원고가 모자라요.</b><br>' + o.short.map(esc).join('<br>') + '</p>' : '') +
  (o.bad.length ? '<p class="sub" style="margin:6px 0 0"><b>만들지 못했어요.</b><br>' + o.bad.map(esc).join('<br>') + '</p>' : '');

// 초빙 한 건: 날짜별 쪽 범위를 보이고 고친 뒤 받는다
A.pfOpen = async () => {
  const r = Adm.cur; if (!r) return;
  let saved = {};
  try { saved = (await bg('adm_proofGet', Adm.tok, [r.id]))[r.id] || {}; } catch (e) { return admErr(e); }
  const P = PF.plan(r, r.files || [], saved), unit = P.text ? '매' : '면';
  if (!P.rows.length) return toast('일정(날짜·시간)을 넣으면 만들 수 있어요.');
  const old = $('#pfModal'); if (old) old.remove();
  const line = (x, i) => '<div class="pfl" data-i="' + i + '" style="padding:10px 0;border-top:1px solid var(--line)"><div><b>' + dueText(x.d) + '</b> <span class="sub">' + PF.num(x.h) + '시간 · 인정 ' + x.n + unit + '</span></div>' +
    (x.f ? (x.opts.length > 1 ? '<select data-k="f" style="margin-top:6px">' + x.opts.map(f => '<option value="' + esc(f.id) + '"' + (f.id === x.f.id ? ' selected' : '') + '>' + esc(f.name) + '</option>').join('') + '</select>' : '<div class="sub" style="word-break:break-all">' + esc(x.f.name) + '</div>') +
      '<div class="row" style="margin-top:6px"><span>강의자료</span><input type="number" min="1" data-k="a" value="' + (x.a || '') + '" style="width:80px" aria-label="시작 쪽"><span>쪽부터</span><input type="number" min="1" data-k="b" value="' + (x.b || '') + '" style="width:80px" aria-label="끝 쪽"><span>쪽까지</span></div>'
      : '<div class="sub">' + (x.lost.length ? esc(x.lost.map(f => f.name + ' (' + PF.KIND_NO[PF.kind(f)] + ')').join(', ')) + '은 모아 찍을 수 없어요. PPT나 PDF로 올려 주세요.' : '이 날 원고가 아직 없어요.') + '</div>') + '</div>';
  const w = document.createElement('div');
  w.innerHTML = '<div class="modal ipop" id="pfModal"><div class="sheet" style="max-width:560px" role="dialog" aria-label="원고 증빙 PDF"><div class="row"><h2 class="grow" style="margin:0">원고 증빙 PDF</h2><button data-act="infoClose">닫기</button></div>' +
    '<p class="sub">' + (P.text ? '국문 매수로 책정한 원고라 1쪽씩 그대로 담아요.' : '9면을 A4 한 쪽에 모아요.') + ' 강의일마다 적은 쪽 범위가 PDF 머리에 적혀요.</p>' +
    P.rows.map(line).join('') +
    (P.rows.some(x => x.f) ? '<div class="row" style="margin-top:10px"><span class="grow"></span><button class="pri" data-act="pfGo">PDF 받기</button></div>' : '') + '<div id="pfOut"></div></div></div>';
  document.body.appendChild(w.firstChild);
  Adm.pf = { r, P };
};
A.pfGo = async b => {
  const s = Adm.pf, m = $('#pfModal'); if (!s || !m || b.disabled) return;
  const jobs = [], save = {};
  for (const el of $$('.pfl', m)) {
    const row = Object.assign({}, s.P.rows[+el.dataset.i]), a = $('[data-k=a]', el); if (!a) continue;
    const sel = $('[data-k=f]', el); if (sel) row.f = row.opts.find(f => f.id === sel.value) || row.f;
    row.a = Math.floor(+a.value || 0); row.b = Math.floor(+$('[data-k=b]', el).value || 0);
    if (!row.a && !row.b) continue;
    if (row.a < 1 || row.b < row.a) return toast(dueText(row.d) + ' 쪽 범위를 확인해 주세요.');
    save[row.d] = { f: row.f.id, a: row.a, b: row.b };
    jobs.push({ r: s.r, row, text: s.P.text });
  }
  if (!jobs.length) return toast('쪽 범위를 넣어 주세요.');
  const out = $('#pfOut'), say = t => { out.innerHTML = '<p class="sub" style="margin:10px 0 0">' + esc(t) + '</p>'; };
  b.disabled = true;
  try {
    let noSave = '';
    try { await bg('adm_proofSet', Adm.tok, s.r.id, save); } catch (e) { noSave = '쪽 범위는 저장하지 못했어요. ' + e.message; }
    const o = await PF.build(jobs, say);
    if (o.blob) saveBlob(o.blob, pfFile('원고 증빙_' + s.r.lecName + '_' + (s.r.courseName || '')));
    out.innerHTML = pfReport(o) + (noSave ? '<p class="sub">' + esc(noSave) + '</p>' : '');
  } catch (e) { say((e && e.message) || String(e)); } finally { b.disabled = false; }
};

// 보고용: [서류 일괄 받기]에서 고른 기간(또는 목록에서 고른 초빙)의 증빙을 강의일 순 PDF 하나로
A.pfBulk = async b => {
  const picked = pickedRooms(), per = zpPick(), box = $('#csBox');
  if (!per || b.disabled) return;
  const rooms = (picked.length ? picked : per.rooms).filter(r => r.status !== 'cancelled' && r.status !== 'declined');
  if (!rooms.length) return toast('이 기간에 강의가 있는 초빙이 없어요.');
  const say = t => { if (box.isConnected) box.innerHTML = '<p class="sub" style="margin:14px 0 0">' + esc(t) + '</p>'; };
  b.disabled = true;
  try {
    say('원고를 찾는 중…');
    const ids = rooms.map(r => r.id), files = await bg('adm_fileList', Adm.tok, ids), saved = await bg('adm_proofGet', Adm.tok, ids), jobs = [], none = [];
    for (const r of rooms) {
      const P = PF.plan(r, files[r.id] || [], saved[r.id]);
      P.rows.filter(x => (picked.length || per.inR(x.d)) && x.n > 0).forEach(row => { if (row.f) jobs.push({ r, row, text: P.text }); else none.push(r.lecName + ' ' + PF.md(row.d) + (row.lost.length ? ' (' + PF.KIND_NO[PF.kind(row.lost[0])] + ')' : '')); });
    }
    jobs.sort((x, y) => x.row.d.localeCompare(y.row.d) || String(x.r.lecName).localeCompare(String(y.r.lecName), 'ko'));
    const miss = none.length ? '<p class="sub" style="margin:8px 0 0"><b>원고가 없어 빠진 강의</b><br>' + none.map(esc).join(', ') + '</p>' : '';
    if (!jobs.length) { box.innerHTML = '<p style="margin:14px 0 0"><b>이 기간에 모아 찍을 원고가 없어요.</b></p>' + miss; return; }
    const o = await PF.build(jobs, say);
    if (o.blob) saveBlob(o.blob, pfFile('원고 증빙 합본' + (per.file && !picked.length ? '_' + per.file : '') + '_' + today()));
    if (box.isConnected) box.innerHTML = '<div style="margin-top:14px">' + pfReport(o) + miss + '</div>';
  } catch (e) { say((e && e.message) || String(e)); } finally { b.disabled = false; }
};

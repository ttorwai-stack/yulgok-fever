/* (12.29) 원고 칸에 강사카드·통장 사본 같은 개인정보 서류가 잘못 올라오는 것을 올리기 전에 알아챈다.
   올린 원고는 연수생에게 바로 공개되기 때문. 파일은 이 기기 안에서만 읽고 어디에도 보내지 않는다.
   MsScan.check(파일) → '' 문제 없음(못 읽는 파일도 '') | name | img | rrn | card | acct | scan */
window.MsScan = (() => {
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/', MAX = 40 * 1048576;
  const NAME = /강사\s*카드|통장|계좌|신분증|주민\s*등록|등본|초본|이력서|동의서|서약서|지급\s*(조서|신청)/;   // 서버 MAT_PRIV_ 와 같은 말
  const RRN = /(?:^|\D)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\s?[-–]\s?[1-8]\d{6}(?!\d)/;
  const judge = t => {
    t = String(t || '');
    if (RRN.test(t)) return 'rrn';
    if (/강\s*사\s*카\s*드/.test(t) && /(계\s*좌\s*번\s*호|주민\s*등록\s*번호|생년월일)/.test(t)) return 'card';
    if (t.replace(/\s/g, '').length < 3000 && /예금주/.test(t) && /계\s*좌\s*번\s*호/.test(t)) return 'acct';
    return '';
  };
  const js = {}, need = (k, u) => window[k] ? Promise.resolve(window[k]) : (js[k] || (js[k] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = CDN + u; s.onload = () => ok(window[k]); s.onerror = () => { delete js[k]; no(new Error('도구를 못 받음')); }; document.head.appendChild(s); })));
  const buf = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsArrayBuffer(f); });
  async function pdf(f) {
    const L = await need('pdfjsLib', 'pdf.js/3.11.174/pdf.min.js'); L.GlobalWorkerOptions.workerSrc = CDN + 'pdf.js/3.11.174/pdf.worker.min.js';
    const d = await L.getDocument({ data: new Uint8Array(await buf(f)), isEvalSupported: false }).promise, n = d.numPages; let t = '';
    try { for (let i = 1; i <= Math.min(n, 4); i++) { const c = await (await d.getPage(i)).getTextContent(); t += c.items.map(x => x.str + (x.hasEOL ? '\n' : '')).join('') + '\n'; } } finally { try { d.destroy(); } catch (e) { } }
    return judge(t) || (n <= 3 && t.replace(/\s/g, '').length < 10 ? 'scan' : '');
  }
  async function zip(f) {   // hwpx·docx·pptx·xlsx·zip
    const Z = await need('JSZip', 'jszip/3.10.1/jszip.min.js'), z = await Z.loadAsync(await buf(f)), ns = Object.keys(z.files); let t = '';
    if (/\.zip$/i.test(f.name) && ns.some(n => NAME.test(n))) return 'name';
    const want = ns.filter(n => /^(Contents\/section\d+\.xml|Preview\/PrvText\.txt|word\/document\.xml|ppt\/slides\/slide[1-5]\.xml|xl\/sharedStrings\.xml)$/i.test(n)).slice(0, 12);
    for (const n of want) { const x = await z.files[n].async('string'); t += (/\.xml$/i.test(n) ? x.replace(/<\/(?:hp:p|w:p|a:p|si)>/g, '\n').replace(/<[^>]+>/g, '') : x).slice(0, 400000) + '\n'; }
    return judge(t);
  }
  async function bin(f) {   // 한글(hwp) 미리보기 글·옛 오피스 파일: 두 가지 글자 방식으로 훑음
    const b = await buf(f), u = new TextDecoder('utf-16le').decode(b);
    if (RRN.test(u) || RRN.test(new TextDecoder('latin1').decode(b))) return 'rrn';
    return /강\s*사\s*카\s*드/.test(u) && /(계\s*좌\s*번\s*호|주민\s*등록\s*번호)/.test(u) ? 'card' : '';
  }
  async function check(f) {
    if (NAME.test(f.name)) return 'name';
    if (/^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|bmp|gif|tiff?)$/i.test(f.name)) return 'img';
    if (f.size > MAX) return '';   // 이만큼 큰 강사카드·통장 사본은 없음
    const run = /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? pdf : /\.(hwpx|docx|pptx|xlsx|zip)$/i.test(f.name) ? zip : bin;
    try { return await Promise.race([run(f), new Promise(ok => setTimeout(() => ok(''), 8000))]); } catch (e) { return ''; }
  }
  return { check, judge };
})();

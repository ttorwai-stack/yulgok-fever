/* 강사 초빙 공문 만들기(12.29) — 화면·시험 공용, DOM 안 씀.
   14기 실제 공문(행정연수부-3264·3265·3367·1713)과 붙임 안내문 서식을 그대로 따른다.
   틀: forms/invite_tpl_a.hwpx(강사), forms/assist_tpl_a.hwpx(보조강사, 둘 다 12.30 사용자가 고른 시안 A·맑은 고딕), forms/card_*.hwpx(붙임2 양식). */
(function (root) {
  const W = ['일', '월', '화', '수', '목', '금', '토'];
  const KINDS = ['강사', '보조', '협조'];   // (12.30 사용자) 외부·내부를 나누지 않고 '강사' 하나로
  const KIND_LABEL = { 강사: '강사', 보조: '보조강사', 협조: '강의 협조 요청' };
  const xesc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ymdD = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // '2026-11-10' → '2026. 11. 10.(화)'
  const fmtDate = s => { const d = ymdD(s); return d ? d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.(' + W[d.getDay()] + ')' : ''; };
  const sessLine = s => (fmtDate(s.date) + ' ' + (s.start && s.end ? s.start + '~' + s.end : s.start || '')).trim();
  const sessOf = r => (r.sessions || []).filter(s => s.date).slice().sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));

  // 줄여 적은 소속을 공문에 쓸 이름으로: 정현고→정현고등학교, 한빛대→한빛대학교, 도교육청·본청→경기도교육청, 화성오산→화성오산교육지원청
  function orgFull(org) {
    const s = String(org || '').trim().replace(/\s+/g, ' ').replace(/^(\S+[도시]) 교육청/, '$1교육청').replace(/^(도교육청|본청)(?=\s|$)/, '경기도교육청');
    if (/^(화성오산|구리남양주|광주하남|안양과천|군포의왕|동두천양주)$/.test(s)) return s + '교육지원청';
    if (s === '안전교육관') return '경기도교육청안전교육관';
    const sch = { 공고: '공업고등학교', 상고: '상업고등학교', 농고: '농업고등학교', 여고: '여자고등학교', 외고: '외국어고등학교', 예고: '예술고등학교', 체고: '체육고등학교', 과고: '과학고등학교', 여중: '여자중학교' }, e2 = s.slice(-2);
    if (/\S{3}$/.test(s) && sch[e2]) return s.slice(0, -2) + sch[e2];
    if (/\S{2}고$/.test(s) && !/(금|창|광|보|사|참|최)고$/.test(s) || /\S{2}초$/.test(s) && !/(기|최|시)초$/.test(s)) return s + '등학교';
    if (/\S{2}중$/.test(s) && !/(집|대|관|소|도|행) ?중$/.test(s)) return s + '학교';
    if (/\S대$/.test(s) && !/(군|부|해병|소방|구조|경찰|수비|연|시|무|침|확)대$/.test(s)) return s + '학교';
    return s;
  }
  // 경기도교육청 소속 이름(수신을 '○○학교장'처럼 기관장으로 적는 데만 씀)
  const INNER = /교육청|교육지원청|율곡연수원|교육연수원|교육연구원|교육정보(기록)?원|정보기록원|융합과학교육원|학생교육원|유아체험교육원|국제교육원|생명안전교육원|안전교육관|교육복지|교육도서관|평생교육학습관|유치원|초등학교|중학교|고등학교|학교$/;
  const OFFICER = /(^|\s)(사무관|주무관|장학사|장학관|(교육)?연구사|(교육)?연구관|서기관|부이사관|담당)$/;
  const cut = t => { while (OFFICER.test(t)) t = t.replace(OFFICER, '').trim(); return t; };
  const DEPT = /^[가-힣]{2,}(과|담당관)$/;   // 기관 없이 부서만 적힌 것(운영지원과)
  function classify(r) { return r.fee && r.fee.grade === '보조' ? '보조' : '강사'; }
  function isInner(org) {
    const g = orgFull(org);
    if (/대학|^국립|^국회|^중앙교육연수원/.test(g) && !/교육(지원)?청|(초등|중|고등)학교$/.test(g)) return false;   // '한국대학교'가 학교로 끝나 내부로 잡히지 않게
    if (/^(서울|부산|대구|인천|광주|대전|울산|세종|강원|충[남북청]|전[남북라]|경[남북상]|제주)\S*교육청|^서울\S*학교$/.test(g)) return false;   // 다른 시·도
    return INNER.test(g.replace(/\s/g, '')) || DEPT.test(g) || OFFICER.test(g);
  }
  // 수신: 학교→○○학교장, 교육지원청→○○교육지원청교육장, 도교육청→경기도교육감, 부서까지 적혀 있으면 경기도교육감(○○과장). 기관을 알 수 없으면 빈칸
  const headOf = d => /(담당관|기획관|감사관|정책관|보좌관|협력관|대변인|장)$/.test(d) ? d : d + '장';
  const isDept = d => /(과|관|단|실|국|팀|센터|장|대변인)$/.test(d);
  function recvOf(kind, org) {
    org = orgFull(org);
    if (!org) return '';
    if (DEPT.test(org)) org = '경기도교육청 ' + org;
    const m = /^(\S*교육청|\S+교육지원청)(?: (.+))?$/.exec(org), r = cut((m && m[2]) || '');
    if (/(교육지원청|학교|유치원)$/.test(r)) return recvOf(kind, r);   // '경기도교육청 안산교육지원청'은 뒤 기관으로
    if (/(연수원|연구원|교육원|정보원|도서관|교육관)$/.test(r)) return m[1] + r + '장';
    if (m) return (/지원청$/.test(m[1]) ? m[1] + '교육장' : m[1].slice(0, -3) + '교육감') + (r && isDept(r) ? '(' + headOf(r) + ')' : '');
    const t = cut(org);
    if (t !== org) { if (!t || !/(원|관|청|처|부|소|회|단|사|터|시|군|구|학교)$/.test(t)) return ''; org = t; }   // '학교설립 담당 사무관'처럼 기관이 안 적힌 것
    const w = /^(\S+(?:연구원|연수원|교육원|정보원|도서관|센터|재단|공사|공단|처|청)|\S*[가-힣]{2}부) (\S+)$/.exec(org);
    if (w && isDept(w[2].replace(/부$/, '과'))) return recvOf(kind, w[1]) + '(' + headOf(w[2]) + ')';   // 교육연구원 교육협력부 → 교육연구원장(교육협력부장)
    if (/^(경기도)?교육연구원$/.test(org)) return '재단법인경기도교육연구원장';   // 업무관리시스템 수신처 이름
    if (/의회$/.test(org)) return org + '의장';
    if (/^(교육|행정안전|고용노동|보건복지|기획재정|법무|국방|외교|통일|환경|국토교통|여성가족|문화체육관광|농림축산식품|산업통상자원|해양수산|과학기술정보통신|중소벤처기업)부$/.test(org)) return org + '장관';
    return org.endsWith('장') ? org : org + '장';
  }
  // 바깥 기관·보조강사의 수신자: 기관이면 기관 이름, '시인·작가·전문의'처럼 기관이 아니면 강사 이름
  const JOB = /(^|\s)(시인|작가|소설가|수필가|화가|배우|가수|방송인|아나운서|칼럼니스트|기자|변호사|노무사|세무사|회계사|변리사|의사|감독|프리랜서|개인)$|(평론가|전문의|강사)$|^전 /;
  const toOf = r => { const g = orgFull(r.lecOrg), n = String(r.lecName || '').trim(); return !g || (JOB.test(g) && n) ? n : g; };
  // 강사 한 사람의 수신: 교육청 소속은 기관장, 바깥은 기관(또는 강사) 이름
  const rcptOf = r => isInner(r.lecOrg) ? recvOf('강사', r.lecOrg) : toOf(r);
  const orgKey = s => orgFull(s).replace(/\(주\)|㈜|주식회사|\s/g, '');
  // 강의장소 두 줄: 비었으면 기본(율곡 본원+주소), 율곡 안 강의실이면 앞에 '경기도교육청율곡연수원 본원'
  function placeLines(place, def) {
    if (Array.isArray(place)) return [place[0] || '', place[1] || ''];   // 이미 두 줄로 정한 장소(일정 앱에서 만들 때, 12.30)
    const p = String(place || '').trim().split('\n').map(l => [...new Set(l.split(/\s*,\s*/))].join(', ')).join('\n'), d = (def || '').split('\n');   // 여러 날 강의의 '바람방, 하늘방, 바람방' 겹침 없애기
    if (!p) return [d[0] || '', d[1] || ''];
    const ln = p.split(/\n/).map(x => x.trim()).filter(Boolean);
    if (ln.length > 1) return [ln[0], ln.slice(1).join(' ')];
    const m = /^(.*?)\s*(\(.+\))$/.exec(p);
    if (m && m[1]) return [m[1], m[2]];
    if (/율곡/.test(p)) return [p, d[1] || ''];
    if (/누리$|강의실|실$|원격|강당/.test(p)) return [(d[0] || '경기도교육청율곡연수원 본원') + ' ' + p, d[1] || ''];
    return [p, ''];
  }
  const sylLines = s => String(s || '').split(/\n/).map(x => x.trim()).filter(Boolean).map(x => /^[◦○ㅇ•\-∙·]/.test(x) ? '◦ ' + x.replace(/^[◦○ㅇ•\-∙·]\s*/, '') : '◦ ' + x);
  const methodOf = m => m ? '강의(' + m + ')' : '강의';
  const peopleOf = r => { const n = parseInt(String(r.expected || '').replace(/[^0-9]/g, ''), 10); return n > 0 ? n : ''; };
  const yearOf = r => { const s = sessOf(r)[0]; return s ? s.date.slice(0, 4) : String(new Date().getFullYear()); };

  // 기간 안 날짜들의 달: '11월' / '7~8월' / '2026. 12.~2027. 1.'
  function monthLabel(rooms, rg) {
    let ds = rooms.flatMap(r => sessOf(r).map(s => s.date)).sort();
    if (rg) { const w = ds.filter(x => x >= rg[0] && x <= rg[1]); if (w.length) ds = w; }   // 주·월·기간으로 고르면 그 안 날짜로만(여러 달 강의가 1~5월로 늘지 않게)
    if (!ds.length) return '';
    const a = ds[0], b = ds[ds.length - 1], ma = +a.slice(5, 7), mb = +b.slice(5, 7);
    if (a.slice(0, 7) === b.slice(0, 7)) return ma + '월';
    if (a.slice(0, 4) === b.slice(0, 4)) return ma + '~' + mb + '월';
    return ma + '월~' + mb + '월';
  }
  const HOL = ['01-01', '03-01', '05-05', '06-06', '08-15', '10-03', '10-09', '12-25'];   // 날짜가 고정된 공휴일만(설·추석·대체휴일은 담당자가 확인)
  // 추천 제출 기한: 가장 이른 강의일 14일 전(주말이면 앞 금요일). 지난 날이면 오늘+3일
  function dueDefault(rooms, today) {
    const ds = rooms.flatMap(r => sessOf(r).map(s => s.date)).sort();
    const t = today ? ymdD(today) : new Date(); t.setHours(0, 0, 0, 0);
    let d = ds.length ? ymdD(ds[0]) : new Date(t); d.setDate(d.getDate() - 14);
    if (d <= t) { d = new Date(t); d.setDate(d.getDate() + 3); }
    const off = x => x.getDay() === 0 || x.getDay() === 6 || HOL.indexOf(ymd(x).slice(5)) >= 0;
    while (off(d)) d.setDate(d.getDate() + (d <= t ? 1 : -1));
    return ymd(d);
  }

  // 고른 초빙 → 공문 묶음. items: [{r, kind, recv}]
  // 강사·보조강사 = 각각 한 건(받는 곳이 여럿이면 수신자 참조), 협조 = 수신 기관마다 한 건
  function groups(items) {
    const out = [], by = {};
    items.forEach(it => {
      const k = it.kind, all = k !== '협조', key = all ? k : k + '|' + (it.recv || it.r.lecOrg || '(수신 미정)');
      if (!by[key]) { by[key] = { key, kind: k, recv: all ? '' : (it.recv || ''), items: [] }; out.push(by[key]); }
      by[key].items.push(it);
    });
    out.forEach(g => {
      g.items.sort((x, y) => String((sessOf(x.r)[0] || {}).date || '9').localeCompare(String((sessOf(y.r)[0] || {}).date || '9')));
      const seen = new Map();   // '(주)가나'와 '가나'는 한 곳으로
      g.items.map(it => g.kind === '강사' ? it.recv : toOf(it.r)).filter(Boolean).forEach(t => { const k = orgKey(t); if (!seen.has(k) || seen.get(k).length < t.length) seen.set(k, t); });
      g.recipients = [...seen.values()];
      if (g.kind !== '협조') g.recv = g.recipients.length > 1 ? '수신자 참조' : (g.recipients[0] || '');
    });
    return out.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.recv.localeCompare(b.recv));
  }
  const cardFormName = k => k === '보조' ? '보조강사카드' : '강사카드 등 작성 안내 양식';
  function titleOf(g, o) {
    const ml = o.month ? '(' + o.month + ')' : '';
    if (g.kind === '협조') return o.train + ' 강의 협조 요청' + ml;
    return o.train + ' ' + KIND_LABEL[g.kind] + ' 초빙 협조 요청' + ml;   // (12.30 사용자) 소속 기관에 보내는 공문은 '초빙 의뢰'가 아니라 '초빙 협조 요청'
  }
  // 붙임 목록(켜고 끈 것만, 번호는 차례로)
  function attachList(g, o) {
    const a = ['강사 초빙 안내문 1부'];
    if (o.attCard) a.push(cardFormName(g.kind) + ' 1부');
    if (o.attPre) a.push('강사 사전교육자료(안내용) 1부');
    return a;
  }
  // 공문 본문(업무관리시스템 기안 본문에 붙여 넣을 글) → { text, html }
  function body(g, o) {
    const L = [], att = attachList(g, o), ml = o.month ? '(' + o.month + ')' : '', due = fmtDate(o.due);
    let n = 0; const num = () => (++n) + '. ';
    if (g.kind === '협조') {
      L.push(num() + '귀 기관의 무궁한 발전을 기원합니다.');
      L.push(num() + '본 원에서' + (o.goal ? ' “' + o.goal + '”을 위해' : '') + '「' + o.train + '」을 운영하고 있습니다.');
      L.push(num() + '귀 기관의 전문성과 현장 경험이 풍부한 전문가를 강사로 모시고자 하오니, 적극적인 협조 부탁드립니다.');
    } else {
      if (o.rel) L.push(num() + '관련: ' + o.rel);
      L.push(num() + o.train + ml + '의 원활한 연수 운영을 위해 다음과 같이 강사를 초빙하고자 하오니 대상자가 참석할 수 있도록 협조하여 주시기 바랍니다.');
      const an = g.kind === '보조' ? '[붙임 1] 보조강사 초빙 안내문 참고' : '[붙임 1] 강사 초빙 안내문 참고';
      L.push('  가. 강의 일시 및 장소: ' + an);
      L.push('  나. 초빙 대상: ' + an);
      let k = 0; const sub = () => '    ' + (++k) + ') ';
      L.push(sub() + '강사카드 및 강사 유의사항 확인서 제출기한: ' + due);
      if (g.kind !== '보조') L.push(sub() + '강의 원고 제출기한: ' + due);
      if (o.how) L.push(sub() + '제출 방법: ' + o.how);
      L.push(sub() + '제출 형식: ' + (g.kind === '보조' ? '보조강사카드' : '제출자료명') + '_강의일자_강사명');
    }
    const table = g.kind === '협조' ? g.items.map(it => {
      const r = it.r, ss = sessOf(r), pl = placeLines(r.place, o.place);
      return [r.courseName || '', ss.map(sessLine).join('\n'), pl.filter(Boolean).join('\n'), [r.lecOrg, r.lecName].filter(Boolean).join('\n'), '강사료는 본 기관 규정에 따라 지급 예정'];
    }) : null;
    const attTxt = '붙임  ' + att.map((a, i) => (i + 1) + '. ' + a + (i === att.length - 1 ? '.  끝.' : '.')).join('\n      ');
    let text = L.join('\n');
    if (table) text += '\n\n' + ['강의명', '강의일시', '강의장소', '소속 및 강사명', '비고'].join('\t') + '\n' + table.map(r => r.map(c => c.replace(/\n/g, ' ')).join('\t')).join('\n');
    text += '\n\n' + attTxt;
    const he = s => xesc(s).replace(/\n/g, '<br>');
    let html = L.map(l => '<p style="margin:0">' + he(l).replace(/^( +)/, m => '&nbsp;'.repeat(m.length)) + '</p>').join('');
    if (table) html += '<p></p><table border="1" style="border-collapse:collapse;text-align:center"><tr>' + ['강의명', '강의일시', '강의장소', '소속 및 강사명', '비고'].map(h => '<th style="padding:4px 8px">' + h + '</th>').join('') + '</tr>' +
      table.map(r => '<tr>' + r.map(c => '<td style="padding:4px 8px">' + he(c) + '</td>').join('') + '</tr>').join('') + '</table>';
    html += '<p></p><p style="margin:0">' + he(attTxt).replace(/ {2,}/g, m => '&nbsp;'.repeat(m.length)) + '</p>';
    return { text, html, lines: L, table: table ? [['강의명', '강의일시', '강의장소', '소속 및 강사명', '비고'], ...table] : null, att: attTxt };
  }

  // ── hwpx 채우기 ──
  // {{KEY}} 하나가 든 <hp:t> 를 값으로. 여러 줄 값이면 그 문단을 줄 수만큼 복사한다.
  function fillSection(xml, vals) {
    xml = xml.replace(/<hp:linesegarray>[\s\S]*?<\/hp:linesegarray>/g, '');   // 한글이 줄 배치를 다시 계산하게
    Object.keys(vals).forEach(k => {
      const v = vals[k], mark = '{{' + k + '}}';
      if (v === null) {   // 적을 것이 없는 줄은 문단째 뺌
        xml = xml.replace(new RegExp('<hp:p [^>]*>(?:(?!<hp:p |</hp:p>).)*?\\{\\{' + k + '\\}\\}(?:(?!<hp:p ).)*?</hp:p>', 's'), '');
        return;
      }
      if (Array.isArray(v)) {
        const re = new RegExp('<hp:p [^>]*>(?:(?!<hp:p ).)*?\\{\\{' + k + '\\}\\}(?:(?!<hp:p ).)*?</hp:p>', 's');
        const m = re.exec(xml); if (!m) return;
        const lines = v.length ? v : [''];
        xml = xml.slice(0, m.index) + lines.map(l => m[0].split(mark).join(xesc(l))).join('') + xml.slice(m.index + m[0].length);
      } else xml = xml.split(mark).join(xesc(v));
    });
    return xml;
  }
  // 열지 않고 보는 글(탐색기 미리 보기 창)도 파일 내용 그대로 적는다. 서식을 만들 때의 글이 남아 다른 문서처럼 보이던 것을 막는다(12.30)
  const prvText = x => x.replace(/<hp:tc /g, '\x01$&').replace(/(<\/hp:p>)?\s*<\/hp:subList>/g, '').replace(/<\/hp:tc>/g, '\x02').replace(/<\/hp:(p|tr)>/g, '\r\n').replace(/<[^>]*>/g, '')
    .replace(/\x01/g, '<').replace(/\x02/g, '>').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/(\s*\r\n)+/g, '\r\n').trim().slice(0, 1000);
  // 틀에 글자로 박혀 있던 옛 값 → 채우는 칸. 값을 넘긴 칸만 바꿈
  function slots(xml, v) {
    if (v.KOR !== undefined) xml = xml.replace('A4용지 2.5매', 'A4용지 {{KOR}}매');
    if (v.CDATE !== undefined) xml = xml.replace(/2026\. 4\. 20\.\(월\)(<\/hp:t>(?:(?!<\/hp:p>)[\s\S])*<\/hp:p>)[\s\S]*?\(6시간\*2일\)(?:(?!<\/hp:p>)[\s\S])*<\/hp:p>/, '{{CDATE}}$1');   // 강사카드 '강의 일시' 예시 네 줄 → 한 줄
    if (v.SYEAR !== undefined) xml = xml.replace(/<hp:t>2026(\.\s+\.\s+\.\s[^<]*성\s*명:)/g, '<hp:t>{{SYEAR}}$1');   // 서명 날짜
    return xml;
  }
  // 강사카드의 강의 일시: 강사가 한 명이면 실제 날짜·시간, 여럿이면 빈칸. 서명 연도는 제출 기한의 해
  const hoursOf = s => { const m = t => { const [h, n] = String(t || '').split(':'); return +h * 60 + (+n || 0); }, a = m(s.start), b = m(s.end); return Math.round(((b - a) - (a < 720 && b > 780 ? 60 : 0)) / 6) / 10; };   // 점심(12~13시)은 뺌
  function cardVals(g, o) {
    const who = new Set(g.items.map(it => (it.r.lecName || '') + '|' + (it.r.lecOrg || ''))), v = { TRAIN: o.train, SYEAR: String(o.due || '').slice(0, 4) || yearOf(g.items[0].r) };
    if (g.kind === '보조') return v;
    v.CDATE = [''];
    if (who.size === 1) {
      const ss = g.items.flatMap(it => sessOf(it.r)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)), by = {}; ss.forEach(x => (by[x.date] = by[x.date] || []).push(x));
      const days = Object.keys(by), tm = d => by[d].map(x => x.start + ' ~ ' + x.end), h = d => by[d].reduce((n, x) => n + hoursOf(x), 0), same = days.every(d => tm(d).join() === tm(days[0]).join());
      const L = same ? [...days.map(fmtDate), ...tm(days[0]), '(' + h(days[0]) + '시간' + (days.length > 1 ? '*' + days.length + '일' : '') + ')'] : [...days.flatMap(d => [fmtDate(d), ...tm(d)]), '(모두 ' + days.reduce((n, d) => n + h(d), 0) + '시간)'];
      v.CDATE = L.length <= 6 ? L : [fmtDate(days[0]) + '부터', days.length + '일간', '(모두 ' + days.reduce((n, d) => n + h(d), 0) + '시간)', '[붙임 1] 참고'];
    }
    return v;
  }
  async function fillZip(JSZip, tpl, vals) {
    const z = await JSZip.loadAsync(tpl), out = new JSZip(); let prv = '';
    for (const name of Object.keys(z.files)) {
      const f = z.files[name]; if (f.dir) continue;
      if (/^Contents\/section\d+\.xml$/.test(name)) { const x = fillSection(slots(await f.async('string'), vals), vals); out.file(name, x); if (/section0/.test(name)) prv = prvText(x); }
      else out.file(name, await f.async('uint8array'), name === 'mimetype' ? { compression: 'STORE' } : {});
    }
    if (prv) out.file('Preview/PrvText.txt', prv);
    // mimetype 은 맨 앞·압축 없이(한글 규칙)
    const order = new JSZip(); order.file('mimetype', await out.file('mimetype').async('uint8array'), { compression: 'STORE' });
    for (const name of Object.keys(out.files)) if (name !== 'mimetype' && !out.files[name].dir) order.file(name, await out.files[name].async('uint8array'));
    return order.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: 'application/hwp+zip' });
  }
  function inviteVals(r, o) {
    const pl = placeLines(r.place, o.place), ppl = peopleOf(r);
    return {
      TITLE: o.train + ' 강사 초빙 안내문', TRAIN: o.train, TARGET: o.target + (ppl ? ' ' + ppl + '명' : ''),
      ORG: r.lecOrg || '', POS: (r.fee && r.fee.pos) || r.lecPos || '', NAME: r.lecName || '',
      DATE: sessOf(r).map(sessLine), COURSE: r.courseName || '', PLACE1: pl[0], PLACE2: pl[1], SYL: sylLines(r.syllabus),
      METHOD: methodOf(r.method), DUE: fmtDate(o.due) + ' 17:00', SUB1: o.sub1 || o.sub2 || '', SUB2: o.sub1 && o.sub2 ? o.sub2 : null,
      C1N: o.c1n || '', C1P: o.c1p || '', C2N: o.c2n || '', C2P: o.c2p || '', NOTE: o.note || null, CONTENT: o.content || '강사카드 및 동의서, 원고', YEAR: yearOf(r), KOR: +yearOf(r) >= 2027 ? '3.5' : '2.5'   // 국문 원고 시간당 매수(예산편성 기본지침: 2026년 2.5매, 2027년 3.5매)
    };
  }
  function assistVals(r, o) {
    const pl = placeLines(r.place, o.place), ppl = peopleOf(r);
    const who = [r.lecOrg, r.lecName].filter(Boolean).join(' ') + '[' + sessOf(r).map(sessLine).join(', ') + ']';
    return {
      TITLE: o.train + ' 보조 강사 초빙 안내문', COURSE: r.courseName || '', TARGET: o.targetA || o.target + (ppl ? ' ' + ppl + '명' : ''), WHO: who,
      PLACE1: pl[0], PLACE2: pl[1], DUE: fmtDate(o.due) + ' 17:00', SUB1: o.sub1 || o.sub2 || '', SUB2: o.sub1 && o.sub2 ? o.sub2 : null,
      C1N: o.c1n || '', C1P: o.c1p || '', C2N: o.c2n || '', C2P: o.c2p || '', NOTE: o.note || null, CONTENT: '강사카드'
    };
  }
  const clean = s => String(s || '').replace(/[\\/:*?"<>|\n\r\t]/g, '_').trim();

  // 붙임 1: 강사 전체를 표 하나에 모은 안내문 한 장(12.30 사용자: "다 합쳐서 표 하나로, 붙임 1을 한 장으로"). 안내문 틀의 제목 표는 두고 아래 표를 통째로 바꿔 끼움.
  // 글자는 한 장에 들어가는 가장 큰 크기를 골라 씀(10.5 → 7pt, 그래도 넘치면 교수요목을 한 줄로 이어 적음)
  const SIZES = [1000, 950, 900, 850, 800, 750, 700], ROOM = 70000, LH = 1.15;   // A4 세로 본문 높이(여백을 조금 줄임)에서 제목을 뺀 것(hwpunit), 줄 높이
  const widthOf = (t, fs) => { let w = 0; for (const c of t) w += c.charCodeAt(0) > 0x2E80 ? fs : fs * 0.55; return w; };
  const rowsOf = (t, w, fs) => String(t).split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(widthOf(l, fs) / (w - 700))), 0);
  function whenText(r, o) {
    const ss = sessOf(r).filter(s => !o.rg || (s.date >= o.rg[0] && s.date <= o.rg[1])), list = ss.length ? ss : sessOf(r);
    const day = d => fmtDate(d).replace(/^\d+\. /, ''), tm = s => s.start && s.end ? s.start + '~' + s.end : s.start || '';
    if (!list.length) return '일정 미정';
    if (list.every(s => tm(s) === tm(list[0]))) return [...list.map(s => day(s.date)), tm(list[0])].filter(Boolean).join('\n');
    return list.map(s => day(s.date) + '\n' + tm(s)).join('\n');
  }
  function placeText(r, o) {
    const p = placeLines(r.place, o.place)[0].replace(/^.*율곡연수원 본원\s*/, '') || '율곡연수원 본원', m = String(r.method || '');
    return m && m !== '대면' && !p.includes(m) ? p + '\n(' + m + ')' : p;
  }
  function joinSection(xml, g, o, inline) {
    const aid = g.kind === '보조', first = g.items[0].r, v = aid ? assistVals(first, o) : inviteVals(first, o);
    const ppl = Math.max(0, ...g.items.map(it => peopleOf(it.r) || 0));
    const target = (aid && o.targetA) || o.target + (ppl ? ' ' + ppl + '명' : '');
    const cols = aid ? [['순', 2300], ['일시', 7400], ['강좌명', 17500], ['강사', 14990], ['장소', 6000]] : [['순', 2300], ['일시', 6900], ['강좌명', 9400], ['교수요목', 16590], ['소속·성명', 8300], ['장소', 4700]];
    const rows = g.items.map(it => {
      const r = it.r, who = [r.lecOrg, [(r.fee && r.fee.pos) || r.lecPos, r.lecName].filter(Boolean).join(' ')].filter(Boolean).join('\n');
      const c = [whenText(r, o), r.courseName || ''];
      if (!aid) c.push(sylLines(r.syllabus).join(inline ? ' ' : '\n'));
      c.push(who, placeText(r, o));
      return { at: (sessOf(r)[0] || {}).date || '9', c };
    }).sort((x, y) => (x.at + x.c[0]).localeCompare(y.at + y.c[0]));
    const n = cols.length, lw = cols[0][1] + cols[1][1], vw = cols.reduce((s, c) => s + c[1], 0) - lw;
    const info = [['연수명', o.train], ['수강 대상', target]];
    const sub = [v.SUB1, v.SUB2, v.C1N || v.C1P ? '과정담당: ' + v.C1N + '  ' + v.C1P : '', v.C2N || v.C2P ? '서류담당: ' + v.C2N + '  ' + v.C2P : '', v.NOTE].filter(Boolean).join('\n');
    const tail = [['제출 기한', v.DUE], ['제출', sub], ['제출 내용', v.CONTENT]];
    if (!aid) tail.push(['원고 방법', '국문 시간당 A4용지 ' + v.KOR + '매(이내), PPT 시간당 슬라이드 9매(이내)']);
    const note = aid ? '' : '강사료 및 원고료는 ' + v.YEAR + ' 경기도교육비특별회계예산편성기본지침 및 우리 연수원 산정기준에 의해 지급함.';
    // 높이 어림: 가장 큰 글자부터 넣어 보고 한 장에 드는 것을 고름
    const hOf = (cells, fs) => Math.max(...cells.map(([t, w]) => rowsOf(t, w, fs))) * fs * LH + 260;
    const total = fs => [...info, ...tail].reduce((s, [a, b]) => s + hOf([[a, lw], [b, vw]], fs), 0) + hOf(cols.map(c => [c[0], c[1]]), fs)
      + rows.reduce((s, r) => s + hOf([['0', cols[0][1]], ...r.c.map((t, i) => [t, cols[i + 1][1]])], fs), 0) + (note ? hOf([[note, lw + vw]], fs) : 0);
    const fit = SIZES.find(fs => total(fs) <= ROOM), size = fit || SIZES[SIZES.length - 1];
    const para = (t, pp, cp) => String(t).split('\n').map(l => '<hp:p id="2147483648" paraPrIDRef="' + pp + '" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="' + cp + '"><hp:t>' + xesc(l) + '</hp:t></hp:run></hp:p>').join('');
    let at = 0;
    const cell = (t, col, span, w, bf, pp, cp, head) => '<hp:tc name="" header="' + (head ? 1 : 0) + '" hasMargin="1" protect="0" editable="0" dirty="0" borderFillIDRef="' + bf + '"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="CENTER" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">'
      + para(t, pp, cp) + '</hp:subList><hp:cellAddr colAddr="' + col + '" rowAddr="' + at + '"/><hp:cellSpan colSpan="' + span + '" rowSpan="1"/><hp:cellSz width="' + w + '" height="' + Math.round(size * LH + 260) + '"/><hp:cellMargin left="283" right="283" top="70" bottom="70"/></hp:tc>';
    const tr = cells => { const x = '<hp:tr>' + cells() + '</hp:tr>'; at++; return x; };
    const R = '{R}', B = '{B}', L = '{L}', C = '{C}';   // 본문·굵은 글자 모양(머리글에 새로 만든 번호로 바꿈)
    let t = '';
    info.forEach(([a, b]) => { t += tr(() => cell(a, 0, 2, lw, 31, C, R) + cell(b, 2, n - 2, vw, 32, L, a === '연수명' ? B : R)); });
    t += tr(() => cols.map((c, i) => cell(c[0], i, 1, c[1], 31, C, B, 1)).join(''));
    rows.forEach((r, k) => { t += tr(() => [String(k + 1), ...r.c].map((x, i) => cell(x, i, 1, cols[i][1], 33, (aid ? i === 2 : i === 2 || i === 3) ? L : C, R)).join('')); });
    tail.forEach(([a, b]) => { t += tr(() => cell(a, 0, 2, lw, 31, C, R) + cell(b, 2, n - 2, vw, 32, L, a === '제출 기한' ? B : R)); });
    if (note) t += tr(() => cell(note, 0, n, lw + vw, 36, L, R));
    xml = xml.replace(/<hp:linesegarray>[\s\S]*?<\/hp:linesegarray>/g, '');
    const a = xml.lastIndexOf('<hp:tbl ', xml.indexOf('{{TRAIN}}')), b = xml.indexOf('</hp:tbl>', a) + 9;
    const open = /<hp:tbl [^>]*>/.exec(xml.slice(a))[0].replace(/rowCnt="\d+"/, 'rowCnt="' + at + '"').replace(/colCnt="\d+"/, 'colCnt="' + n + '"');
    const rest = /<hp:sz [^>]*\/><hp:pos [^>]*\/><hp:outMargin [^>]*\/><hp:inMargin [^>]*\/>/.exec(xml.slice(a))[0].replace(/width="\d+"/, 'width="' + (lw + vw) + '"').replace(/height="\d+"/, 'height="' + Math.round(total(size)) + '"');
    let out = xml.slice(0, a) + open + (fit ? rest : rest.replace('treatAsChar="1"', 'treatAsChar="0"')) + t + '</hp:tbl>' + xml.slice(b);   // 한 장을 넘으면 표가 쪽을 넘겨 이어지게
    out = out.replace(/<hp:margin header="0" footer="\d+" gutter="0" left="\d+" right="\d+" top="\d+" bottom="\d+"\/>/, '<hp:margin header="0" footer="1417" gutter="0" left="4252" right="4252" top="4252" bottom="2834"/>');
    return { xml: out, size, fit: !!fit };
  }
  // 고른 크기의 글자 모양(보통·굵게)과 줄 간격을 좁힌 문단 모양(왼쪽·가운데)을 머리글에 더함
  function addStyles(head, size) {
    const clone = (tag, box, from, edit) => {
      const next = Math.max(...[...head.matchAll(new RegExp('<hh:' + tag + ' id="(\\d+)"', 'g'))].map(m => +m[1])) + 1;
      const src = new RegExp('<hh:' + tag + ' id="' + from + '"[\\s\\S]*?</hh:' + tag + '>').exec(head)[0];
      head = head.replace('</hh:' + box + '>', edit(src.replace('id="' + from + '"', 'id="' + next + '"')) + '</hh:' + box + '>').replace(new RegExp('(<hh:' + box + ' itemCnt=")(\\d+)"'), (m, a, c) => a + (+c + 1) + '"');
      return next;
    };
    const font = x => x.replace(/height="\d+"/, 'height="' + size + '"'), tight = x => x.replace(/(<hh:lineSpacing type="PERCENT" value=")\d+"/g, '$1115"');
    const R = clone('charPr', 'charProperties', 34, font), B = clone('charPr', 'charProperties', 35, font), L = clone('paraPr', 'paraProperties', 27, tight), C = clone('paraPr', 'paraProperties', 31, tight);
    return { R, B, L, C, head };
  }
  async function noticeHwpx(JSZip, tpl, g, o) {
    const z = await JSZip.loadAsync(tpl), out = new JSZip(), sec = await z.file('Contents/section0.xml').async('string');
    let j = joinSection(sec, g, o, false); if (!j.fit) j = joinSection(sec, g, o, true);
    const f = addStyles(await z.file('Contents/header.xml').async('string'), j.size);
    const x = fillSection(j.xml.replace(/(charPrIDRef|paraPrIDRef)="\{([RBLC])\}"/g, (m, a, k) => a + '="' + f[k] + '"'),
      { TITLE: o.train + (g.kind === '보조' ? ' 보조 강사' : ' 강사') + ' 초빙 안내문' + (o.month ? '(' + o.month + ')' : '') });
    out.file('mimetype', await z.file('mimetype').async('uint8array'), { compression: 'STORE' });
    for (const name of Object.keys(z.files)) {
      const file = z.files[name]; if (file.dir || name === 'mimetype') continue;
      if (name === 'Contents/section0.xml') out.file(name, x);
      else if (name === 'Contents/header.xml') out.file(name, f.head);
      else if (name === 'Preview/PrvText.txt') out.file(name, prvText(x));
      else if (name !== 'Preview/PrvImage.png') out.file(name, await file.async('uint8array'));
    }
    return out.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: 'application/hwp+zip' });
  }

  // ── 기안문(odt) 채우기(12.30) ── 업무관리시스템이 내보낸 기안문 odt를 틀로 쓴다. 칸은 책갈피 이름(¡수신¡·¡결재제목¡·¡수신처¡·¡본문¡)으로 찾아 글만 바꾸고,
  // 머리표어·로고·발신명의·결재란은 틀 그대로 둔다. 본문 줄의 글꼴·들여쓰기는 틀에 있는 같은 종류의 줄(1. / 가. / 1) / 붙임)을 따른다
  const odtT = t => xesc(t).replace(/^ +| {2,}/g, m => '<text:s text:c="' + m.length + '"/>');   // odt는 이어진 빈칸을 하나로 줄이므로 개수를 적음
  const odtP = (xml, i) => { const a = xml.lastIndexOf('<text:p ', i); return [a, xml.indexOf('</text:p>', i) + 9]; };
  function odtField(xml, name, t) {
    const i = xml.search(new RegExp('<text:bookmark [^>]*¡' + name + '¡')); if (i < 0) return xml;
    const [a, b] = odtP(xml, i), p = xml.slice(a, b), st = /<text:span text:style-name="([^"]+)"/.exec(p), marks = p.match(/<text:bookmark [^>]*\/>/g).join('');
    return xml.slice(0, a) + /^<text:p [^>]*>/.exec(p)[0] + (st ? '<text:span text:style-name="' + st[1] + '">' + odtT(t) + '</text:span>' : odtT(t)) + marks + '</text:p>' + xml.slice(b);
  }
  // 줄 종류: 1. / 가. / 1) / 붙임 / 붙임의 다음 줄 / ※·- / 빈 줄
  const odtRole = (t, inAtt) => !t.trim() ? 'blank' : /^붙임/.test(t) ? 'att' : inAtt && /^\s*\d+\. /.test(t) ? 'att2' : /^\s*\d+\. ?/.test(t) ? 'num' : /^\s*[가-하]\. ?/.test(t) ? 'ga' : /^\s*\d+\) ?/.test(t) ? 'n1' : 'etc';
  function odtBody(xml, lines, table) {
    const s = xml.search(/<text:bookmark-start [^>]*¡본문¡/); if (s < 0) return xml;
    let e = -1, m; const re = /<text:bookmark-end [^>]*¡본문¡[^>]*\/>/g; while ((m = re.exec(xml))) e = m.index;
    const a = xml.lastIndexOf('<text:p ', s), b = e < 0 ? odtP(xml, s)[1] : odtP(xml, e)[1], old = xml.slice(a, b);
    const S0 = (old.match(/<text:bookmark-start [^>]*¡본문¡[^>]*\/>/g) || []).join(''), E0 = (old.match(/<text:bookmark-end [^>]*¡본문¡[^>]*\/>/g) || []).join('');
    // 틀의 본문 문단을 줄 종류마다 모아 문단 모양·글자 모양을 익힘(표 안의 문단은 뺌). 한 종류에 여러 모양이면 내어쓰기가 있는 것, 그다음 많이 쓴 것
    let plain = old; for (const [t, v] of [['draw:frame', '\x00'], ['table:table', '']]) { const r = new RegExp('<' + t + '[ >](?:(?!<' + t + '[ >])[\\s\\S])*?</' + t + '>'); while (r.test(plain)) plain = plain.replace(r, v); }   // 안쪽 것부터
    const hang = n => { const m = new RegExp('style:name="' + n + '"[\\s\\S]*?fo:text-indent="(-?[\\d.]+)').exec(xml); return !!m && +m[1] < 0; }, len = t => t.replace(/<[^>]*>/g, '').length;
    const look = {}; let att = false, first = null, m2; const pre = /<text:p text:style-name="([^"]+)"[^>]*>([\s\S]*?)<\/text:p>/g;
    while ((m2 = pre.exec(plain))) {
      const t = m2[2].replace(/<text:s(?: text:c="(\d+)")?\/>/g, (x, n) => ' '.repeat(+n || 1)).replace(/<[^>]*>/g, ''); if (t.includes('\x00')) continue;
      const k = odtRole(t, att), sp = [...m2[2].matchAll(/<text:span text:style-name="([^"]+)">([\s\S]*?)<\/text:span>/g)].sort((x, y) => len(y[2]) - len(x[2]))[0], l = look[k] = look[k] || [];
      if (k === 'att') att = true; const one = l.find(x => x.p === m2[1]);
      if (one) one.n++; else l.push({ p: m2[1], s: sp ? sp[1] : '', n: 1, h: hang(m2[1]) }); if (!first && k !== 'blank') first = l[l.length - 1];
    }
    const back = { att2: ['att', 'ga', 'num'], att: ['ga', 'num'], n1: ['ga', 'num'], ga: ['num'], etc: ['n1', 'ga', 'num'], blank: ['num'], num: ['ga'] };
    const of = k => { const l = [k, ...(back[k] || [])].map(x => look[x]).find(Boolean); return l ? l.slice().sort((x, y) => y.h - x.h || y.n - x.n)[0] : first || { p: 'Standard', s: '' }; };
    att = false; let base = null;
    const out = lines.map((t, i) => {
      const k = odtRole(t, att); if (k === 'att') att = true; const st = of(k); if (k === 'num') base = st;
      const x = (i ? '' : S0) + odtT(t) + (i === lines.length - 1 ? E0 : '');
      return '<text:p text:style-name="' + st.p + '">' + (st.s ? '<text:span text:style-name="' + st.s + '">' + x + '</text:span>' : x) + '</text:p>' + (table && table.after === i ? odtTable(table.rows) : '');
    });
    xml = xml.slice(0, a) + out.join('') + xml.slice(b);
    return table ? xml.replace('</office:automatic-styles>', () => odtTblStyle(xml, base && base.s) + '</office:automatic-styles>') : xml;
  }
  // 협조 요청 본문의 표(강의명·일시·장소·강사·비고). 14기 협조 공문처럼 위아래 굵은 줄, 연한 파랑 머리, 비고는 작은 글자. 글꼴은 틀의 본문 글자를 따름
  const ODT_W = [2.9, 4.3, 3.8, 3.8, 2.6];
  function odtTblStyle(xml, base) {
    const thin = '0.012cm solid #000000', bold = '0.05cm solid #000000', src = base && (new RegExp('<style:style style:name="' + base + '"[\\s\\S]*?</style:style>').exec(xml) || [])[0];
    const txt = (n, pt, b) => src ? src.replace('style:name="' + base + '"', 'style:name="' + n + '"').replace(/(font-size(?:-asian|-complex)?=")[^"]*"/g, '$1' + pt + 'pt"').replace(/ (?:fo:font-weight|style:font-weight-asian|style:font-weight-complex)="[^"]*"/g, '').replace('<style:text-properties', '<style:text-properties' + (b ? ' fo:font-weight="bold" style:font-weight-asian="bold" style:font-weight-complex="bold"' : '')) : '<style:style style:name="' + n + '" style:family="text"><style:text-properties fo:font-size="' + pt + 'pt" style:font-size-asian="' + pt + 'pt"/></style:style>';
    return '<style:style style:name="IvT" style:family="table"><style:table-properties style:width="17.4cm" table:align="left" table:border-model="collapsing"/></style:style>' + ODT_W.map((w, i) => '<style:style style:name="IvT.C' + i + '" style:family="table-column"><style:table-column-properties style:column-width="' + w + 'cm"/></style:style>').join('') +
      ['H', 'D', 'E'].map(k => ODT_W.map((w, i) => '<style:style style:name="IvT.' + k + i + '" style:family="table-cell"><style:table-cell-properties style:vertical-align="middle"' + (k === 'H' ? ' fo:background-color="#dfe6f7"' : '') + ' fo:border-top="' + (k === 'H' ? bold : 'none') + '" fo:border-bottom="' + (k === 'D' ? thin : bold) + '" fo:border-left="none" fo:border-right="' + (i < 4 ? thin : 'none') + '" fo:padding="0.1cm"/></style:style>').join('')).join('') +
      '<style:style style:name="IvC" style:parent-style-name="Standard" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="0cm" fo:margin-bottom="0cm" fo:line-height="120%"/></style:style>' + txt('IvH', 11, 1) + txt('IvD', 11) + txt('IvS', 9);
  }
  const odtTable = rows => '<table:table table:name="IvT" table:style-name="IvT">' + ODT_W.map((w, i) => '<table:table-column table:style-name="IvT.C' + i + '"/>').join('') + rows.map((r, ri) => '<table:table-row>' + r.map((c, i) => '<table:table-cell table:style-name="IvT.' + (!ri ? 'H' : ri === rows.length - 1 ? 'E' : 'D') + i + '" office:value-type="string">' + String(c).split('\n').map(l => '<text:p text:style-name="IvC"><text:span text:style-name="' + (!ri ? 'IvH' : i === 4 ? 'IvS' : 'IvD') + '">' + odtT(l) + '</text:span></text:p>').join('') + '</table:table-cell>').join('') + '</table:table-row>').join('') + '</table:table>';
  function gianXml(xml, g, o) {
    const b = body(g, o), many = g.recv === '수신자 참조';
    xml = odtField(xml, '수신', g.recv); xml = odtField(xml, '결재제목', titleOf(g, o));
    xml = odtField(xml, '수신처캡션', many ? '수신자' : ''); xml = odtField(xml, '수신처', many ? g.recipients.join(',') : '');
    const lines = b.lines.slice(), n = lines.length - 1; lines.push('', ...b.att.split('\n'));
    return odtBody(xml, lines, b.table && { after: n, rows: b.table });
  }
  async function gianOdt(JSZip, tpl, g, o) {
    const z = await JSZip.loadAsync(tpl), out = new JSZip();
    out.file('mimetype', await z.file('mimetype').async('uint8array'), { compression: 'STORE' });
    for (const name of Object.keys(z.files)) { const f = z.files[name]; if (f.dir || name === 'mimetype') continue; out.file(name, name === 'content.xml' ? gianXml(await f.async('string'), g, o) : await f.async('uint8array')); }
    return out.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: 'application/vnd.oasis.opendocument.text' });
  }

  // 공문 하나 → 압축 안 폴더 파일들 [{name, data}]
  async function groupFiles(JSZip, T, g, o) {
    const files = [], b = body(g, o), att = attachList(g, o);
    files.push({ name: '00_공문 본문(복사해 기안에 붙여 넣기).txt', data: '제목: ' + titleOf(g, o) + '\r\n수신: ' + g.recv + (g.recv === '수신자 참조' ? '\r\n수신자: ' + g.recipients.join(',') : '') + '\r\n\r\n' + b.text.replace(/\n/g, '\r\n') });
    if (T.gian) files.unshift({ name: '00_기안문.odt', data: await gianOdt(JSZip, T.gian, g, o) });
    files.push({ name: '붙임1_' + (g.kind === '보조' ? '보조강사' : '강사') + ' 초빙 안내문.hwpx', data: await noticeHwpx(JSZip, T.invite, g, o) });
    let n = 1;
    if (o.attCard) files.push({ name: '붙임' + (++n) + '_' + cardFormName(g.kind) + '.hwpx', data: await fillZip(JSZip, g.kind === '보조' ? T.cardA : T.cardI, cardVals(g, o)) });
    if (o.attPre && T.pre) files.push({ name: '붙임' + (++n) + '_강사 사전교육자료(안내용).pdf', data: T.pre });
    return { folder: clean(titleOf(g, o) + (g.kind === '협조' ? '_' + g.recv : '')).slice(0, 80), files, att };
  }

  root.InvDoc = { KINDS, KIND_LABEL, orgFull, orgKey, toOf, JOB, classify, isInner, recvOf, rcptOf, placeLines, sylLines, fmtDate, sessLine, sessOf, monthLabel, dueDefault, groups, titleOf, attachList, body, fillSection, fillZip, inviteVals, assistVals, cardVals, noticeHwpx, groupFiles, gianXml, gianOdt, cardFormName, prvText };
})(typeof window !== 'undefined' ? window : globalThis);

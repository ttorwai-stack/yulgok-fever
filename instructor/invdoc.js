/* 강사 초빙 공문 만들기(12.29) — 화면·시험 공용, DOM 안 씀.
   14기 실제 공문(행정연수부-3264·3265·3367·1713)과 붙임 안내문 서식을 그대로 따른다.
   틀: forms/invite_tpl_u.hwpx(붙임1 안내문), forms/assist_tpl_a.hwpx(보조강사, 둘 다 12.30 사용자가 고른 시안 A·맑은 고딕), forms/card_*.hwpx(붙임2 양식). */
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
  // 공문 제목 괄호(12.30 사용자 '1월 1~13일'). all = 그 달들의 초빙 강의 날짜 전부: 사이에 빠진 강의가 없으면 달의 첫 강의를 1일부터, 마지막 강의를 말일까지로 보고, 한 달 모두면 '1월'
  function periodLabel(rooms, rg, all) {
    let ds = [...new Set(rooms.flatMap(r => sessOf(r).map(s => s.date)))].sort();
    if (rg) { const w = ds.filter(x => x >= rg[0] && x <= rg[1]); if (w.length) ds = w; }
    if (!ds.length) return '';
    let a = ds[0], b = ds[ds.length - 1]; const end = d => ymd(new Date(+d.slice(0, 4), +d.slice(5, 7), 0));
    if (rg) { a = rg[0]; b = rg[1]; }
    else if (a !== b && all) {
      const A = [...new Set(all)].sort(), on = new Set(ds), ma = a.slice(0, 7), mb = b.slice(0, 7);
      if (A.every(d => d < a || d > b || on.has(d))) { if (!A.some(d => d < a && d.slice(0, 7) === ma)) a = ma + '-01'; if (!A.some(d => d > b && d.slice(0, 7) === mb)) b = end(b); }
    }
    const M = d => +d.slice(5, 7) + '월', N = d => +d.slice(8), one = a.slice(0, 7) === b.slice(0, 7);
    if (N(a) === 1 && b === end(b)) return one ? M(a) : a.slice(0, 4) === b.slice(0, 4) ? +a.slice(5, 7) + '~' + M(b) : M(a) + '~' + M(b);
    return a === b ? M(a) + ' ' + N(a) + '일' : one ? M(a) + ' ' + N(a) + '~' + N(b) + '일' : M(a) + ' ' + N(a) + '일~' + M(b) + ' ' + N(b) + '일';
  }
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
  // 강사카드 기한(12.30 사용자): 강의 전전주 목요일까지. 임박하면(오늘부터 3일이 안 남음) 오늘+3일로 하되 원고 기한(전주 목요일)을 넘기지 않고, 그것도 지났으면 강의 전 근무일까지
  const offDay = x => x.getDay() === 0 || x.getDay() === 6 || HOL.indexOf(ymd(x).slice(5)) >= 0;
  const plus = (x, n) => { const d = new Date(x); d.setDate(d.getDate() + n); return d; };
  const work = (x, n) => { let d = new Date(x); while (offDay(d)) d = plus(d, n); return d; };
  const weekThu = (s, w) => { const d = ymdD(s); return work(plus(d, 3 - (d.getDay() + 6) % 7 - 7 * w), -1); };   // w주 전 목요일(쉬는 날이면 그 앞 근무일)
  function dueOne(date, today) {
    const t = today ? ymdD(today) : new Date(); t.setHours(0, 0, 0, 0);
    const p = weekThu(date, 2); if (p >= plus(t, 3)) return ymd(p);
    const m = weekThu(date, 1), last = work(plus(ymdD(date), -1), -1), cap = m > t ? m : last;
    let d = work(plus(t, 3), 1); if (d > cap) d = cap;
    return ymd(d < t ? t : d);
  }
  const datesOf = rooms => [...new Set(rooms.flatMap(r => sessOf(r).map(s => s.date)))].sort();
  function dueDefault(rooms, today) {
    const t = today || ymd(new Date()), ds = datesOf(rooms), d = ds.filter(x => x >= t)[0];
    return d ? dueOne(d, today) : ds.length ? dueOne(ds[ds.length - 1], today) : ymd(work(plus(ymdD(t), 3), 1));
  }
  // 한 공문에 먼 강의도 있으면: 적은 날짜보다 전전주 목요일이 뒤인 강사는 원칙대로(강사카드는 한 번 내므로 강사마다 첫 강의로 봄)
  function dueLater(rooms, due) {
    const d = [...new Set(rooms.map(r => datesOf([r])[0]).filter(Boolean))].sort().filter(x => due && ymd(weekThu(x, 2)) > due)[0];
    return d ? '(' + (+d.slice(5, 7)) + '. ' + (+d.slice(8)) + '. 이후 강의는 강의일이 포함된 주의 전전 주 목요일까지)' : '';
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
    const pl = o.period === undefined ? o.month : o.period, ml = pl ? '(' + pl + ')' : '';
    if (g.kind === '협조') return o.train + ' 강의 협조 요청' + ml;
    return o.train + ' ' + KIND_LABEL[g.kind] + ' 초빙 협조 요청' + ml;   // (12.30 사용자) 소속 기관에 보내는 공문은 '초빙 의뢰'가 아니라 '초빙 협조 요청'
  }
  // 붙임 목록(켜고 끈 것만, 번호는 차례로)
  // 안내문을 나눌 때의 내부강사: 교육청 소속이거나 '내부지도강사' 강좌
  const inside = r => isInner(r.lecOrg) || /내부지도/.test(r.courseName || '');
  function attachList(g, o) {
    const a = ['강사 초빙 안내문 1부'];
    if (o.attCard) a.push(cardFormName(g.kind) + ' 1부');
    if (o.attPre) a.push('강사 사전교육자료(안내용) 1부');
    return a;
  }
  // 공문 본문(업무관리시스템 기안 본문에 붙여 넣을 글) → { text, html }
  const DUE2 = '강의일이 포함된 주의 전 주 목요일까지';   // 원고 기한(12.30 사용자)
  function body(g, o) {
    const L = [], att = attachList(g, o), ml = o.month ? '(' + o.month + ')' : '', due = fmtDate(o.due);
    let n = 0; const num = () => (++n) + '. ';
    if (g.kind === '협조') {
      L.push(num() + '귀 기관의 무궁한 발전을 기원합니다.');
      L.push(num() + '본 원에서' + (o.goal ? ' “' + o.goal + '”을 위해' : '') + '「' + o.train + '」을 운영하고 있습니다.');
      L.push(num() + '귀 기관의 전문성과 현장 경험이 풍부한 전문가를 강사로 모시고자 하오니, 적극적인 협조 부탁드립니다.');
    } else {
      // 관련 문서가 둘 이상(기본계획 + 그 달 세부운영계획, 일정 앱이 g.rel에 넣음)이면 가·나로 나눠 적음
      const rels = String(g.rel || o.rel || '').split('\n').filter(Boolean);
      if (rels.length === 1) L.push(num() + '관련: ' + rels[0]);
      else if (rels.length) { L.push(num() + '관련'); rels.forEach((x, i) => L.push('  ' + '가나다라마바사아자차카타파하'[i] + '. ' + x)); }
      L.push(num() + o.train + ml + '의 원활한 연수 운영을 위해 다음과 같이 강사를 초빙하고자 하오니 대상자가 참석할 수 있도록 협조하여 주시기 바랍니다.');
      const an = g.kind === '보조' ? '[붙임 1] 보조강사 초빙 안내문 참고' : '[붙임 1] 강사 초빙 안내문 참고';
      L.push('  가. 강의 일시 및 장소: ' + an);
      L.push('  나. 초빙 대상: ' + an);
      let k = 0; const sub = () => '    ' + (++k) + ') ';
      L.push(sub() + '강사카드 및 강사 유의사항 확인서 제출기한: ' + due + dueLater(g.items.map(it => it.r), o.due));
      if (g.kind !== '보조') L.push(sub() + '강의 원고 제출기한: ' + DUE2);
      L.push(sub() + '제출 방법 및 형식: [붙임 1] 참고');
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
    const cols = t => [...t].reduce((n, c) => n + (c.charCodeAt(0) > 0x2E80 ? 2 : 1), 0), hang = l => { const m = /^ *(?:\d+\. 관련: |\d+[.)] |[가-하]\. )/.exec(l), n = m ? cols(m[0]) / 2 : 0; return n ? 'margin:0 0 0 ' + n + 'em;text-indent:-' + n + 'em' : 'margin:0'; };   // 둘째 줄은 번호 뒤 글에 맞춰 내어쓰기
    let html = L.map(l => '<p style="' + hang(l) + '">' + he(l).replace(/^( +)/, m => '&nbsp;'.repeat(m.length)) + '</p>').join('');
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
      C1N: o.c1n || '', C1P: o.c1p || '', C2N: o.c2n || '', C2P: o.c2p || '', NOTE: o.note || null, CONTENT: o.content || '강사카드 및 동의서, 원고(해당있는 경우)', YEAR: yearOf(r), KOR: +yearOf(r) >= 2027 ? '3.5' : '2.5'   // 국문 원고 시간당 매수(예산편성 기본지침: 2026년 2.5매, 2027년 3.5매)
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

  // 붙임 1: 사용자가 직접 고친 안내문(12.30 15:05 저장본)을 그대로 틀로 씀(invite_tpl_u.hwpx). 강사가 몇 명이든 같은 서식이고,
  // '2. 강의 및 강사 현황' 표 하나에 강좌별로 적는다(구분·강좌명·교수요목·일시(시간)·장소·소속·이름). 글자 크기·칸 너비는 사용자본 그대로 두고, 길면 다음 쪽으로 이어진다.
  const widthOf = (t, fs) => { let w = 0; for (const c of t) w += fs * (c.charCodeAt(0) > 0x2E80 ? 0.96 : /[A-Z&~]/.test(c) ? 0.66 : /[ .,:()·-]/.test(c) ? 0.4 : 0.56); return w; };
  const rowsOf = (t, w, fs) => Math.max(1, Math.ceil(widthOf(String(t), fs) / (w - 450)));
  function whenText(r, o) {
    const ss = sessOf(r).filter(s => !o.rg || (s.date >= o.rg[0] && s.date <= o.rg[1])), list = ss.length ? ss : sessOf(r);
    const day = d => fmtDate(d).replace(/^\d+\. /, ''), tm = s => s.start && s.end ? s.start + '~' + s.end : s.start || '';
    if (!list.length) return ['일정 미정'];
    if (list.length > 1 && list.every(s => tm(s) === tm(list[0]))) return [...list.map(s => day(s.date)), tm(list[0])].filter(Boolean);
    return list.flatMap(s => [day(s.date), tm(s)].filter(Boolean));
  }
  function placeText(r, o) {
    const p = placeLines(r.place, o.place)[0].replace(/^.*율곡연수원 본원\s*/, '') || '율곡연수원 본원', m = String(r.method || '');
    return m && m !== '대면' && !p.includes(m) ? [p, '(' + m + ')'] : [p];
  }
  // 교수요목 가운데 날짜별 세부 줄(1. 14.(목) …)은 빼고 요약 줄만
  const sylShort = s => String(s || '').split(/\n/).map(x => x.trim().replace(/^[◦○ㅇ•\-∙·]\s*/, '')).filter(x => x && !/^\d+\.\s*\d+\./.test(x));
  const lectures = (items, o, aid) => {
    const m = new Map();
    items.forEach(it => {
      const r = it.r, side = aid ? '보조' : inside(r) ? '내부' : '외부', k = [side, r.courseName, whenText(r, o).join('/'), r.syllabus, placeText(r, o).join(' ')].join('|');
      if (!m.has(k)) m.set(k, { r, side, at: (sessOf(r)[0] || {}).date || '9', tm: (sessOf(r)[0] || {}).start || '', people: [] });
      m.get(k).people.push([r.lecOrg || '', r.lecName || '']);
    });
    return [...m.values()].sort((x, y) => y.side.localeCompare(x.side) || (x.at + x.tm).localeCompare(y.at + y.tm));   // 외부 먼저, 그 안에서 날짜 차례
  };
  // 현황 표. 칸 너비와 테두리·글자·문단 번호는 틀(invite_tpl_u)의 것. [너비, 가운데 줄 테두리, 맨 아래 줄 테두리]
  const COLS = [[3506, 15, 17], [10726, 16, 14], [8672, 16, 14], [7410, 16, 14], [6530, 16, 14], [7305, 16, 14], [4087, 8, 11]];
  function listRows(list, o) {
    const P = (t, pp) => '<hp:p id="2147483648" paraPrIDRef="' + (pp || 21) + '" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="9"><hp:t>' + xesc(t).replace(/^- /, '-<hp:nbSpace/>') + '</hp:t></hp:run></hp:p>';   // '-'만 앞줄에 남지 않게 붙임 빈칸
    const sum = a => a.reduce((x, y) => x + y, 0), hOf = (lines, col) => sum(lines.map(t => rowsOf(t, COLS[col][0] - 100, 1050))) * 1208 + 566;
    let at = 1, total = 1616, out = '';
    const cell = (lines, col, rs, h, end, pp) => '<hp:tc name="" header="0" hasMargin="0" protect="0" editable="0" dirty="0" borderFillIDRef="' + COLS[col][end ? 2 : 1] + '"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="CENTER" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">'
      + lines.map(t => P(t, pp)).join('') + '</hp:subList><hp:cellAddr colAddr="' + col + '" rowAddr="' + at + '"/><hp:cellSpan colSpan="1" rowSpan="' + rs + '"/><hp:cellSz width="' + COLS[col][0] + '" height="' + h + '"/><hp:cellMargin left="200" right="200" top="70" bottom="70"/></hp:tc>';
    list.forEach((L, li) => {
      const r = L.r, n = L.people.length, last = li === list.length - 1, syl = sylShort(r.syllabus).map(x => '- ' + x);
      const left = [[L.side], [r.courseName || ''], syl.length ? syl : [''], whenText(r, o), placeText(r, o)];
      const need = Math.max(...left.map(hOf));
      let each = L.people.map(p => Math.max(hOf([p[0]], 5), hOf([p[1]], 6)));
      if (sum(each) < need) { const add = Math.ceil((need - sum(each)) / n); each = each.map(v => v + add); }
      const h = sum(each); total += h;
      L.people.forEach((p, i) => {
        const end = last && i === n - 1;
        out += '<hp:tr>' + (i ? '' : left.map((c, k) => cell(c, k, n, h, last, k === 2 ? 25 : 0)).join('')) + cell([p[0]], 5, 1, each[i], end) + cell([p[1]], 6, 1, each[i], end) + '</hp:tr>'; at++;
      });
    });
    return { xml: out, rows: at, h: total };
  }
  // 강좌가 하나면(12.30 사용자) '참고' 대신 연수 개요 표에 강사·일시·강좌명·장소·교수요목을 모두 적고 현황 표는 뺀다
  function oneLecture(sec, g, o) {
    const r = g.items[0].r, ds = sessOf(r).filter(s => !o.rg || (s.date >= o.rg[0] && s.date <= o.rg[1])), syl = sylShort(r.syllabus);
    const who = g.items.map(it => [it.r.lecOrg, (it.r.fee && it.r.fee.pos) || it.r.lecPos, it.r.lecName].filter(Boolean).join(' '));
    const P = t => '<hp:p id="0" paraPrIDRef="16" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="9"><hp:t>' + xesc(t) + '</hp:t></hp:run></hp:p>';
    const V = [who, [...(ds.length ? ds : sessOf(r)).map(sessLine), r.courseName || ''], [placeText(r, o).join(' ')], syl.length > 1 ? syl.map(x => '- ' + x) : syl.length ? syl : ['']];
    const rows = sec.match(/<hp:tr>(?:(?!<\/hp:tr>)[\s\S])*<\/hp:tr>/g), at = rows.findIndex(x => x.includes('[2. 강의 및 강사 현황] 참고')), tc = rows[at].match(/<hp:tc (?:(?!<hp:tc )[\s\S])*<\/hp:tc>/g)[1];
    V.forEach((L, i) => {
      const c = tc.replace(/<hp:p [\s\S]*<\/hp:p>/, () => L.map(P).join('')).replace(/rowAddr="\d+"/, 'rowAddr="' + (at - 1 + i) + '"').replace(/rowSpan="4"/, 'rowSpan="1"').replace(/(<hp:cellSz [^>]*height=")\d+"/, '$1' + Math.max(1615, L.length * 1366 + 249) + '"');
      const x = rows[at + i]; sec = sec.replace(x, () => i ? x.replace('</hp:tr>', () => c + '</hp:tr>') : x.replace(tc, () => c));
    });
    // 둘째 제목과 현황 표를 빼고, 표 아래 설명(캡션)은 개요 표 아래 줄로
    const h = sec.lastIndexOf('<hp:p ', sec.indexOf('>2. 강의 및 강사 현황<')), e = sec.indexOf('</hp:p>', sec.lastIndexOf('</hp:tbl>')) + 7, cut = sec.slice(h, e), cap = (cut.match(/<hp:caption [\s\S]*?<hp:t>([^<]*)<\/hp:t>/) || [])[1] || '';
    return sec.slice(0, h) + '<hp:p id="0" paraPrIDRef="20" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="11"><hp:t>' + cap + '</hp:t></hp:run></hp:p>' + sec.slice(e);
  }
  async function noticeHwpx(JSZip, tpl, g, o) {
    const z = await JSZip.loadAsync(tpl), out = new JSZip();
    let sec = await z.file('Contents/section0.xml').async('string');
    const aid = g.kind === '보조', v = inviteVals(g.items[0].r, o), lec = lectures(g.items, o, aid), tb = listRows(lec, o), later = dueLater(g.items.map(it => it.r), o.due);
    const ppl = Math.max(0, ...g.items.map(it => peopleOf(it.r) || 0));
    // 현황 표의 줄 수·높이를 여는 꼬리표에 적고 줄을 끼워 넣음
    const mark = sec.indexOf('{{LIST}}'), at = sec.lastIndexOf('<hp:tbl ', mark);
    sec = sec.slice(0, at) + sec.slice(at, mark).replace(/rowCnt="\d+"/, 'rowCnt="' + tb.rows + '"').replace(/(<hp:sz [^>]*height=")\d+"/, '$1' + tb.h + '"') + tb.xml + sec.slice(mark + 8);
    if (lec.length === 1) sec = oneLecture(sec, g, o);
    if (aid) {   // 보조강사: 원고료 줄 셋(국문·PPT·지급 기준)은 뺌
      const rows = sec.match(/<hp:tr>(?:(?!<\/hp:tr>)[\s\S])*<\/hp:tr>/g);
      rows.filter(x => /원고료 지급 기준|>PPT<|>강사료 및 원고료는/.test(x)).forEach(x => sec = sec.replace(x, ''));
      sec = sec.replace('rowCnt="12"', 'rowCnt="9"');
    }
    // 담당: 이름 (031-950-0000)
    const tel = t => String(t || '').replace(/^(\d+)\)/, '$1-'), who = (a, n, t) => n || t ? a + ': ' + [n, t ? '(' + tel(t) + ')' : ''].filter(Boolean).join(' ') : null, two = v.C2N || v.C2P;
    const x = fillSection(sec, {
      TITLE: o.train + ' ' + (aid ? '보조강사' : '강사') + ' 초빙 안내문' + (o.month ? '(' + o.month + ')' : ''),
      TRAIN: o.train, TARGET: (aid && o.targetA) || o.target + (ppl ? ' ' + ppl + '명' : ''),
      DUE: fmtDate(o.due), DUE1B: later ? '※ ' + later.slice(1, -1) : null, DUE2: aid ? null : '원고 : ' + DUE2, SUB1: v.SUB1 || null, SUB2: v.SUB2, C1: who(two ? '과정담당' : '담당', v.C1N, v.C1P), C2: who('서류담당', v.C2N, v.C2P), NOTE: v.NOTE,
      CONTENT: aid ? v.CONTENT.replace(/,\s*원고.*$/, '') : v.CONTENT, KOR: v.KOR, YEAR: v.YEAR
    });
    out.file('mimetype', await z.file('mimetype').async('uint8array'), { compression: 'STORE' });
    for (const name of Object.keys(z.files)) {
      const file = z.files[name]; if (file.dir || name === 'mimetype') continue;
      if (name === 'Contents/section0.xml') out.file(name, x);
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

  root.InvDoc = { KINDS, KIND_LABEL, orgFull, orgKey, toOf, JOB, classify, isInner, recvOf, rcptOf, placeLines, sylLines, fmtDate, sessLine, sessOf, monthLabel, periodLabel, dueOne, dueLater, dueDefault, groups, titleOf, attachList, body, fillSection, fillZip, inviteVals, assistVals, cardVals, noticeHwpx, groupFiles, gianXml, gianOdt, cardFormName, prvText };
})(typeof window !== 'undefined' ? window : globalThis);

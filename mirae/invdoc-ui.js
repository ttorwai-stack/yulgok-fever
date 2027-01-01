/* (12.30) 강사 초빙 공문 만들기: 일정에서 강좌·강의(차시)·날짜·기간을 찍으면 공문 본문과 붙임(안내문·강사카드 양식·사전교육자료·일정표)이 나옵니다.
   (12.30 사용자) "기안 하는 거랑 시스템으로 초빙요청 보내는 건 별개야" → 이미 초빙 중이거나 끝난 강의도 모두 고를 수 있고, 여기서는 일정·포털을 바꾸지 않습니다. 파일을 만든 공문은 묶음으로 적어 두어, 결재 뒤 [초빙 현황]에서 [결재 완료] 한 번으로 '결재·공문'이 체크됩니다(invappr.js).
   글과 한글 파일은 초빙 포털과 같은 instructor/invdoc.js가 만듭니다. 이 파일은 고르기와 화면만 맡고, 일정 자료는 window.MIRAE, 강사 이름 모으기는 mpauto.js(crew)를 씁니다. */
(function(){
const A=window.MIRAE,P=window.MPA,I=window.InvDoc;if(!A||!P||!I)return;
const {esc,mins,linesOf}=A,{uniq,dw,dot}=P,$=(q,e)=>(e||D).querySelector(q),$$=(q,e)=>[...(e||D).querySelectorAll(q)];
const DT=d=>new Date(d+'T00:00:00'),ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,today=()=>ymd(new Date());
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'{}')||{};localStorage.setItem(k,JSON.stringify(v))}catch(e){}return {}};
let D=null,S=null;const ST={},MEM={doc:{},rooms:null,at:0,plan:null,T:null};

// ---------- 공문에 늘 같은 글(포털 [초빙 공문]과 같은 자리 invDocSet에 기억해 둘이 함께 씀) ----------
const DEF={target:'일반직공무원(6급)',place:'경기도교육청율곡연수원 본원\n(경기도 파주시 자운서원로 184)',sub1:'강사카드_강의일자_강사명 형식으로 제출, 상세 제출방법 별도 안내',sub2:'',c1n:'',c1p:'',c2n:'',c2p:'',
  note:'',content:'강사카드 및 동의서, 원고(해당있는 경우)',how:'별도 안내',rel:'',goal:'미래 경기교육을 함께 만들어가는 행정전문인 양성',attCard:1,attPre:1,one:0};
function setLoad(g){const me=A.ME||{},d=Object.assign({},DEF,ls('invDocSet')),m=(ls('miraeDocSet')||{})[g]||{};for(const k of ['sub1','sub2','note','how'])if(/초빙 포털|메일|전자우편/.test(d[k]||''))d[k]=DEF[k];if(!d.sub1&&!d.sub2)d.sub1=DEF.sub1;if(/^강사카드 및 (동의서, 원고|강사유의사항 확인서)$/.test(d.content))d.content=DEF.content;if(!d.c1n&&me.name)d.c1n=me.name;
  d.train=m.train||`제${g}기 6급 미래인재 성장과정`;d.ppl=m.ppl||'';return d}
function setSave(k){const s=S.set;if(k==='train'||k==='ppl'){const o=ls('miraeDocSet');o[S.g]={train:s.train,ppl:s.ppl};ls('miraeDocSet',o)}else{const o=ls('invDocSet');for(const x of Object.keys(DEF))o[x]=s[x];ls('invDocSet',o)}}
/* 공문 묶음의 한 줄: 강좌, 강좌명, 강사, 공문에 든 날, 이 강사가 이 강좌에서 더 강의하는 날(오늘 뒤) */
const line=it=>{const {c,ss}=it.o,n=it.r.lecName||'',d=uniq(ss.map(s=>s.date)).sort();return [c.id,c.t,n,d,uniq(c.ss.filter(s=>s.date>=today()&&!d.includes(s.date)&&s.cr.a.some(p=>p.name===n)).map(s=>s.date)).sort()]};
const made=()=>ls('miraeDocMade'),mKey=(s,n)=>S.g+'|'+s.k+'|'+n;

// ---------- 고를 수 있는 강의: 강좌마다 차례대로. non = 강사를 부르지 않는 강좌(맨 아래에 접어 두되 고를 수는 있음) ----------
function scan(){const g=S.g,out=[];
  for(const a of Object.values(A.crsSeq(g))){const x0=a[0].x,L=A.lecById(x0.id,g),sb=L?A.subsOf(L):[],c={id:x0.id||'t:'+x0.t,L,t:(L&&L.t)||x0.t||'',ss:[]};
    a.forEach((o,n)=>c.ss.push({k:A.sKey(o.date,o.x),date:o.date,x:o.x,n,sub:(L?sb[n]:o.x.sr)||'',cr:P.crew(o.x,g,o.date,S.X),c}));
    const tx=c.ss.flatMap(s=>s.cr.a.map(p=>p.name||p.t));c.non=!L||A.noInv(L)||(tx.length>0&&tx.every(t=>A.XS_IN.test(t))&&!c.ss.some(s=>s.cr.more));
    out.push(c)}
  const f=c=>c.ss[0].date+(c.ss[0].x.st||'');out.sort((a,b)=>f(a)<f(b)?-1:f(a)>f(b)?1:0);
  S.C=out;S.by=new Map();S.day={};for(const c of out)for(const s of c.ss){S.by.set(s.k,s);if(!c.non)(S.day[s.date]=S.day[s.date]||[]).push(s)}
  const lost=[...S.sel].filter(k=>!S.by.has(k));lost.forEach(k=>S.sel.delete(k));if(lost.length)S.lost=lost.map(k=>{const [d,st,,,t]=k.split('|');return `${dot(d)} ${st} ${t}`});
  S.sig=sig()}
const sig=()=>JSON.stringify(S.C.map(c=>[c.id,c.t,c.L&&c.L.y,c.ss.map(s=>[s.k,s.x.rm,s.x.m,s.sub,s.cr])]));
const who=s=>P.say(s.cr)||'',tm=s=>(s.x.st||'')+'~'+(s.x.en||'');
const stOf=ss=>{const m=new Map();for(const s of ss)for(const x of s.x.id?A.invLive(S.g,s.x.id,s.date,s.x):[])m.set(x.name,A.INV_LB[x.roomSt]||x.roomSt);const n={};for(const l of m.values())n[l]=(n[l]||0)+1;return Object.entries(n).map(([l,c])=>m.size>1?`${l} ${c}`:l).join(' · ')};

// ---------- 고른 강의 → 강좌 × 강사 한 줄 ----------
const nz=s=>String(s||'').replace(/\s+/g,''),posIn=(t,n)=>{const m=/^(.*?)\s+(\S+)$/.exec(String(t||''));return m&&m[1].endsWith(n)?m[2]:''};
function led(name,org){if(!S.led)return null;const c=[...S.led.m.values()].filter(q=>q.name===name&&!/^(파기|합침)$/.test(q.st||'')),at=q=>q.orgs||[];
  const h=org?c.filter(q=>at(q).some(z=>A.rvOrgOk(org,{orgs:z.org}))):c;if(h.length!==1)return {n:h.length||(org?0:c.length)};
  const z=(org&&at(h[0]).find(z=>A.rvOrgOk(org,{orgs:z.org})))||at(h[0]).find(z=>z.kind==='현재')||at(h[0])[0]||{};return {n:1,org:z.org||'',pos:z.pos||''}}
function when(ss){const by={};for(const s of ss)(by[s.date]=by[s.date]||[]).push([s.x.st||'',s.x.en||'']);
  return Object.keys(by).sort().map(date=>{const t=[];by[date].sort((a,b)=>(mins(a[0])??0)-(mins(b[0])??0)).forEach(q=>{const l=t[t.length-1];if(l&&l[1]===q[0])l[1]=q[1];else t.push([...q])});
    return {date,start:t[0][0],end:[t[0][1],...t.slice(1).map(q=>q[0]+'~'+q[1])].join(', ')}})} // 붙은 교시는 이어 쓰고, 같은 날 떨어진 교시는 한 줄에 쉼표로
function items(){const out=[],mk=made();
  for(const c of S.C){const ss=c.ss.filter(s=>S.sel.has(s.k));if(!ss.length)continue;const by=new Map();
    const put=(k,p,s)=>{const o=by.get(k);if(!o)by.set(k,{k:c.id+'|'+k,c,p:{...p},ss:[s]});else{if(!o.p.org)o.p.org=p.org;if(!o.p.r)o.p.r=p.r;if(p.role!=='보조')o.p.role='';o.ss.push(s)}};
    for(const s of ss)for(const p of s.cr.a)if(p.name)put(p.name,p,s);else if(c.non||!A.XS_IN.test(p.t))put('t:'+p.t,{name:'',org:p.t,role:''},s);
    const more=Math.max(0,...ss.map(s=>s.cr.more-[...by.keys()].filter(k=>k[1]!==':'&&!s.cr.a.some(p=>p.name===k)).length)),um=ss.filter(s=>s.cr.more);for(let i=0;i<more;i++)um.forEach(s=>put('?'+(i+1),{name:'',org:s.cr.lb||'',role:'',unk:1},s));
    if(!by.size)ss.forEach(s=>put('?0',{name:'',org:'',role:'',unk:1},s));
    for(const o of by.values())out.push(one(o,mk))}
  const nm={};for(const o of out)if(o.on&&o.r.lecName&&o.r.lecOrg)(nm[o.r.lecName]=nm[o.r.lecName]||new Map()).set(I.orgKey(o.r.lecOrg),o.r.lecOrg);
  for(const o of out){const m=nm[o.r.lecName],l=m&&m.size>1?[...m.values()].filter(x=>I.orgKey(x)!==I.orgKey(o.r.lecOrg)):[];if(l.length)o.fx.push(['w',`다른 줄 소속: ${l.join(', ')}`,'같은 이름이 다른 소속으로 적힌 줄이 있습니다. 같은 분이면 소속을 맞춰 주세요'])}
  const f=o=>o.ss[0].date+(o.ss[0].x.st||'');
  return out.sort((a,b)=>f(a)<f(b)?-1:f(a)>f(b)?1:a.c===b.c?String(a.r.lecName||'힣').localeCompare(b.r.lecName||'힣','ko'):0)}
/* 소속·직위: 포털 초빙 방 → 강의 목록에 그 분 앞에 적힌 소속 → 강사 대장. '가나초 홍길동, 김철수'처럼 앞사람에게만 적힌 소속은 대장에 다른 소속이 있으면 대장을 따름 */
const wrote=(c,n)=>[...(c.L?[...linesOf(c.L.tc),...A.insOf(c.L)]:[]),...String(S.X.ros[c.id]||'').split('\n')].some(t=>P.men(P.ppl(t)).some(q=>q.name===n&&q.org));
/* 큰 교시 안의 한 순서만 맡은 초빙(입교식 안의 축하 공연 등): 공문에는 초빙에 적힌 강좌명·시간·교수요목을 씀 */
function partOf(rm,c,ss){if(!rm||!Array.isArray(rm.sessions))return null;const n=v=>String(v||'').replace(/[^0-9A-Za-z가-힣]/g,''),a=n(String(rm.courseName||'').split('_')[0]),b=n(c.t);if(!a||a.includes(b)||b.includes(a))return null;
  const h=ss.map(s=>rm.sessions.find(q=>q.date===s.date&&mins(q.start)>=mins(s.x.st)&&mins(q.end)<=mins(s.x.en)&&(mins(q.end)-mins(q.start))<.75*(mins(s.x.en)-mins(s.x.st))));return h.every(Boolean)?{id:rm.id,t:rm.courseName,ss:h.map(q=>({date:q.date,start:q.start,end:q.end}))}:null}
function one(o,mk){const {c,p,ss}=o,v=S.ov[o.k]||{},g=S.g;o.fx=[];
  const nm=v.name!==undefined?v.name:p.name,own=nm===p.name||!p.name,rm=own&&S.X.rooms&&p.r&&S.X.rooms[p.r];let org=own&&p.org||'',pos=own&&p.txt?posIn(p.txt,p.name):''; // 다른 분으로 고쳐 적으면 앞 분의 소속은 버리고 대장에서 새로 찾음
  if(rm){if(rm.lecOrg)org=rm.lecOrg;pos=(rm.fee&&rm.fee.pos)||pos}
  if(nm&&S.led){const sure=!!(rm&&rm.lecOrg)||!p.name||wrote(c,nm);let l=org&&led(nm,org);if(!l||!l.n)l=led(nm,'');const ok=l&&l.n===1&&l.org,same=ok&&org&&A.rvOrgOk(org,{orgs:l.org});
    if(ok&&(!org||same||!sure)){if(org&&!same&&v.org===undefined)o.fx.push(['w','소속 확인',`명단에는 ${org}, 강사 대장에는 ${l.org}`]);if(!org||!same||nz(l.org).includes(nz(org)))org=l.org;pos=pos||l.pos}
    else if(v.org===undefined&&!(rm&&rm.lecOrg)){if(ok)o.fx.push(['w',`대장 소속: ${l.org}`]);else if(l&&l.n>1&&!org)o.fx.push(['w',`대장에 같은 이름 ${l.n}명`]);else if(org&&!sure)o.fx.push(['w','소속 확인','앞에 적힌 분과 같은 소속으로 적었습니다'])}}
  const name=nm;org=v.org!==undefined?v.org:I.orgFull(org);if(v.pos!==undefined)pos=v.pos;
  const sub=uniq(ss.map(s=>s.sub)),t=c.t+(sub.length===1&&!c.t.includes(sub[0])?` - ${sub[0]}`:''),y=linesOf(c.L&&c.L.y);
  const syl=[...y,...(sub.length>1?when(ss).map(w=>[w.date,uniq(ss.filter(s=>s.date===w.date).map(s=>s.sub)).join(', ')]).filter(q=>q[1]).map(([d,q])=>`${dw(d)} ${q}`):[])];
  const ms=uniq(ss.map(s=>A.mOf(s.x,s.date)||'대면')),d=String(S.set.place||'').split('\n'),rl=uniq(ss.flatMap(s=>A.rmList(s.x))).filter(q=>A.ROOMS.includes(q)),ex=uniq(ss.flatMap(s=>P.extL(s.x)));
  const place=rl.length?[[`${d[0]||''} ${rl.join(', ')}`.trim(),...ex].join(', '),d[1]||'']:ex.length?[ex.join(', '),'']:ms.join()==='비대면'?['온라인(실시간 원격)','']:'';
  o.r={id:o.k,sessions:when(ss),courseName:t,lecName:name,lecOrg:org,lecPos:pos,fee:{grade:p.role==='보조'?'보조':'',pos},place,method:ms.length>1?'혼합(대면+비대면)':ms[0],expected:S.set.ppl||S.n||'',syllabus:syl.join('\n')};
  const pt=partOf(rm,c,ss);if(pt){const d=MEM.doc[pt.id]||{},q=linesOf(d.syllabus).map(x=>x.replace(/^[-·•]\s*/,''));Object.assign(o.r,{courseName:pt.t,sessions:pt.ss,syllabus:q.join('\n')});y.length=syl.length=0;syl.push(...q)}
  o.kind=v.kind||I.classify(o.r);o.recv=v.recv!==undefined?v.recv:I.rcptOf(o.r);
  const iv=nm&&c.L?A.invRowsOf(g,c.id).filter(x=>x.name===nm):[],lv=iv.find(x=>A.INV_LIVE.includes(x.roomSt)),no=!lv&&iv.some(x=>x.roomSt==='declined');
  o.on=v.on!==undefined?v.on:!!(name||org)&&!no;
  if(!name)o.fx.unshift(['b',p.unk&&/^\?[1-9]/.test(o.k.slice(c.id.length+1))?'이름을 모르는 강사':'강사 이름 없음']);if(!org)o.fx.push(['b','소속 없음']);
  if(!y.length&&!syl.length)o.fx.push(['w','교수요목 없음']);if(!place)o.fx.push(['','장소가 비어 본원으로 적음']);
  if(lv)o.fx.push(['p','포털 '+(A.INV_LB[lv.roomSt]||lv.roomSt)]);else if(no)o.fx.push(['w','포털에서 어렵다고 답함']);
  const at=uniq(ss.map(s=>mk[mKey(s,name)])).sort().pop();if(at)o.fx.push(['p',`${+at.slice(5,7)}/${+at.slice(8)} 만듦`,'이 PC에서 이 강의의 공문 파일을 만든 날입니다']);if(name&&window.IVA&&IVA.lineOn(S.g,[c.id,c.t,name,uniq(ss.map(s=>s.date))]))o.fx.push(['p','결재 완료','이 강의의 공문은 결재 완료로 표시돼 있습니다']);return o}
function opt(){const s=S.set,on=S.it.filter(o=>o.on).map(o=>o.r);return {...s,month:S.man.month!==undefined?S.man.month:I.monthLabel(on),period:S.man.period!==undefined?S.man.period:I.periodLabel(on,null,Object.keys(S.day)),due:S.man.due||(on.length?I.dueDefault(on):'')}}

// ---------- 그리기: 달력 ----------
const full=a=>a.length>0&&a.every(s=>S.sel.has(s.k)),some=a=>a.some(s=>S.sel.has(s.k)),st3=a=>full(a)?'on':some(a)?'hf':'';
function drawCal(){const we=Object.keys(S.day).some(d=>[0,6].includes(DT(d).getDay())),nc=we?7:5,T=today();
  $('.ic').innerHTML=A.MONTHS[S.g].map(ym=>{const [y,m]=ym.split('-').map(Number),n=new Date(y,m,0).getDate(),all=Object.keys(S.day).filter(d=>d.startsWith(ym)).flatMap(d=>S.day[d]),k=all.filter(s=>S.sel.has(s.k)).length;
    let h='<i></i>'+'월화수목금토일'.slice(0,nc).split('').map(x=>`<i>${x}</i>`).join(''),row='',wk=0,ds=[];
    const flush=()=>{if(!ds.length)return;wk++;while(row.split('<!>').length-1<nc)row+='<i></i><!>';const a=ds.flatMap(d=>S.day[d]||[]);h+=`<button class="wk ${st3(a)}" data-w="${ds[0]}|${ds[ds.length-1]}"${a.length?'':' disabled'} title="${dot(ds[0])}~${dot(ds[ds.length-1])} 한 주 모두">${wk}주</button>`+row.replace(/<!>/g,'');row='';ds=[]};
    for(let d=1;d<=n;d++){const w=(new Date(y,m-1,d).getDay()+6)%7;if(w>=nc)continue;const s=`${ym}-${String(d).padStart(2,'0')}`,a=S.day[s]||[];if(w===0)flush();if(!ds.length)row='<i></i><!>'.repeat(w);ds.push(s);
      row+=`<button class="d ${st3(a)}${a.length?'':' no'}${s===T?' td':''}" data-d="${s}" aria-pressed="${full(a)?'true':some(a)?'mixed':'false'}" title="${dw(s)} ${a.length?`강의 ${a.length}개`:'강사 부르는 강의 없음'}">${d}</button><!>`}
    flush();return `<div class="m"><button class="mo ${st3(all)}" data-m="${ym}" title="${m}월 모두"${all.length?'':' disabled'}>${m}월</button><span>${k?`${k}/${all.length}`:all.length||''}</span><div class="g" style="--c:${nc}">${h}</div></div>`}).join('')}
// ---------- 그리기: 강좌별·날짜별 목록 ----------
const hit=s=>{if(S.ym&&!s.date.startsWith(S.ym))return false;if(!S.q)return true;const t=[s.c.t,s.sub,who(s),s.x.memo,s.c.id].join(' ').toLowerCase();return S.q.toLowerCase().split(/\s+/).filter(Boolean).every(w=>t.includes(w))};
const cb=(k,v,l)=>`<input type="checkbox" data-${k}="${esc(v)}" aria-label="${esc(l)}">`;
function rowS(s,m){const st=stOf([s]);return `<label class="s" title="${esc(`${dw(s.date)} ${tm(s)} ${s.c.t}${s.sub?' - '+s.sub:''}${who(s)?'\n'+who(s):''}`)}">${cb('s',s.k,s.c.t+' '+s.date)}${m==='day'?'':`<span class="dt">${dw(s.date)}</span>`}<span class="tm">${tm(s)}</span><span class="tt">${m==='sub'?esc(s.sub||`${s.n+1}차시`):`<b>${esc(s.c.t)}</b>${s.sub?` <span>${esc(s.sub)}</span>`:''}`}</span><span class="wh">${esc(who(s))}</span>${st?`<em>${esc(st)}</em>`:''}</label>`}
function crsH(c){const ss=c.ss.filter(hit);if(!ss.length)return '';if(c.ss.length===1)return `<div class="c">${rowS(ss[0],'one')}</div>`;const st=stOf(ss);
  return `<div class="c"><label class="h">${cb('c',c.id,c.t+' 모두')}<b>${esc(c.t)}</b><span class="n" data-n="${esc(c.id)}"></span>${st?`<em>${esc(st)}</em>`:''}</label>${ss.map(s=>rowS(s,'sub')).join('')}</div>`}
function drawList(){const non=S.C.filter(c=>c.non&&c.ss.some(hit)),L=$('.il'),y=L.scrollTop;let h='';
  if(S.view==='crs')h=S.C.filter(c=>!c.non).map(crsH).join('');
  else h=Object.keys(S.day).sort().map(d=>{const a=S.day[d].filter(hit);return a.length?`<div class="c"><label class="h">${cb('day',d,dw(d)+' 모두')}<b>${dw(d)}</b><span class="n" data-dn="${d}"></span></label>${a.sort((x,z)=>(mins(x.x.st)??0)-(mins(z.x.st)??0)).map(s=>rowS(s,'day')).join('')}</div>`:''}).join('');
  L.innerHTML=(h||`<p class="em">${S.q||S.ym?'찾는 강의가 없습니다.':'일정에 강사를 부르는 강의가 없습니다.'}</p>`)+(non.length?`<details${S.nonO||S.q?' open':''}><summary>강사를 부르지 않는 강좌 ${non.length}개</summary>${non.map(crsH).join('')}</details>`:'');
  const de=$('details',L);if(de)de.ontoggle=()=>{S.nonO=de.open};L.scrollTop=y;tick()}
// 체크 상태만 맞춤(목록을 다시 그리지 않아 보던 자리와 커서가 그대로)
function tick(){const put=(i,a)=>{i.checked=full(a);i.indeterminate=!i.checked&&some(a)},num=(e,a)=>{const k=a.filter(s=>S.sel.has(s.k)).length;e.textContent=k&&k<a.length?`${a.length}번 중 ${k}`:`${a.length}번`};
  for(const i of $$('.il input[data-s]')){const s=S.by.get(i.dataset.s);i.checked=!!s&&S.sel.has(s.k);i.closest('label').classList.toggle('on',i.checked)}
  const C=new Map(S.C.map(c=>[c.id,c.ss.filter(hit)]));for(const i of $$('.il input[data-c]'))put(i,C.get(i.dataset.c)||[]);for(const e of $$('.il [data-n]'))num(e,C.get(e.dataset.n)||[]);
  for(const i of $$('.il input[data-day]'))put(i,(S.day[i.dataset.day]||[]).filter(hit));for(const e of $$('.il [data-dn]'))num(e,(S.day[e.dataset.dn]||[]).filter(hit))}

// ---------- 그리기: 오른쪽(강사 확인 → 들어갈 내용 → 공문) ----------
const F=(k,l,ph,w,t)=>`<label${w?` style="grid-column:span ${w}"`:''}>${l}<input data-set="${k}"${t?` type="${t}"`:''} value="${esc(k==='month'||k==='period'||k==='due'?S.o[k]:S.set[k])}"${ph?` placeholder="${esc(ph)}"`:''}></label>`;
function drawRight(){const R=$('.ir'),y=R.scrollTop,a=document.activeElement,fk=a&&R.contains(a)?[a.dataset.f,a.dataset.k,a.dataset.set,a.selectionStart]:null,det=$('.more',R),mo=det?det.open:null,pre=new Set($$('.gr details[open]',R).map(e=>e.dataset.g));
  S.it=items();S.o=opt();const on=S.it.filter(o=>o.on);S.gs=I.groups(on.map(o=>({r:o.r,kind:o.kind,recv:o.recv,o})),{});
  /* (1.1) 그 공문에 든 강의 달의 세부운영계획 번호를 '관련'에 기본계획 다음 줄로. 관련 문서 칸(기억해 두는 값)에는 섞지 않음 */
  const PR=new Map(),PM=new Set();for(const g of S.gs){if(g.kind==='협조')continue;const q=A.pnRefs(S.g,g.items.flatMap(x=>x.r.sessions.map(s=>s.date.slice(0,7)))),base=String(S.o.rel||'').trim();
    g.rel=[base,...q.refs.filter(x=>!base.includes(x.no+'(')).map(x=>x.text)].filter(Boolean).join('\n');q.refs.forEach(x=>PR.set(x.text,x.no));q.miss.forEach(m=>PM.add(+m.slice(5)))}
  const pnNote=!S.gs.some(g=>g.kind!=='협조')?'':!A.PNOK?'<p class="sub b">세부운영계획 번호를 아직 불러오지 못해 관련에 빠져 있을 수 있습니다.</p>':`<p class="sub">${PR.size?`세부운영계획 ${esc([...new Set(PR.values())].join(', '))}을(를) 관련에 덧붙였습니다. `:''}${PM.size?`<span class="b">${[...PM].sort((a,b)=>a-b).join(', ')}월은 세부운영계획 번호가 없습니다.</span> 일정의 그 달 머리에서 [계획 번호 입력]을 누르면 적을 수 있습니다(확정 전 달은 확정 창에서).`:''}</p>`;
  drawBar();
  if(!S.it.length){R.innerHTML=`<div class="em0"><p>왼쪽에서 고르면 공문이 여기에 바로 만들어집니다.</p><ul><li>달력: 날짜를 누르면 그날, 끌면 기간, [1주]는 한 주, [1월]은 한 달</li><li>목록: 강좌 이름 앞을 누르면 그 강좌 모두, 아래 날짜 앞을 누르면 그 강의만</li></ul><p class="sub">이미 초빙 중이거나 끝난 강의도 고를 수 있습니다. 여기서 만드는 것은 기안할 글과 파일뿐이라, 포털의 초빙이나 일정은 바뀌지 않습니다.</p></div>`;return}
  const inp=(o,f,v,ph,w)=>`<input data-f="${f}" data-k="${esc(o.k)}" value="${esc(v)}" placeholder="${ph}" aria-label="${esc(o.c.t)} ${ph}"${w?` size="${w}"`:''}>`,s=S.set,o=S.o;
  const rows=S.it.map(o=>{const w=o.r.sessions.map(q=>`${dw(q.date)} ${q.start}~${q.end}`),many=o.kind==='보조';
    return `<tr class="${o.on?'':'off'}"><td><input type="checkbox" data-f="on" data-k="${esc(o.k)}"${o.on?' checked':''} aria-label="${esc(o.c.t+' '+o.r.lecName)} 공문에 넣기"></td><td class="w" title="${esc(w.join('\n'))}">${w.slice(0,w.length>4?3:4).map(esc).join('<br>')}${w.length>4?`<br>외 ${w.length-3}일`:''}</td><td class="t">${esc(o.r.courseName)}</td><td>${inp(o,'name',o.r.lecName,'이름',6)}</td><td>${inp(o,'org',o.r.lecOrg,'소속',16)}</td><td>${inp(o,'pos',o.r.lecPos,'직위',7)}</td>
<td><div class="kd"><select data-f="kind" data-k="${esc(o.k)}" aria-label="구분">${I.KINDS.map(k=>`<option value="${k}"${o.kind===k?' selected':''}>${I.KIND_LABEL[k]}</option>`).join('')}</select>${many?'':inp(o,'recv',o.recv,'수신: ○○초등학교장',14)}</div></td><td class="fx">${o.fx.map(([c,t,h])=>`<span class="${c}"${h?` title="${esc(h)}"`:''}>${esc(t)}</span>`).join('')}</td></tr>`}).join('');
  const bl=[['c1n','과정담당 이름'],['c1p','과정담당 전화'],['c2n','서류담당 이름'],['c2p','서류담당 전화']].filter(([k])=>!String(s[k]||'').trim()).map(x=>x[1]),ck=(k,l)=>`<label class="iak"><input type="checkbox" data-set="${k}"${s[k]?' checked':''}> ${l}</label>`;
  R.innerHTML=`<section><h3>1. 강사 확인 <span class="sub">소속을 보고 구분과 수신을 미리 채웠습니다. 틀린 칸은 바로 고치세요. 여기서 고친 것은 이 공문에만 쓰입니다.</span></h3><div class="itb"><table><thead><tr><th></th><th>날짜·시간</th><th>강좌</th><th>강사</th><th>소속</th><th>직위</th><th>구분·수신</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>
<section><h3>2. 공문에 들어갈 내용</h3><div class="gd">${F('train','연수명','',2)}${F('period','공문 제목 괄호(기간)','예: 1월 1~13일')}${F('month','본문·안내문 괄호(달)','예: 1월')}${F('due','강사카드 제출 기한','',0,'date')}${F('rel','관련 문서(공문 1번 줄)','예: 행정연수부-0000(2026. 12. 11.)「… 운영계획(기본계획) 수립」',4)}</div>${pnNote}
<details class="more"${(mo==null?bl.length>0:mo)?' open':''}><summary>담당자·제출 안내·붙임${bl.length?` <b class="b">빈칸: ${esc(bl.join(', '))}</b>`:` <span class="sub">${esc([s.c1n,s.c1p].filter(Boolean).join(' '))}</span>`}</summary><div class="gd">${F('c1n','과정담당 이름')}${F('c1p','과정담당 전화','031)950-0000')}${F('c2n','서류담당 이름')}${F('c2p','서류담당 전화')}${F('target','수강대상')}<label>수강 인원<input data-set="ppl" value="${esc(s.ppl||S.n||'')}" placeholder="예: 40" inputmode="numeric"></label>${F('content','제출 내용','',2)}${F('sub1','제출 안내 1줄','',2)}${F('sub2','제출 안내 2줄','',2)}${F('note','안내문 ※ 글','',4)}${F('goal','협조 요청 공문의 운영 목적','',2)}<label style="grid-column:span 2">본원 장소와 주소(2줄)<textarea rows="2" data-set="place">${esc(s.place)}</textarea></label><div class="iat" style="grid-column:span 2">붙임에 넣기 ${ck('attCard','강사카드 등 작성 안내 양식')}${ck('attPre','강사 사전교육자료')}</div></div><p class="sub">이 칸들은 이 PC에 기억되어 다음에도 그대로 나옵니다.</p></details></section>
<section class="gr"><h3>3. 공문 ${S.gs.length}건 <span class="sub">[본문 복사]를 눌러 기안 본문에 붙여 넣고, ${DIR?'폴더에 넣은':'[파일 받기]로 받은'} 붙임을 차례로 올리세요. 강사와 보조강사는 각각 한 건, 협조 요청은 기관마다 한 건입니다.</span></h3>${S.gs.map((g,i)=>grH(g,i,pre)).join('')||'<p class="em">1번에서 공문에 넣을 강사를 골라 주세요.</p>'}</section>`;
  R.scrollTop=y;if(fk){const e=fk[2]?$(`[data-set="${fk[2]}"]`,R):$$(`[data-f="${fk[0]}"]`,R).find(x=>x.dataset.k===fk[1]);if(e){e.focus({preventScroll:true});try{if(fk[3]!=null)e.setSelectionRange(fk[3],fk[3])}catch(x){}}}}
function grH(g,i,pre){const o=S.o,b=I.body(g,o),first=S.gs.findIndex(x=>x.kind===g.kind)===i,one=g.recv==='수신자 참조';
  return `<div class="g1"><div class="gh"><div><b>${esc(I.titleOf(g,o))}</b><p>수신: ${g.recv?esc(g.recv):'<b class="b">1번 표에서 수신을 적어 주세요</b>'}${one?` <span class="sub">수신자: ${esc(g.recipients.join(', '))}</span>`:''}</p></div><button class="btn" data-u="title" data-i="${i}">제목 복사</button>${one?`<button class="btn" data-u="rcpt" data-i="${i}">수신자 복사</button>`:''}<button class="btn" data-u="body" data-i="${i}">본문 복사</button><button class="btn pri" data-u="zip" data-i="${i}"${DIR?' data-h="dir">폴더에 넣기':'>파일 받기'}</button></div>
<p class="sub">안내문 1장에 ${g.items.length}명: ${esc(uniq(g.items.map(x=>x.r.lecName||x.r.lecOrg)).join(', '))}</p><details data-g="${esc(g.key)}"${pre.size?(pre.has(g.key)?' open':''):first?' open':''}><summary>본문 보기</summary><pre>${esc(b.text)}</pre></details></div>`}
function drawBar(){const on=S.it.filter(o=>o.on),off=S.it.length-on.length,b=$('.ib'),n=uniq(on.map(o=>o.r.lecName?o.r.lecName+'|'+o.r.lecOrg:'?'+o.k)).length;b.innerHTML=S.it.length?`<span><b>강의 ${S.sel.size}개</b> · 강사 ${n}명 · 공문 ${S.gs.length}건${off?` <span class="sub">(뺀 줄 ${off})</span>`:''}</span><button class="btn sm" data-u="none">모두 풀기</button><span class="sp"></span>${S.gs.length?(DIR?`<span class="sub" title="이 PC의 이 브라우저가 기억하는 폴더입니다">폴더 <b>${esc(DIR.name)}</b></span><button class="btn sm" data-u="dir">바꾸기</button><button class="btn" data-u="zip" data-i="-1">압축 파일로 받기</button><button class="btn pri" data-u="zip" data-i="-1" data-h="dir">공문 ${S.gs.length}건 폴더에 넣기</button>`:`${FS?'<button class="btn" data-u="dir" title="한 번 정해 두면 그다음부터 그 폴더에 공문별로 바로 들어갑니다">넣을 폴더 정하기</button>':''}<button class="btn pri" data-u="zip" data-i="-1">공문 ${S.gs.length}건 파일 모두 받기</button>`):''}`:'<span class="sub">고른 강의가 없습니다</span>'}
function say(t,c,btn){const e=D&&$('.ist');if(!e)return;e.className='ist '+(c||'');e.innerHTML=esc(t||'')+(btn||'')}
let rq=0;function changed(){drawCal();tick();cancelAnimationFrame(rq);rq=requestAnimationFrame(()=>{rq=0;if(S&&D&&D.open)drawRight()})}
const flush=()=>{if(rq){cancelAnimationFrame(rq);rq=0;drawRight()}}; // 막 고르고 바로 누르면 앞서 고른 묶음으로 만들지 않게
function drawAll(){$('.ivt').textContent=`제${S.g}기`;$('.vw').innerHTML=[['crs','강좌별'],['day','날짜별']].map(([k,l])=>`<button data-v="${k}" class="${S.view===k?'on':''}" aria-pressed="${S.view===k}">${l}</button>`).join('');
  $('.iy').innerHTML='<option value="">모든 달</option>'+A.MONTHS[S.g].map(m=>`<option value="${m}"${S.ym===m?' selected':''}>${+m.slice(5)}월</option>`).join('');if($('.iq')!==document.activeElement)$('.iq').value=S.q;drawCal();drawList();drawRight()}

// ---------- 고르기 ----------
const pick=(a,on)=>{for(const s of a)on?S.sel.add(s.k):S.sel.delete(s.k);S.man={};changed()},flip=a=>a.length&&pick(a,!full(a));
const between=(a,b)=>{if(a>b)[a,b]=[b,a];return Object.keys(S.day).filter(d=>d>=a&&d<=b).flatMap(d=>S.day[d])};
let dg=null; // 달력 끌기: {a 처음 날, b 지금 날, on 고르기/빼기}
const dayAt=e=>{const t=document.elementFromPoint(e.clientX,e.clientY),b=t&&t.closest&&t.closest('.ic [data-d]');return b?b.dataset.d:''};
function paint(){const [a,b]=dg.a<dg.b?[dg.a,dg.b]:[dg.b,dg.a];$$('.ic [data-d]').forEach(e=>e.classList.toggle('dr',e.dataset.d>=a&&e.dataset.d<=b))}
function calDown(e){const b=e.target.closest('[data-d]');if(!b||e.button)return;const d=b.dataset.d;if(e.shiftKey&&S.last){pick(between(S.last,d),true);S.last=d;dg=null;return}dg={a:d,b:d,on:!full(S.day[d]||[])||!(S.day[d]||[]).length};paint()}
function calMove(e){if(!dg)return;const d=dayAt(e);if(d&&d!==dg.b){dg.b=d;paint()}}
function calUp(){if(!dg)return;const {a,b,on}=dg;dg=null;S.last=b;const l=between(a,b);if(l.length)pick(l,a===b?on:on);else{paintOff();if(a===b)say(`${dw(a)}에는 강사를 부르는 강의가 없습니다`)}}
const paintOff=()=>$$('.ic .dr').forEach(e=>e.classList.remove('dr'));

// ---------- 복사·파일 ----------
async function copy(text,html){try{if(html&&window.ClipboardItem)await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([text],{type:'text/plain'})})]);else await navigator.clipboard.writeText(text);say('복사했습니다. 기안 화면에 붙여 넣으세요','ok')}catch(e){say('복사하지 못했습니다. [본문 보기]의 글을 직접 골라 복사해 주세요','bad')}}
const js=u=>js[u]||(js[u]=new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=()=>{delete js[u];e.remove();no(new Error('압축 도구를 불러오지 못했습니다'))};document.head.appendChild(e)}));
async function tpls(){if(MEM.T)return MEM.T;const get=n=>fetch('../instructor/forms/'+n+'?v=2',{ybg:true}).then(r=>{if(!r.ok)throw new Error(`서식 파일(${n})을 불러오지 못했습니다`);return r.arrayBuffer()});
  const [invite,assist,cardE,cardI,cardA]=await Promise.all(['invite_tpl_u.hwpx','assist_tpl_a.hwpx','card_ext.hwpx','card_int.hwpx','card_assist.hwpx'].map(get));return MEM.T={invite,assist,cardE,cardI,cardA}}
const bytes=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
async function tool(o,noPre){if(!window.JSZip)await js('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');const T={...await tpls()};
  if(o.attPre&&!noPre){if(!MEM.pre)try{MEM.pre=bytes((await A.pcallBg('adm_preEdu')).b64)}catch(e){const x=new Error(`강사 사전교육자료를 초빙 포털에서 받지 못했습니다(${e.message||e})`);x.pre=true;throw x}T.pre=MEM.pre}return T}
async function build(gs,o,noPre){const T=await tool(o,noPre),z=new window.JSZip();for(const g of gs){const x=await I.groupFiles(window.JSZip,T,g,o);x.files.forEach(f=>z.file((gs.length>1?x.folder+'/':'')+f.name,f.data))}return z.generateAsync({type:'blob'})}
const hold=(p,l)=>window.YBusy&&YBusy.track?YBusy.track(p,l):p;
/* 정해 둔 폴더에 바로 넣기(12.30 사용자). 크롬·엣지에서만 되고, 어느 폴더인지는 이 브라우저가 기억함. 이미 있는 것은 덮어쓰지 않고 '(2)' 폴더를 새로 만듦(사용자가 고친 기안문이 없어지지 않게) */
const FS=typeof window.showDirectoryPicker==='function';let DIR=null;
const idb=(m,f)=>new Promise((ok,no)=>{const q=indexedDB.open('miraeDoc',1);q.onupgradeneeded=()=>q.result.createObjectStore('h');q.onerror=()=>no(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('h',m),r=f(t.objectStore('h'));t.oncomplete=()=>{d.close();ok(r.result)};t.onabort=t.onerror=()=>{d.close();no(t.error)}}});
const dirLoad=()=>!FS||DIR?0:idb('readonly',t=>t.get('dir')).then(h=>{if(h&&!DIR){DIR=h;if(S&&D&&D.open)drawRight()}}).catch(()=>{});
async function dirPick(){try{const h=await window.showDirectoryPicker({id:'miraeDoc',mode:'readwrite',...(DIR?{startIn:DIR}:{})});DIR=h;S.rest=null;await idb('readwrite',t=>t.put(h,'dir')).catch(()=>{});drawRight();say(`이제 '${h.name}' 폴더에 바로 넣습니다. 이 PC의 이 브라우저가 기억합니다`,'ok')}
  catch(e){if(e.name!=='AbortError')say(`폴더를 정하지 못했습니다(${e.message||e})`,'bad')}}
const safe=t=>String(t||'').replace(/[\\/:*?"<>|\n\r\t]/g,'_').replace(/[. ]+$/,'').trim(),short=g=>safe((g.kind==='협조'?'협조':I.KIND_LABEL[g.kind])+(g.recv==='수신자 참조'?'':'_'+g.recv)).slice(0,60);
const has=async(d,n)=>{for(const k of['getDirectoryHandle','getFileHandle'])try{await d[k](n);return true}catch(e){if(e.name==='TypeMismatchError')return true;if(e.name!=='NotFoundError')throw e}return false};
async function toDir(gs,o,noPre,rest){const T=await tool(o,noPre),top=safe(`제${S.g}기 강사 초빙 공문${o.month?`(${o.month})`:''}`),P0=await DIR.getDirectoryHandle(top,{create:true}),w={top,n:0,dup:0};
  try{for(const g of gs){say(`공문 ${w.n+1}/${gs.length}건 넣는 중…`);const x=await I.groupFiles(window.JSZip,T,g,o);let nm=rest&&rest.nm&&rest.nm[g.key];if(!nm){nm=short(g);for(let k=2,b=nm;await has(P0,nm);k++){nm=`${b} (${k})`;if(k===2)w.dup++}}
    w.at={[g.key]:nm};const d=await P0.getDirectoryHandle(nm,{create:true});for(const f of x.files){const h=await(await d.getFileHandle(safe(f.name),{create:true})).createWritable();await h.write(f.data);await h.close()}w.n++;w.at=null}}
  catch(e){e.w=w;throw e}return w}
async function zip(i,noPre,how,rest){flush();const gs=rest?S.gs.filter(g=>rest.keys.includes(g.key)):i<0?S.gs:[S.gs[i]],o=S.o,T=S,dir=how==='dir';if(!gs.length||!gs[0]){if(rest){S.rest=null;say('고른 강의가 그사이 달라졌습니다. 아래 [폴더에 넣기]를 눌러 주세요','bad')}return}
  const nr=gs.filter(g=>!g.recv||g.kind!=='보조'&&g.items.some(x=>!x.recv));if(nr.length){say('수신이 빈 강사가 있습니다. 1번 표의 수신 칸을 채워 주세요','bad');const e=$$('.ir [data-f="recv"]').find(x=>!x.value);if(e)e.focus();return}
  if(!String(o.train||'').trim()){say('연수명을 적어 주세요','bad');$('[data-set="train"]').focus();return}
  const bt=(t,x)=>` <button class="btn sm" data-u="zip" data-i="${i}"${x||''}>${t}</button>`,hw=dir?' data-h="dir"':'',mark=a=>{const m=made();for(const g of a)for(const it of g.items)for(const s of it.o.ss)m[mKey(s,it.r.lecName)]=today();ls('miraeDocMade',m);if(window.IVA)IVA.add(T.g,a.map(g=>({t:I.titleOf(g,o),r:g.recv,c:g.items.map(it=>line(it))}))).catch(e=>{if(S===T&&D.open)say(`파일은 만들었지만 결재 기다리는 공문에 올리지 못했습니다(${e.message||e}). 파일을 한 번 더 만들어 주세요`,'bad')})};
  say('파일을 만드는 중…');
  if(dir)try{const q={mode:'readwrite'};if(DIR.queryPermission&&await DIR.queryPermission(q)!=='granted'&&await DIR.requestPermission(q)!=='granted'){say(`'${DIR.name}' 폴더에 넣도록 브라우저에서 허용해 주세요`,'bad',bt('다시 넣기',hw)+bt('압축 파일로 받기'));return}}
    catch(e){say(`'${DIR.name}' 폴더를 열지 못했습니다(${e.message||e})`,'bad',' <button class="btn sm" data-u="dir">폴더 다시 정하기</button>'+bt('압축 파일로 받기'));return}
  const nx=window.IVA&&!A.RO?'. 결재가 나면 [초빙 현황] 위에서 [결재 완료]를 누르세요':'',np=noPre&&o.attPre?'. 사전교육자료는 빠져 있으니 따로 넣어 주세요':'';
  try{if(dir){const w=await hold(toDir(gs,o,noPre,rest),'공문 파일 넣는 중…');mark(gs);if(S!==T||!D.open)return;S.rest=null;drawRight();say(`공문 ${w.n}건을 '${DIR.name}' 폴더의 [${w.top}]에 넣었습니다`+(w.dup?`. 이미 있던 ${w.dup}건은 그대로 두고 (2) 폴더로 따로 넣었습니다`:'')+np+nx,np?'bad':'ok');return}
    const blob=await hold(build(gs,o,noPre),'공문 파일 만드는 중…');
    for(let k=0;k<300&&document.documentElement.classList.contains('ylock');k++)await new Promise(r=>setTimeout(r,200)); // 화면이 잠긴 동안에는 내려받기 누름도 버려짐(busy.js) → 풀린 뒤에
    const nm=(gs.length>1?`강사 초빙 공문 ${gs.length}건${o.month?`(${o.month})`:''}`:I.titleOf(gs[0],o)+(gs[0].recv!=='수신자 참조'?'_'+gs[0].recv:''))+`_${today()}.zip`;await window.YSave.file(blob,nm);
    mark(gs);if(S!==T||!D.open)return;drawRight();say(`공문 ${gs.length}건 파일을 받았습니다`+np+nx,np?'bad':'ok')}
  catch(e){if(S!==T||!D.open)return;const w=e.w;if(w){mark(gs.slice(0,w.n));S.rest={keys:gs.slice(w.n).map(g=>g.key),nm:w.at||{}};drawRight();
      say(`${gs.length}건 가운데 ${w.n}건을 넣고 멈췄습니다(${e.message||e})`,'bad',` <button class="btn sm" data-u="rest"${noPre?' data-np="1"':''}>남은 ${gs.length-w.n}건 넣기</button>`+bt('압축 파일로 받기'));return}
    if(dir&&e.name==='NotFoundError'){say(`'${DIR.name}' 폴더를 찾지 못했습니다. 옮기거나 이름을 바꿨으면 다시 정해 주세요`,'bad',' <button class="btn sm" data-u="dir">폴더 다시 정하기</button>'+bt('압축 파일로 받기'));return}
    say(e.message||String(e),'bad',e.pre?bt('다시 받기',hw)+bt('그것만 빼고 받기',hw+' data-np="1"'):'')}}

// ---------- 뒤에서 받아 채우는 것: 포털 초빙 방(소속·직위), 강사 대장, [강사 명단]·인원 ----------
async function extra(force){const T=S,bad=[];say('강사 소속·직위를 불러오는 중…');
  const plan=(MEM.plan&&!force?Promise.resolve(MEM.plan):A.post_({sess:A.SESS,fn:'apiPlanGet',args:[]},{ybg:true}).then(r=>MEM.plan=(typeof r==='string'?JSON.parse(r):r)||{})).then(db=>{const x=k=>{const c=db[`${T.g}||${k}`];return c&&c.v&&c.v.x};T.X.ros=x('명단')||{};T.n=x('인원')||'';const rel=x('관련문서');if(rel&&!T.relOn){T.relOn=1;T.set.rel=rel;if(S===T)setSave('rel')}}).catch(()=>{});
  try{if(!A.INVOK||force)await A.invLoad();if(!A.INVOK)throw new Error('응답 없음')}catch(e){bad.push('초빙 진행 상태')}
  if(MEM.rooms&&!force&&Date.now()-MEM.at<3e5)T.X.rooms=MEM.rooms;
  else try{const r=await A.pcallBg('adm_rooms'),o={};(Array.isArray(r)?r:Object.values(r||{})).forEach(x=>{if(x&&x.id)o[x.id]=x});MEM.rooms=T.X.rooms=o;MEM.at=Date.now()}catch(e){if(MEM.rooms)T.X.rooms=MEM.rooms;bad.push('포털에 적힌 소속')}
  {const ids=uniq(T.C.flatMap(c=>c.ss.flatMap(s=>s.x.id?A.invLive(T.g,s.x.id,s.date,s.x).map(x=>partOf((T.X.rooms||{})[x.r],c,[s])).filter(Boolean).map(z=>z.id):[]))).filter(i=>!MEM.doc[i]||force);if(ids.length)try{(await A.pcallBg('adm_roomsDoc',ids)).forEach(z=>{MEM.doc[z.id]=z})}catch(e){bad.push('초빙에 적힌 교수요목')}}
  await plan;await A.pnLoad();if(S===T&&D.open)redo(true);
  try{T.led=await A.ledAll()}catch(e){bad.push('강사 대장')}
  if(S!==T||!D.open)return;redo(true);
  if(bad.length)say(`${bad.join(', ')}을(를) 불러오지 못해 빈칸이 있을 수 있습니다`,'bad',' <button class="btn sm" data-u="re">다시 불러오기</button>');else if(/불러오는/.test($('.ist').textContent))say('')}
function redo(force){if(!S||!D||!D.open)return;const o=S.sig;scan();if(S.lost){say(`일정이 바뀌어 고른 강의에서 빠졌습니다: ${S.lost.join(', ')}`,'bad');S.lost=null}if(!force&&o===S.sig)return;if(dg){S.stale=1;return}drawCal();drawList();drawRight()}

// ---------- 창 ----------
function shell(){if(!document.getElementById('ivdCss')){const s=document.createElement('style');s.id='ivdCss';s.textContent=CSS;document.head.appendChild(s)}
  D=document.createElement('dialog');D.id='ivd';D.tabIndex=-1;D.setAttribute('aria-label','초빙 공문 만들기');
  D.innerHTML=`<div class="ihd"><h2>초빙 공문 만들기 <span class="ivt"></span></h2><span class="ist" role="status"></span><span class="sp"></span><button class="btn" data-u="close" title="닫기 (Esc). 고른 것은 그대로 남습니다">닫기</button></div>
<div class="iw"><aside><div class="ic" aria-label="날짜로 고르기"></div><div class="it"><div class="seg vw"></div><select class="iy" aria-label="달"></select><input class="iq" type="search" placeholder="강좌·강사 찾기" autocomplete="off"></div><div class="il"></div></aside><main><div class="ib"></div><div class="ir"></div></main></div>`;
  document.body.appendChild(D);
  const c=$('.ic');c.addEventListener('pointerdown',calDown);D.addEventListener('pointermove',calMove);D.addEventListener('pointerup',calUp);D.addEventListener('pointercancel',()=>{dg=null;paintOff()});
  D.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const u=b.dataset;
    if(u.d){if(e.detail===0){S.last=u.d;flip(S.day[u.d]||[])}return} // 키보드로 누른 날짜(마우스는 calUp에서)
    if(u.w){const [a,z]=u.w.split('|');flip(between(a,z));return}if(u.m){flip(Object.keys(S.day).filter(d=>d.startsWith(u.m)).flatMap(d=>S.day[d]));return}
    if(u.v){S.view=u.v;drawAll();return}if(u.one!==undefined){S.set.one=+u.one;S.rest=null;setSave('one');say('');drawRight();const q=$(`.ir [data-one="${u.one}"]`);if(q)q.focus({preventScroll:true});return}if(!u.u)return;
    if(u.u==='close')D.close();else if(u.u==='none'){S.sel.clear();S.man={};changed()}else if(u.u==='re')extra(true);else if(u.u==='zip')zip(+u.i,!!u.np,u.h);else if(u.u==='dir')dirPick();else if(u.u==='rest'){if(S.rest)zip(-1,!!u.np,'dir',S.rest)}
    else{const g=S.gs[+u.i];if(!g)return;if(u.u==='title')copy(I.titleOf(g,S.o));else if(u.u==='rcpt')copy(g.recipients.join(','));else if(u.u==='body'){const x=I.body(g,S.o);copy(x.text,x.html)}}});
  D.addEventListener('change',e=>{const t=e.target,u=t.dataset;
    if(u.s){const s=S.by.get(u.s);if(s)pick([s],t.checked);return}if(u.c){const c=S.C.find(c=>c.id===u.c);if(c)pick(c.ss.filter(hit),t.checked);return}if(u.day){pick((S.day[u.day]||[]).filter(hit),t.checked);return}
    if(t.classList.contains('iy')){S.ym=t.value;drawList();$('.il').scrollTop=0;return}
    if(u.f){const v=S.ov[u.k]=S.ov[u.k]||{},x=t.type==='checkbox'?t.checked:t.value.trim();v[u.f]=x;if(u.f==='kind'||u.f==='org')delete v.recv;if((u.f==='name'||u.f==='org')&&x&&v.on===undefined)v.on=true;setTimeout(()=>S&&D.open&&drawRight());return}
    if(u.set){const k=u.set,x=t.type==='checkbox'?(t.checked?1:0):t.value;if(k==='month'||k==='period'||k==='due')S.man[k]=k==='due'&&!x?undefined:x;else{S.set[k]=k==='ppl'?String(x).replace(/\D/g,''):x;setSave(k)}setTimeout(()=>S&&D.open&&drawRight())}});
  let tq=0;$('.iq').addEventListener('input',e=>{clearTimeout(tq);tq=setTimeout(()=>{S.q=e.target.value.trim();drawList();$('.il').scrollTop=0},120)});
  // 전화번호 칸은 숫자만 적어도 031)950-0000 꼴로
  D.addEventListener('focusout',e=>{const t=e.target;if(t.dataset&&/^c[12]p$/.test(t.dataset.set||'')){const n=t.value.replace(/\D/g,''),m=/^(02|0\d{2})(\d{3,4})(\d{4})$/.exec(n);if(m&&/^[\d\s-]+$/.test(t.value)){t.value=/^01/.test(m[1])?`${m[1]}-${m[2]}-${m[3]}`:`${m[1]})${m[2]}-${m[3]}`;t.dispatchEvent(new Event('change',{bubbles:true}))}}});
  /* 이 창의 키는 뒤에 있는 일정 화면에 가지 않게(Del로 교시가 바구니에 빠지거나 Ctrl+Z로 일정이 되돌아가는 일이 없도록). ↑↓ = 위·아래 줄, Esc = 닫기 */
  const keys=e=>{const t=e.target;if(e.key==='Escape'){e.preventDefault();if(dg){dg=null;paintOff()}else if(t.classList&&t.classList.contains('iq')&&t.value){t.value='';S.q='';drawList()}else D.close();return}
    if((e.ctrlKey||e.metaKey)&&/^[zyㅋㅛ]$/i.test(e.key)&&!(t.matches&&t.matches('input:not([type=checkbox]),textarea'))){e.preventDefault();return} // 글 칸 밖에서 누르면 브라우저가 찾기 칸의 옛 글을 되살림
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&t.matches&&!e.altKey){const up=e.key==='ArrowUp'?-1:1;
      if(t.closest('.il')&&t.type==='checkbox'||t.classList.contains('iq')){const a=$$('.il input').filter(x=>x.offsetParent),i=a.indexOf(t)+up,n=a[i];if(n){e.preventDefault();n.focus();n.scrollIntoView({block:'nearest'})}else if(i<0){e.preventDefault();$('.iq').focus()}}
      else if(t.dataset.f&&t.tagName!=='SELECT'){const a=$$(`.ir [data-f="${t.dataset.f}"]`),n=a[a.indexOf(t)+up];if(n){e.preventDefault();n.focus();n.scrollIntoView({block:'nearest'})}}
      else if(t.dataset.d){const a=$$('.ic [data-d]'),d=DT(t.dataset.d);d.setDate(d.getDate()+7*up);const n=a.find(x=>x.dataset.d===ymd(d));if(n){e.preventDefault();n.focus()}}}
    if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&t.dataset&&t.dataset.d){const a=$$('.ic [data-d]'),n=a[a.indexOf(t)+(e.key==='ArrowLeft'?-1:1)];if(n){e.preventDefault();n.focus()}}
    if(e.key==='Enter'&&t.matches&&t.matches('.ir input:not([type=checkbox])')){e.preventDefault();t.blur()}};
  D.addEventListener('keydown',e=>{e.stopPropagation();keys(e)});D.addEventListener('cancel',e=>{e.preventDefault()});
  window.addEventListener('keydown',e=>{if(!D.open||D.contains(e.target)||document.querySelector('dialog.ysv[open]'))return;e.stopImmediatePropagation();keys(e)},true);
  D.addEventListener('close',()=>{dg=null})}
function open(){if(!D)shell();const g=A.G;S=ST[g]||(ST[g]={g,sel:new Set(),ov:{},man:{},view:'crs',q:'',ym:'',X:{rooms:MEM.rooms,ros:{}},n:'',led:null,imp:''});if(S.fp){S.fp=0;S.sel=new Set();S.man={};for(const k in S.ov)delete S.ov[k].on}S.set=setLoad(g);S.relOn=0;scan();S.lost=null;
  const sl=A.selList().map(o=>A.sKey(o.date,o.s)).filter(k=>S.by.has(k)),im=sl.join('\n');if(sl.length&&im!==S.imp){S.sel=new Set(sl);S.man={}}S.imp=im; // 타임라인에서 Ctrl로 묶어 둔 교시가 있으면 그것부터
  if(!D.open)D.showModal();say('');dirLoad();drawAll();D.focus({preventScroll:true});
  const f=$$('.il .c').find(e=>{const i=e.querySelector('[data-s]');return i&&i.dataset.s.slice(0,10)>=today()});if(f&&!S.scr){S.scr=1;$('.il').scrollTop=Math.max(0,f.offsetTop-$('.il').offsetTop)}
  return extra(false)}
const CSS=`#ivd{position:fixed;inset:var(--ybh,0px) 0 0 0;width:auto;height:auto;max-width:none;max-height:none;margin:0;border:0;padding:0;background:var(--bg);color:var(--ink);font-size:14px;outline:0;overflow:hidden}#ivd[open]{display:flex;flex-direction:column}#ivd::backdrop{background:transparent}
#ivd .ihd{display:flex;align-items:center;gap:12px;padding:9px 18px;background:var(--panel);border-bottom:1px solid var(--line)}#ivd h2{margin:0;font-size:17px;white-space:nowrap}#ivd .ivt{color:var(--sub);font-weight:500;font-size:14px;margin-left:4px}#ivd .sp{flex:1}#ivd .sub{color:var(--sub);font-weight:400;font-size:13px}#ivd .ist{font-size:13.5px;color:var(--sub)}#ivd .ist.bad,#ivd .b{color:var(--bad)}#ivd .ist.ok{color:var(--okInk)}
#ivd .iw{flex:1;min-height:0;display:grid;grid-template:minmax(0,1fr)/clamp(440px,35vw,620px) minmax(0,1fr)}#ivd aside{grid-area:1/1;display:flex;flex-direction:column;min-height:0;background:var(--panel);border-right:1px solid var(--line)}#ivd main{grid-area:1/2;display:flex;flex-direction:column;min-height:0;min-width:0}
#ivd .ic{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 18px;padding:12px 18px 10px;user-select:none;touch-action:none;border-bottom:1px solid var(--line)}#ivd .ic .m>span{color:var(--sub);font-size:12px;margin-left:6px}#ivd .ic button{border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:0;border-radius:5px}
#ivd .ic .mo{font-weight:700;font-size:14px;padding:1px 7px;margin-left:-7px}#ivd .ic .g{display:grid;grid-template-columns:26px repeat(var(--c),minmax(0,1fr));gap:1px;font-size:12.5px;text-align:center}#ivd .ic .g i{font-style:normal;color:var(--sub);font-size:11px;line-height:17px}
#ivd .ic .g button{line-height:23px;font-size:12.5px}#ivd .ic .g .wk{font-size:11px;color:var(--sub);text-align:left}#ivd .ic button:hover{background:color-mix(in srgb,var(--acc) 14%,transparent)}#ivd .ic .d.no{color:color-mix(in srgb,var(--sub) 45%,transparent)}#ivd .ic .wk:disabled,#ivd .ic .mo:disabled{opacity:.45;cursor:default;background:none}#ivd .ic .td{text-decoration:underline;text-underline-offset:3px}
#ivd .ic .d.hf,#ivd .ic .mo.hf{background:color-mix(in srgb,var(--acc) 20%,transparent)}#ivd .ic .d.on,#ivd .ic .mo.on{background:var(--acc);color:var(--accInk)}#ivd .ic .wk.on{color:var(--acc);font-weight:700}#ivd .ic .d.dr{box-shadow:inset 0 0 0 2px var(--acc)}#ivd .ic button:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
#ivd .it{display:flex;gap:8px;padding:9px 18px;border-bottom:1px solid var(--line)}#ivd .it .iq{flex:1;min-width:0}#ivd input:not([type=checkbox]),#ivd select,#ivd textarea{border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);font:inherit;padding:5px 8px;min-width:0}#ivd input:not([type=checkbox]):focus,#ivd select:focus,#ivd textarea:focus{outline:2px solid var(--acc);outline-offset:-1px}
#ivd .il{flex:1;overflow:auto;padding:4px 18px 40px;position:relative}#ivd .il .c{border-bottom:1px solid var(--grid);padding:4px 0}#ivd .il label{display:flex;align-items:baseline;gap:8px;padding:4px 6px;margin:0 -6px;border-radius:5px;cursor:pointer;line-height:1.4}#ivd .il label:hover{background:var(--grid)}#ivd .il input{flex:none;align-self:center;margin:0;width:15px;height:15px;accent-color:var(--acc)}#ivd .il input:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
#ivd .il .h{font-size:14px}#ivd .il .h .n{color:var(--sub);font-size:12.5px;white-space:nowrap}#ivd .il .h~.s{padding-left:28px}#ivd .il .dt{flex:none;width:66px;white-space:nowrap}#ivd .il .tm{flex:none;width:86px;color:var(--sub);font-size:13px;white-space:nowrap}#ivd .il .tt{flex:0 1 auto;min-width:30%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ivd .il .tt b{font-weight:600}#ivd .il .tt span{color:var(--sub)}#ivd .il .wh{flex:1 1 0;min-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--sub);font-size:13px;text-align:right}#ivd .il .s.on{background:color-mix(in srgb,var(--acc) 9%,transparent)}
#ivd .il em{flex:none;font-style:normal;font-size:12px;color:var(--okInk);white-space:nowrap}#ivd .il .h em{margin-left:auto}#ivd details>summary{cursor:pointer;color:var(--sub);font-size:13px;padding:8px 0}#ivd .em{color:var(--sub);padding:16px 0}
#ivd .ib{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:9px 22px;border-bottom:1px solid var(--line);min-height:34px;font-size:14.5px}#ivd .ir{flex:1;overflow:auto;padding:4px 22px 60px}#ivd section{margin:14px 0 26px}#ivd h3{margin:0 0 9px;font-size:15.5px;line-height:1.5}#ivd h3 .sub{margin-left:6px}
#ivd .em0{max-width:620px;margin:9vh auto 0;font-size:15px;line-height:1.7;word-break:keep-all}#ivd .em0 p:first-child{font-size:17px;font-weight:700;margin:0 0 6px}#ivd .em0 ul{margin:0 0 14px;padding-left:20px}
#ivd .itb{overflow-x:auto}#ivd table{border-collapse:collapse;width:100%;background:var(--panel);border-top:1px solid var(--line)}#ivd th{text-align:left;font-size:12.5px;color:var(--sub);font-weight:600;padding:6px 6px;white-space:nowrap}#ivd td{border-top:1px solid var(--line);padding:4px 6px;vertical-align:middle;font-size:13.5px}#ivd td.w{white-space:nowrap;font-size:13px;line-height:1.45}#ivd td.t{min-width:120px;word-break:keep-all;font-weight:600}#ivd td input:not([type=checkbox]){width:100%;box-sizing:border-box;padding:4px 6px;font-size:13.5px;field-sizing:content;min-width:76px}#ivd td input[data-f="org"],#ivd td input[data-f="recv"]{min-width:124px}#ivd td input[data-f="name"]:placeholder-shown,#ivd td input[data-f="org"]:placeholder-shown,#ivd td input[data-f="recv"]:placeholder-shown{border-color:color-mix(in srgb,var(--bad) 55%,var(--line))}#ivd td select{padding:4px 2px;font-size:13px}#ivd tr.off td:not(:first-child){opacity:.45}
#ivd .kd{display:flex;flex-wrap:wrap;gap:3px 6px}#ivd .kd select{flex:1 0 108px;max-width:124px}#ivd td .kd input{flex:1 1 124px;width:auto}#ivd .fx{min-width:104px}#ivd .fx span{display:block;font-size:12px;line-height:1.45;color:var(--sub);word-break:keep-all}#ivd .fx .b{color:var(--bad);font-weight:600}#ivd .fx .w{color:var(--warn)}
#ivd .gd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px 12px}#ivd .gd label:not(.iak){display:flex;flex-direction:column;gap:3px;font-size:12.5px;color:var(--sub);min-width:0}#ivd .gd label:not(.iak) input,#ivd .gd textarea{font-size:14px;color:var(--ink);background:var(--panel)}#ivd .gd textarea{resize:vertical}#ivd .iat{display:flex;flex-direction:column;align-items:flex-start;gap:5px;font-size:12.5px;color:var(--sub)}#ivd .iat .iak{font-size:13.5px;color:var(--ink);display:flex;gap:6px;align-items:center}#ivd .more{margin-top:6px}#ivd .more .sub{margin:8px 0 0}
#ivd .oneb{display:flex;flex-wrap:wrap;align-items:center;gap:6px 9px;margin:0 0 10px;font-size:13.5px}#ivd .g1{background:var(--panel);border:1px solid var(--line);padding:12px 16px;margin:0 0 10px}#ivd .gh{display:flex;align-items:flex-start;gap:7px}#ivd .gh>div{flex:1;min-width:0;font-size:15px}#ivd .gh p{margin:3px 0 0;font-size:13.5px;word-break:keep-all}#ivd .gh .btn{white-space:nowrap}#ivd .g1>.sub{margin:5px 0 0}#ivd .g1 summary{padding:6px 0 2px}#ivd pre{margin:4px 0 0;white-space:pre-wrap;word-break:keep-all;font:14px/1.75 "Pretendard Variable","Malgun Gothic",sans-serif;background:var(--bg);padding:12px 16px}
@media(max-width:1440px){#ivd .iw{grid-template-columns:400px minmax(0,1fr)}#ivd .ic{gap:8px 10px;padding:10px 12px}#ivd .il,#ivd .it{padding-left:12px;padding-right:12px}#ivd .il .tt,#ivd .il .wh{min-width:0}#ivd .il .dt{width:62px}#ivd .il .tm{width:80px}#ivd .il label{gap:6px}#ivd td.t{min-width:96px}#ivd .fx{min-width:84px}#ivd td{padding-left:4px;padding-right:4px}#ivd td input:not([type=checkbox]){min-width:64px}#ivd .ir,#ivd .ib{padding-left:14px;padding-right:14px}}
@media(max-width:1200px){#ivd .gd{grid-template-columns:repeat(2,minmax(0,1fr))}#ivd .gd [style*="span 4"]{grid-column:span 2!important}#ivd .gh{flex-wrap:wrap}#ivd .gh>div{flex-basis:100%}}`;
/* 포털 [초빙 공문]에서 넘어온 강사(12.30 사용자 "어디서 하든 똑같이"): 그 강의를 고르고, 같은 강의의 다른 강사는 빼 둠. p = [[이름,[날짜…]],…] */
function pickFrom(p){const who=new Set(p.map(x=>x[0])),miss=[];S.sel=new Set();S.man={};
  for(const [n,ds] of p){let hit=0;for(const s of S.by.values())if(ds.includes(s.date)&&s.cr.a.some(q=>q.name===n)){S.sel.add(s.k);hit=1}if(!hit)miss.push(n)}
  for(const o of items()){const w=o.p.name;(S.ov[o.k]=S.ov[o.k]||{}).on=who.has(w)}
  S.fp=1;drawAll();return uniq(miss)}
async function from(p){const e=open();if(!p.length)return e;await e;if(!D.open)return;const m=pickFrom(p);if(m.length)say(`일정에 이름이 없어 넣지 못한 강사: ${m.join(', ')}. 일정의 강사 칸에 이름을 적으면 들어갑니다`,'bad')}
window.IVD={open,from,sync:()=>redo(false),items,get state(){return S}};
})();

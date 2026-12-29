/* (12.29) 월별 세부운영계획 자동 채움: 일정·강의 목록·강사 초빙·연수생 [과제]에서 표와 각주, 강사구성, Ⅲ장 상자(행사·과제)를 만듭니다.
   index.html이 window.MIRAE로 건네준 함수만 씁니다. 사람이 고친 글은 '세부계획' 탭에 따로 있고, compose가 둘을 합쳐 문서 자료 D를 만듭니다.
   화면은 mpedit.js, 한글 파일은 mplan.js. */
(function(){
const A=window.MIRAE;if(!A)return;
const {mins,dur,dayHours,fmtH,linesOf}=A;
const WD='일월화수목금토',DT=d=>new Date(d+'T00:00:00'),M=d=>+d.slice(5,7),Dd=d=>+d.slice(8,10),dot=d=>`${M(d)}. ${Dd(d)}.`,sl=d=>`${M(d)}/${Dd(d)}`,wd=d=>WD[DT(d).getDay()],dw=d=>`${dot(d)}(${wd(d)})`;
// 바깥 장소 이름 그대로(앱의 rmList는 가운뎃점에서도 나누므로 '4·16생명안전교육원'이 쪼개짐)
const extL=s=>{const t=String((s&&s.rm)||'').split(/(\s*[,·\/]\s*)/),o=[];let c='';for(let i=0;i<t.length;i+=2){const v=t[i].trim();if(!v||A.ROOMS.includes(v)){if(c)o.push(c);c='';continue}if(c&&/·/.test(t[i-1]||''))c+='·'+v;else{if(c)o.push(c);c=v}}if(c)o.push(c);return o};
const uniq=a=>[...new Set(a.filter(Boolean))],clone=o=>o==null?o:JSON.parse(JSON.stringify(o)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const josa=(w,a,b)=>{const c=(w||'').charCodeAt((w||'').length-1)-0xAC00;return w+(c>=0&&c<11172&&c%28?a:b)};
const nextDay=d=>{const x=DT(d);x.setDate(x.getDate()+1);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const ROOM_AT={'배움누리':'본관 2층 대강당'};
// 글 길이(글자 크기 = 1). 표 칸에서 줄을 나눌지 정할 때 씀
const wid=s=>[...String(s||'')].reduce((a,c)=>a+(c===' '?.32:/[\u1100-\uFFFF]/.test(c)?.92:.55),0);
// ---------- 시수 표 ----------
const RR=[/공직/,/리더/,/직무/,/경기/,/정책/,/디지털/,/변혁/,/행정/];
const METHS=['강의','강의·실습','토의','현장체험','원격','워크숍','연수생 주도','분임활동','자치활동'];
/* 수업 방법 표의 칸(강의 0, 강의/실습 1, 토의/토론 2, 현장/체험 3, 자기/주도 4, 워크숍 5, 자치회 6). 15기 1월 결재판과 같은 기준:
   원격 콘텐츠는 강의, 연수생 주도는 자기주도(자치회 강좌만 자치회), 자치활동(입교식 등)은 자치회, 분임활동은 토의 */
function mIdx(m,t){m=m||'';if(!m)return -1;if(/원격|이러닝/.test(m))return 0;if(/자치/.test(m))return 6;if(/주도|자율/.test(m))return /자치회/.test(t||'')?6:4;
  if(/실습/.test(m))return 1;if(/토의|토론|분임|모둠/.test(m))return 2;if(/현장|체험|견학|탐방/.test(m))return 3;if(/워크/.test(m))return 5;return /강의|특강/.test(m)?0:-1}
const fName=s=>{const f=s&&s.f&&A.fInfo(s.f);return f?f.name:(s&&s.f)||''};
const cIdx=n=>/공직/.test(n)?0:/리더/.test(n)?1:/심화/.test(n)?3:/직무/.test(n)?2:/경기/.test(n)?4:/정책/.test(n)?5:/디지털/.test(n)?6:/변혁/.test(n)?7:/행정/.test(n)?8:-1;
const form=m=>/비대면|원격|재택/.test(m)?'비대면':/합숙|숙박/.test(m)?'숙박':/외부|국외|현장|체험|탐방/.test(m)?'외부':/대면/.test(m)?'본원':'';
function days(g,ym){const m=A.months[g+'-'+ym]||{days:{}};return Object.keys(m.days).sort().map(date=>{const d=m.days[date];
  return {date,d,ss:d.hol?[]:(d.s||[]).map((s,i)=>({s,i,date})).sort((a,b)=>(mins(a.s.st)??0)-(mins(b.s.st)??0))}})}
function month(g,ym){const o={ym,label:+ym.slice(5)+'월',byR:Array(8).fill(0),byC:Array(9).fill(0),form:{숙박:[0,0],본원:[0,0],외부:[0,0],비대면:[0,0]},noForm:[],meth:Array(7).fill(0),noMeth:[],noField:[],total:0,days:0};
  for(const {date,d,ss} of days(g,ym)){const h=ss.length?dayHours(d):0;if(!h)continue;o.days++;o.total+=h;const k=form(d.mode||'');if(k){const f=o.form[k];f[0]++;f[1]+=h}else o.noForm.push(date);
    for(const {s} of ss){const t=dur(s),n=fName(s),r=RR.findIndex(x=>x.test(n)),c=cIdx(n),L=A.lecById(s.id,g),j=mIdx(L&&L.m,s.t);if(r>=0)o.byR[r]+=t;if(c>=0)o.byC[c]+=t;if(r<0||c<0)o.noField.push(s.t);if(j>=0)o.meth[j]+=t;else o.noMeth.push(s.id||s.t)}}
  o.noMeth=uniq(o.noMeth);o.noField=uniq(o.noField);return o}
/* ---------- 강사 글: 한 분씩 모두 ----------
   (12.29 사용자) 세부운영계획에는 '누구 외 몇 명'을 쓰지 않습니다. 결재가 곧 강사 초빙 승인이라 강사 전원의 이름이 있어야 합니다.
   C = {a:[{org:소속, name:이름, role:'보조'|'', r:초빙 방}|{t:사람 이름이 아닌 글}…], more:이름을 모르는 사람 수, lb:이름 없이 수만 적힌 글의 앞말('도교육청 사무관')}
   이름은 담당자가 적은 [강사 명단]('{기수}||명단'), 강의 목록(차시별 강사, 추천강사 1순위), 초빙 방에서 모읍니다. 모르는 분이 남으면 '외 N명'을 그대로 두어 점검표에 걸리게 합니다 */
const who=v=>String(v||'').replace(/외\s*(\d+)\s*인(?=$|[\s,)])/g,'외 $1명');
const JOB=/^(교장|교감|교사|교수|행정실장|실장|부장|차장|과장|팀장|국장|원장|소장|관장|대표|이사|박사|강사|코치|위원|사무관|서기관|주무관|장학관|장학사|연구관|연구사|연구원|변호사|노무사)$/;
const NOTNM=/^(선택|주도|지도|강의|박사|사서|기사|주사|서기|의사|한의사|여행사|부교수|조교수|정교사|기록원)$/,isNm=n=>A.rvIsNm(n)&&!NOTNM.test(n);
const ORG1=/[초중고대원청과위회부국]$/; // '성지고', '기록원'처럼 세 글자 기관 이름
// '소속 이름' 한 토막 → {org,name}. 외국인 이름은 소속 뒤에 온 네 글자 넘는 말. 사람 이름이 없으면 null
function nameOf(t){const w=t.split(/\s+/),l=w[w.length-1],n=w.length;let m;if(isNm(l)&&!(n===1&&/[초고]$/.test(l)))return {org:w.slice(0,-1).join(' '),name:l};
  if(n>1&&JOB.test(l)&&isNm(w[n-2])&&(n>2||!ORG1.test(w[0])))return {org:w.slice(0,-2).join(' '),name:w[n-2],txt:t};
  if((m=/^([가-힣]{2,4})\s*\(([^()]+)\)$/.exec(t))&&isNm(m[1]))return {org:m[2],name:m[1],txt:t};
  if(n>1&&/^[가-힣]{4,7}$/.test(l)&&!/(교육|부서|기관|강사진|[원관과팀회단청실국소점사자])$/.test(l))return {org:w.slice(0,-1).join(' '),name:l};
  return /.\([^()]*\)$/.test(t)?nameOf(t.replace(/\s*\([^()]*\)$/,'')):null}
function ppl(v){const o={a:[],more:0,lb:''},seg=[];let open=false; // 줄바꿈: 앞줄이 소속에서 끝났으면 이어 읽고, 이름에서 끝났으면 다음 분
  const end=t=>{t=t.replace(/\s*\([^()]*\)$/,'');if(/\d\s*[명인]$/.test(t))return true;const w=t.split(/\s+/);return isNm(w[w.length-1])&&(w.length>1||!ORG1.test(t))};
  for(const ln of linesOf(v)){const p=ln.split(/[,，]|\s\/(?=\s|$)/).map(x=>x.trim());if(open&&p[0])seg[seg.length-1]+=' '+p.shift();const l=p[p.length-1];seg.push(...p.filter(Boolean));open=l!==''&&!!seg.length&&!end(seg[seg.length-1])}
  for(let t of seg){let role='',m;t=who(t);if(m=/^(.*?)\s*외\s*(\d+)\s*명(?:\s*\([^()]*\))?$/.exec(t)){t=m[1];o.more+=+m[2]}else if(m=/^(.*?)\s*(\d+)\s*명$/.exec(t)){o.more+=+m[2];o.lb=o.lb||m[1].trim();continue}
    if(m=/^(.*?)\s*\((분반|분임|보조|분반 ?강사|보조 ?강사)\)$/.exec(t)){t=m[1];if(/보조/.test(m[2]))role='보조'}
    if(!t)continue;const q=nameOf(t);o.a.push(q?{...q,role}:{t})}
  return o}
const men=c=>c.a.filter(p=>p.name),names=v=>men(typeof v==='string'?ppl(v):v).map(p=>p.name);
// 소속이 여럿이면 짧게: 초등학교 → 초, 경기도교육청 ○○과 → 도교육청
const orgS=o=>String(o||'').trim().replace(/^경기도교육청(\s.*)?$/,'도교육청').replace(/^경기도(?=\S+교육지원청)/,'').replace(/^[가-힣]{2,4}\s+(?=\S+(초등|중|고등)학교$)/,'').replace(/여자고등학교$/,'여고').replace(/여자중학교$/,'여중').replace(/초등학교$/,'초').replace(/중학교$/,'중').replace(/고등학교$/,'고');
// 한 분씩 적은 글들. 앞사람과 소속이 같으면 이름만(소속을 모르는 분은 앞사람 소속으로 읽히지 않게 맨 앞으로)
function parts(c,full){const m=men(c),blank=m.length===c.a.length&&m.some((p,i)=>!p.org&&m.slice(0,i).some(q=>q.org)),a=blank?[...m.filter(p=>!p.org),...m.filter(p=>p.org)]:c.a,sh=!full&&uniq(m.map(p=>p.org)).length>1?orgS:x=>x;let pv='';
  return a.map(p=>{if(!p.name){pv='';return p.t}const o=sh(p.org),b=p.role==='보조'?'(보조)':'';if(p.txt&&m.length===1)return p.txt+b;const t=(o&&o!==pv?o+' ':'')+p.name+b;pv=o;return t})}
const say=(c,full)=>c.a.length?parts(c,full).join(', ')+(c.more?` 외 ${c.more}명`:''):c.more?`${c.lb} ${c.more}명`.trim():'';
let RN={r:null,m:{}};const orgR=(rooms,n)=>{if(!rooms)return '';if(RN.r!==rooms){RN={r:rooms,m:{}};for(const x of Object.values(rooms))if(x&&x.lecName&&x.lecOrg)RN.m[x.lecName]=x.lecOrg}return RN.m[n]||''}; // 초빙 방에 적힌 소속(이름으로)
const free=L=>{const t=linesOf(L&&L.tc);return t.length>1&&/해설사/.test(t[1])?t.slice(0,2):[t[0]||'']}; // 강사를 부르지 않는 강좌는 적힌 그대로
const cutI=v=>{const m=/^(.*?)\s*외\s*(\d+)\s*[명인]$/.exec(String(v||'').trim()),b=(m?m[1]:String(v||'')).trim(),k=b.lastIndexOf(' ');return {name:k<0?b:b.slice(k+1),org:k<0?'':b.slice(0,k),n:m?+m[2]+1:1}};
/* 한 교시의 강사. 여러 분이 적힌 강좌는 적힌 분을 모두 두고 초빙한 분을 더하며, 한 분만 적힌 강좌는 다른 분을 초빙했으면 그 분으로 바꿈.
   X = {rooms:초빙 방, ros:{강좌 ID: [강사 명단]에 적은 글}} */
function crew(s,g,date,X){X=X||{};const L=A.lecById(s.id,g),m=A.srm(s),mi=(m&&m.ins)||'',rs=L&&X.ros&&X.ros[s.id];let c=ppl(mi||(L?A.tcTop(L):''));if(rs&&(!mi||c.more||!men(c).length))c=ppl(rs);if(!L)return c;
  let lv=date?A.invLive(g,s.id,date,s):[];const at=n=>c.a.find(p=>p.name===n);if(!lv.length&&!A.noInv(L)){const all=A.invLive(g,s.id);lv=mi?all.filter(x=>at(x.name)):all} // 이 교시를 안 담은 초빙뿐이면 그 강좌에 초빙한 분
  if(lv.length){const mk=x=>({org:'',name:x.name,role:x.role==='보조'?'보조':'',r:x.r}),n=men(c).length;
    if(n+c.more>1||lv.some(x=>at(x.name))||n&&lv.every(x=>x.role==='보조'))for(const x of lv){const p=at(x.name);if(p){p.r=x.r;if(x.role==='보조')p.role='보조'}else{c.a.push(mk(x));if(c.more)c.more--}}
    else c={a:lv.map(mk),more:0,lb:''}}
  // 소속: 글에 적힌 것 → 같은 강좌의 다른 줄 → 초빙 방. '가나그룹 홍길동, 김철수'처럼 앞사람에게만 적힌 소속은 이어 쓰되, 초빙 방의 소속이 서로 다르면 비워 둠
  const P=men(c),own=P.map(p=>p.org),ls=own.every(Boolean)?[]:[...linesOf(L.tc),...uniq(A.insOf(L))].flatMap(t=>men(ppl(t))),kin=(a,b)=>{a=orgS(a).replace(/\s/g,'');b=orgS(b).replace(/\s/g,'');return a.includes(b)||b.includes(a)};let o0='',mix=false;
  P.forEach((p,i)=>{if(own[i]){o0=own[i];return}const q=ls.find(z=>z.name===p.name&&z.org),r=X.rooms&&X.rooms[p.r];p.org=(q&&q.org)||(r&&r.lecOrg)||orgR(X.rooms,p.name);if(p.org&&o0&&!kin(p.org,o0))mix=true});o0='';
  P.forEach((p,i)=>{if(own[i])o0=own[i];else if(!p.org&&!mix&&(!p.r||X.rooms))p.org=o0});return c}
// 여러 교시의 강사를 한 강좌로 모음. 한 교시에서 이름을 모르는 분은 다른 교시에 적힌 분일 수 있으므로 그만큼 덜어 냄
function join(cs){const a=[];for(const c of cs)for(const p of c.a){const q=a.find(z=>p.name?z.name===p.name:z.t===p.t);if(!q)a.push({...p});else if(p.name){if(!q.org)q.org=p.org;if(!q.r)q.r=p.r;if(p.role!=='보조')q.role=''}}
  return {a,more:Math.max(0,...cs.map(c=>c.more-a.filter(p=>p.name&&!c.a.some(z=>z.name===p.name)).length)),lb:(cs.find(c=>c.lb)||{lb:''}).lb}}
const plainT=(s,L,m)=>L&&A.noInv(L)?((m&&m.ins)||free(L).filter(Boolean).join(', '))||s.memo||'':'';
function inst(s,g,date,X){const L=A.lecById(s.id,g),c=crew(s,g,date,X),v=men(c).length||c.more?say(c):plainT(s,L,A.srm(s))||say(c);return L&&v===L.t?(/주도/.test(L.m||'')?L.m:''):v}
// 추천강사 칸(글 크기 8pt, 여러 분이면 7pt·장평 95·자간 -7%): 한 분은 한 줄에 안 들어가면 소속/이름, 여러 분은 소속/이름들 또는 사람마다 끊어 줄을 나눔
function two(v,w){v=String(v||'').trim();if(!v||wid(v)*800<=w)return v?[v]:[];const m=/^(.+?)\s(\S+\s외\s\d+명)$/.exec(v)||/^(.+)\s(\S+)$/.exec(v);return m?[m[1],m[2]]:[v]}
const w7=v=>[...v].reduce((a,c)=>a+(/[\u1100-\uFFFF]/.test(c)?1:c===' '?.5:/[.,·()]/.test(c)?.28:.58),0)*618;
function wrap(a,w,f=w7){const go=m=>{const o=[];a.forEach((t,i)=>{const z=t+(i<a.length-1?',':''),l=o[o.length-1];if(l!=null&&f(l+' '+z)<=m)o[o.length-1]=l+' '+z;else o.push(z)});return o};let best=go(w);for(let k=.97;k>.5;k-=.03){const o=go(w*k);if(o.length>best.length)break;best=o}return best} // 줄 길이를 고르게
function cell(c,w){const m=men(c);if(c.a.length<2)return two(say(c),w);const os=uniq(m.map(p=>p.org)),one=os.length===1&&m.length===c.a.length&&m.every(p=>p.org),o=wrap(one?m.map(p=>p.name+(p.role==='보조'?'(보조)':'')):parts(c),(w-566)*1.04);if(c.more)o[o.length-1]+=` 외 ${c.more}명`;return one?[os[0],...o]:o}
// ---------- 표에 들어갈 자료 ----------
function base(g,ym,X){const S=days(g,ym),y=+ym.slice(0,4),mo=+ym.slice(5),tt=[],lm={},as=[];
  for(const {date,d,ss} of S){const w=DT(date).getDay();if(d.hol){if(w>0&&w<6)tt.push({date,md:sl(date),wd:WD[w],hol:d.hol});continue}if(!ss.length)continue;
    tt.push({date,md:sl(date),wd:WD[w],mode:d.mode||'',items:ss.map(({s,i})=>{const sb=A.subT(s),f=fName(s),h=(f?`[${f}] `:'')+(s.t||''),full=h+(sb?' - '+sb:''),who=inst(s,g,date,X),a=mins(s.st),b=mins(s.en),x=a!=null&&b!=null&&a<720&&b>780;
      return {a,b,seg:x?[[sb&&wid(full)>24?h+'(오후계속)':full,who],[full,who]]:[[full,who]],date,i,id:s.id||'',t:s.t||'',k:date+'@'+s.st}})});
    for(const x of ss){const s=x.s,L=A.lecById(s.id,g),k=s.id||'t:'+s.t,fi=s.f&&A.fInfo(s.f),tl=L?linesOf(L.tc):[],ni=L&&A.noInv(L),rem=/원격/.test((L&&L.m)||'');
      const e=lm[k]||(lm[k]={id:s.id||'',grp:fi?A.GRPN(fi.grp):'',fname:fName(s),title:s.t||'',y:L?linesOf(L.y):[],cs:[],tx:[],tl:rem||ni&&/해설사/.test(tl[1]||'')?[]:tl.slice(0,2),ds:[],hours:0,method:(L&&L.m)||'',date,i:x.i});
      if(!e.ds.includes(date))e.ds.push(date);e.hours+=dur(s);const c=crew(s,g,date,X),as1=men(c).filter(p=>p.role==='보조');if(men(c).length||c.more)e.cs.push(c);else e.tx.push(say(c)&&!ni?say(c):A.srm(s)&&A.srm(s).ins||free(L).filter(Boolean).join(' / ')||s.memo||'');
      if(as1.length){const r={md:sl(date),title:s.t||'',who:parts({a:as1.map(p=>({...p,role:''}))}).join(', '),n:as1.length+'명'};if(!as.some(z=>same(z,r)))as.push(r)}}}
  const gi=uniq(A.fields().map(x=>A.GRPN(x.grp))),fi=uniq(A.fields().map(x=>x.name)),J=v=>v==='행정시간'?'행정':v;
  const lects=Object.values(lm).sort((a,b)=>gi.indexOf(a.grp)-gi.indexOf(b.grp)||fi.indexOf(a.fname)-fi.indexOf(b.fname)||a.date.localeCompare(b.date)).map(({cs,tx,tl,...x})=>{const c=join(cs),nm=names(c),has=v=>{const n=names(v);return n.length?n.some(z=>nm.includes(z)):tx.includes(v)};
    for(const t of uniq(tx))if(!SKIP.test(t))c.a.push({t});const t2=tl[1]?has(tl[1])?has(tl[0])?'':tl[0]:tl[1]:'',q=ppl(t2),w=t2?7000:13400; // 2순위인 분을 초빙했으면 추천강사 2에는 1순위였던 분
    return {...x,grp:J(x.grp),t1:nm.length||c.more?cell(c,w):uniq(tx).flatMap(v=>two(v,w)),t2:q.a.length>1||q.more?cell(q,6200):two(t2,6200),dates:x.ds.map(Dd).join(', ')}});
  const p=mo===1?[y-1,12]:[y,mo-1];
  return {g,ym,year:y,month:mo,made:`${p[0]}. ${p[1]}.`,title:`${y}년 제${g}기(${mo}월) 6급 미래인재 성장과정 세부 운영계획`,months:A.MONTHS[g].filter(x=>x<=ym).map(x=>month(g,x)),days:tt,lects,assist:as}}
// ---------- 날짜 묶어 쓰기: 1. 15. 오후, 1. 21.~22., 1. 26. ----------
function span(list){const m={};for(const {date,s} of list){const a=mins(s.st),b=mins(s.en),x=m[date]=m[date]||[false,false];if(a<720)x[0]=true;if(b>780)x[1]=true}
  const ds=Object.keys(m).sort(),pt=d=>m[d][0]&&m[d][1]?'':m[d][0]?' 오전':' 오후',out=[];
  for(let i=0;i<ds.length;i++){let j=i;if(!pt(ds[i]))while(j+1<ds.length&&ds[j+1]===nextDay(ds[j])&&!pt(ds[j+1]))j++;
    out.push(j>i?`${dot(ds[i])}~${M(ds[j])===M(ds[i])?Dd(ds[j])+'.':dot(ds[j])}`:dot(ds[i])+pt(ds[i]));i=j}
  return out.join(', ')}
const cleanP=k=>k.replace(/\([^)]*미정[^)]*\)/g,'').trim();
// ---------- 일정표 아래 ※ 각주: 시각이 교시와 안 맞는 강좌, 장소 ----------
function notes(g,ym){const S=days(g,ym).flatMap(x=>x.ss),by={},t=[];
  for(const x of S)(by[x.s.t]=by[x.s.t]||[]).push(x);
  for(const [name,L] of Object.entries(by)){if(!L.some(({s})=>{const a=mins(s.st),b=mins(s.en);return a==null||b==null?false:a%60||b%60||a<540||b>1020}))continue;
    // 하루 시각이 표의 칸(오전 3교시·오후 4교시)과 똑같은 날은 적지 않음
    const std=d=>L.every(x=>x.date!==d||/^(09:00~(12|17)|13:00~17):00$/.test(`${x.s.st}~${x.s.en}`)),K=L.filter(x=>!std(x.date));
    const q={};for(const x of K){const k=`${x.s.st}~${x.s.en}(${fmtH(dur(x.s))}h)`;(q[k]=q[k]||[]).push(dot(x.date))}const v={};for(const [k,l] of Object.entries(q)){const d=uniq(l).join(', ');(v[d]=v[d]||[]).push(k)}const e=Object.entries(v);
    t.push(`${josa(name,'은','는')} `+(Object.keys(q).length===1&&K.length===L.length?Object.keys(q)[0]:e.length===1?`${e[0][0]} ${e[0][1].join(', ')}`:e.map(([d,k])=>`${d}은 ${k.join(', ')}`).join(', ')))}
  const hm={},rem=new Set(),ext={};
  for(const x of S){const r=A.rmList(x.s);if(!r.length)continue;const eq=r.filter(v=>A.ROOMS.includes(v)),ex=extL(x.s);
    if(ex.length){const k=ex.join('·');(ext[k]=ext[k]||[]).push(x)}
    for(const v of uniq(eq.map(v=>/원격/.test(v)?(rem.add(v),''):/방$/.test(v)?'분임실':v)))(hm[v]=hm[v]||[]).push(x)}
  const hs=Object.entries(hm).sort((a,b)=>b[1].reduce((t,x)=>t+dur(x.s),0)-a[1].reduce((t,x)=>t+dur(x.s),0)),pl=[];
  if(hs.length)pl.push('본원 '+hs[0][0]+(hs.length>1?`(${hs.slice(1).map(([k,v])=>`${k}: ${span(v)}`).join(' / ')})`:''));
  if(rem.size)pl.push('비대면 '+[...rem].sort().join('·'));
  const xs=Object.entries(ext);if(xs.length)pl.push('외부 '+xs.map(([k,v])=>`${cleanP(k)}(${span(v)})`).join(', '));
  return ['연수프로그램 일정의 교과목 및 강의시간은 강의 여건에 따라 변경될 수 있음',t.join(' / '),pl.length?'장소: '+pl.join(', '):'']}
/* ---------- 연수생 [과제]와 강좌 맞추기 ----------
   HW = 서버가 준 과제 목록 [{id,g,t:제목,due:마감,how:방식,d:설명}]. 이름이 네 글자 이상 겹치고 마감이 첫 강의 뒤 60일 안이면 그 강좌의 과제로 봄 */
const flat=s=>String(s||'').replace(/[\s‘’'"“”·,()\-]/g,'');
function lcs(a,b){a=flat(a);b=flat(b);let best=0;for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){let k=0;while(a[i+k]&&a[i+k]===b[j+k])k++;if(k>best)best=k}return best}
function hwFor(g,e,HW){const f=e.xs[0].date,lim=DT(f).getTime()+60*864e5;let r=null,s=3;for(const h of HW||[]){if(String(h.g).replace(/\D/g,'')!==String(g))continue;const d=String(h.due||'').slice(0,10);if(!/^\d{4}-/.test(d)||d<f||DT(d).getTime()>lim)continue;const n=lcs(e.title,h.t);if(n>s){s=n;r=h}}return r}
// 이번 기수 과제가 아직 없으면 지난 기수의 같은 강좌(같은 차례 달) 과제: 상자가 미리 들어오고 서식도 그대로 씀. 기한은 과제를 올려야 채워짐
let PW={k:'',at:0,m:{}};
const lecMs=(g,id)=>(A.MONTHS[g]||[]).filter(m=>hasL(g,m,id));
function hwPrev(g,e,HW){const p=prevG(g);if(!A.MONTHS[p]||!e.id||/^t:/.test(e.id)||!(HW||[]).some(h=>String(h.g).replace(/\D/g,'')===p))return null;
  if(PW.k!==p||PW.hw!==HW||Date.now()-PW.at>6e4){PW={k:p,hw:HW,at:Date.now(),m:{}};for(const m of A.MONTHS[p])for(const c of courses(p,m)){const h=hwFor(p,c,HW);if(h&&!PW.m[c.id])PW.m[c.id]=[h,lecMs(p,c.id).indexOf(m)]}}
  const x=PW.m[e.id];return x&&lecMs(g,e.id).indexOf(e.xs[0].date.slice(0,7))===x[1]?x[0]:null}
const dueT=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)[ T]?(\d\d?:\d\d)?/.exec(v||'');if(!m)return '';const d=`${m[1]}-${m[2]}-${m[3]}`;return `${m[1]}. ${dw(d)} ${m[4]||'23:59'}까지`};
// 과제 방식 글 → 서식 문서들. 과제마다 고친 서식은 글 안에 들어 있고, 기본 서식은 연수생 앱의 HWF.FORMS에서
function hwForm(how){how=String(how||'');const F=window.HWF;if(F&&F.parseHow){const p=F.parseHow(how);if(p)return {id:p.id,name:p.form.name,docs:p.form.docs,at:p.at,ph:F.phOn?F.phOn(p):false}}
  const m=/^서식:([a-z0-9]+)/.exec(how);if(!m)return null;const i=how.indexOf('#');let o=null;if(i>=0)try{o=JSON.parse(how.slice(i+1))}catch(e){}if(!o||!Array.isArray(o.d))return {id:m[1],name:'',docs:null,at:null};
  return {id:m[1],name:o.d.map(d=>[].concat((d.head||{}).title||[]).slice(-1)[0]||'').join(', '),docs:o.d,at:o.at||null,ph:!!o.ph}}
const formById=(id,t)=>{const F=window.HWF&&window.HWF.FORMS&&window.HWF.FORMS[id];if(!F)return null;const docs=id==='remote'&&t?F.docs.map(d=>({...d,head:{...d.head,title:[t,'원격연수 결과 보고서']}})):F.docs;return {id,name:F.name,docs,at:null,ph:docs.some(d=>d.photos)}};
// 강의 목록 메모에 적어 둔 제출물: '제출: 강좌별 이수증 + 결과보고서'
const memoOut=L=>((/(?:^|\n)\s*제출(?:물)?\s*:\s*([^\n]+)/.exec((L&&L.memo)||'')||[])[1]||'').trim();
// 서식 문서 → 한글 표 자료(mplan.js formT). 띄어쓰기는 결재 문서에 맞춤
const kt=s=>String(s||'').replace(/인상깊은/g,'인상 깊은').replace(/느낀점/g,'느낀 점').replace(/일 간의/g,'일간의');
function formD(g,q,period){if(!q||!q.docs)return [];return q.docs.map((d,i)=>{const h=d.head||{},tt=[].concat(h.title||[]).filter(Boolean),B=!!d.group,rows=B?d.group.f:d.f||[];
  const f=rows.map(x=>[kt(x.l),x.one?1:0]);if(d.photos&&q.ph!==false)f.push([d.photos,0]);
  return {sty:B?'B':'A',n:B?(q.at&&q.at.n)||1:1,head:[`제${g}기 6급 미래인재 성장과정`,...tt.slice(0,2).map(kt)],meta:h.meta==='period'?['연수기간: '+period,'연수번호 : ','이름 : ']:['','연수번호: ','이름: '],cap:d.cap||'',f}})}
// ---------- Ⅲ 상자: 입교식·수료식·발표회, 밖으로 나가거나 현장체험인 강좌, 과제가 있는 강좌, 원격 콘텐츠 ----------
const EV=/입교식|수료식|발표회/;
function courses(g,ym){const by={};for(const {d,ss} of days(g,ym))for(const x of ss){const k=x.s.id||'t:'+x.s.t;(by[k]=by[k]||{id:k,title:x.s.t,L:A.lecById(x.s.id,g),xs:[]}).xs.push({...x,mode:d.mode||''})}
  return Object.values(by).sort((a,b)=>a.xs[0].date.localeCompare(b.xs[0].date)||(mins(a.xs[0].s.st)??0)-(mins(b.xs[0].s.st)??0))}
const goOut=e=>{const m=(e.L&&e.L.m)||'',rem=e.xs.every(x=>A.rmList(x.s).some(v=>/원격/.test(v)));return !rem&&!/^원격/.test(m)&&(/현장|체험|견학|탐방/.test(m)||e.xs.some(x=>A.rmExt(x.s)))};
function kind(g,e,HW){const m=(e.L&&e.L.m)||'';if(EV.test(e.title))return 'cer';if(hwFor(g,e,HW)||hwPrev(g,e,HW))return 'hw';if(/^원격/.test(m))return 'rem';if(/자치회/.test(e.title))return '';if(/주도/.test(m))return 'self';return goOut(e)?'out':''}
function period(e){const y=e.xs[0].date.slice(0,4),ds=uniq(e.xs.map(x=>x.date)).sort(),H=v=>`[${fmtH(v.reduce((t,x)=>t+dur(x.s),0))}h]`,one=d=>{const v=e.xs.filter(x=>x.date===d);return `${dw(d)} ${v[0].s.st}~${v[v.length-1].s.en}${H(v)}`};
  if(ds.length===1)return [`${y}. ${one(ds[0])}`];if(ds.every((v,i)=>!i||v===nextDay(ds[i-1])))return [`${y}. ${dw(ds[0])}~${dw(ds[ds.length-1])}${H(e.xs)}`];
  if(e.whole)return [`${y}. ${dw(ds[0])}~${dw(ds[ds.length-1])} 중 ${ds.length}일${H(e.xs)}`];
  return ds.length<4?ds.map(d=>`${y}. ${one(d)}`):[`${y}. ${ds.map(dw).join(', ')}${H(e.xs)}`]}
function place(e){const m=(e.L&&e.L.m)||'';if(e.whole){const c={},x={};for(const v of e.xs){for(const k of A.rmList(v.s))if(A.ROOMS.includes(k)&&!/원격/.test(k)){const n=/방$/.test(k)?'분임실':k;c[n]=(c[n]||0)+dur(v.s)}for(const k of extL(v.s))(x[cleanP(k)]=x[cleanP(k)]||[]).push(v)}
    const a=Object.entries(c).sort((p,q)=>q[1]-p[1]).map(v=>v[0]);return [a.length?`율곡연수원 ${a.slice(0,2).join(', ')}${a.length>2?' 등':''}`:'',...Object.entries(x).filter(v=>v[0]).map(([k,v])=>`${k}(${span(v)})`)].filter(Boolean).join(', ')}
  if(/^원격/.test(m)){const t=linesOf(e.L&&e.L.tc)[0]||'';return `원격${t?`(${t})`:''}`}
  const ex=uniq(e.xs.flatMap(x=>extL(x.s))).map(cleanP).filter(Boolean),eq=uniq(e.xs.flatMap(x=>A.rmList(x.s)).filter(v=>A.ROOMS.includes(v)));if(ex.length)return ex.join(', ');
  if(eq.length&&eq.every(v=>/원격/.test(v)))return /주도/.test(m)?'비대면, 연수생 주도':`비대면(${eq.join(', ')})`;
  const q=eq.filter(v=>!/원격/.test(v));return q.length?`율곡연수원 ${q.map(v=>v+(ROOM_AT[v]?`(${ROOM_AT[v]})`:'')).join(', ')}`:''}
const NM={과정:'과 정 명',목적:'목    적',기간:'기    간',장소:'장    소',대상:'대    상'};
function boxAuto(g,e,k,HW,n,fid){const L=e.L||{},m=L.m||'',subs=uniq(e.xs.map(x=>A.subT(x.s))),h=hwFor(g,e,HW),h1=h||hwPrev(g,e,HW),mo0=memoOut(L),q=h1&&(h||!fid)?hwForm(h1.how)||{docs:null,name:h1.t,at:null}:fid?formById(fid,e.title):k==='rem'&&mo0&&fid!==0?formById('remote',e.title):null,sub=subs.length===1&&e.xs.every(x=>A.subT(x.s)===subs[0])?subs[0]:'',y=linesOf(L.y),P=period(e),work=k==='hw'||!!q;
  const o={id:e.id,kind:k,title:e.title+((work||k==='rem')&&sub?`(${sub})`:''),rows:[[NM.과정,[e.title+(sub?' - '+sub:''),...(work?['(결과물 제출)']:[])]],[NM.목적,y],[NM.기간,P],[NM.장소,[place(e)]],[NM.대상,[`연수생${n?` ${n}명`:''}`]]],secs:[],forms:[],due:h?dueT(h.due):'',hw:h?h.id:'',fid:!h&&q&&q.id||''};
  const grp=[];for(const x of e.xs){const l=grp[grp.length-1];if(l&&l[0].date===x.date)l.push(x);else grp.push([x])}
  const sched=()=>({h:'연수일정표',t:grp.flatMap(v=>v.map((x,i)=>[i?null:e.whole?[dw(x.date)]:[dw(x.date),`[${fmtH(v.reduce((t,z)=>t+dur(z.s),0))}h]`],`${x.s.st}~${x.s.en}${e.whole?`[${fmtH(dur(x.s))}h]`:''}`,e.many?x.s.t+(A.subT(x.s)?' - '+A.subT(x.s):''):A.subT(x.s)||y.join(', ')||e.title]))});
  // 밖으로 나가는 강좌는 과제가 있어도 이동·안전 줄을 같이 둠
  const out0=k==='out'||work&&k!=='cer'&&k!=='self'&&goOut(e),adm=[];
  if(k==='rem'||work&&!out0){
    const names=h1?(/수강하실 강좌[^\n]*\n((?:\s*-[^\n]*\n?)+)/.exec(h1.d||'')||[])[1]:'',mo=names?linesOf(names).map(x=>x.replace(/^-\s*/,'')):[];
    if(mo.length){const km=/K-?MOOC/i.test(h1.t+h1.d);o.secs.push({h:'연수방법',moo:mo.map(x=>[x,'']),site:km?['한국형 온라인 공개강좌','https://www.kmooc.kr/']:[(linesOf(L.tc)[0]||'원격 콘텐츠'),''],logo:km?1:0,li:[]})}else o.secs.push(sched())}
  else if(grp.length>1||e.whole)o.secs.push(sched());else o.secs.push({h:'주요 내용',li:y.length?y:['']});
  if(work){const at=q&&q.at,fm=q&&q.docs;o.forms=formD(g,q,P.length>1?`${e.xs[0].date.slice(0,4)}. ${uniq(e.xs.map(x=>x.date)).sort().map((d,i,v)=>i&&M(d)===M(v[i-1])?`${Dd(d)}.(${wd(d)})`:dw(d)).join(', ')}`:P[0].replace(/ \d\d:\d\d~\d\d:\d\d/,'').replace(/(~.*)\[[\d.]+h\]$/,'$1'));o.forms.forEach(f=>f.nm=e.title);
    adm.push('결과물 제출 요령',`- 제출물: ${!h1&&mo0||(q&&q.name)||(h1&&h1.t)||''}${fm?'(아래 서식)':''}${at?`, ${at.l} ${at.n}개`:''}`,`- 제출 방법: 연수생 페이지 [과제] 탭에서 ${fm?'서식에 바로 작성':'작성'}${at?`, ${at.l} 파일 첨부 후 제출`:'하여 제출'}`,`- 제출 기한: ${o.due||'(과제를 올리면 채워짐)'}`)}
  if(k==='cer')adm.push('의전: 원장 지정석(명패) 마련, 내빈 소개 순서·호칭 사전 확인',`세부 식순 및 좌석 배치: ${e.title.replace(/ 및 .*$/,'')} 운영 계획으로 별도 수립`,'안전 관리: 사전 안전 교육, 행사장 비상 대피 동선 안내');
  else if(out0)adm.push(...(grp.length>1&&P.length===1&&/~/.test(P[0].split('[')[0].replace(/\d\d:\d\d~\d\d:\d\d/,''))?['세부 일정: 별도 운영 계획으로 수립']:[]),...(/현충|참배/.test(e.title)?['의전: 원장 참배 순서 사전 확인, 화환·방명록 문구 사전 준비']:[]),'이동 방법: 세부 일정 확정 후 별도 안내','안전 관리: 사전 안전 교육, 이동 및 현장 프로그램 운영 시 인솔자 관리');
  if(adm.length)o.secs.push({h:'행정사항',li:adm});
  return o}
// ---------- 강사구성: 그 달 강사를 한 분씩 세어 등급별로 ----------
const INNER=/교육청|교육지원청|교육연수원|율곡연수원|교육연구원|교육정보|정보기록원|^기록원|교육복지|생명안전교육원|안전교육관|유치원|초등학교|중학교|고등학교|학교$|[초중고]$|도서관|본청|도교육청|기획관|담당관|과장$|장학|내부지도강사/;
const SKIP=/^(교수요원|연수생 주도|자치회|K-MOOC|원격 콘텐츠|연수생|경기도 지식|미정)$/;
const GRD=['특별Ⅰ','특별Ⅱ','일반Ⅰ','일반Ⅱ','보조'];
// memo = 앱에 기억해 둔 등급 {이름:{g,io}}, X.rooms = 초빙 포털 방 {방 id: {fee:{grade}, lecOrg}}
function people(g,ym,memo,X){const rooms=X&&X.rooms,out=new Map(),by={},add=(name,org,role,n,r,t)=>{if(!name||SKIP.test(name))return;const p=out.get(name)||{name,org:org||'',role,n:1,r:'',ts:[]};if(org&&!p.org)p.org=org;if(n>p.n)p.n=n;if(r)p.r=r;if(!p.ts.includes(t))p.ts.push(t);if(role==='보조')p.role=role;out.set(name,p)};
  for(const {date,ss} of days(g,ym))for(const {s} of ss){const L=A.lecById(s.id,g);if(L)(by[s.id]=by[s.id]||{t:L.t,cs:[]}).cs.push(crew(s,g,date,X))}
  // 이름을 모르는 분은 그 강좌 첫 강사에 얹어 셈
  for(const {t,cs} of Object.values(by)){const c=join(cs),m=men(c);m.forEach((p,i)=>add(p.name,p.org,p.role,i?1:1+c.more,p.r,t));if(!m.length&&c.more){const k=cutI(c.lb||'강사');add(k.name,k.org,'',c.more,'',t)}
    for(const {t:x} of c.a)if(x&&!SKIP.test(x)){const k=cutI(x);if(/강사진|콘텐츠|해설사|연맹|협회|업회$/.test(k.name))add(x,x,'',1,'',t);else add(k.name,k.org,'',1,'',t)}}
  const L=[...out.values()].map(p=>{const k=(memo||{})[p.name]||{},r=rooms&&rooms[p.r],fg=r&&r.fee&&r.fee.grade,org=(r&&r.lecOrg)||p.org;
    let gr=k.g||'',src=k.g?'정함':'';if(!gr&&fg&&(GRD.includes(fg)||fg==='진행')){gr=fg;src='포털'}if(!gr&&p.role==='보조'){gr='보조';src='역할'}
    return {...p,org,g:gr,src,io:k.io||(INNER.test(org.replace(/\s/g,''))?'내부':'외부')}});
  // 등급을 모르는 분은 같은 강좌를 함께 맡은 강사와 같게(그 강좌 강사들의 등급이 하나일 때만)
  const g0=new Map(L.map(p=>[p.name,p.g]));for(const p of L)if(!p.g){const v=uniq(Object.values(by).flatMap(({cs})=>{const n=names(join(cs));return n.length>1&&n.includes(p.name)?n.map(z=>g0.get(z)):[]})).filter(z=>GRD.includes(z)&&z!=='보조');if(v.length===1){p.g=v[0];p.src='같은 강좌'}}
  return L}
const slot=p=>p.g==='특별Ⅰ'?0:p.g==='특별Ⅱ'?1:p.g==='보조'?6:p.g==='일반Ⅰ'?(p.io==='내부'?4:2):p.g==='일반Ⅱ'?(p.io==='내부'?5:3):-1;
function staff(ps,prof){const v=Array(8).fill(0);let no=0;for(const p of ps){if(p.g==='빼기'||p.g==='진행')continue;const k=slot(p);if(k<0)no+=p.n;else v[k]+=p.n}v[7]=prof;return {v,no}}
// ---------- 3. 중점 운영 현황: 써 둔 글이 없을 때의 초안(역량별 강좌 모음. 한 줄에 들어가는 만큼씩 두 줄까지) ----------
function focusAuto(g,ym){const by={};for(const e of courses(g,ym)){const f=fName(e.xs[0].s);if(!f||/행정/.test(f)||/자치회/.test(e.title))continue;(by[f]=by[f]||[]).push([e.title,e.xs.reduce((t,x)=>t+dur(x.s),0)])}
  const fi=uniq(A.fields().map(x=>x.name)),R=Object.entries(by).sort((a,b)=>fi.indexOf(a[0])-fi.indexOf(b[0])).map(([f,l])=>{const o=[];let i=0;for(;i<l.length;i++){const t=l[i][0],z=o[o.length-1];if(z&&wid([...z,t].join(', '))<=29.5)z.push(t);else if(o.length<2)o.push([t]);else break}return {f,o,cut:i<l.length}});
  let n=R.reduce((a,x)=>a+1+x.o.length,0);const w2=x=>wid(x.o[1].join(', '));for(const x of R.filter(x=>x.o.length>1).sort((a,b)=>w2(a)-w2(b)))if(n>16){x.o.pop();x.cut=true;n--} // 모두 16줄 안(2쪽에 다 들어감): 짧은 둘째 줄부터 '등'으로
  return R.map(({f,o,cut})=>({t:f+' 분야 운영',s:o.map((z,i)=>{if(!cut||i<o.length-1)return z.join(', ');while(z.length>1&&wid(z.join(', ')+' 등')>30)z.pop();return z.join(', ')+' 등'})}))}
/* ---------- 사람이 쓴 글 합치기 ----------
   get(열쇠) = '세부계획' 탭의 값. 값 = {x: 글, a: 저장할 때의 자동 글, d: 1이면 초안(아직 사람이 안 봄)}
   줄마다 비교해, 사람이 안 고친 줄(저장 때 자동 글과 같은 줄)은 지금 일정에 맞춘 자동 글로 바꿉니다. 새로 생긴 자동 줄은 안 고친 줄이 남아 있을 때만 붙입니다. */
function live(v,now){if(!v||v.x==null)return clone(now);if(!Array.isArray(v.x)||!Array.isArray(v.a))return clone(v.x);
  const out=[];let hit=0;v.x.forEach(l=>{const i=v.a.findIndex(z=>same(z,l));if(i<0)out.push(l);else{hit=1;if(now[i]!=null&&now[i]!=='')out.push(now[i])}});if(hit)for(let i=v.a.length;i<now.length;i++)if(now[i])out.push(now[i]);return clone(out)}
const swapG=(o,a,b)=>JSON.parse(JSON.stringify(o).replace(new RegExp(`(제?)${a}기(?!\\s*[,·]\\s*\\d+기)`,'g'),`$1${b}기`)); // '(15기,16기)'처럼 같이 적은 곳은 그대로
const prevG=g=>String(+g-1),twin=(g,ym)=>{const i=(A.MONTHS[g]||[]).indexOf(ym),p=A.MONTHS[prevG(g)];return i>=0&&p?p[i]:''};
// 고친 글의 출처까지: {v: 값, from: ''(자동)|'mine'|'draft'|'prev'(지난 기수 글)}
function pick(get,g,ym,name,auto,o){o=o||{};const k=`${g}|${ym}|${name}`,m=get(k);if(m&&m.x!=null)return {k,v:live(m,auto),from:m.d?'draft':'mine',auto:clone(auto)};
  if(o.inherit!==false){const p=prevG(g),t=ym?twin(g,ym):'',q=(!ym||t)&&A.MONTHS[p]?get(`${p}|${t}|${name}`):null;if(q&&q.x!=null)return {k,v:swapG(q.x,p,g),from:'prev',auto:clone(auto)}}
  return {k,v:clone(auto),from:'',auto:clone(auto)}}
/* ---------- 지난 기수 글을 이번 기수에 맞추기 ----------
   지난 기수 날짜는 그날 그 시각에 있던 강좌를 찾아, 이번 기수에서 같은 강좌의 같은 차례 날로 바꿉니다. 못 찾으면 '(날짜 채우기)'로 두어 점검표에 걸리게 하고,
   글 속 괄호가 날짜뿐이면 괄호째 뺍니다. I = {p:지난 기수, g:이번 기수, ids:먼저 볼 강좌 ID} */
const lecDays=(g,id)=>{const o={};for(const m of A.MONTHS[g]||[])for(const {date,ss} of days(g,m))for(const {s} of ss)if(s.id===id)(o[date]=o[date]||[]).push(s);return o};
const rng=v=>[Math.min(...v.map(s=>mins(s.st)??1e4)),Math.max(...v.map(s=>mins(s.en)??0))],hm=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
function moveD(I,mo,da,o){const ym=(A.MONTHS[I.p]||[]).find(m=>+m.slice(5)===+mo);if(!ym)return null;const date=`${ym}-${String(da).padStart(2,'0')}`,x=days(I.p,ym).find(q=>q.date===date);if(!x)return null;const tx=flat(o.txt);
  const hit=x.ss.map(({s})=>{const k=o.a==null?0:Math.max(0,Math.min(o.b,mins(s.en)??0)-Math.max(o.a,mins(s.st)??0)),t=flat(s.t);return {s,w:!s.id||o.a!=null&&!k?0:((I.ids||[]).includes(s.id)?1e4:0)+(t.length>3&&tx.includes(t)?5e3:0)+k}}).filter(q=>q.w>0).sort((a,b)=>b.w-a.w)[0];if(!hit)return null;
  const a=lecDays(I.p,hit.s.id),b=lecDays(I.g,hit.s.id),d=Object.keys(b).sort()[Object.keys(a).sort().indexOf(date)];return d?{date:d,old:rng(a[date]),now:rng(b[d]),h:b[d].reduce((t,s)=>t+dur(s),0)}:null}
const DX='(?:\\d{4}\\. )?\\d{1,2}\\. \\d{1,2}\\.(?:\\([일월화수목금토]\\))?(?:\\s*~\\s*(?:\\d{1,2}\\. )?\\d{1,2}\\.(?:\\([일월화수목금토]\\))?)?',DXP=new RegExp(`\\s?\\((${DX}(?:\\s*,\\s*${DX})*)\\)`,'g'),DXG=new RegExp(DX,'g');
function mapL(l,I){const one=z=>{const m=/^(\d{4}\. )?(\d{1,2})\. (\d{1,2})\.(\(.\))?(?:\s*~\s*(?:(\d{1,2})\. )?(\d{1,2})\.(\(.\))?)?$/.exec(z);if(!m)return null;const a=moveD(I,m[2],m[3],{txt:l}),b=m[6]?moveD(I,m[5]||m[2],m[6],{txt:l}):a;if(!a||!b)return null;
    return (m[1]?a.date.slice(0,4)+'. ':'')+(m[4]?dw(a.date):dot(a.date))+(m[6]?'~'+(M(b.date)===M(a.date)?Dd(b.date)+'.':dot(b.date))+(m[7]?`(${wd(b.date)})`:''):'')};
  return String(l).replace(DXP,(z,q)=>{const v=q.match(DXG).map(one);return v.every(Boolean)?`${z[0]===' '?' ':''}(${v.join(', ')})`:''}).replace(DXG,(z,i,t)=>/\($/.test(t.slice(0,i))?z:one(z)||'(날짜 채우기)')}
function mapT(z,a,n,I){const gs=t=>{const o=[];for(const r of t||[])if(r[0]||!o.length)o.push([r]);else o[o.length-1].push(r);return o},k0=v=>[].concat(v[0][0]||[])[0]||'',nd=t=>{const m=/^(\d+)\. (\d+)\./.exec(t);return m?+m[1]*100+ +m[2]:9999},ng=gs(n),ag=gs(a),used=new Set();
  const out=gs(z).map(v0=>{const v=clone(v0),c=[].concat(v[0][0]||[]),m=/^(\d{1,2})\. (\d{1,2})\.\([일월화수목금토]\)$/.exec(c[0]||''),R=v.map(r=>/^(\d\d?:\d\d)~(\d\d?:\d\d)/.exec(r[1]||'')).filter(Boolean);
    const q=m&&moveD(I,m[1],m[2],{a:R.length?mins(R[0][1]):null,b:R.length?mins(R[R.length-1][2]):null,txt:v.map(r=>[].concat(r[2]||'').join(' ')).join(' ')});if(!q){v[0][0]=['(날짜 채우기)'];return v}
    const k=dw(q.date),ni=ng.find(w=>k0(w)===k),ai=ag.find(w=>k0(w)===c[0]);used.add(k);if(ni&&ai&&same(ai.map(r=>r.slice(1)),v.map(r=>r.slice(1))))return clone(ni); // 손대지 않은 날은 지금 자동 글 그대로
    v[0][0]=[k,...c.slice(1).map(y=>/^\[[\d.]+h\]$/.test(y)?`[${fmtH(q.h)}h]`:y)];
    if(!same(q.old,q.now)){if(v.length===1)v[0][1]=`${hm(q.now[0])}~${hm(q.now[1])}${/\[[\d.]+h\]$/.test(v[0][1])?`[${fmtH(q.h)}h]`:''}`;else v.forEach((r,i)=>{r[1]=i?'':'(시간 채우기)'})}return v});
  if(ng.length>ag.length)for(const w of ng)if(!used.has(k0(w)))out.push(clone(w));
  return out.map((v,i)=>[nd(k0(v)),i,v]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).flatMap(x=>x[2])}
// 글 한 줄이 어느 강좌 이야기인지: 강좌 이름·세부 주제의 앞머리(또는 절반 넘게)가 네 글자 넘게 겹치거나 장소 이름이 그대로 든 곳을 긴 것부터. [{at,n,es:[강좌…]}]
const nz=s=>{let t='',st=1;const w=new Set();for(const c of String(s||''))if(/[\s·,.~()\-'"‘’“”]/.test(c))st=1;else{if(st)w.add(t.length);st=0;t+=c}return {t,w}}; // 띄어쓰기를 뺀 글과 낱말이 시작하는 자리
function over(a,b){let n=0,at=0,bt=0,p=[];for(let i=0;i<a.length;i++){const q=[];for(let j=0;j<b.length;j++)if(a[i]===b[j]){q[j]=(p[j-1]||0)+1;if(q[j]>n){n=q[j];at=i-n+1;bt=j-n+1}}p=q}return [n,at,bt]}
function about(l,es){const a=nz(l),c=[],o=[];for(const e of es)for(const [t,k] of [...uniq([e.title,...e.xs.map(x=>A.subT(x.s))]).map(t=>[t,4]),...uniq(e.xs.flatMap(x=>extL(x.s)).map(cleanP)).map(t=>[t,3])]){const z=nz(t),[n,at,bt]=over(a.t,z.t);if(n===z.t.length?n>=k:n>3&&(n>4||a.w.has(at))&&z.w.has(bt)&&(!bt||n*2>=z.t.length))c.push({e,n,at})}
  for(const x of c.sort((p,q)=>q.n-p.n)){const y=o.filter(z=>x.at<z.at+z.n&&z.at<x.at+x.n);if(!y.length)o.push({at:x.at,n:x.n,es:[x.e]});else if(y.length===1&&y[0].at===x.at&&y[0].n===x.n&&!y[0].es.includes(x.e))y[0].es.push(x.e)}return o}
/* 지난 기수의 이 달 글을 빌려 온 중점: 날짜를 맞추고, 이번 달에 없는 강좌 이야기뿐인 줄은 뺌. 일부만 없는 줄은 두고 그 강좌를 gone에 적어 점검표로.
   남은 줄이 절반이 안 되면 쓰지 않고 강좌 이름 초안으로 */
function focusFit(f,g,ym){const p=prevG(g),I={p,g},es=courses(p,twin(g,ym)).map(e=>({...e,title:swapG(e.title,p,g)})),cs=courses(g,ym),has=e=>cs.some(c=>c.id===e.id||c.title===e.title||over(nz(c.title).t,nz(e.title).t)[0]>=8),gone=[],look=l=>{const a=about(l,es),no=a.filter(z=>!z.es.some(has));return [no.length>0&&no.length===a.length,no.map(z=>z.es[0].title)]};let n=0,k=0;
  const v=f.v.map(x=>{const s0=x.s||[],s=s0.filter(y=>{n++;const [out,no]=look(y);if(out)return false;k++;gone.push(...no);return true}),[out,no]=look(x.t);if(!s.length&&(s0.length||out))return null;gone.push(...no);return {t:mapL(x.t,I),s:s.map(y=>mapL(y,I))}}).filter(Boolean);
  if(k*2<n||!v.length){f.v=clone(f.auto);f.from=''}else{f.v=v;f.gone=uniq(gone)}return f}
/* 상자 고친 글 = {x:1이면 뺌, on:1이면 규칙과 상관없이 넣음, t:제목, r:{줄 번호:[글…]}, rl:{줄 번호: 이름}, s:[소제목 묶음…], f:0이면 양식 뺌·글자면 서식 ID,
   ra·sa: 저장할 때의 자동 글(줄·묶음)}. 지난 기수 상자를 빌려 올 때(I)는 기간·장소·날짜를 이번 기수 것으로 */
const DATE=/\d{1,2}\. \d{1,2}\.\s*\(/;
function secMix(v,b,I){if(!Array.isArray(v.s))return clone(b.secs);
  const sa=v.sa||[],by=(l,x)=>l.find(q=>q.h===x),pure=z=>!!by(sa,z.h)&&same(z,by(sa,z.h)),kp=v.s.filter(z=>by(b.secs,z.h)||!pure(z)||I&&z.moo);
  const out=kp.map(z0=>{const z=clone(z0),n=by(b.secs,z.h),a=by(sa,z.h);if(I&&n&&pure(z0))return clone(n);
    if(I&&z.t)z.t=mapT(z.t,a&&a.t,n&&n.t,I);if(n)for(const f of I?['li','moo']:['li','t','moo'])if(z[f]&&a&&a[f]&&n[f])z[f]=live({x:z[f],a:a[f]},n[f]);
    if(z.li)z.li=z.li.map(l=>{const h=l.split(':')[0],q=l.includes(':')&&n&&(n.li||[]).find(y=>y.split(':')[0]===h),due=/^-\s*제출 기한/.test(l);if(!I)return q&&due&&v.due&&l.includes(v.due)&&b.due?q:l;return q&&(due||DATE.test(l))?q:due?'- 제출 기한: (과제를 올리면 채워짐)':mapL(l,I)});
    return z});
  // 저장한 뒤에 저절로 생긴 묶음을 끼워 넣음. 지난 기수 상자를 빌려 온 것이면 행정사항만(빠진 묶음이 있으면 그 자리도)
  if(v.sa)b.secs.forEach((n,i)=>{if(by(v.s,n.h)||by(sa,n.h)||I&&n.h!=='행정사항'&&kp.length===v.s.length)return;const at=q=>q?out.findIndex(z=>z.h===q.h):-1,pv=at(b.secs.slice(0,i).reverse().find(q=>at(q)>=0)),nx=at(b.secs.slice(i+1).find(q=>at(q)>=0));out.splice(n.h==='행정사항'?out.length:pv>=0?pv+1:nx>=0?nx:0,0,clone(n))});
  return out}
/* 상자에서 이름이 '강 사'인 줄과 '참여 선배(8명): 홍길동, …' 같은 글: 지난 기수 상자를 빌려 왔으면 이번 기수 강사로(모르면 '(강사 이름 채우기)'),
   이번에 적은 글에 '외 N명'이 남아 있으면 전원 이름으로. C0(줄 이름) = 그 상자 강좌의 강사(여러 강좌를 묶은 상자면 줄 이름과 이름이 비슷한 강좌의 강사) */
const full=(x,a)=>{const p=ppl(x),q=typeof a==='string'?ppl(a):a;return p.more>0&&!q.more&&men(q).length>=men(p).length+p.more&&names(p).every(n=>names(q).includes(n))};
function boxCast(o,C0,I){const no='(강사 이름 채우기)',C=C0(),ok=!C.more&&men(C).length>0;
  for(const r of o.rows)if(r[0].replace(/\s/g,'')==='강사'){const t=r[1].join('\n'),e=/[^\s(]\s*(\((?!분반|보조)[^()]*\))\s*$/.exec(t);if(I?1:ok&&full(t,C)){r[1]=ok?wrap(parts(C,1),31,wid):[no];if(ok&&!I&&e)r[1][r[1].length-1]+=e[1]}}
  for(const z of o.secs)if(z.li)z.li=z.li.map(l=>{const m=/^((?:-\s*)?[^:]{2,24}):\s*(.+)$/.exec(l);if(!m)return l;const C=C0(m[1]),ok=!C.more&&men(C).length>0,p=ppl(m[2]),n=men(p).length;if(I?n+p.more<2||same(names(p),names(C)):!(ok&&n&&full(m[2],C)))return l;return `${m[1].replace(/\s*\(\d+명\)$/,ok?`(${men(C).length}명)`:'')}: ${ok?(men(p).some(q=>q.org)?parts(C,1):names(C)).join(', '):no}`})}
function boxMix(b,v,I,C){const o=clone(b);if(v){if(v.t)o.title=v.t;for(const i of Object.keys(v.r||{})){if(I&&(i==='2'||i==='3'))continue;if(o.rows[i])o.rows[i][1]=clone(v.r[i])}for(const i of Object.keys(v.rl||{}))if(o.rows[i])o.rows[i][0]=v.rl[i];
    o.secs=secMix(v,b,I);if(v.f===0)o.forms=[];if(C)boxCast(o,C,I)}
  return o}
/* 지난 기수 계획에 있던 상자 [[이름, 강좌 ID, 몇째 달부터(0=첫 달)]…]. 지난 기수도 이 화면으로 만들었으면 그 기수의 상자에서 뽑고, 아니면 '세부계획' 탭 '{기수}||상자'에 적어 둔 목록.
   1분마다 다시 뽑음(글을 치는 동안 되풀이해 셈하지 않게) */
let PB={k:'',at:0,v:[]};
function prevBox(g,get,HW,n){const p=prevG(g),ms=A.MONTHS[p];if(!ms)return (get(`${p}||상자`)||{}).x||[];if(PB.k===p&&Date.now()-PB.at<6e4)return PB.v;const v=[],has=new Set();
  ms.forEach((m,i)=>{for(const b of boxes(p,m,get,HW,n))if(b.on&&!has.has(b.id)){has.add(b.id);v.push([b.box.title,b.id,i])}});PB={k:p,at:Date.now(),v};return v}
// 이 강좌가 그 몇째 달부터 처음 나오는 달인가(지난 기수에 있던 상자가 빠졌는지는 그 달에 한 번만 물음)
const hasL=(g,m,id)=>days(g,m).some(d=>d.ss.some(x=>x.s.id===id)),firstM=(g,ym,id,i)=>{const ms=A.MONTHS[g]||[],k=ms.indexOf(ym);if(k<(i||0))return false;for(let j=i||0;j<k;j++)if(hasL(g,ms[j],id))return false;return true};
// 여러 달에 걸친 강좌(1인 1특기, 정책연구활동)를 한 상자에: 저장 값에 all:1 또는 all:[강좌 ID…]
const allXs=(g,e,a)=>{const ids=Array.isArray(a)?a:[e.id];return {...e,many:ids.length>1,whole:1,xs:(A.MONTHS[g]||[]).flatMap(m=>days(g,m).flatMap(({d,ss})=>ss.filter(x=>ids.includes(x.s.id)).map(x=>({...x,mode:d.mode||''}))))}};
// 지난 기수에서 이 강좌 상자에 쓴 글(그 강좌가 나오는 첫째 달은 첫째 달끼리, 둘째 달은 둘째 달끼리). 기수 번호와 연수생 수도 바꿔서
// 지난 기수보다 여러 달에 걸치면(au: 저절로 들어오는 상자일 때만) 지난 기수 마지막 달에 쓴 글
function prevV(g,ym,id,get,au){const p=prevG(g);if(!A.MONTHS[p]||/^t:/.test(id))return null;const a=lecMs(p,id),m=a[lecMs(g,id).indexOf(ym)],l=m||(au?a[a.length-1]:''),q=l?get(`${p}|${l}|행사:${id}`):null;return q&&q.x&&(m||!q.x.x&&!q.x.all)?swapN(swapG(q.x,p,g),p,g,get):null}
const swapN=(o,p,g,get)=>{const a=(get(`${p}||인원`)||{}).x,b=(get(`${g}||인원`)||{}).x;return a&&b&&a!==b?JSON.parse(JSON.stringify(o).replace(new RegExp(`(^|\\D)${a}명`,'g'),`$1${b}명`)):o};
function boxes(g,ym,get,HW,n,X){const out=[],p=prevG(g),noH=(get('공통||과제없음')||{}).x||{},pv=prevBox(g,get,HW,n);
  for(const e of courses(g,ym)){const nm='행사:'+e.id,k=`${g}|${ym}|${nm}`,mine=get(k),kd=kind(g,e,HW),auto=kd&&kd!=='self',pr=mine?null:prevV(g,ym,e.id,get,auto),v=(mine&&mine.x)||pr||null;
    const E=v&&v.all?allXs(g,e,v.all):e,b=boxAuto(g,E,kd||'etc',HW,n,v?v.f===0?0:typeof v.f==='string'?v.f:'':''),on=v?!v.x&&!!(auto||v.on||v.t||v.s||v.r):!!auto,w=!on&&!(v&&v.x)&&pv.find(z=>z[1]===e.id&&firstM(g,ym,e.id,z[2]));
    out.push({k,id:e.id,title:e.title,first:e.xs[0].date,kind:kd,on,ask:(kd==='self'||kd==='rem')&&!noH[e.id]&&!b.forms.length&&!b.hw&&!(v&&v.x),was:w?w[0]:'',auto:b,box:boxMix(b,v,pr?{p,g,ids:Array.isArray(v.all)?v.all:[e.id]}:null,X&&(lb=>{const c=lb&&E.many?uniq(E.xs.map(x=>x.s.id)).map(id=>[lcs((A.lecById(id,g)||{}).t,lb),id]).sort((a,b)=>b[0]-a[0])[0]:null;return cast(g,c&&c[0]>=4?{...E,xs:E.xs.filter(x=>x.s.id===c[1])}:E,X)})),from:mine?(mine.d?'draft':'mine'):pr?'prev':'',v:v||{}})}
  return out}
const cast=(g,e,X)=>join(e.xs.map(x=>crew(x.s,g,x.date,X)));
// 강의 목록 메모에 '강사: 홍길동, 김철수(14기)'처럼 전원 이름이 적혀 있으면 그 글
const memoCast=(L,c)=>{const v=say(c,1);for(const l of linesOf(L&&L.memo)){const m=/^강사(?: ?정보)?\s*:\s*(.+)$/.exec(l),t=m&&m[1].replace(/\s*\((?:\d+기|협의 ?중|추천|예정)[^()]*\)/g,'').trim();if(t&&full(v,t))return t}return ''};
// [강사 명단] 창에 띄울 강좌: 강사를 부르는 강좌마다 c 지금 강사, c0 = [강사 명단]에 적은 글을 빼고 모은 강사
const casts=(g,ym,X)=>courses(g,ym).filter(e=>e.L&&!A.noInv(e.L)).map(e=>({id:e.id,t:e.title,ds:uniq(e.xs.map(x=>x.date)),c:cast(g,e,X),c0:cast(g,e,{rooms:X.rooms})})).filter(r=>r.c0.more||r.c0.a.some(p=>p.name||!SKIP.test(p.t)));
/* 표 칸에 고쳐 적은 강사 글 x, 저장할 때의 자동 글 a, 지금 자동 글 now. 자동 글에 이름이 더해지기만 했거나 같은 분들이면 '일정이 바뀐 칸'으로 알리지 않음 */
const sameP=(a,b)=>{const p=ppl(a),q=ppl(b),f=c=>names(c).sort();return !p.more&&!q.more&&f(p).length>0&&same(f(p),f(q))};
const moved=(x,a,now)=>{if(a===now||x===now||sameP(x,now)||sameP(a,now))return false;const p=ppl(a);return !(p.more>0&&men(p).length&&names(p).every(n=>names(now).includes(n)))};
/* 문서 자료 모으기: get(열쇠), o={HW:과제, rooms:초빙 방}. 돌려주는 P = {D: mplan.js에 넘길 자료, F: 고칠 수 있는 칸들, B: 상자 후보, S: 강사 수, X: 강사 이름 모으는 자료} */
function compose(g,ym,get,o){o=o||{};const X={rooms:o.rooms,ros:(get(`${g}||명단`)||{}).x||{}},D=base(g,ym,X),F={},put=(id,p)=>{F[id]=p;return p.v},n=(get(`${g}||인원`)||get(`${prevG(g)}||인원`)||{}).x||'';
  D.team=put('팀',pick(get,'공통','','팀','연수3팀',{inherit:false}));D.made=put('작성',pick(get,g,ym,'작성',D.made,{inherit:false}));
  D.goal=put('목적',pick(get,'공통','','목적',[],{inherit:false}));D.basis=put('근거',pick(get,g,'','근거',[]));
  {const f=pick(get,g,ym,'중점',focusAuto(g,ym));if(f.from==='prev'){f.v=swapN(f.v,prevG(g),g,get);focusFit(f,g,ym)}D.focus=put('중점',f)}
  const nt=notes(g,ym);D.notes=put('각주',pick(get,g,ym,'각주',nt,{inherit:false})).filter(Boolean);F.각주.auto=nt;
  // 표 칸에서 고친 글(문서에서만). 일정이 바뀌어 저장 때 자동 글과 달라지면 old로 알려 줌
  const tc=(get(`${g}|${ym}|칸:일정`)||{}).x||{},lc=(get(`${g}|${ym}|칸:요목`)||{}).x||{},ac=get(`${g}|${ym}|보조`),old=[];
  for(const d of D.days)for(const x of d.items||[]){x.auto=clone(x.seg);x.seg=x.seg.map((s,j)=>{const c=tc[`${x.k}@${j}`];if(!c)return s;const v=full(c.x[1],s[1])?[c.x[0],s[1]]:c.x;if(c.a[0]!==s[0]&&v[0]!==s[0]||moved(v[1],c.a[1],s[1]))old.push({w:'일정',k:`${x.k}@${j}`,now:s,x:v});return v})}
  for(const x of D.lects){x.auto={y:x.y,t1:x.t1,t2:x.t2,method:x.method};const c=lc[x.id||x.title];if(!c)continue;for(const f of ['y','t1','t2','method'])if(c[f]){const T=v=>[].concat(v||'').join('\n'),tt=f==='t1'||f==='t2',v=tt&&full(T(c[f].x),T(x[f]))?x[f]:c[f].x;if(tt?moved(T(v),T(c[f].a),T(x[f])):!same(c[f].a,x[f]))old.push({w:'요목',k:(x.id||x.title)+'@'+f,now:x[f],x:v,t:x.title});x[f]=v}}
  F.보조={k:`${g}|${ym}|보조`,auto:D.assist,v:ac&&ac.x?ac.x:D.assist,from:ac&&ac.x?'mine':''};D.assist=F.보조.v;
  const memo=(get('공통||등급')||{}).x||{},prof=(get('공통||교수요원')||{}).x??3;let S=null;
  // 적은 뒤로 등급만 더 알게 된 것이면(전체 사람 수가 같고 어느 등급도 적은 수를 넘지 않으면) 강사가 바뀐 것이 아님
  const fits=(x,au)=>{const n=v=>v.slice(0,7).reduce((a,b)=>a+(+b||0),0);return n(x)===n(au.v)+au.no&&au.v.every((c,i)=>c<=(+x[i]||0))};
  for(const m of D.months){const ps=people(g,m.ym,memo,X),au=staff(ps,prof),v=get(`${g}|${m.ym}|강사수`);m.staff=v&&v.x?v.x:au.v;if(m.ym===ym)S={ps,auto:au.v,no:au.no,v:m.staff,from:v&&v.x?(v.d?'draft':'mine'):'',k:`${g}|${ym}|강사수`,old:!!(v&&v.x&&v.a&&!same(v.a,au.v)&&!fits(v.x,au))}}
  const B=boxes(g,ym,get,o.HW,n,X);for(const b of B)if(b.on&&b.from==='mine')for(const [i,a] of Object.entries(b.v.ra||{}))if(b.v.r&&b.v.r[i]&&!same(a,b.auto.rows[i][1]))old.push({w:'행사',k:b.id+'@'+i,now:b.auto.rows[i][1],x:b.v.r[i],t:b.title});D.p3=B.filter(b=>b.on).map(b=>b.box);
  return {D,F,B,S,X,old,n,n0:!get(`${g}||인원`)}}
// 결재 본문(내부결재): 14기 월별 계획 결재 글과 같은 짜임. 근거 마지막 두 줄(운영계획 수립, 심의위원회 결과)을 관련 문서로
function letter(D){const q=(D.basis||[]).slice(-2).map(x=>{const m=/^(.*)\(([^()]*?-\d+),\s*([^()]*)\)$/.exec(x);return m?`${m[2]}(${m[3].trim()})「${m[1].trim()}」`:x}),ga='가나다라';
  return {title:`제${D.g}기 6급 미래인재 성장과정 ${D.month}월 세부운영계획 수립`,body:['1. 관련',...q.map((x,i)=>`  ${ga[i]}. ${x}`),`2. 제${D.g}기 6급 미래인재 성장과정 ${D.month}월 세부 추진 운영계획을 붙임과 같이 수립하여 운영하고자 합니다.`,'',`붙임  ${D.month}월 세부 추진 운영계획 1부.  끝.`].join('\n')}}
// 글 속 강좌 이름 찾기(긴 이름부터)
const titles=g=>uniq((A.lec[g]||[]).map(x=>x.t)).filter(t=>t.length>=4).sort((a,b)=>b.length-a.length);
window.MPA={ppl,men,names,say,parts,cell,crew,cast,casts,full,memoCast,isNm,JOB,mapL,moveD,hwPrev,extL,memoOut,prevBox,SKIP,days,month,base,notes,courses,kind,boxAuto,boxMix,boxes,people,staff,slot,focusAuto,compose,letter,live,pick,span,titles,mIdx,hwFor,hwForm,formById,formD,dueT,period,METHS,GRD,form,dot,sl,wd,dw,josa,uniq,inst,fName,two,wid,same,clone,twin,prevG,swapG,DT,NM};
})();

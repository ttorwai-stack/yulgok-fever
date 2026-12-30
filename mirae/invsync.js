/* (12.30 사용자) "강사 초빙과 일정은 완전 연동 시스템이어야" "일정 없는 초빙은 별도로 남아 있을 수 없고 결국 일정에 연동" "같은 차시 강사 여러 명 초빙했으면 분임"
   초빙 포털에서 만든 미래인재 초빙을 일정과 잇습니다. 하는 일은 네 가지입니다.
   1) 일정 앱에서 시작하지 않은 초빙도 날짜·시간이 겹치는 강좌에 잇기(강사 대장 배정 → 잠금·준비 체크·강좌명이 함께 움직임)
   2) 초빙한 강사 이름을 일정의 강사 칸에 적기. 같은 차시에 여럿이면 분임 묶음으로. 앞에 적혀 있던 분은 지우지 않고 다음 순위로(차시 칸이면 강좌 메모에) 남김
   3) 그 시간에 일정이 없으면 교시를 만들기
   4) 저절로 정하면 안 되는 것(같은 강사 초빙이 두 건, 그 시간에 다른 강좌가 있음 등)은 손대지 않고 초빙 현황 창에 보여 주기
   plan = 무엇을 할지만 셈(읽기), run = 실제로 함. 강사에게 나가는 것은 없습니다. */
(function(){
const A=window.MIRAE;if(!A)return;const {mins,linesOf,insParse,esc}=A;
const SINCE='2026-12-30T07:17:00Z'; // 이 규칙을 정한 때. 그전에 만든 초빙은 이미 이어진 다른 강사가 있으면 분임으로 묶지 않고 물어봄
const ALIVE=['proposed','accepted','confirmed','docs_requested','docs_submitted'],PL=/강사진|미정|^교수요원$|섭외|추후/;
const md=d=>`${+d.slice(5,7)}.${+d.slice(8,10)}.`,nz=s=>String(s||'').replace(/\([^)]*\)/g,'').replace(/[^0-9A-Za-z가-힣]/g,'').toLowerCase();
const person=n=>String(n||'').replace(/\s*외\s*\d+\s*[명인].*$/,'').replace(/\(.*?\)/g,'').trim();
const last=v=>{const w=person(v).split(/\s+/);return w[w.length-1]||''},same=(v,n)=>last(v)===last(n)&&!!last(n);
const gram=s=>{const o=new Set();for(let i=0;i<s.length-1;i++)o.add(s.slice(i,i+2));return o};
function like(c,t){const b=nz(t);if(!b)return false;return [nz(c),nz(String(c||'').split('_')[0])].some(a=>{if(a.length<2)return false;if(a.includes(b)||a.length>2&&b.includes(a))return true;const x=gram(a),y=gram(b),n=[...x].filter(q=>y.has(q)).length;return 2*n/(x.size+y.size)>=.6})}
const hit=(q,s)=>{const a=mins(q.start),b=mins(q.end),c=mins(s.st),d=mins(s.en);return a!=null&&b!=null&&c!=null&&d!=null&&a<d&&c<b};
const cohort=d=>{for(const g of Object.keys(A.MONTHS))if(A.MONTHS[g].includes(String(d).slice(0,7)))return g;return ''};
const STG={proposed:1,accepted:2,confirmed:3,docs_requested:4,docs_submitted:5};

function plan(rooms,ov,g){
  const P={g,link:[],text:[],slot:[],hold:[],ghost:[]},on={},cnm=c=>c&&(c.L.t||'');
  for(const k of Object.keys(ov||{})){const [h,id]=k.split('|');for(const x of ov[k])if(x.r)on[x.r]={g:h,id}}
  const mine=rooms.filter(r=>/미래인재/.test(r.trainingName||'')).map(r=>({r,ss:(r.sessions||[]).filter(s=>s.date&&mins(s.start)!=null&&mins(s.end)!=null)}))
    .filter(o=>o.ss.length&&cohort(o.ss[0].date)===g);
  const C={},days=Object.fromEntries(A.allDays(g));for(const a of Object.values(A.crsSeq(g))){const L=a[0].x.id&&A.lecById(a[0].x.id,g);if(L)C[L.id]={L,a}}
  const at=s=>{const d=days[s.date];return d&&!d.hol?(d.s||[]).filter(x=>hit(s,x)):null};
  const live=mine.filter(o=>ALIVE.includes(o.r.status)),hold=(o,why,t,id)=>P.hold.push({id:o.r.id,name:o.r.lecName,course:o.r.courseName,date:o.ss[0].date,why,t,L:id||''});
  // 1) 어느 강좌인가
  for(const o of live){const w=on[o.r.id];if(w&&w.g===g){if(C[w.id])o.L=w.id;else o.lost=w.id;o.linked=true}}
  const order=live.filter(o=>!o.linked).sort((x,y)=>(STG[y.r.status]-STG[x.r.status])||(x.r.createdAt<y.r.createdAt?-1:1));
  for(const o of order){const near=[],none=[];let bad='';
    for(const s of o.ss){const v=at(s);if(!v){bad=bad||s.date;continue}if(!v.length)none.push(s);near.push(...v.map(x=>({x,s})))}
    if(bad){hold(o,'day',`${md(bad)}은 일정에 없는 날이거나 쉬는 날입니다`);continue}
    const ids=[...new Set(near.map(q=>q.x.id).filter(Boolean))],sim=ids.filter(i=>C[i]&&like(o.r.courseName,C[i].L.t));
    let id=sim[0]||'';
    if(!id&&!near.length){id=(Object.values(C).find(c=>nz(c.L.t)===nz(o.r.courseName))||{L:{}}).L.id||'new';}
    if(!id&&ids.length===1&&!none.length&&near.every(q=>(mins(q.s.end)-mins(q.s.start))<.75*(mins(q.x.en)-mins(q.x.st)))){id=ids[0];o.part=true} // 큰 교시 안의 한 순서(입교식 안의 축하 공연 등)
    if(!id){hold(o,'other',`그 시간 일정은 「${near.map(q=>q.x.t).filter((v,i,a)=>a.indexOf(v)===i).join('」, 「')}」입니다`,ids.length===1&&C[ids[0]]?ids[0]:'');continue}
    const peer=live.filter(p=>p!==o&&p.L===id&&p.ss.some(a=>o.ss.some(b=>a.date===b.date&&hit(a,{st:b.start,en:b.end}))));
    const dup=peer.find(p=>same(p.r.lecName,o.r.lecName));
    if(dup){hold(o,'dup',`${dup.r.lecName} 강사의 같은 강의 초빙이 하나 더 있습니다. 하나를 취소해 주세요`,id);continue}
    if(!o.part&&peer.length&&o.r.createdAt<SINCE){hold(o,'two',`같은 차시에 ${peer.map(p=>p.r.lecName).join(', ')} 강사 초빙이 이미 있습니다`,id);continue}
    o.L=id;const twin=live.find(p=>p!==o&&p.linked&&p.L===id&&p.r.lecT&&p.r.lecT===o.r.lecT);
    if(twin)P.ghost.push({g,id,o});else P.link.push(o)}
  // 2) 일정에 없는 시간
  for(const o of live.filter(o=>o.L&&!o.part)){const none=o.ss.filter(s=>{const v=at(s);return v&&!v.length});if(!none.length)continue;
    const c=C[o.L],mate=live.filter(p=>p.L===o.L&&p!==o),free=c?c.a.filter(q=>![o,...mate].some(p=>p.ss.some(s=>s.date===q.date&&hit(s,q.x)))):[];
    if(c&&o.linked&&none.length===1&&free.length===1&&c.a.length===o.ss.length)P.slot.push({o,s:none[0],from:free[0]});else for(const s of none)P.slot.push({o,s})}
  // 3) 강사 칸에 적을 이름
  const by={};for(const o of live)if(o.L&&C[o.L])(by[o.L]=by[o.L]||[]).push(o);
  for(const [id,os] of Object.entries(by)){const {L,a}=C[id],tl=linesOf(L.tc),ib=A.insOf(L),sb=A.subsOf(L),gone=mine.filter(o=>o.r.status==='cancelled'&&!os.some(p=>same(p.r.lecName,o.r.lecName))&&(on[o.r.id]||{}).id===id).map(o=>o.r.lecName),out=[],drop=new Map();let ch=false;
    a.forEach((q,n)=>{const raw=(ib[n]||tl[0]||'').trim(),v=os.filter(o=>o.ss.some(s=>s.date===q.date&&hit(s,q.x))),was=insParse(raw);out[n]=null;if(!v.length)return;
      const has=o=>was.some(p=>same(p.name,o.r.lecName)),add=v.filter(o=>!has(o)),bun=A.isBun(raw),rm=was.filter(p=>gone.some(x=>same(p.name,x))&&bun);if(!add.length&&!rm.length)return;
      const whole=add.some(o=>!o.part&&(o.linked?like(o.r.courseName,L.t)||!o.ss.some(s=>s.date===q.date&&hit(s,q.x)&&(mins(s.end)-mins(s.start))<.75*(mins(q.x.en)-mins(q.x.st))):true));
      let keep=was.filter(p=>!rm.includes(p));if(whole&&!bun){const off=keep.filter(p=>!v.some(o=>same(p.name,o.r.lecName)));keep=keep.filter(p=>!off.includes(p));off.forEach(p=>{const k=p.name;drop.set(k,[...(drop.get(k)||[]),q.date])})}
      const seen=new Set(),uq=add.filter(o=>{const k=last(o.r.lecName);if(seen.has(k))return false;seen.add(k);return true}).sort((x,y)=>last(x.r.lecName)<last(y.r.lecName)?-1:1);
      const lst=[...keep,...uq.map(o=>({name:[o.r.lecOrg,person(o.r.lecName)].filter(Boolean).join(' '),role:o.r.fee&&o.r.fee.grade==='보조'?'보조':'강사'}))],main=lst.filter(p=>p.role!=='보조'&&!PL.test(p.name));
      const many=main.length>1||bun;out[n]=lst.map(p=>p.name+(p.role==='보조'?'(보조)':many&&!PL.test(p.name)?'(분반)':'')).join(', ');ch=true});
    const noinv=A.noInv(L);if(!ch&&!noinv)continue;
    const nl={...L};if(noinv)nl.inv='';
    if(ch){const f=out.filter(x=>x!=null),one=f.length===a.length&&f.every(x=>x===f[0])&&!ib.some(Boolean)&&!/^교수요원(,|$)/.test(f[0]);
      if(one){const nm=insParse(f[0]);nl.tc=[f[0],...tl.filter(t=>!insParse(t).every(p=>nm.some(q=>same(q.name,p.name))))].slice(0,3).join('\n')}
      else{const N=Math.max(a.length,sb.length,ib.length),r=[];for(let n=0;n<N;n++){const p=out[n]!=null?out[n]:(ib[n]||''),s=sb[n]||'';r.push(s||p?(s||'-')+(p?' | '+p:''):'')}while(r.length&&!r[r.length-1])r.pop();nl.a=r.map(x=>x||'-').join('\n');
        const lines=[...drop].filter(([k])=>!PL.test(k)&&!tl.some(t=>same(t,k))).map(([k,d])=>`강사 바뀜(${d.map(md).join(', ')}): ${k} → ${os.map(o=>last(o.r.lecName)).join(', ')}`);if(lines.length)nl.memo=[L.memo,...lines].filter(Boolean).join('\n')}}
    P.text.push({id,t:L.t,was:L,L:nl})}
  return P}

const pc=async(fn,...a)=>{try{return await A.pcallBg(fn,...a)}catch(e){if(/만료/.test(e.message||''))return A.pcall(fn,...a);throw e}};
async function who(r){if(r.lecT)return r.lecT;const n=person(r.lecName),org=r.lecOrg||'',p={name:n,via:'강사 초빙 포털',orgs:org?[{org,pos:(r.fee&&r.fee.pos)||'',kind:'현재'}]:[]};
  let x=await pc('led_save',p);if(x&&x.t)return x.t;const d=(x&&x.dup)||[],h=d.filter(q=>org&&A.rvOrgOk(org,{orgs:(q.orgs||[]).map(z=>z.org||z).join(' ')+' '+(q.org||'')})),k=h.length===1?h[0]:!org&&d.length===1?d[0]:null;if(k)return k.t;
  if(!org)throw new Error(`${n} 강사가 대장에 여럿이라 고르지 못했습니다`);x=await pc('led_save',{...p,force:true});return x.t}
async function linkOne(g,o,n){const L=A.lecById(o.L,g);if(!L)return;const t=await who(o.r),rows=await pc('led_link',{g,L:o.L,t,title:L.t,y:L.y||'',f:L.f||'',dates:o.ss.map(s=>s.date),prevT:'',role:o.r.fee&&o.r.fee.grade==='보조'?'보조':n>1?'분반':'강사'});
  const w=(rows||[]).find(x=>x.t===t);if(!w)throw new Error('대장 배정을 만들지 못했습니다');if(w.room&&w.room!==o.r.id&&ALIVE.includes(w.roomSt))return;await pc('adm_saveRoom',{id:o.r.id,assignId:w.a,lecT:t});return true}

const X={hold:[],ghost:[],at:0,busy:null,err:'',did:[]};
async function rooms(){return pc('adm_rooms')}
const free=()=>A.ME&&!A.RO&&!A.PUB&&A.SESS&&!A.busy&&!A.edit&&!A.saving;
async function go(force){if(!free())return null;
  const did=[],bad=[];let rs=await rooms(),ov=await pc('led_overview');
  if(force){const r=rs.find(r=>r.id===force.id);if(r){const o={r,ss:(r.sessions||[]).filter(s=>s.date),L:force.L};await linkOne(cohort(o.ss[0].date),o,2);ov=await pc('led_overview')}}
  const H=[],GH=[];
  for(const g of Object.keys(A.MONTHS)){
    let P=plan(rs,ov,g);
    if(P.slot.length&&free()&&!A.DAM){const r=await slots(P,did,bad);if(r)P=plan(rs,ov,g)}
    let n=0;for(const o of P.link){if(o.L==='new'){continue}const c=P.link.filter(p=>p.L===o.L).length+(ov[g+'|'+o.L]||[]).filter(x=>ALIVE.includes(x.roomSt)).length;try{if(await linkOne(g,o,c))n++}catch(e){bad.push(`${o.r.lecName}: ${e.message||e}`)}}
    if(n){did.push(`초빙 ${n}건을 일정과 이음`);rs=await rooms();ov=await pc('led_overview');P=plan(rs,ov,g)}
    if(P.text.length&&free()){const m=Object.fromEntries(P.text.map(x=>[x.id,x])),list=(A.lec[g]||[]).map(x=>m[x.id]?m[x.id].L:x),nm=P.text.map(x=>x.t).join(', ');
      const ok=await A.call('apiSaveLectures',g,JSON.stringify(list),'',`초빙 강사를 일정에 반영: ${nm}`.slice(0,180),A.me,`초빙한 강사를 일정에 넣었습니다: ${nm}`);if(ok)did.push(`강사 이름 반영: ${nm}`);else bad.push('강사 이름을 일정에 저장하지 못했습니다')}
    H.push(...P.hold.map(h=>({...h,g})));GH.push(...P.ghost)}
  X.hold=H;X.ghost=GH;X.at=Date.now();X.err=bad.join(' / ');X.did=did;if(did.length)await A.invLoad();paint();return {did,bad,hold:H}}
/* 일정에 없는 초빙 → 그날 그 시간에 교시를 만듦(겹치는 교시가 없을 때만 여기까지 옴) */
async function slots(P,did,bad){const g=P.g,ch={},list=(A.lec[g]||[]).map(x=>({...x})),nw={};let add=false;const day=d=>ch[d]=ch[d]||A.clone(Object.fromEntries(A.allDays(g))[d]);let doc=null;
  for(const {o,s,from} of P.slot){let id=o.L,L=list.find(x=>x.id===id);
    if(id==='new'){const k=nz(String(o.r.courseName).split('_')[0]);id=nw[k];L=list.find(x=>x.id===id);if(!L){if(!doc)try{doc=await pc('adm_roomsDoc',P.slot.map(z=>z.o.r.id))}catch(e){doc=[]}const d=doc.find(z=>z.id===o.r.id)||{};
      id=A.nextLecId([...list,...(A.lec[A.otherG(g)]||[])]);nw[k]=id;L={id,f:'',a:'',t:String(o.r.courseName).split('_')[0].trim(),y:linesOf(d.syllabus).slice(0,2).join('\n'),tc:'',m:'강의',k:'',memo:'초빙 포털에서 만든 초빙으로 생긴 강좌',inv:''};list.push(L);add=true}}
    if(!L)continue;const D=day(s.date);
    if(from){const E=day(from.date),i=E.s.findIndex(x=>x.id===id&&x.st===from.x.st);if(i>=0){const x=E.s.splice(i,1)[0];x.st=s.start;x.en=s.end;D.s.push(x)}did.push(`「${L.t}」 ${md(from.date)} → ${md(s.date)} 옮김`)}
    else{const x={st:s.start,en:s.end,t:L.t,c:'',k:L.k||'',id},rm=A.ROOMS.find(q=>String(o.r.place||'').includes(q));if(L.f)x.f=L.f;if(rm)x.rm=rm;if(!D.s.some(z=>z.id===id&&z.st===x.st))D.s.push(x);did.push(`「${L.t}」 ${md(s.date)} 교시 만듦`)}
    D.s.sort((a,b)=>(mins(a.st)??0)-(mins(b.st)??0))}
  if(!Object.keys(ch).length)return false;
  const js=JSON.stringify(ch),say='초빙한 강의를 일정에 넣었습니다';
  // 새 강좌는 15·16기 강의 목록에 같이 올림(목록은 두 기수가 함께 씀)
  const h=A.otherG(g),L2=[...(A.lec[h]||[]),...list.filter(x=>Object.values(nw).includes(x.id))],ok=await (add?A.call('apiSaveMany',[['apiSaveLectures',[g,JSON.stringify(list),js,'초빙한 강의를 일정에 넣음',A.me]],['apiSaveLectures',[h,JSON.stringify(L2),'','초빙으로 생긴 강좌',A.me]]],say)
    :A.call('apiSaveDays',js,'초빙한 강의를 일정에 넣음',A.me,'','',say));if(!ok)bad.push('초빙한 강의를 일정에 저장하지 못했습니다');return ok}

function run(force){if(X.busy)return X.busy.then(()=>force?run(force):null);const f=()=>go(force).catch(e=>{X.err=e.message||String(e);paint();return {did:[],bad:[X.err],hold:X.hold}});
  X.busy=(navigator.locks?navigator.locks.request('miraeInvSync',f):f()).finally(()=>{X.busy=null});return X.busy}
function paint(){const e=document.querySelector('#invHold');if(!e)return;const h=X.hold.filter(x=>x.g===A.G);
  e.innerHTML=(X.err?`<div class="sub" style="color:var(--bad)">일정에 잇지 못한 초빙: ${esc(X.err)}</div>`:'')+(h.length?`<div style="font-weight:600;margin-bottom:4px">일정과 맞춰 볼 초빙 ${h.length}건</div>`+h.map(x=>`<div class="ihr"><span>${md(x.date)}</span><b>${esc(x.name)}</b><span>${esc(x.course)}</span><span class="sub">${esc(x.t)}</span><span class="ihb">${(x.why==='two'||x.why==='other')&&x.L?`<button class="btn sm" data-ih="${esc(x.id)}">${x.why==='two'?'분임으로 넣기':'이 강좌에 넣기'}</button>`:''}<button class="btn sm" data-ihp="${esc(x.id)}">포털에서 보기</button></span></div>`).join(''):'');e.hidden=!e.innerHTML}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-ih],[data-ihp]');if(!b)return;if(b.dataset.ihp){window.open(A.portalLink(b.dataset.ihp),'_blank');return}
  const h=X.hold.find(x=>x.id===b.dataset.ih);if(!h)return;b.disabled=true;b.textContent='넣는 중…';await run(h)});
/* 언제: 앱을 열었을 때, 포털에서 초빙을 저장했을 때(ivSync 신호), 그리고 5분마다 */
const tell=r=>{if(r)try{localStorage.setItem('ivSyncDone',JSON.stringify({t:Date.now(),did:r.did,bad:r.bad,hold:(r.hold||[]).map(h=>({id:h.id,t:h.t}))}))}catch(e){}};
async function when(){for(let i=0;i<240&&!free();i++)await new Promise(r=>setTimeout(r,500));return free()?run():null}
addEventListener('storage',async e=>{if(e.key==='ivSync'&&e.newValue&&A.ME&&!A.RO&&!A.PUB){try{localStorage.setItem('ivSyncAck',e.newValue)}catch(x){}tell(await when())}});
setInterval(()=>{if(!document.hidden&&free())run()},300000);
window.IVS={plan,run,X,paint,when,tell,rooms};
})();

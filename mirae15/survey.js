/* (12.22) 주간 설문 → (12.24) [설문] 탭 따로: 설문 시스템(연수 사후설문)의 우리 기수 설문 전부(진행 중 + 지난 설문).
   첫 화면엔 진행 중인 것만. 안 열어 본 진행 중 설문은 [설문] 숫자·앱 아이콘 숫자에 더한다(과제 숫자와 별개).
   응답 여부·내 응답은 이 기기의 설문 페이지 기록(같은 사이트 localStorage 'svy-done-설문ID')으로 본다. 무기명이라 서버엔 묻지 않음. */
(()=>{
const SVY_API='https://script.google.com/macros/s/AKfycbyUUAH8jsoHkZlngyhJ6pab1aRJy3X7qi1H0665IOJNG7RxVgA21-v33suYtOqjMyGo3Q/exec';
const SVY_PAGE='https://ttorwai-stack.github.io/yeonsu-survey/?s=';
const COURSE='미래인재 성장과정',OPEN='진행 중';
let SV=null,SVAT=0,SVGEN='',SVERR='',SDONE=[];
const ls=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const seen=id=>!!ls('svy_seen_'+id);
const markSeen=id=>{try{localStorage.setItem('svy_seen_'+id,'1')}catch(e){}};
const mine=id=>{try{const r=JSON.parse(ls('svy-done-'+id)||'null');return r&&r.answers?r:null}catch(e){return null}};
/* (12.25) 완료 = 이 기기 기록 또는 연수생 서버의 완료 기록(누가 냈는지만, 다른 기기에서 낸 것 포함) */
const done=id=>mine(id)||(SDONE.indexOf(id)>=0?{srv:1}:null);
const gen=()=>(typeof HOME!=='undefined'&&HOME&&HOME.gen)||'';
const short=t=>String(t||'').replace(/^\[[^\]]*\]\s*/,'');
const svCall=(action,args)=>fetch(SVY_API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action,args}),ybg:true}).then(x=>x.json()).then(r=>{if(!r.ok)throw new Error(r.error);return r.data});
async function loadSv(force){
  const g=gen();if(!g)return [];
  if(SV&&SVGEN===g&&!force&&Date.now()-SVAT<300000)return SV;
  try{let L;
    try{L=await svCall('listCohortSurveys',[COURSE,g])}
    catch(e){if(!/알 수 없는 요청/.test(e.message))throw e; /* 설문 서버가 아직 옛 버전이면 진행 중인 것만 */
      L=(await svCall('listOpenSurveys',[])).filter(s=>s.course===COURSE&&s.cohort===g).map(s=>({...s,status:OPEN}))}
    SV=L||[];SVAT=Date.now();SVGEN=g;SVERR=''}catch(e){SV=SV||[];SVERR=e.message||'설문을 불러오지 못했어요'}
  await syncDone();
  return SV;
}
/* 이 기기에서 낸 설문을 서버에 알리고, 어느 기기에서든 낸 내 설문 목록을 받음 */
async function syncDone(){if(!(ME&&ME.st)||!SV||!SV.length)return;const ids=SV.map(s=>s.id).filter(id=>mine(id));
  try{const r=await api('apiSvyDone',ids);if(Array.isArray(r))SDONE=r.map(String)}catch(e){}}
const openL=()=>(SV||[]).filter(s=>s.status===OPEN);
const pastL=()=>(SV||[]).filter(s=>s.status!==OPEN);
const md=d=>{const m=String(d||'').match(/^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d:\d\d))?/);return m?`${+m[2]}.${+m[3]}.${m[4]?' '+m[4]:''}`:''};
const link=(s,txt,cls)=>`<a class="b2${cls?' '+cls:''}" href="${SVY_PAGE+encodeURIComponent(s.id)}" target="_blank" rel="noopener" data-svy="${esc(s.id)}">${txt}</a>`;
/* 첫 화면 칸: 진행 중인 것만 */
const homeCard=s=>{const d=done(s.id);return `<div class="card fl svy"><div><b>${esc(short(s.title))}</b>${d?'':'<span class="tag new">'+(seen(s.id)?'응답 전':'새 설문')+'</span>'}<br><span class="small muted">${d?'응답함':'무기명 · 약 1분'}</span></div>${d&&d.srv?'':link(s,d?'고치기':'응답하기')}</div>`};
function paintHome(){
  const L=openL();if(!L.length||TAB!=='home')return;const col=document.querySelectorAll('#pg .hgrid .hcol')[1];if(!col||col.querySelector('.svybx'))return;
  col.insertAdjacentHTML('afterbegin',`<section class="bx svybx"><h2>🗳️ 설문</h2>${L.map(homeCard).join('')}</section>`);
}
/* [설문] 탭 */
const row=s=>{const d=done(s.id),op=s.status===OPEN;
  const st=op?(d?'<span class="sv-st ok">응답함</span>':(seen(s.id)?'<span class="sv-st new">응답 전</span>':'<span class="sv-st new">새 설문</span>')):(d?'<span class="sv-st ok">응답함</span>':'');
  const when=op?(s.closeAt?md(s.closeAt)+' 마감':''):(s.closeAt?md(s.closeAt).replace(/ \d\d:\d\d$/,'')+' 마감':'마감');
  const btn=op?(d&&d.srv?'':link(s,d?'고치기':'응답하기',d?'':'pri')):(d&&!d.srv?`<button class="b2" data-svmine="${esc(s.id)}">내 응답</button>`:'');
  return `<div class="sv-row" tabindex="-1"><div class="sv-t"><b>${esc(short(s.title))}</b><span class="small muted">${st}${st&&when?' · ':''}${esc(when)}</span></div>${btn}</div>`};
window.renderSvy=async function(){
  const head=`${typeof prevBar==='function'?prevBar():''}<h1>🗳️ 설문</h1>`;
  const draw=()=>{if(TAB!=='svy')return;if(SVERR&&!SV.length){pgFail('🗳️ 설문',SVERR);return}const o=openL(),p=pastL(); /* (12.30) 못 불러왔는데 '아직 나온 설문이 없습니다'라고 하지 않게 */
    $('#pg').innerHTML=head+(SV.length?`${o.length?`<div class="sv-list">${o.map(row).join('')}</div>`:'<p class="empty">진행 중인 설문이 없습니다.</p>'}${p.length?`<h2>지난 설문</h2><div class="sv-list">${p.map(row).join('')}</div>`:''}`:'<p class="empty">아직 나온 설문이 없습니다.</p>')+`<p class="stamp">${STAMP}</p>`};
  if(SV&&SVGEN===gen())draw();else $('#pg').innerHTML=head+'<p class="empty">불러오는 중…</p>';
  await loadSv(true);draw();if(PVGEN&&TAB==='svy')openL().forEach(s=>markSeen(s.id));stuBadges();
};
/* 지난 설문 내 응답 보기(이 기기에서 낸 것) */
const ansTxt=(b,v,o)=>{if(v==null||v==='')return'';const one=x=>x==='__other'?'기타'+(o?': '+o:''):x;return Array.isArray(v)?v.map(one).join(b.mode==='rank'?' > ':', '):one(String(v))};
async function showMine(id,btn){
  const s=(SV||[]).find(x=>x.id===id),r=mine(id);if(!s||!r)return;
  if(btn){btn.disabled=true}
  let cfg;try{cfg=(await svCall('getSurvey',[id])).config}catch(e){toast(e.message,4000);if(btn)btn.disabled=false;return}
  if(btn)btn.disabled=false;
  const A=r.answers.ans||{},O=r.answers.other||{},out=[];
  (cfg.sections||[]).forEach(sec=>(sec.blocks||[]).forEach(b=>{const v=A[b.id];
    if(b.type==='scale')(b.items||[]).forEach((it,k)=>{const n=v&&v[k];if(n)out.push([it.text||it.short,b.labels[n-1]||n])});
    else if(b.type==='timetable')(b.slots||[]).forEach(sl=>{const a=v&&v[sl.id];if(!a)return;const op=sl.options[a.choice]||sl.options[0]||{};
      out.push(['§',`${sl.date||''} ${op.title||''}`.trim()]);(b.items||[]).forEach(it=>{const n=a.scores&&a.scores[it.key];if(n)out.push([it.text||it.key,b.labels[n-1]||n])})});
    else if(b.type==='choice'){const t=ansTxt(b,v,O[b.id]);if(t)out.push([b.label,t])}
    else{const t=String(v||'').trim();if(t)out.push([b.text||b.short,t])}}));
  const sh=sheet(`<p class="org">내 응답</p><h1>🗳️ ${esc(short(s.title))}</h1>
   <div class="sv-mine">${out.length?out.map(([q,a])=>q==='§'?`<h3>${esc(a)}</h3>`:`<div class="sv-qa"><span>${esc(q)}</span><b>${esc(a)}</b></div>`).join(''):'<p class="empty">적힌 응답이 없어요.</p>'}</div>
   <button class="btn ghost" id="close">닫기</button>`);
  sh.querySelector('#close').onclick=closeSheet;
}
/* (12.25) 관리자 [설문]: 기수 설문마다 낸 사람 수, 안 낸 사람 명단(누가 냈는지만, 응답 내용은 설문 시스템 결과에서)
   (12.25 사용자 "관리앱에서도 쉽게 만들게") 설문 도구 관리 화면을 이 앱 안 창으로 띄워 만들기·고치기·마감·결과·공개 시각까지 */
const SVY_ADM='https://ttorwai-stack.github.io/yeonsu-survey/admin.html';
window.aSvy=async function(){
  const B=$('#aBody'),at=admAt();B.innerHTML='<p class="muted">불러오는 중…</p>';let L,S;
  try{[L,S]=await Promise.all([svCall('listCohortSurveys',[COURSE,ADM_GEN]),api('apiSvyStatus',ADM_GEN)])}catch(e){if(at!==admAt())return;B.innerHTML=`<p class="c-no">${esc(e.message)}${RE_BTN}</p>`;return}
  if(at!==admAt())return;
  const n=S.roster.length;
  const bar=`<div class="svadm-bar"><button class="btn" data-svadm="new">＋ 설문 만들기</button><button class="btn ghost" data-svadm="list">설문 관리·주간 설문 공개 시각</button></div>`;
  B.innerHTML=bar+(L.length?`<div class="scroll"><table class="svat"><thead><tr><th>설문</th><th style="width:90px">상태</th><th style="width:120px">마감</th><th style="width:90px">응답 수</th><th style="width:110px">확인된 사람</th><th>안 낸 사람</th><th style="width:130px"></th></tr></thead><tbody>${L.map(s=>{const d=S.done[s.id]||[],miss=S.roster.filter((r,i)=>d.indexOf(i)<0);
    return `<tr><td><b>${esc(short(s.title))}</b></td><td>${esc(s.status)}</td><td class="small">${esc(md(s.closeAt))}</td><td>${s.count!=null?esc(s.count)+'건':''}</td><td><b>${d.length}</b> / ${n}${s.count>d.length?' <span class="tag">확인 중</span>':''}</td><td class="small">${miss.length?miss.map(r=>esc(r.name)).join(', '):'<span class="c-ok">모두 냄</span>'}</td><td class="svadm-a"><button class="b2" data-svadm="dash" data-id="${esc(s.id)}">결과</button><button class="b2" data-svadm="cfg" data-id="${esc(s.id)}">고치기</button></td></tr>`}).join('')}</tbody></table></div>
    <p class="small muted">'확인된 사람'은 연수생 사이트가 그 기기에서 낸 기록을 확인한 사람입니다. 응답 수보다 적으면 아직 사이트를 다시 열지 않은 사람이 있다는 뜻이라, 안 낸 사람 명단에 이미 낸 사람이 섞여 있을 수 있어요.</p>`:`<p class="muted">연수생에게 연 ${esc(ADM_GEN)} 설문이 아직 없습니다. 공개 전 초안·주간 설문 공개 시각은 [설문 관리]에서 봅니다.</p>`);
};
function openSvyAdm(w,id){
  if(!/^\d+기$/.test(ADM_GEN||''))return;
  const o={gen:ADM_GEN,open:id||'',which:w==='cfg'?'cfg':'dash',neu:w==='new'};
  closeSvyAdm(true);
  const d=document.createElement('div');d.id='svAdm';d.setAttribute('role','dialog');d.setAttribute('aria-label','설문 관리');
  d.innerHTML=`<iframe title="설문 관리" allow="clipboard-write"></iframe>`; /* 머리·닫기는 설문 관리 화면 쪽(두 줄 머리 X) */
  const f=d.querySelector('iframe');f.name='svy-mirae:'+JSON.stringify(o);f.setAttribute('name',f.name);
  document.body.appendChild(d);
  f.src=SVY_ADM+'?mirae='+encodeURIComponent(ADM_GEN)+(id?'&open='+encodeURIComponent(id)+'&which='+o.which:'')+(o.neu?'&new=1':'');
  document.body.classList.add('svadm-on');
}
/* (12.30) 그 창에 저장하지 않은 설문 설정이 있으면 닫기 전에 물어봄(같은 주소라 창 안의 함수를 바로 부름) */
const svyWin=()=>{try{return $('#svAdm iframe').contentWindow}catch(e){return null}};
function closeSvyAdm(silent){const d=$('#svAdm');if(!d)return;if(!silent)try{const w=svyWin();if(w&&w.YSvyLeave&&!w.YSvyLeave())return}catch(e){}d.remove();document.body.classList.remove('svadm-on');if(!silent&&ADM_TAB==='svy')aSvy()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-svadm]');if(!b)return;e.preventDefault();openSvyAdm(b.dataset.svadm,b.dataset.id)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#svAdm')){e.preventDefault();closeSvyAdm()}});
addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.svy==='close')closeSvyAdm()});
addEventListener('beforeunload',e=>{try{const w=svyWin();if(w&&w.YSvyDirty&&w.YSvyDirty()){e.preventDefault();e.returnValue=''}}catch(x){}});
document.head.insertAdjacentHTML('beforeend',`<style>.svadm-bar{display:flex;gap:8px;margin:0 0 12px}.svadm-a{white-space:nowrap}.svadm-a .b2{margin-right:4px}
#svAdm{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:#f3f4f7}#svAdm .svadm-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 18px;background:#14213d;color:#fff;border-bottom:2px solid #c9a227}#svAdm .svadm-h .b2{background:transparent;color:#fff;border-color:rgba(255,255,255,.4)}#svAdm iframe{flex:1;width:100%;border:0;background:#f3f4f7}body.svadm-on{overflow:hidden}</style>`);
/* (12.25 사용자) 설문은 앱 밖 새 창이 아니라 앱 안 화면으로: 같은 github.io 주소라 창(iframe)으로 띄움.
   아이폰 홈 화면 앱도 저장 공간이 하나라 제출 기록을 앱이 그대로 읽음. 설문 페이지가 낸 뒤 알려 주면(postMessage) 숫자 바로 갱신 */
function openSvy(id){
  const s=(SV||[]).find(x=>x.id===id),t=s?short(s.title):'설문';
  const sh=sheet(`<div class="svfr"><div class="svfr-h"><button class="b2" id="svfrX" aria-label="닫기">‹ 닫기</button><b>${esc(t)}</b></div><iframe src="${SVY_PAGE+encodeURIComponent(id)}&embed=1&theme=mirae" title="${esc(t)}" allow="clipboard-write"></iframe></div>`);
  sh.classList.add('svsh');sh.querySelector('#svfrX').onclick=closeSheet;
}
const afterSvy=()=>{loadSv(true).then(()=>{if(TAB==='svy')renderSvy();else if(TAB==='home'){const b=document.querySelector('#pg .svybx');if(b)b.remove();paintHome()}stuBadges()})};
const _cs=window.closeSheet;window.closeSheet=function(){const was=$('#sheet').classList.contains('svsh');$('#sheet').classList.remove('svsh');const r=_cs.apply(this,arguments);if(was)afterSvy();return r};
addEventListener('message',e=>{if(e.origin!==location.origin||!e.data)return;
  if(e.data.svyDone){stuBadges();loadSv(true).then(stuBadges)}
  if(e.data.svyClose&&$('#sheet').classList.contains('svsh'))closeSheet()});
/* 숫자 표시: 과제와 따로 */
/* (12.24 사용자) 모든 설문은 다 내야 함 → 열어 보기만 해서는 숫자가 안 없어지고, 낸 뒤에야 없어짐 */
/* 미리보기(관리자·담당자)는 내지 않으니 [설문] 탭을 보면 없어짐 */
const unseen=()=>openL().filter(s=>!done(s.id)&&!(PVGEN&&seen(s.id))).length;
const baseBadges=window.stuBadges;
window.stuBadges=function(){
  baseBadges&&baseBadges();
  const n=(ME&&(ME.st||PVGEN)&&HOME)?unseen():0;
  document.querySelectorAll('#tbm [data-t=svy],#nav [data-t=svy]').forEach(b=>{let s=b.querySelector('.nb');if(!n){if(s)s.remove();return}if(!s){s=document.createElement('span');s.className='nb';(b.querySelector('i')||b).appendChild(s)}s.textContent=n});
  if(n&&navigator.setAppBadge&&!PVGEN){const nt=(HOME.notices||[]).filter(x=>x.read===false).length,hw=(HOME.hwTodo||[]).length;try{navigator.setAppBadge(nt+hw+n)}catch(e){}}
};
document.addEventListener('click',e=>{
  const m=e.target.closest('[data-svmine]');if(m){showMine(m.dataset.svmine,m);return}
  const a=e.target.closest('[data-svy]');if(!a)return;if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();openSvy(a.dataset.svy)}markSeen(a.dataset.svy);stuBadges()});
/* 설문 창에서 돌아오면 응답 여부 다시 그림 */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&typeof TAB!=='undefined'&&TAB==='svy'&&$('#sheet').hidden)renderSvy()});
/* ↑↓로 줄 이동 */
document.addEventListener('keydown',e=>{if(TAB!=='svy'||!$('#sheet').hidden||(e.key!=='ArrowDown'&&e.key!=='ArrowUp'))return;if(/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement&&document.activeElement.tagName))return;
  const all=[...document.querySelectorAll('#pg .sv-row')];if(!all.length)return;const cur=document.activeElement&&document.activeElement.closest('.sv-row'),i=all.indexOf(cur);
  const n=all[e.key==='ArrowDown'?Math.min(all.length-1,i+1):Math.max(0,i-1)];e.preventDefault();const f=n.querySelector('a,button')||n;f.focus()});
const wrap=(n,after)=>{const f=window[n];if(typeof f!=='function')return;window[n]=function(...a){const r=f.apply(this,a);if(r&&r.then)return r.then(v=>{after();return v});after();return r}};
const refresh=()=>loadSv().then(()=>{paintHome();stuBadges()});
wrap('renderHome',()=>{paintHome();refresh()});
document.head.insertAdjacentHTML('beforeend',`<style>#mTabs button .nb{position:static;display:inline-block;margin-left:5px;vertical-align:1px}.svybx .tag.new{margin-left:6px}.svybx a.b2,.sv-row a.b2{text-decoration:none;display:inline-flex;align-items:center}.svybx>h2{margin:14px 0 8px}#pg[data-t=svy]{max-width:940px}#pg[data-t=svy] h2{margin:28px 0 8px}
.sv-list{border-top:1px solid var(--line)}.sv-row{display:flex;align-items:center;gap:12px;padding:12px 2px;border-bottom:1px solid var(--line)}.sv-row:focus-within{background:color-mix(in srgb,var(--acc) 6%,transparent)}
.sv-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.sv-t b{overflow-wrap:anywhere}.sv-row .b2{flex:none;white-space:nowrap}
.sv-st{font-weight:700}.sv-st.ok{color:var(--acc)}.sv-st.new{color:var(--acc)}
.sv-mine h3{margin:18px 0 6px;font-size:1rem}.sv-qa{display:flex;flex-direction:column;gap:2px;padding:9px 0;border-bottom:1px solid var(--line)}.sv-qa span{font-size:.9rem;color:var(--muted)}.sv-qa b{white-space:pre-wrap;overflow-wrap:anywhere}
#sheet.svsh{overflow:hidden}#sheet.svsh>.page{padding:0;max-width:none;height:100%}.svfr{display:flex;flex-direction:column;height:100dvh}.svfr-h{display:flex;align-items:center;gap:10px;padding:8px 12px;padding-top:calc(8px + env(safe-area-inset-top));background:#14213d;color:#fff;flex:none}.svfr-h b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.svfr-h .b2{background:transparent;color:#fff;border-color:rgba(255,255,255,.5)}.svfr iframe{flex:1;width:100%;border:0;background:#fff}</style>`);
if(typeof HOME!=='undefined'&&HOME&&!$('#stu').hidden)refresh();
/* (12.24) 관리자 폰: 홈 화면 아이콘은 담당자 화면으로 열리니, 새 공지·새 설문이 있으면 [연수생 화면] 탭에 숫자 */
async function admBadge(){
  if(!ME||!ME.admin||!document.body.classList.contains('admm')||$('#adm').hidden)return;
  const gs=(ME.gens||[]).filter(x=>!/^99/.test(x)),k=LS.get('stu_pvgen'),g=gs.includes(k)?k:gs[0];if(!g)return;
  try{const H=await post({sess:SESS,fn:'apiHome',args:['',g],pv:g}),L=await svCall('listCohortSurveys',[COURSE,g]).catch(()=>[]);
    const n=(H.notices||[]).filter(x=>x.read===false).length+(L||[]).filter(s=>s.status===OPEN&&!done(s.id)&&!seen(s.id)).length,b=document.querySelector('#mTabs [data-t=stu]');if(!b)return;
    let e=b.querySelector('.nb');if(!n){if(e)e.remove()}else{if(!e){e=document.createElement('span');e.className='nb';b.appendChild(e)}e.textContent=n}}catch(e){}
}
wrap('showAdminM',admBadge);admBadge();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')admBadge()});
})();

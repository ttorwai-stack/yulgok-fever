/* (12.22) 폰 알림·배지: 🔔에서 이 기기 알림 켜기(공지·과제·수업 시작 전), 메뉴 [공지]·[과제] 숫자, 앱 아이콘 숫자 */
(()=>{
const OK='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const ALONE=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const KN={'공지':'새 공지','과제':'새 과제','일정':'일정 확정','수업':'수업 시작 전'};
let REG=null,ST=null;
const reg=async()=>{if(!OK)return null;if(!REG)REG=await navigator.serviceWorker.register('sw.js',{scope:'./'});return REG};
const curSub=async()=>{const r=await reg();return r?r.pushManager.getSubscription():null};
const u8=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);const b=atob(s),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o};
const devName=()=>{const u=navigator.userAgent;return (/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac/.test(u)?'Mac':'기기')+' · '+(/Edg\//.test(u)?'Edge':/SamsungBrowser/.test(u)?'삼성 인터넷':/CriOS|Chrome\//.test(u)?'Chrome':/Firefox|FxiOS/.test(u)?'Firefox':/Safari/.test(u)?'Safari':'브라우저')};
/* 배지 */
function setNB(sel,n){document.querySelectorAll(sel).forEach(b=>{let s=b.querySelector('.nb');if(!n){if(s)s.remove();return}if(!s){s=document.createElement('span');s.className='nb';(b.querySelector('i')||b).appendChild(s)}s.textContent=n>99?'99+':n})}
window.stuBadges=function(){
  const on=ME&&(ME.st||PVGEN)&&HOME,nt=on?(HOME.notices||[]).filter(x=>x.read===false).length:0,hw=on?(HOME.hwTodo||[]).length:0;
  setNB('#tbm [data-t=notice]',nt);setNB('#tbm [data-t=hw]',hw);
  if(navigator.setAppBadge&&on&&!PVGEN){try{nt+hw?navigator.setAppBadge(nt+hw):navigator.clearAppBadge()}catch(e){}}
};
/* 🔔 */
const bellOk=()=>!!ME&&(PVGEN?!!(ME.admin||ME.pv):!!(ME.st&&!ME.pv)); /* (12.24) 관리자는 연수생 화면에서 고른 기수 알림을 같이 받음 */
const bellHtml=()=>`<button type="button" class="bell" data-bell aria-label="알림 설정" title="알림 설정">🔔<span class="bd" hidden></span></button>`;
function bellMark(){document.querySelectorAll('[data-bell] .bd').forEach(d=>d.hidden=!!(ST&&ST.on))}
async function bellState(){try{const s=await curSub();ST=s?await api('apiPushMine',s.endpoint):{on:false,off:[]};if(s&&!ST.on)ST.sub=null;else ST.sub=s}catch(e){ST={on:false,off:[],err:e.message}}bellMark();return ST}
function closeBell(){const p=$('#bellPop');if(p){p.remove();if(closeBell.from)try{closeBell.from.focus()}catch(e){}}}
async function openBell(btn){
  closeBell();closeBell.from=btn;
  const p=document.createElement('div');p.id='bellPop';p.className='bellpop';p.setAttribute('role','dialog');p.setAttribute('aria-label','알림 설정');p.innerHTML='<p class="small muted">확인하는 중…</p>';document.body.appendChild(p);
  const r=btn.getBoundingClientRect();if(innerWidth>760){p.style.top=(r.bottom+8)+'px';p.style.right=Math.max(8,innerWidth-r.right)+'px'}
  const draw=()=>{const s=ST||{};let h='<b>🔔 폰 알림</b>';
    if(!OK)h+=IOS&&!ALONE?'<p class="small">아이폰·아이패드는 Safari 공유 단추 → [홈 화면에 추가]로 만든 아이콘에서 열면 켤 수 있어요.</p>':'<p class="small">이 브라우저는 알림을 받을 수 없어요.</p>';
    else if(Notification.permission==='denied')h+='<p class="small">이 사이트 알림이 막혀 있어요. 브라우저(또는 폰) 설정에서 알림을 허용해 주세요.</p>';
    else if(!s.on)h+=`<p class="small">이 기기로 ${PVGEN?esc(PVGEN)+' ':''}새 공지·새 과제·일정 확정·수업 시작 전 알림을 받아요.</p><button class="btn sm" id="bOn">알림 켜기</button>`;
    else h+=`<div class="bk">${(s.kinds||Object.keys(KN)).map(k=>`<label><input type="checkbox" data-kind="${k}" ${s.off.includes(k)?'':'checked'}> ${KN[k]||k}${k==='수업'&&s.lead?` <span class="small muted">(${s.lead}분 전)</span>`:''}</label>`).join('')}</div>
      <div class="row" style="gap:8px;margin-top:10px"><button class="b2" id="bTest">시험 알림</button><button class="b2" id="bOff">이 기기 끄기</button></div>`;
    p.innerHTML=h+'<button class="bx0" id="bX" aria-label="닫기">✕</button>';
    $('#bX').onclick=closeBell;
    if($('#bOn'))$('#bOn').onclick=async e=>{e.currentTarget.disabled=true;try{
        const perm=await Notification.requestPermission();if(perm!=='granted'){draw();return}
        const k=await api('apiPushKey'),rg=await reg();await navigator.serviceWorker.ready;
        let sub=await rg.pushManager.getSubscription();if(!sub)sub=await rg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(k.pub)});
        ST=await api('apiPushSub',sub.endpoint,devName(),PVGEN);ST.sub=sub;bellMark();toast('알림을 켰어요');draw()}catch(x){toast(x.message||'알림을 켜지 못했어요',4000);draw()}};
    p.querySelectorAll('[data-kind]').forEach(c=>c.onchange=async()=>{const off=[...p.querySelectorAll('[data-kind]')].filter(x=>!x.checked).map(x=>x.dataset.kind);
      try{const o=await api('apiPushOff',ST.sub.endpoint,off);ST.off=o.off}catch(x){toast(x.message);c.checked=!c.checked}});
    if($('#bTest'))$('#bTest').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{const o=await api('apiPushTest',ST.sub.endpoint);toast(o.sent?'보냈어요. 곧 알림이 떠요':'보내지 못했어요. 끄고 다시 켜 주세요',3500)}catch(x){toast(x.message)}b.disabled=false};
    if($('#bOff'))$('#bOff').onclick=async()=>{try{const s2=ST.sub;await api('apiPushUnsub',s2.endpoint);try{await s2.unsubscribe()}catch(e){}ST={on:false,off:[]};bellMark();toast('이 기기 알림을 껐어요');draw()}catch(x){toast(x.message)}};
    const f=p.querySelector('button:not(#bX),input');if(f)f.focus();
  };
  if(OK&&!ST)await bellState();if($('#bellPop')!==p)return;draw();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-bell]');if(b){e.preventDefault();$('#bellPop')?closeBell():openBell(b);return}
  const p=$('#bellPop');if(p&&!p.contains(e.target))closeBell()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#bellPop')){e.preventDefault();e.stopPropagation();closeBell()}},true);
/* 그리기 함수에 덧붙임 */
const wrap=(n,after)=>{const f=window[n];if(typeof f!=='function')return;window[n]=function(...a){const r=f.apply(this,a);if(r&&r.then)return r.then(v=>{after();return v});after();return r}};
wrap('tbUser',()=>{const u=$('#tbu');if(u&&bellOk()&&!u.querySelector('[data-bell]'))u.insertAdjacentHTML('afterbegin',bellHtml());bellMark()});
wrap('renderHome',()=>{bellMark();stuBadges();document.readyState==='loading'?document.addEventListener('DOMContentLoaded',goT,{once:true}):goT()}); /* (12.24) 첫 loadHome은 이 파일보다 먼저 불려서 여기서도 goT */
wrap('loadHome',()=>{stuBadges();if(TAB==='notice'&&HOME&&JSON.stringify(HOME.notices||[])!==NT_SIG)renderNotice();goT()});
wrap('renderNotice',stuBadges);
/* (12.24) 미리보기(관리자·담당자): 연수생 화면을 열면 이 화면에서 온 알림은 받은 알림함에서 읽음 → 아이콘 숫자도 맞춰짐 */
async function inboxSeen(){if(!PVGEN||!window.YInbox||!window.indexedDB||$('#stu').hidden||document.visibilityState!=='visible')return;try{for(const n of await YInbox.list())if(n.app==='m15'&&!n.read)await YInbox.read(n.id);await YInbox.badge()}catch(e){}}
wrap('loadHome',inboxSeen);document.addEventListener('visibilitychange',inboxSeen);
wrap('renderHw',stuBadges);
/* 알림을 눌러 열린 경우: ?t=notice 등 → 그 메뉴. (12.30) 일정 확정 알림은 ?t=sched&m=2027-01 → 일정을 그 달로 */
const goM=(t,m)=>{if(t!=='sched'||!/^20\d\d-(0[1-9]|1[0-2])$/.test(m||''))return false;const c=CALYM!==m;CALYM=m;return c};
const TABS=['notice','hw','svy','sched','home','guide','board','duty','meal','album'];
function goT(){const q=new URLSearchParams(location.search),t=q.get('t');if(!t||!TABS.includes(t)||!HOME||$('#stu').hidden||(t==='album'&&!HOME.alb))return;history.replaceState(history.state,'',location.pathname+location.search.replace(/([?&])t=\w+&?/,'$1').replace(/([?&])m=[\d-]*&?/,'$1').replace(/[?&]$/,'')+location.hash);const mv=goM(t,q.get('m'));if(TAB!==t){showTab(t);if(t!=='notice')loadHome(true)}else if(mv)renderSched()}
if(OK)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.inbox&&!PVGEN)return;const t=e.data&&e.data.go;if(t&&TABS.includes(t)&&!$('#stu').hidden){goM(t,e.data.m);showTab(t)}else if(!$('#stu').hidden)loadHome(true)});
if(OK&&SESS)reg().then(()=>{if(bellOk())bellState()}).catch(()=>{});
const st=document.createElement('style');st.textContent=`
.nb{position:absolute;top:-4px;right:-10px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:var(--no,#d33);color:var(--on-acc,#fff);font:700 .68rem/17px Pretendard,sans-serif;text-align:center;font-style:normal}
#tbm button{position:relative}#tbm button .nb{top:50%;right:0;margin-top:-17px}
.bell{position:relative;border:0;background:none;font-size:1.05rem;cursor:pointer;padding:2px 6px;margin-right:6px;color:inherit;line-height:1}.bell .bd{position:absolute;top:1px;right:3px;width:7px;height:7px;border-radius:50%;background:var(--no,#d33)}
.bell:focus-visible{outline:2px solid currentColor;border-radius:6px}
.bellpop{position:fixed;z-index:60;width:300px;max-width:calc(100vw - 16px);background:var(--paper,#fff);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:16px 16px 14px;box-shadow:0 10px 30px rgba(0,0,0,.18)}
.bellpop p{margin:8px 0 10px}.bellpop .bk{display:flex;flex-direction:column;gap:8px;margin-top:10px}.bellpop .bk label{display:flex;gap:8px;align-items:center}
.bellpop .bx0{position:absolute;top:8px;right:8px;border:0;background:none;color:var(--muted);font-size:1rem;cursor:pointer;padding:4px}
@media (max-width:760px){.bellpop{left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));width:auto}}`;document.head.appendChild(st);
if(typeof HOME!=="undefined"&&HOME)stuBadges();if(!$('#stu').hidden){try{tbUser()}catch(e){}if(TAB==='home'&&HOME)try{renderHome()}catch(e){}}
})();

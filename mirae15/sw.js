/* 미래인재 연수생 페이지 폰 알림 서비스워커(12.22)
 * 서버는 빈 신호만 보내고, 여기서 연수생 서버에 '이 기기가 안 받은 알림'과 배지 숫자를 물어 띄운다. */
const API='https://script.google.com/macros/s/AKfycbzNy-ctdmp6mOxd680Fd_wq5zsDgZ27W-fiK_KvyDGEDdLdVDbBPPQo597EjdeJ9JXl/exec';
const ICON='icon-192.png?v=2';
try{importScripts('../common/inbox.js?v=1')}catch(e){} /* (12.24) 관리자·담당자 기기: FEVER! 받은 알림함에도 기록, 아이콘 숫자는 그쪽이 맡음 */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{e.waitUntil((async()=>{
  let list=[],badge=null,adm=false;
  try{
    const sub=await self.registration.pushManager.getSubscription();
    if(sub){const r=await fetch(API,{method:'POST',body:JSON.stringify({fn:'pushPull',endpoint:sub.endpoint})});const o=JSON.parse(await r.text());if(o.ok&&o.data){list=o.data.list||[];badge=o.data.badge;adm=badge===null&&!!list.length;const sv=list.filter(n=>n.kind==='설문').length;if(sv&&!adm)badge=(badge||0)+sv}} /* 새 설문도 아이콘 숫자에 */
  }catch(err){}
  if(badge!=null&&self.navigator.setAppBadge){try{badge?await self.navigator.setAppBadge(badge):await self.navigator.clearAppBadge()}catch(err){}}
  if(adm&&self.YInbox){try{await YInbox.add(list.map(n=>({...n,app:'m15'})));for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage({inbox:1})}catch(err){}}
  if(!list.length)list=[{title:'미래인재 15기',body:'새 알림이 있어요.',url:'./'}];
  for(const n of list)await self.registration.showNotification(n.title||'미래인재 15기',{body:n.body||'',icon:ICON,badge:ICON,tag:n.id||'m15',data:{url:n.url||'./',id:adm&&n.id||''}});
})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const nid=e.notification.data&&e.notification.data.id;if(nid&&self.YInbox)e.waitUntil(YInbox.read(nid).catch(()=>{}));const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil((async()=>{const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of cs){if(c.url.split('?')[0]===url.split('?')[0]&&'focus' in c){await c.focus();try{const q=new URL(url).searchParams;c.postMessage({go:q.get('t')||'',m:q.get('m')||''})}catch(err){}return}}
    return self.clients.openWindow(url)})())});

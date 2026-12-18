/* 율곡FEVER! 폰 알림 서비스워커(12.18)
 * 서버는 빈 신호만 보내고, 여기서 허브 서버에 '이 기기가 안 받은 알림'을 물어 띄운다(알림 내용은 서버에만 있음). */
const HUB='https://script.google.com/macros/s/AKfycbzQDRGtWNYkox_yIWs0bvAOpP6QzVYiySbfEe7phqas-_1In6WU3Y_x7sqgOo7KWkQj/exec';
const ICON='icons/fever-192.png';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{e.waitUntil((async()=>{
  let list=[];
  try{
    const sub=await self.registration.pushManager.getSubscription();
    if(sub){const r=await fetch(HUB,{method:'POST',body:JSON.stringify({fn:'pushPull',endpoint:sub.endpoint})});const o=JSON.parse(await r.text());if(o.ok)list=o.data||[]}
  }catch(err){}
  if(!list.length)list=[{title:'율곡FEVER!',body:'새 알림이 있습니다.',url:'./'}];
  for(const n of list)await self.registration.showNotification(n.title||'율곡FEVER!',{body:n.body||'',icon:ICON,badge:ICON,tag:n.id||'fever',data:{url:n.url||'./'}});
})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil((async()=>{const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const c of cs){if(c.url===url&&'focus' in c)return c.focus()}return self.clients.openWindow(url)})())});

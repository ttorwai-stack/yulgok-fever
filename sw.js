/* 율곡FEVER! 폰 알림 서비스워커(12.18)
 * 서버는 빈 신호만 보내고, 여기서 허브 서버에 '이 기기가 안 받은 알림'을 물어 띄운다(알림 내용은 서버에만 있음). */
const HUB='https://script.google.com/macros/s/AKfycbzQDRGtWNYkox_yIWs0bvAOpP6QzVYiySbfEe7phqas-_1In6WU3Y_x7sqgOo7KWkQj/exec';
const ICON='icons/fever-192.png';
importScripts('common/inbox.js?v=1'); /* (12.24) 받은 알림함: 어느 앱에서 온 알림인지 FEVER! 🔔에서 보이게 */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{e.waitUntil((async()=>{
  let list=[];
  try{
    const sub=await self.registration.pushManager.getSubscription();
    if(sub){const r=await fetch(HUB,{method:'POST',body:JSON.stringify({fn:'pushPull',endpoint:sub.endpoint})});const o=JSON.parse(await r.text());if(o.ok)list=o.data||[]}
  }catch(err){}
  if(!list.length)list=[{title:'율곡FEVER!',body:'새 알림이 있습니다.',url:'./'}];
  list.forEach(n=>{n.appName=YInbox.appName(n.app)});
  try{await YInbox.add(list.filter(n=>n.id))}catch(err){}
  for(const n of list){const t=n.title||'새 알림',src=n.appName,head=t.indexOf(src)>=0?t:src+' · '+t;
    await self.registration.showNotification(head,{body:n.body||'',icon:ICON,badge:ICON,tag:n.id||'fever',data:{url:n.url||'./',id:n.id||''}})}
  try{for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage({inbox:1})}catch(err){}
})())});
/* (12.29) PC는 앱을 FEVER! 창 안 탭으로 엶: 켜 둔 FEVER!가 있으면 그 창의 탭으로, 없으면 FEVER!를 띄워 탭으로(in=tab). 폰·태블릿은 예전 그대로 */
const PC=/Chrome\//.test(self.navigator.userAgent)&&!/Android|Mobile/.test(self.navigator.userAgent);
async function toTab(url,cs){
  const home=new URL('./',self.registration.scope).href;
  for(const c of cs){if(c.frameType!=='top-level'||c.url.split(/[?#]/)[0].replace(/index\.html$/,'')!==home)continue;
    const ok=await new Promise(r=>{const ch=new MessageChannel();setTimeout(()=>r(false),700);ch.port1.onmessage=e=>r(!!(e.data&&e.data.ok));c.postMessage({ytab:url},[ch.port2])});
    if(ok){await c.focus();return true}}
  return false;
}
self.addEventListener('notificationclick',e=>{e.notification.close();const nid=e.notification.data&&e.notification.data.id;if(nid)e.waitUntil(YInbox.read(nid).catch(()=>{}));const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil((async()=>{const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const c of cs){if(c.url===url&&'focus' in c)return c.focus()}
    if(PC){try{if(await toTab(url,cs))return}catch(err){}const u=new URL(url);if(u.searchParams.get('go')){u.searchParams.set('in','tab');return self.clients.openWindow(u.href)}}
    return self.clients.openWindow(url)})())});

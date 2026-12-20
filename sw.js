// 인터넷이 안 되는 현장에서도 실측 도구가 열리게, 도구 화면(index.html)을 휴대폰에 보관한다.
// 이 주소의 화면 파일만 받아 온다. 사진과 치수는 다루지 않고 어디로도 보내지 않는다.
const BOX = 'measure-page-1', PAGE = './', WAIT = 3000;

async function fresh(){ // 새 화면을 받아 보관한다. 끝까지 받지 못했으면 보관해 둔 것을 건드리지 않는다
  const r = await fetch(PAGE, {cache: 'no-cache'});
  if(!r.ok || r.redirected || !(await r.clone().text()).trimEnd().endsWith('</html>')) throw new Error('page');
  await (await caches.open(BOX)).put(PAGE, r.clone());
  return r;
}
async function page(net){ // 인터넷이 되면 새 화면을, 안 되거나 3초 넘게 걸리면 보관해 둔 화면을 연다
  const old = await (await caches.open(BOX)).match(PAGE); if(!old) return net;
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, WAIT, old))]);
}
self.addEventListener('install', e => e.waitUntil(fresh().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for(const k of await caches.keys()) if(k.startsWith('measure-page-') && k !== BOX) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const home = new URL(self.registration.scope).pathname, {origin, pathname} = new URL(e.request.url);
  if(e.request.mode !== 'navigate' || origin !== self.location.origin || (pathname !== home && pathname !== home + 'index.html')) return;
  const net = fresh(); e.waitUntil(net.catch(() => {})); e.respondWith(page(net));
});

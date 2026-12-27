// ふくびき抽選のオフライン用の仕組み（サービスワーカー）
// ネットがあるときは新しい版を取りにいき、ないとき（とても遅いとき）は、とっておいたものを使う。
// github.io のほかのアプリと置き場所を共有するので、fukubiki- で始まるものだけをさわる。
const CACHE = 'fukubiki-app-v1', FONT = 'fukubiki-font-v1';
const FILES = ['./index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('fukubiki-') && k !== CACHE && k !== FONT).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

// とっておけなくても（空きがないなど）、届いたものはそのまま使う
const keep = async (name, key, res) => {
  if (res.ok) { const copy = res.clone(); try { await (await caches.open(name)).put(key, copy); } catch {} }
  return res;
};
const kept = async (name, key) => (await caches.open(name)).match(key);

// ページ本体：4秒待っても届かなければ、とっておいたものを出す（届いた分は次のためにとっておく）
async function page(e) {
  const net = fetch('./index.html', { cache: 'no-cache' }).then(r => keep(CACHE, './index.html', r));
  e.waitUntil(net.catch(() => {}));
  const old = await kept(CACHE, './index.html');
  if (!old) return net;
  const slow = new Promise(ok => setTimeout(ok, 4000, old));
  return Promise.race([net.then(r => r.ok ? r : old, () => old), slow]);
}
// 画像など：とっておいたものをすぐ使い、裏で新しくする
async function file(e, req) {
  const old = await kept(CACHE, req), net = fetch(req).then(r => keep(CACHE, req, r));
  if (!old) return net;
  e.waitUntil(net.catch(() => {}));
  return old;
}
const font = async req => (await kept(FONT, req.url)) || fetch(req).then(r => keep(FONT, req.url, r));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return e.respondWith(font(req));
  if (url.origin !== self.location.origin) return;
  const root = new URL('./', self.location).pathname;
  if (url.pathname === root || url.pathname === root + 'index.html') return e.respondWith(page(e));
  if (FILES.some(f => new URL(f, self.location).pathname === url.pathname)) e.respondWith(file(e, req));
});

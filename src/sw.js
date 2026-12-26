// Guarda o aplicativo inteiro no aparelho. Os livros ficam no IndexedDB e nunca passam por aqui.
const PREFIXO = 'app-leitura-', CACHE = PREFIXO + '__VERSAO__', ARQUIVOS = __ARQUIVOS__, SONS = PREFIXO + 'sons';
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIXO) && k !== CACHE && k !== SONS).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'atualizar') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.includes('.apk')) return;
  // sons só baixam quando alguém liga, e continuam guardados quando o aplicativo muda de versão
  if (e.request.url.includes('/sons/')) { e.respondWith(caches.open(SONS).then(async (c) => { const g = await c.match(e.request.url); if (g) return g; const r = await fetch(e.request); if (r.ok) await c.put(e.request.url, r.clone()); return r; })); return; }
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) ?? fetch(e.request)));
});

// Reforço dos lembretes com o aplicativo instalado e fechado. O navegador decide a hora de acordar.
const pedido = (r) => new Promise((ok, falha) => { r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error); });
async function lembrar() {
  const nomes = (await indexedDB.databases?.())?.map((d) => d.name) ?? []; if (!nomes.includes('app-leitura')) return;
  const db = await pedido(indexedDB.open('app-leitura')); db.onversionchange = () => db.close();
  try {
    if (!db.objectStoreNames.contains('lembretes')) return; const d = new Date(), dois = (n) => String(n).padStart(2, '0'), hoje = `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`, min = d.getHours() * 60 + d.getMinutes(), s = db.transaction('lembretes', 'readwrite').objectStore('lembretes');
    const l = (await pedido(s.getAll())).filter((x) => { const [h, m] = x.hora.split(':').map(Number), p = min - h * 60 - m; return x.ativo && x.dias.includes(d.getDay()) && x.avisadoEm !== hoje && p >= 0 && p < 180; });
    for (const x of l) await pedido(s.put({ ...x, avisadoEm: hoje })); if (l[0]) await self.registration.showNotification(l[0].titulo, { body: 'Algumas páginas hoje já contam.', icon: './icone-192.png', badge: './icone-192.png', tag: 'leitura' });
  } finally { db.close(); }
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'lembretes') e.waitUntil(lembrar()); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((c) => (c[0] ? c[0].focus() : self.clients.openWindow('./')))); });

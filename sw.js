// Service worker do Alagoas: Arte que Encanta. Muda VERSAO a cada versão nova do jogo.
const VERSAO = "alagoas-v12";
const ARQUIVOS = ["./", "./index.html", "./manifest.json", "./icon-192.png?v=2", "./icon-512.png?v=2", "./apple-touch-icon.png?v=2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    const antigo = nomes.some((n) => n !== VERSAO && n.startsWith("alagoas-"));
    await Promise.all(nomes.filter((n) => n !== VERSAO && n.startsWith("alagoas-")).map((n) => caches.delete(n)));
    await self.clients.claim();
    if (antigo) (await self.clients.matchAll()).forEach((c) => c.postMessage({ tipo: "UPDATED" }));
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Só cuida do próprio site e das fontes do Google. Firebase/PeerJS (jogo online) passam direto.
  const mesmo = url.origin === self.location.origin;
  const fonte = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!mesmo && !fonte) return;
  if (req.mode === "navigate") {
    // página: tenta a rede (versão nova) e cai no cache se estiver offline
    e.respondWith(fetch(req).then((r) => {
      const copia = r.clone();
      caches.open(VERSAO).then((c) => c.put("./index.html", copia));
      return r;
    }).catch(() => caches.match("./index.html").then((r) => r || caches.match("./"))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r && (r.ok || r.type === "opaque")) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
    return r;
  }).catch(() => hit)));
});

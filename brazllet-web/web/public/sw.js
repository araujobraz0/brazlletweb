// O app antigo registrava um service worker neste endereco. Este arquivo o
// substitui por um que se desliga: apaga os caches antigos e se remove, para
// ninguem ficar preso numa versao velha do site.
self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      const chaves = await caches.keys()
      await Promise.all(chaves.map((chave) => caches.delete(chave)))
      await self.registration.unregister()
      const janelas = await self.clients.matchAll({ type: 'window' })
      janelas.forEach((janela) => janela.navigate(janela.url))
    })()
  )
})

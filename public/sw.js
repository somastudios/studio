// La copia de Soma que se queda en el teléfono. La app abre al instante con lo guardado, aunque no
// haya señal, y mientras tanto baja la versión nueva para la próxima vez.
// Las páginas del cliente (para, propuesta, recibo) y el conector de los sistemas no se guardan:
// siempre vienen del servidor.

const CAJA = 'soma-app-1'
const ESCENAS = 'soma-3d' // las fotos de las demos en 3D: pesan y casi nunca cambian
const BASE = new URL(self.registration.scope).pathname

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CAJA).then((c) => c.addAll(['./', './app/manifest.webmanifest', './app/icono-192.png'])))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('soma-app-') && k !== CAJA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

/** Baja la app otra vez; si cambió, la guarda y le avisa a lo que esté abierto. */
async function renueva(caja, vieja, pagina) {
  const r = await fetch('./', { cache: 'no-cache' })
  if (!r.ok) return r
  const [a, b] = await Promise.all([vieja ? vieja.clone().text() : '', r.clone().text()])
  if (a === b) return r
  await caja.put('./', r.clone())
  if (vieja) {
    // la página que se está abriendo tarda en salir en la lista: a ella se le espera y se le manda directo
    const suya = pagina ? await self.clients.get(pagina) : null
    const abiertas = await self.clients.matchAll({ type: 'window' })
    for (const c of new Set([suya, ...abiertas.filter((x) => x.id !== suya?.id)])) c?.postMessage({ soma: 'nueva' })
  }
  return r
}

/** Una foto de las demos: la guardada, o la baja y tira la versión anterior. */
async function escena(e) {
  const caja = await caches.open(ESCENAS)
  const guardada = await caja.match(e.request)
  if (guardada) return guardada
  const r = await fetch(e.request)
  if (r.ok && r.type === 'basic') {
    await caja.delete(e.request, { ignoreSearch: true })
    await caja.put(e.request, r.clone())
  }
  return r
}

async function portada(e) {
  const caja = await caches.open(CAJA)
  const guardada = await caja.match('./')
  if (!guardada) return renueva(caja, null)
  e.waitUntil(renueva(caja, guardada.clone(), e.resultingClientId).catch(() => {}))
  return guardada
}

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE)) return
  const que = u.pathname.slice(BASE.length)
  if (que === '' || que === 'index.html') e.respondWith(portada(e))
  else if (que.startsWith('app/')) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)))
  else if (que.startsWith('3d/')) e.respondWith(escena(e))
})

// Alguien escribió en la web: suena aunque el CRM esté cerrado (supabase/functions/aviso-web).
self.addEventListener('push', (e) => {
  let a = {}
  try {
    a = e.data.json()
  } catch {}
  e.waitUntil(
    self.registration.showNotification(a.titulo || 'Alguien escribió en la web', {
      body: a.texto || '',
      tag: a.marca,
      icon: './app/icono-192.png',
      badge: './app/icono-192.png',
      data: { ruta: a.ruta || '#/crm/web' },
    }),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const ruta = String(e.notification.data?.ruta || '').startsWith('#/crm') ? e.notification.data.ruta : '#/crm/web'
  const a = new URL('./' + ruta, self.registration.scope).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (l) => {
      // si el CRM ya está abierto, se usa esa ventana
      const c = l.find((x) => new URL(x.url).pathname === new URL(self.registration.scope).pathname)
      if (!c) return self.clients.openWindow(a)
      await c.focus()
      return c.navigate(a).catch(() => self.clients.openWindow(a))
    }),
  )
})

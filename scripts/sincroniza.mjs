// Dos dispositivos con cuenta contra un Postgres de verdad: que a nadie se le pierda nada.
//   node scripts/sincroniza.mjs [puerto]
// Sin puerto levanta su propio servidor. La base es la de scripts/lib/nube.mjs: las migraciones del
// repo corriendo aquí mismo, así que no toca la real. Es una historia en orden: Dalí en la compu,
// Alex en el teléfono, un mes de trabajo y las situaciones en las que algo se podría perder.
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import net from 'node:net'
import { ESQUEMA, SIN_TEXTO } from '../src/data/esquema.js'
import { crearNube } from './lib/nube.mjs'

const require = createRequire(import.meta.url)
const { navegador, siembraMes } = require('./lib/soma.cjs')

const luego = (ms) => new Promise((r) => setTimeout(r, ms))
let propio = null
let puerto = process.argv[2]
if (!puerto) {
  puerto = await new Promise((ok) => {
    const s = net.createServer().listen(0, () => {
      const p = s.address().port
      s.close(() => ok(p))
    })
  })
  propio = spawn('npx', ['vite', '--port', String(puerto), '--strictPort'], { stdio: 'ignore', detached: true })
}
const U = `http://localhost:${puerto}/`
for (let i = 0; i < 100 && !(await fetch(U).then((r) => r.ok, () => false)); i++) await luego(150)

const [nube, b] = await Promise.all([crearNube({ tardanza: 30 }), navegador()])
let bien = 0
const fallas = []
const cierto = (x, t) => {
  if (x) bien++
  else fallas.push(t)
  console.log(`  ${x ? '✓' : '✗'} ${t}`)
}

// ── Un dispositivo ──
/** El almacén de la app, el mismo que ella usa: el servidor de desarrollo puede servir dos copias. */
const ALMACEN = () => {
  const u = performance.getEntriesByType('resource').map((x) => x.name).filter((n) => n.includes('/src/data/store.js'))
  return import(u.at(-1) || '/src/data/store.js').then((m) => (window.__store = m.store))
}
async function aparato(nombre, tam) {
  const cel = tam.width < 700
  const ctx = await b.newContext({ viewport: tam, permissions: ['geolocation'], geolocation: { latitude: 19.7, longitude: -103.46 }, isMobile: cel, hasTouch: cel })
  await ctx.addInitScript(() => performance.setResourceTimingBufferSize(20000))
  await nube.engancha(ctx)
  const x = { nombre, ctx, errores: [] }
  x.pestana = async (ruta) => {
    const p = await ctx.newPage()
    p.setDefaultTimeout(12000)
    p.on('pageerror', (e) => x.errores.push(`${nombre}: ${e.message}`))
    await p.routeWebSocket((u) => u.hostname === 'localhost', () => {})
    await p.goto(U + ruta)
    await p.waitForSelector('#app > *')
    await p.evaluate(ALMACEN)
    return p
  }
  /** Le pide algo al almacén de esta pestaña: di('guardar', 'prospectos', {…}) */
  x.di = (que, ...a) => x.p.evaluate(([que, a]) => window.__store[que](...a), [que, a])
  x.estado = () => x.p.evaluate(() => window.__store.estado)
  x.uno = (t, id) => x.di('uno', t, id)
  x.sync = () => x.di('sincronizar')
  /** Sincroniza hasta que no quede nada por subir (o hasta que se canse). */
  x.alDia = async () => {
    for (let i = 0; i < 8; i++) {
      await x.sync()
      const e = await x.estado()
      if (!e.pendientes || e.pendientes === e.atorados) return e
    }
    return x.estado()
  }
  x.senal = (hay) => ctx.setOffline(!hay)
  return x
}
const crea = async (x, quien, correo) => {
  const p = x.p
  await p.goto(U + '#/entrar?codigo=soma-prueba')
  await p.waitForSelector('.en-caja')
  await p.click(`[data-soy="${quien}"]`)
  await p.fill('[name="correo"]', correo)
  await p.fill('[name="clave"]', 'contra-de-prueba')
  await p.click('.en-ok')
  await p.waitForFunction(() => location.hash.startsWith('#/crm') || !document.querySelector('.a-error')?.hidden, null, { timeout: 20000 })
  const mal = await p.evaluate(() => (location.hash.startsWith('#/crm') ? '' : document.querySelector('.a-error').textContent))
  cierto(!mal, `${quien} crea su cuenta con el código de equipo${mal && ': ' + mal}`)
}
const mismo = (v) => (v == null ? null : typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? Date.parse(v) : typeof v === 'object' ? JSON.stringify(Object.entries(v).sort()) : v)
/** ¿Los dos dispositivos tienen lo mismo en esta tabla? Devuelve las diferencias. */
async function diferencias(t) {
  const [x, y] = await Promise.all([A.di('lista', t), B.di('lista', t)])
  const otras = new Map(y.map((f) => [f.id, f]))
  const mal = x.length === y.length ? [] : [`${x.length} en la compu y ${y.length} en el teléfono`]
  for (const f of x) for (const k of ESQUEMA[t].cols) if (otras.has(f.id) && mismo(f[k]) !== mismo(otras.get(f.id)[k])) mal.push(`${k}: ${JSON.stringify(f[k])} ≠ ${JSON.stringify(otras.get(f.id)[k])}`)
  return mal
}
const enNube = async (id, cols, t = 'prospectos') => (await nube.sql(`select ${cols} from public.${t} where id = $1`, [id]))[0]

let A, B
const casos = {
  'Las columnas de la app y las de la base son las mismas': async () => {
    const mal = []
    for (const [t, { cols }] of Object.entries(ESQUEMA))
      for (const c of cols) {
        const k = nube.tipos[t]?.[c]
        if (!k) mal.push(`${t}.${c} no existe en la base`)
        else if (!['text', 'jsonb'].includes(k) && !SIN_TEXTO.has(c) && c !== 'id' && c !== 'tipo') mal.push(`${t}.${c} es ${k} y no está en SIN_TEXTO`)
        else if (k === 'text' && SIN_TEXTO.has(c)) mal.push(`${t}.${c} es texto y está en SIN_TEXTO`)
      }
    cierto(!mal.length, mal.join(' · ') || 'todas están, y cada fecha o número está anotado como tal')
  },

  'Un mes de trabajo sin cuenta sube completo al crearla': async () => {
    A = await aparato('compu', { width: 1280, height: 800 })
    await A.ctx.addInitScript(() => {
      if (sessionStorage.getItem('ya')) return
      sessionStorage.setItem('ya', '1')
      localStorage.setItem('soma.local', '1')
      localStorage.setItem('soma.nombre', 'Dalí')
    })
    A.p = await A.pestana('#/crm')
    await siembraMes(A.p)
    await A.p.reload()
    await A.p.evaluate(ALMACEN)
    await crea(A, 'Dalí', 'dali@ejemplo.invalid')
    const e = await A.alDia()
    cierto(!e.pendientes && !e.error, `no queda nada por subir${e.error ? ': ' + e.error : ''}`)
    const [{ c }] = await nube.sql('select count(*)::int c from public.prospectos')
    cierto(c === 12, `los 12 negocios están en la nube (hay ${c})`)
  },

  'El teléfono de Alex, nuevo, ve exactamente lo mismo': async () => {
    B = await aparato('teléfono', { width: 390, height: 844 })
    B.p = await B.pestana('#/entrar')
    await crea(B, 'Alex', 'alex@ejemplo.invalid')
    await B.alDia()
    const mal = []
    for (const t of Object.keys(ESQUEMA)) mal.push(...(await diferencias(t)).map((x) => `${t} · ${x}`))
    cierto(!mal.length, mal.slice(0, 4).join(' | ') || 'las 14 tablas son iguales, columna por columna')
    const roles = (await nube.sql('select nombre, rol from public.equipo order by creado')).map((x) => `${x.nombre} ${x.rol}`).join(', ')
    cierto(roles === 'Dalí admin, Alex miembro', `el primero administra: ${roles}`)
  },

  'Alex anota un negocio con foto, sin señal en la calle': async () => {
    const p = B.p
    await B.senal(false)
    await p.evaluate(() => document.querySelector('[data-anotar]').click())
    await p.fill('.dlg [name="negocio"]', 'Mariscos El Farito')
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.dlg [data-foto]')])
    await fc.setFiles(new URL('../public/para/tarjeta.png', import.meta.url).pathname)
    await p.click('.dlg [data-accion="ok"]')
    await p.waitForFunction(() => window.__store.lista('fotos').length === 1)
    await luego(300)
    cierto(!(await A.di('lista', 'prospectos')).some((x) => x.negocio === 'Mariscos El Farito'), 'sin señal, a Dalí todavía no le llega')
    await B.senal(true)
    await B.alDia()
    for (let i = 0; i < 40 && !(await nube.sql('select 1 from storage.objects')).length; i++) await luego(100)
    await A.alDia()
    const f = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'Mariscos El Farito')
    cierto(f?.ubicacion?.lat, 'en cuanto vuelve la señal le llega, con su ubicación')
    const [foto] = await A.di('lista', 'fotos')
    const ancho = await A.p.evaluate(async (ruta) => {
      const u = performance.getEntriesByType('resource').map((x) => x.name).filter((n) => n.includes('/src/data/archivos.js')).at(-1)
      const url = await (await import(u || '/src/data/archivos.js')).archivos.url('fotos', ruta)
      if (!url) return 0
      return new Promise((r) => {
        const i = new Image()
        i.onload = () => r(i.naturalWidth)
        i.onerror = () => r(0)
        i.src = url
      })
    }, foto?.ruta)
    cierto(ancho > 0, `y la foto se ve en su compu (${ancho} px de ancho)`)
  },

  'Escribir mientras sube': async () => {
    const { id } = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'La Casona')
    await A.di('guardar', 'prospectos', { id, notas: 'primera' })
    const sube = A.sync()
    await luego(12)
    await A.di('guardar', 'prospectos', { id, notas: 'primera y segunda' })
    await sube
    const aqui = (await A.uno('prospectos', id)).notas
    await A.alDia()
    const alla = (await enNube(id, 'notas')).notas
    cierto(aqui === 'primera y segunda' && alla === aqui, `lo último que se escribió no se pierde: aquí «${aqui}», en la nube «${alla}»`)
  },

  'Guardar y esperar a que suba, con otra subida a medias': async () => {
    const primera = A.sync()
    const f = await A.di('guardar', 'tareas', { texto: 'Llevar la tableta', tipo: 'manual' })
    await A.sync()
    cierto(await enNube(f.id, 'texto', 'tareas'), 'quien espera a que suba lo encuentra arriba')
    await primera
  },

  'Seguir escribiendo mientras sube, quedarse sin señal, y que el otro cambie otra cosa': async () => {
    const { id } = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'La Casona')
    const nuevo = await A.di('guardar', 'prospectos', { negocio: 'Pozolería Doña Lupe', etapa: 'nuevo' })
    await A.di('guardar', 'prospectos', { id, notas: 'uno' })
    const sube = A.sync()
    await luego(12)
    await A.di('guardar', 'prospectos', { id, notas: 'uno y dos' })
    await A.di('guardar', 'prospectos', { id: nuevo.id, contacto: 'Lupe' })
    // la primera vuelta alcanza a subir y la señal se va antes de la segunda
    for (let i = 0; i < 100 && (await enNube(id, 'notas')).notas !== 'uno'; i++) await luego(5)
    await A.senal(false)
    await sube
    await B.alDia()
    await B.di('guardar', 'prospectos', { id, direccion: 'Colón 8' })
    await B.di('guardar', 'prospectos', { id: nuevo.id, telefono: '3411112222' })
    await B.alDia()
    await A.senal(true)
    await A.alDia()
    await B.alDia()
    const v = [await enNube(id, 'notas, direccion'), await A.uno('prospectos', id), await B.uno('prospectos', id)]
    cierto(v.every((f) => f.notas === 'uno y dos' && f.direccion === 'Colón 8'), `se queda todo: ${JSON.stringify(v[0])}`)
    const n = [await enNube(nuevo.id, 'negocio, contacto, telefono'), await A.uno('prospectos', nuevo.id), await B.uno('prospectos', nuevo.id)]
    cierto(n.every((f) => f.negocio === 'Pozolería Doña Lupe' && f.contacto === 'Lupe' && f.telefono === '3411112222'), `también en un negocio recién creado: ${JSON.stringify(n[0])}`)
  },

  'Abrir un formulario y guardar sin cambiar nada': async () => {
    const f = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'La Casona')
    await A.di('guardar', 'prospectos', { id: f.id, negocio: f.negocio, contacto: f.contacto, notas: f.notas })
    cierto(!(await A.estado()).pendientes && (await A.uno('prospectos', f.id)).actualizado === f.actualizado, 'no cuenta como movimiento ni gasta datos')
  },

  'Una fecha vacía en un formulario': async () => {
    const { id } = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'Veterinaria Huellas')
    await A.di('guardar', 'prospectos', { id, proxima_fecha: '', proxima_accion: '' })
    const e = await A.alDia()
    cierto(!e.error && !e.pendientes && (await enNube(id, 'proxima_fecha')).proxima_fecha === null, 'se guarda como nada y sube')
  },

  'Un dato que el servidor no acepta no detiene a los demás': async () => {
    const g = await A.di('guardar', 'pagos', { concepto: 'Prueba', monto: 'mil quinientos', fecha: '2026-12-01' })
    const otros = []
    for (let i = 0; i < 9; i++) otros.push((await A.di('guardar', 'pagos', { concepto: 'Bueno ' + i, monto: 100 + i, fecha: '2026-12-01' })).id)
    const t = await A.di('guardar', 'tareas', { texto: 'Comprar cinta', tipo: 'manual', para: '' })
    let e = await A.alDia()
    const subieron = (await nube.sql('select count(*)::int c from public.pagos where id::text = any($1)', [otros]))[0].c
    cierto(subieron === 9 && (await enNube(t.id, 'texto', 'tareas')), `sube todo lo demás (${subieron} de 9 pagos y la tarea)`)
    cierto(e.pendientes === 1 && e.atorados === 1 && !e.error, `y se avisa que uno no subió: ${e.pendientes} por subir, ${e.atorados} atorado`)
    await A.di('guardar', 'pagos', { id: g.id, monto: 1500 })
    e = await A.alDia()
    cierto(!e.pendientes && !e.atorados && Number((await enNube(g.id, 'monto', 'pagos')).monto) === 1500, 'corregido, sube')
  },

  'Dalí mueve la etapa y Alex escribe una nota del mismo negocio': async () => {
    const { id } = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'Tacos El Güero')
    await A.alDia()
    await B.alDia()
    await A.di('guardar', 'prospectos', { id, etapa: 'demo' })
    await A.alDia()
    await B.di('guardar', 'prospectos', { id, notas: 'Quiere verlo el jueves' }) // Alex todavía no sabe de la etapa
    await B.alDia()
    await A.alDia()
    const [x, y, z] = [await enNube(id, 'etapa, notas'), await A.uno('prospectos', id), await B.uno('prospectos', id)]
    cierto([x, y, z].every((f) => f.etapa === 'demo' && f.notas === 'Quiere verlo el jueves'), `se quedan las dos cosas, en la nube y en los dos: ${JSON.stringify(x)}`)
  },

  'Uno sin señal y el otro con señal': async () => {
    const { id } = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'Café Nogal')
    await B.alDia()
    await B.senal(false)
    await B.di('guardar', 'prospectos', { id, contacto: 'Iván Mora Ruiz', direccion: 'Hidalgo 5' }) // antes, sin señal
    await luego(40)
    await A.di('guardar', 'prospectos', { id, telefono: '3411119999', direccion: 'Hidalgo 50' }) // después, con señal
    await A.alDia()
    await B.senal(true)
    await B.alDia()
    await A.alDia()
    const [x, y, z] = [await enNube(id, 'contacto, telefono, direccion'), await A.uno('prospectos', id), await B.uno('prospectos', id)]
    cierto([x, y, z].every((f) => f.contacto === 'Iván Mora Ruiz' && f.telefono === '3411119999'), `lo que se hizo sin señal no se pierde: ${JSON.stringify(x)}`)
    cierto([x, y, z].every((f) => f.direccion === 'Hidalgo 50'), 'y en la dirección, que cambiaron los dos, queda la corrección más nueva')
    await B.senal(false)
    await B.di('ponAjuste', 'contacto', { whatsapp: '3410000001' })
    await luego(40)
    await A.di('ponAjuste', 'contacto', { whatsapp: '3410000002' })
    await A.alDia()
    await B.senal(true)
    await B.alDia()
    await A.alDia()
    const w = [await A.di('ajuste', 'contacto'), await B.di('ajuste', 'contacto')].map((c) => c.whatsapp)
    cierto(w.every((c) => c === '3410000002'), `lo mismo con un ajuste: ${w.join(' y ')}`)
  },

  'El reloj de una compu va tres minutos adelante': async () => {
    const { id } = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'Óptica Central')
    await A.p.evaluate(() => {
      const D = (window.__Date = Date)
      const mas = 180000
      window.Date = class extends D {
        constructor(...a) {
          if (a.length) super(...a)
          else super(D.now() + mas)
        }
        static now() {
          return D.now() + mas
        }
      }
    })
    await A.di('guardar', 'prospectos', { id, direccion: 'Ocampo 12' })
    await A.alDia()
    const despues = await A.di('guardar', 'tareas', { texto: 'Con el reloj corregido', tipo: 'manual' })
    cierto(Math.abs(Date.parse(despues.actualizado) - Date.now()) < 5000, 'en cuanto sube algo, corrige su hora con la del servidor')
    await B.di('guardar', 'prospectos', { id, notas: 'Abren a las 10' }) // sin haber visto lo de Dalí
    await B.alDia()
    await B.di('guardar', 'prospectos', { id, direccion: 'Ocampo 21' })
    await B.alDia()
    await A.p.evaluate(() => (window.Date = window.__Date))
    await A.alDia()
    const x = await enNube(id, 'direccion, notas')
    cierto(x.direccion === 'Ocampo 21' && x.notas === 'Abren a las 10', `lo que Alex corrige después sí entra: ${JSON.stringify(x)}`)
    cierto((await A.uno('prospectos', id)).direccion === 'Ocampo 21', 'y a Dalí le llega')
  },

  'Dos pestañas abiertas en la misma compu': async () => {
    const otra = await A.pestana('#/crm/prospectos')
    await A.senal(false)
    await otra.evaluate(() => window.__store.guardar('prospectos', { negocio: 'Desde la otra pestaña', etapa: 'nuevo' }))
    await A.di('guardar', 'prospectos', { negocio: 'Desde la primera', etapa: 'nuevo' }) // enseguida: sin dar tiempo a que se enteren
    await luego(250)
    const nombres = (await A.di('lista', 'prospectos')).map((x) => x.negocio).filter((x) => x.startsWith('Desde'))
    cierto(nombres.length === 2, `ninguna pisa a la otra: ${nombres.join(' y ')}`)
    cierto(await otra.evaluate(() => window.__store.lista('prospectos').some((x) => x.negocio === 'Desde la primera')), 'y las dos ven lo mismo sin recargar')
    await A.senal(true)
    await A.alDia()
    cierto((await nube.sql(`select 1 from public.prospectos where negocio like 'Desde%'`)).length === 2, 'suben las dos')

    // El choque, a propósito: la otra guarda sin haber visto lo que se acaba de guardar aquí.
    await A.senal(false)
    const { id: spa } = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'Desde la otra pestaña')
    const era = await otra.evaluate(() => ['soma.db.prospectos', 'soma.cola'].map((k) => [k, localStorage.getItem(k)]))
    const { id: nueva } = await A.di('guardar', 'prospectos', { negocio: 'En el mismo instante', etapa: 'nuevo' })
    await A.di('guardar', 'prospectos', { id: spa, notas: 'Sin terraza' })
    await A.di('guardar', 'prospectos', { id: spa, notas: 'Con terraza' })
    await otra.evaluate((era) => era.forEach(([k, v]) => localStorage.setItem(k, v)), era)
    await luego(250)
    const [q, w] = [await A.uno('prospectos', nueva), await A.uno('prospectos', spa)]
    cierto(q && w.notas === 'Con terraza', 'si las dos guardan en el mismo instante, tampoco se pierde')
    const vueltas = await A.p.evaluate(() => new Promise((ok) => {
      let n = 0
      addEventListener('storage', () => n++)
      setTimeout(() => ok(n), 400)
    }))
    cierto(!vueltas, 'y no se quedan contestando entre ellas')
    cierto(await otra.evaluate(([a, b]) => !!window.__store.uno('prospectos', a) && window.__store.uno('prospectos', b).notas === 'Con terraza', [nueva, spa]), 'y la otra también lo ve')
    await A.senal(true)
    await A.alDia()
    cierto((await enNube(spa, 'notas')).notas === 'Con terraza' && (await enNube(nueva, 'negocio'))?.negocio, 'y sube')
    await otra.close()
  },

  'Borrar aquí lo quita allá, y los ajustes se comparten': async () => {
    const { id } = (await A.di('lista', 'prospectos')).find((x) => x.negocio === 'Spa Jazmín')
    await A.di('borrar', 'prospectos', id)
    await A.di('ponAjuste', 'metas', { visitas: 12, segundas: 4 })
    await A.alDia()
    await B.alDia()
    cierto(!(await B.uno('prospectos', id)), 'el negocio borrado ya no le sale a Alex')
    cierto((await B.di('ajuste', 'metas'))?.visitas === 12, 'la meta que puso Dalí le llega a Alex')
  },

  'Más de mil renglones de una tabla': async () => {
    await nube.sql(`insert into public.bitacora (tipo, texto) select 'nota', 'n' || g from generate_series(1, 2300) g`)
    const antes = (await B.di('lista', 'bitacora')).length
    await B.sync()
    const hay = (await B.di('lista', 'bitacora')).length
    cierto(hay - antes === 2300, `bajan todos de una vez (${hay - antes})`)
    let repinta = 0
    await B.p.evaluate(() => {
      window.__avisos = []
      window.__store.alCambiar((t) => window.__avisos.push(t))
    })
    await B.sync()
    repinta = (await B.p.evaluate(() => window.__avisos)).filter((t) => t !== '_sync').length
    cierto(repinta === 0, `sin nada nuevo no se vuelve a pintar la pantalla (${repinta} avisos)`)
  },

  'El navegador se queda sin espacio': async () => {
    await B.p.evaluate(() => {
      let x = 'x'.repeat(1 << 20)
      for (let i = 0; x.length > 64; i++) {
        try {
          localStorage.setItem('relleno' + i, x)
        } catch {
          x = x.slice(0, x.length >> 1)
        }
      }
    })
    const f = await B.di('guardar', 'prospectos', { negocio: 'Ya no cupo', etapa: 'nuevo' })
    cierto((await B.estado()).lleno, 'lo dice')
    await B.alDia()
    cierto((await enNube(f.id, 'negocio'))?.negocio === 'Ya no cupo', 'y lo que se anota sí llega a la nube')
    await B.p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('relleno')).forEach((k) => localStorage.removeItem(k)))
    await B.di('guardar', 'prospectos', { id: f.id, notas: 'con espacio otra vez' })
    cierto(!(await B.estado()).lleno, 'con espacio otra vez, deja de avisar')
    await B.alDia()
  },

  'Al servidor todavía le falta una tabla nueva': async () => {
    nube.ocultas.add('servicios')
    const n = await A.di('guardar', 'prospectos', { negocio: 'Con la tabla pendiente', etapa: 'nuevo' })
    const s = await A.di('guardar', 'servicios', { tipo: 'dominio', nombre: 'fondalupe.com', costo: 329.99, moneda: 'MXN', cada: 12, vence: '2027-12-22' })
    await A.sync()
    const e = await A.estado()
    cierto(!e.error && !e.despertando, `no lo toma como falla${e.error ? ': ' + e.error : ''}`)
    cierto(!!(await enNube(n.id, 'negocio')), 'lo demás sí sube')
    cierto(await A.di('porSubir', 'servicios', s.id), 'lo de esa tabla espera en la cola')
    nube.ocultas.clear()
    await A.alDia()
    cierto((await nube.sql('select nombre from public.servicios where id = $1', [s.id]))[0]?.nombre === 'fondalupe.com', 'y sube solo cuando la tabla ya existe')
    await A.di('borrar', 'servicios', s.id)
    await A.di('borrar', 'prospectos', n.id)
    await A.alDia()
  },

  'La contraseña de un sistema': async () => {
    const s = (await A.di('lista', 'sistemas'))[0]
    const c = await A.di('guardar', 'credenciales', { sistema_id: s.id, prospecto_id: s.prospecto_id, etiqueta: 'Panel', usuario: 'admin' })
    await A.alDia()
    const token = await A.p.evaluate(() => JSON.parse(localStorage.getItem('soma.sesion')).access_token)
    const rpc = (fn, x, t = token) => nube.atiende({ metodo: 'POST', url: `https://x/rest/v1/rpc/${fn}`, cabeceras: { authorization: 'Bearer ' + t }, cuerpo: JSON.stringify(x) })
    await rpc('credencial_guardar', { p_id: c.id, p_secreto: 'clave-del-panel' })
    cierto(JSON.parse((await rpc('credencial_ver', { p_id: c.id })).body) === 'clave-del-panel', 'se guarda cifrada y el equipo la puede ver')
    nube.errores.length = 0
    cierto((await rpc('credencial_ver', { p_id: c.id }, 'x')).status !== 200, 'sin sesión, no')
    nube.errores.length = 0
    await A.alDia()
    cierto(!JSON.stringify(await A.p.evaluate(() => ({ ...localStorage }))).includes('clave-del-panel'), 'y no se queda en el dispositivo')
  },

  'El cliente abre su recibo y su propuesta sin cuenta': async () => {
    const pago = (await A.di('lista', 'pagos')).find((x) => x.concepto === 'Membresía mensual')
    const q = (await A.di('lista', 'propuestas')).find((x) => x.estado === 'presentada')
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await nube.engancha(ctx)
    const p = await ctx.newPage()
    await p.goto(`${U}recibo/#${pago.id}`)
    await p.waitForFunction(() => /1,500/.test(document.body.innerText), null, { timeout: 9000 }).then(() => cierto(true, 'el recibo abre con su monto'), () => cierto(false, 'el recibo no abrió'))
    await p.goto(`${U}propuesta/#${q.id}`)
    await p.waitForFunction(() => /Girasoles/.test(document.body.innerText), null, { timeout: 9000 }).then(() => cierto(true, 'la propuesta abre con su nombre'), () => cierto(false, 'la propuesta no abrió'))
    await ctx.close()
  },

  'Quién puede ver qué': async () => {
    const cuantos = (quien) => nube.como(quien, (tx) => tx.query('select count(*)::int c from public.prospectos')).then((r) => r.rows[0].c, () => 'no lo dejan')
    const nadie = await cuantos({ role: 'anon' })
    const ajeno = await cuantos({ role: 'authenticated', sub: '00000000-0000-4000-8000-000000000001' })
    cierto(nadie === 'no lo dejan' || nadie === 0, `sin cuenta no se ve ningún negocio (${nadie})`)
    cierto(ajeno === 0, `una cuenta que no es del equipo tampoco (${ajeno})`)
  },

  'Cerrar sesión limpia el dispositivo': async () => {
    const p = B.p
    const queda = () =>
      p.evaluate(async () => {
        const db = await new Promise((r) => (Object.assign(indexedDB.open('soma-archivos', 1), { onsuccess: (e) => r(e.target.result) })))
        const cuantos = (t) => new Promise((r) => (db.transaction(t).objectStore(t).count().onsuccess = (e) => r(e.target.result)))
        const archivos = (await cuantos('blobs')) + (await cuantos('trozos'))
        db.close()
        return { archivos, guardado: Object.keys(localStorage).filter((k) => /^soma\.(db\.|cola|marcas|sesion)/.test(k)) }
      })
    cierto((await queda()).archivos === 1, 'el teléfono tiene una foto de un cliente')
    await B.senal(false)
    await B.di('guardar', 'prospectos', { negocio: 'Sin subir', etapa: 'nuevo' })
    const pide = () => p.evaluate(() => document.querySelector('[data-salir]').click())
    const dice = () => p.evaluate(() => [...document.querySelectorAll('#capas .dlg')].at(-1)?.innerText.replace(/\s+/g, ' ') || '')
    const acepta = () => p.evaluate(() => [...document.querySelectorAll('#capas .dlg button')].filter((b) => b.textContent.trim() === 'Cerrar sesión').at(-1).click())
    await pide()
    await p.waitForSelector('#capas .dlg')
    await acepta()
    await p.waitForFunction(() => /no ha subido/i.test(document.querySelector('#capas')?.innerText || ''), null, { timeout: 11000 }).catch(() => {})
    cierto(/no ha subido/i.test(await dice()), `si algo no ha subido, avisa antes: «${await dice()}»`)
    await p.keyboard.press('Escape')
    await luego(400)
    cierto((await B.estado()).pendientes === 1, 'y se puede cancelar sin perderlo')
    await B.senal(true)
    await pide()
    await p.waitForSelector('#capas .dlg')
    await acepta()
    await p.waitForFunction(() => location.hash.startsWith('#/entrar'), null, { timeout: 11000 })
    await luego(300)
    cierto((await nube.sql(`select 1 from public.prospectos where negocio = 'Sin subir'`)).length === 1, 'con señal, lo que faltaba sube antes de salir')
    const q = await queda()
    cierto(!q.guardado.length && !q.archivos, `no queda nada de los clientes en el teléfono${q.guardado.length || q.archivos ? ': ' + JSON.stringify(q) : ''}`)
  },
}

const t0 = Date.now()
try {
  for (const [nombre, fn] of Object.entries(casos)) {
    console.log(nombre)
    await fn()
  }
} catch (e) {
  cierto(false, `se detuvo: ${e.message.split('\n')[0]}`)
}
const rechazos = nube.errores.filter((e) => !/22P02|22007/.test(e))
if (rechazos.length) cierto(false, `el servidor rechazó: ${[...new Set(rechazos)].slice(0, 4).join(' · ')}`)
const deApp = [...(A?.errores || []), ...(B?.errores || [])]
if (deApp.length) cierto(false, `errores de la app: ${[...new Set(deApp)].slice(0, 4).join(' · ')}`)
console.log(`\n${bien} bien, ${fallas.length} con fallas · ${((Date.now() - t0) / 1000).toFixed(1)} s`)
await b.close()
if (propio) process.kill(-propio.pid)
process.exit(fallas.length ? 1 : 0)

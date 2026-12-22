// Prueba las reglas de la operación (src/operacion/): la plantilla por giro, los agotados en
// cascada, el turno en la cola, juntar mesas, el corte de propinas, el cierre y los
// reconocimientos.
//
//   node scripts/operacion.mjs
//
// Sale con código 1 si algo falla.

import { readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')
const importar = (ruta) => import(pathToFileURL(join(raiz, ruta)).href)

const P = await importar('operacion/plantilla.js')
const L = await importar('operacion/logica.js')
const restaurante = (await importar('content/nichos/restaurante.js')).default

let bien = 0
const fallas = []
function prueba(nombre, fn) {
  try {
    fn()
    bien++
  } catch (e) {
    fallas.push(`${nombre}: ${e.message}`)
  }
}
const igual = (a, b, que = '') => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que} esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`)
}
const cierto = (x, que) => {
  if (!x) throw new Error(que)
}

// ── La plantilla ──
const NICHOS_SUELTOS = {}
for (const f of readdirSync(join(raiz, 'content/nichos')).filter((x) => x.endsWith('.js') && x !== 'index.js')) {
  const n = (await importar(`content/nichos/${f}`)).default
  NICHOS_SUELTOS[n.id] = n
  prueba(`plantilla de ${n.id}`, () => {
    const op = P.plantilla(n)
    cierto(op.mesas.length === 8, 'ocho mesas de arranque')
    cierto(op.carta.length > 0, 'carta vacía')
    cierto(op.equipo.some((p) => p.rol === 'mesero'), 'sin quien atienda')
    cierto(op.carta.every((c) => op.estaciones.some((e) => e.id === c.estacion)), 'un platillo va a una estación que no existe')
    cierto(op.mesas.every((m) => m.x >= 0 && m.x <= 100 && m.y >= 0 && m.y <= 100), 'una mesa quedó fuera del mapa')
    cierto(op.carta.every((c) => c.minutos > 0), 'un platillo sin minutos')
  })
}

const op = P.plantilla(restaurante)

prueba('la bebida va a barra y lo demás a cocina', () => {
  igual(op.carta.find((c) => c.nombre === 'Cerveza artesanal').estacion, 'barra')
  igual(op.carta.find((c) => c.nombre === 'Arrachera a la parrilla').estacion, 'cocina')
})

prueba('la estación se decide por palabra completa: un aguachile no es agua', () => {
  igual(P.estacionDe('Entradas', 'Aguachile de camarón'), 'cocina')
  igual(P.estacionDe('', 'Aguachile de camarón'), 'cocina')
  igual(P.estacionDe('', 'Agua de jamaica'), 'barra')
  igual(P.estacionDe('', 'Cervezas'), 'barra')
  igual(P.estacionDe('Cocteles', 'Piña colada'), 'barra')
  igual(P.estacionDe('Postres', 'Pastel de café'), 'cocina')
  igual(P.estacionDe('Bebidas', 'Café de olla'), 'barra')
  igual(P.minutosDe('Entradas', 'Aguachile'), 10)
  igual(P.estacionDe('Aguachiles', 'Verde'), 'cocina')
  igual(P.estacionDe('Coctelería', 'Margarita'), 'barra')
  igual(P.minutosDe('Platos fuertes', 'Arrachera'), 20)
})

prueba('el platillo lleva el insumo de su nombre', () => {
  cierto(op.carta.find((c) => c.nombre === 'Arrachera a la parrilla').lleva.includes('Arrachera'), 'la arrachera no lleva arrachera')
})

prueba('llenar mesas: numera, cabe en el mapa y reparte meseros', () => {
  const ms = P.llenarMesas(14, ['Salón', 'Terraza'], ['Ana', 'Beto'])
  igual(ms.length, 14)
  igual(ms.map((m) => m.nombre).slice(0, 3), ['1', '2', '3'])
  cierto(ms.filter((m) => m.zona === 'Terraza').length === 4, 'la terraza se queda con la cuarta parte')
  cierto(new Set(ms.map((m) => `${m.x},${m.y}`)).size === 14, 'dos mesas quedaron encimadas')
  cierto(ms[0].mesero === 'Ana' && ms[13].mesero === 'Beto', 'los meseros no se repartieron')
  igual(P.llenarMesas(0).length, 0)
  igual(P.llenarMesas(500).length, 60)
})

prueba('leer una carta pegada', () => {
  const c = P.leerCarta(`ENTRADAS
Guacamole con totopos 95
Queso fundido ........ $110.00

Cocteles:
Piña colada - 120
Margarita  $ 135
`)
  igual(c.length, 4)
  igual(c[0], { nombre: 'Guacamole con totopos', precio: 95, categoria: 'Entradas', estacion: 'cocina', minutos: 10, lleva: [], adorno: [] })
  igual([c[1].nombre, c[1].precio], ['Queso fundido', 110])
  igual([c[2].categoria, c[2].estacion, c[2].minutos], ['Cocteles', 'barra', 5])
  igual(c[3].precio, 135)
  igual(P.leerCarta('').length, 0)
})

prueba('lo guardado va encima de la plantilla, y las reglas se mezclan', () => {
  const o = P.operacionDe({ operacion: { mesas: [{ id: 'a', nombre: 'VIP', x: 50, y: 50, sillas: 8, forma: 'larga', zona: 'Salón', mesero: 'Nadie' }], reglas: { alertaMesa: 15, propina: { aporta: 7 } } } }, restaurante)
  igual(o.mesas.length, 1)
  igual(o.mesas[0].mesero, '', 'un mesero que no está en el equipo no puede ser dueño:')
  igual(o.reglas.alertaMesa, 15)
  igual(o.reglas.propina.aporta, 7)
  igual(o.reglas.propina.sugerida, 10)
  cierto(o.carta.length === op.carta.length, 'la carta debía quedarse de la plantilla')
  cierto(o.propia === true && P.operacionDe(null, restaurante).propia === false, 'la marca de propia')
  cierto(!('propia' in P.paraGuardar(o)), 'lo que se guarda no lleva la marca')
})

prueba('fuera de la comida el cierre no habla de cocina', () => {
  for (const g of ['salon', 'ferreteria', 'dentista', 'hotel', 'gimnasio', 'general']) {
    const n = NICHOS_SUELTOS[g]
    const r = P.plantilla(n).reglas
    cierto(r.cierre.length >= 5 && r.fondo.length >= 3, `${g}: cierre corto`)
    cierto(!/salser|campana|cristaler|botella|cava|comida/i.test(JSON.stringify([r.cierre, r.fondo, r.propina.motivos])), `${g}: el cierre habla de cocina`)
    const corte = L.cortePropinas(P.plantilla(n), [{ mesero: P.conRol(P.plantilla(n), 'mesero')[0], mesa: '1', total: 1000, propina: 100 }])
    cierto(corte.fondo > 0 && corte.repartido >= corte.fondo - 2, `${g}: el fondo de propinas no le toca a nadie`)
    const hay = new Set(P.plantilla(n).equipo.map((p) => p.rol))
    cierto(r.cierre.every((t) => hay.has(t.rol)), `${g}: una tarea va a un puesto que no hay`)
  }
})

prueba('en los giros de servicio, lo que se pega llega a la agenda', () => {
  const n = NICHOS_SUELTOS.salon
  const op = P.plantilla(n)
  igual(op.carta.slice(0, n.muestra.servicios.length).map((c) => c.nombre), n.muestra.servicios.map((s) => s.nombre))
  const suya = P.leerCarta('Corte de dama 280\nTinte 900', 'Servicios')
  igual(suya.map((c) => [c.categoria, c.minutos]), [['Servicios', 30], ['Servicios', 30]])
  igual(P.muestraDe({ ...op, carta: suya }, n.muestra, n).servicios.map((s) => s.nombre), ['Corte de dama', 'Tinte'])
  // sin una parte que se llame «Servicios», toda su lista es de servicios
  const otra = P.leerCarta('Cortes\nCorte de dama 280\nUñas\nGelish 220')
  igual(P.muestraDe({ ...op, carta: otra }, n.muestra, n).servicios.length, 2)
  // con las dos partes, cada una a su lugar
  const m = P.muestraDe(op, n.muestra, n)
  igual([m.servicios.length, m.productos.length], [n.muestra.servicios.length, n.muestra.productos.length])
  // en una tienda los servicios de muestra no se tocan
  const f = NICHOS_SUELTOS.ferreteria
  igual(P.muestraDe(P.plantilla(f), f.muestra, f).servicios, f.muestra.servicios)
})

prueba('la muestra de las demos sale de la operación', () => {
  const m = P.muestraDe({ ...op, carta: [{ nombre: 'Taco', precio: 20, categoria: 'Tacos' }] }, { productos: [], personal: ['x'], clientes: ['c'], servicios: [], insumos: [] })
  igual(m.productos, [{ nombre: 'Taco', precio: 20, categoria: 'Tacos' }])
  igual(m.personal.slice(0, 2), ['Lupita', 'Chuy'])
  igual(m.clientes, ['c'])
})

// ── Agotados ──
const carta2 = {
  ...op,
  carta: [
    { nombre: 'Mojito', precio: 120, categoria: 'Cocteles', estacion: 'barra', minutos: 5, lleva: ['Ron'], adorno: ['Hierbabuena'] },
    { nombre: 'Piña colada', precio: 130, categoria: 'Cocteles', estacion: 'barra', minutos: 5, lleva: ['Ron'], adorno: [] },
    { nombre: 'Michelada', precio: 90, categoria: 'Cocteles', estacion: 'barra', minutos: 4, lleva: ['Cerveza'], adorno: ['Pepino'] },
    { nombre: 'Hamburguesa', precio: 180, categoria: 'Fuertes', estacion: 'cocina', minutos: 30, lleva: ['Carne'], adorno: [] },
    { nombre: 'Guacamole', precio: 95, categoria: 'Entradas', estacion: 'cocina', minutos: 8, lleva: [], adorno: [] },
  ],
}

prueba('se acaba un destilado y se tachan todos los cocteles que lo llevan', () => {
  const e = L.estadoCarta(carta2, { insumos: ['ron'] })
  igual(e.get('Mojito'), { estado: 'agotado', motivo: 'Falta ron', aviso: '' })
  igual(e.get('Piña colada').estado, 'agotado')
  igual(e.get('Michelada').estado, 'ok')
  igual(e.get('Hamburguesa').estado, 'ok')
})

prueba('falta un adorno: no se tacha, se avisa a la mesa', () => {
  igual(L.estadoCarta(carta2, { insumos: ['Pepino'] }).get('Michelada'), { estado: 'cambia', motivo: '', aviso: 'Hoy va sin pepino' })
  igual(L.estadoCarta(carta2, { insumos: ['Pepino'], cambios: { Pepino: 'Jícama' } }).get('Michelada').aviso, 'Hoy va con jícama en vez de pepino')
})

prueba('un platillo se acaba solo, sin insumo de por medio', () => {
  const e = L.estadoCarta(carta2, { productos: ['Guacamole'] })
  igual(e.get('Guacamole'), { estado: 'agotado', motivo: 'Se acabó', aviso: '' })
  igual(L.estadoCarta(carta2, {}).get('Guacamole').estado, 'ok', 'al reponerlo vuelve:')
})

prueba('avisa a quien trae ese platillo en una orden', () => {
  const a = L.afectados(carta2, { insumos: ['Ron'] }, [
    { id: 1, mesa: '4', mesero: 'Lupita', enviada: false, items: [{ nombre: 'Mojito', cant: 2 }] },
    { id: 2, mesa: '7', mesero: 'Chuy', enviada: true, items: [{ nombre: 'Piña colada', cant: 1 }, { nombre: 'Hamburguesa', cant: 1 }] },
    { id: 3, mesa: '2', mesero: 'Chuy', enviada: true, items: [{ nombre: 'Mojito', cant: 1, hecho: true }] },
  ])
  igual(a.map((x) => [x.orden, x.avisar, x.producto]), [[1, 'mesero', 'Mojito'], [2, 'preparacion', 'Piña colada']])
})

// ── El turno ──
const ords = [
  { id: 'a', mesa: '1', min: 9, items: [{ nombre: 'Mojito', cant: 2 }] }, // barra: 5 + 1 = 6
  { id: 'b', mesa: '2', min: 6, items: [{ nombre: 'Piña colada', cant: 1 }, { nombre: 'Hamburguesa', cant: 1 }] }, // barra 5, cocina 30
  { id: 'c', mesa: '3', min: 3, items: [{ nombre: 'Michelada', cant: 3 }] }, // barra 4 + 2 = 6
  { id: 'd', mesa: '4', min: 0, items: [{ nombre: 'Mojito', cant: 1 }, { nombre: 'Guacamole', cant: 1 }] }, // barra 5, cocina 8
]

prueba('cuánto trabajo es una orden para cada estación', () => {
  igual(L.trabajo(carta2, ords[0], 'barra'), 6)
  igual(L.trabajo(carta2, ords[1], 'cocina'), 30)
  igual(L.trabajo(carta2, ords[0], 'cocina'), 0)
})

prueba('la cola va por orden de llegada y solo con lo de esa estación', () => {
  const una = { ...carta2, estaciones: [{ id: 'cocina', nombre: 'Cocina', aLaVez: 2 }, { id: 'barra', nombre: 'Barra', aLaVez: 1 }] }
  const c = L.cola(una, ords, 'barra')
  igual(c.map((x) => x.orden.id), ['a', 'b', 'c', 'd'])
  igual(c.map((x) => x.antes), [0, 1, 2, 3])
  // a ya se prepara: le queda 1 (6 de trabajo, 9 esperando → mínimo 1). Luego 5, 6 y 5.
  igual(c.map((x) => x.falta), [1, 6, 12, 17])
  igual(L.cola(una, ords, 'cocina').map((x) => [x.orden.id, x.falta]), [['b', 24], ['d', 8]])
})

prueba('con dos a la vez la barra despacha más rápido', () => {
  const c = L.cola(carta2, ords, 'barra') // aLaVez: 2
  igual(c.map((x) => x.falta), [1, 1, 7, 6])
})

prueba('el turno de una orden: la estación más lenta manda', () => {
  const t = L.turno(carta2, ords, 'b')
  igual(t.por.map((x) => x.estacion), ['cocina', 'barra'])
  igual(t.falta, 24)
  igual(L.turno(carta2, ords, 'no-existe'), { por: [], falta: 0 })
})

prueba('lo que ya salió no cuenta en la cola', () => {
  const o = [{ id: 'x', min: 5, items: [{ nombre: 'Mojito', cant: 1, hecho: true }] }, { id: 'y', min: 2, items: [{ nombre: 'Mojito', cant: 1 }] }]
  igual(L.cola(carta2, o, 'barra').map((x) => x.orden.id), ['y'])
})

prueba('el tiempo se dice redondeado', () => {
  igual(L.diceFalta(1), 'ya casi sale')
  igual(L.diceFalta(7), 'unos 7 min')
  igual(L.diceFalta(12), 'unos 10 min')
  igual(L.diceFalta(23), 'unos 25 min')
  igual(L.diceTurno(4, 13), 'van 4 antes, unos 15 min')
  igual(L.diceTurno(1, 6), 'va 1 antes, unos 6 min')
  igual(L.diceTurno(0, 4), 'sigue la suya, unos 4 min')
})

// ── Mesas ──
prueba('juntar conserva los nombres y el dueño de la primera', () => {
  const g = L.juntar(op, [], ['m4', 'm5'])
  igual(g.length, 1)
  igual(L.nombreGrupo(op, g[0].ids), '4 + 5')
  igual(g[0].mesero, op.mesas.find((m) => m.id === 'm4').mesero)
  igual(L.duenoDe(op, g, 'm5'), g[0].mesero)
})

prueba('juntar una mesa que ya estaba junta une todo el grupo', () => {
  let g = L.juntar(op, [], ['m4', 'm5'])
  g = L.juntar(op, g, ['m5', 'm6'], 'Chuy')
  igual(g.length, 1)
  igual(g[0].ids, ['m4', 'm5', 'm6'])
  igual(g[0].mesero, 'Chuy')
  igual(L.juntar(op, [], ['m1']).length, 0, 'una sola mesa no es grupo:')
})

prueba('separar devuelve cada mesa a su mesero', () => {
  const g = L.juntar(op, [], ['m1', 'm8'], 'Chuy')
  igual(L.duenoDe(op, g, 'm1'), 'Chuy')
  const s = L.separar(g, g[0].id)
  igual(s.length, 0)
  igual(L.duenoDe(op, s, 'm1'), op.mesas[0].mesero)
})

prueba('solo se confirma si la mesa es de otro', () => {
  const mio = op.mesas[0].mesero
  igual(L.hayQueConfirmar(op, [], 'm1', mio), false)
  igual(L.hayQueConfirmar(op, [], 'm1', 'Otro'), true)
  igual(L.hayQueConfirmar({ ...op, mesas: [{ id: 'z', nombre: 'Z', mesero: '' }] }, [], 'z', 'Otro'), false, 'una mesa sin dueño no estorba:')
})

prueba('mesas en alerta: primero al mesero, luego al encargado', () => {
  const vivas = { m1: { estado: 'ocupada', quieto: 9 }, m2: { estado: 'ocupada', quieto: 11 }, m3: { estado: 'cuenta', quieto: 16 }, m4: { estado: 'libre', quieto: 40 } }
  const a = L.alertas(op, vivas, [])
  igual(a.map((x) => [x.id, x.nivel]), [['m3', 'encargado'], ['m2', 'mesero']])
})

prueba('una mesa junta avisa una sola vez', () => {
  const g = L.juntar(op, [], ['m2', 'm3'])
  const a = L.alertas(op, { m2: { estado: 'ocupada', quieto: 12 }, m3: { estado: 'ocupada', quieto: 12 } }, g)
  igual(a.length, 1)
})

// ── Propinas ──
prueba('corte de propinas: aporte, perdón con motivo y reparto del fondo', () => {
  const r = L.cortePropinas(op, [
    { mesero: 'Lupita', mesa: '1', total: 1000, propina: 120 },
    { mesero: 'Lupita', mesa: '2', total: 600, propina: 0, motivo: 'No traía efectivo' },
    { mesero: 'Chuy', mesa: '5', total: 2000, propina: 200 },
    { mesero: 'Chuy', mesa: '6', total: 400, propina: 0 }, // sin motivo: sí se le cobra
  ])
  const lupita = r.meseros.find((m) => m.mesero === 'Lupita')
  const chuy = r.meseros.find((m) => m.mesero === 'Chuy')
  igual([lupita.venta, lupita.base, lupita.aporte, lupita.neto], [1600, 1000, 50, 70])
  igual([chuy.venta, chuy.base, chuy.aporte, chuy.neto], [2400, 2400, 120, 80])
  igual(r.fondo, 170)
  // cocina 50, barra 30, ayudante 20: Mariana, Toño y Rosa
  igual(r.reparto, [{ quien: 'Mariana', rol: 'cocina', toca: 85 }, { quien: 'Toño', rol: 'barra', toca: 51 }, { quien: 'Rosa', rol: 'ayudante', toca: 34 }])
  cierto(r.repartido <= r.fondo, 'se repartió más de lo que hay')
})

prueba('una mesa sin propina que el encargado rechaza sí se cobra', () => {
  const r = L.cortePropinas(op, [{ mesero: 'Lupita', mesa: '2', total: 600, propina: 0, motivo: 'Otro', rechazada: true }])
  igual(r.meseros[0].aporte, 30)
})

prueba('si hoy no hay nadie de un rol, su parte se reparte entre los demás', () => {
  const sin = { ...op, equipo: op.equipo.filter((p) => p.rol !== 'ayudante') }
  const r = L.cortePropinas(sin, [{ mesero: 'Lupita', mesa: '1', total: 1600, propina: 200 }])
  igual(r.fondo, 80)
  igual(r.reparto, [{ quien: 'Mariana', rol: 'cocina', toca: 50 }, { quien: 'Toño', rol: 'barra', toca: 30 }])
})

prueba('señala a quien le pasa mucho más que al resto', () => {
  const cuentas = []
  for (let i = 0; i < 10; i++) cuentas.push({ mesero: 'Lupita', mesa: `a${i}`, total: 500, propina: 50 })
  for (let i = 0; i < 6; i++) cuentas.push({ mesero: 'Chuy', mesa: `b${i}`, total: 500, propina: i < 4 ? 0 : 50, motivo: i < 4 ? 'No traía efectivo' : '' })
  igual(L.cortePropinas(op, cuentas).porRevisar, ['Chuy'])
  igual(L.cortePropinas(op, cuentas.slice(0, 11)).porRevisar, [], 'una sola mesa no alcanza para señalar a nadie:')
})

prueba('corte sin cuentas', () => {
  const r = L.cortePropinas(op, [])
  igual([r.meseros.length, r.fondo, r.porRevisar.length], [0, 0, 0])
})

// ── Cierre ──
prueba('el cierre rota por día y respeta el rol', () => {
  const hoy = L.repartoCierre(op, null, 0)
  const man = L.repartoCierre(op, null, 1)
  igual(hoy.length, op.reglas.cierre.length)
  cierto(hoy.every((t) => t.quien), 'una tarea se quedó sin nadie')
  const rolDe = (n) => op.equipo.find((p) => p.nombre === n).rol
  cierto(hoy.every((t) => rolDe(t.quien) === t.rol), 'a alguien le tocó una tarea de otro rol')
  cierto(hoy[0].quien !== man[0].quien, 'mañana le toca a otro')
  cierto(new Set(hoy.filter((t) => t.rol === 'mesero').map((t) => t.quien)).size === 2, 'las tareas de mesero se reparten entre los dos')
})

prueba('si hoy faltó el de un rol, alguien más lo cubre y se marca', () => {
  const r = L.repartoCierre(op, ['Lupita', 'Chuy', 'Mariana'], 0)
  const barra = r.filter((t) => t.rol === 'barra')
  cierto(barra.every((t) => t.quien && t.suple), 'la barra se quedó sin cubrir')
  cierto(r.filter((t) => t.rol === 'cocina').every((t) => t.quien === 'Mariana' && !t.suple), 'cocina sí vino')
})

prueba('limpieza a fondo solo cuando hay poca gente', () => {
  igual(L.horaFloja(op, 5, 0), null)
  igual(L.horaFloja(op, 2, 0), op.reglas.fondo[0])
  igual(L.horaFloja(op, 0, 1), op.reglas.fondo[1])
})

// ── Reconocimientos ──
prueba('reconocimientos: solo los activos, con su ganador', () => {
  const datos = {
    entradas: [{ quien: 'Lupita', tarde: 0 }, { quien: 'Lupita', tarde: 0 }, { quien: 'Chuy', tarde: 12 }, { quien: 'Chuy', tarde: 0 }],
    apoyos: [{ quien: 'Chuy' }, { quien: 'Chuy' }, { quien: 'Lupita' }],
    ventas: [{ quien: 'Lupita', total: 30000 }, { quien: 'Chuy', total: 42000 }],
  }
  const r = L.reconocimientos(op, datos)
  igual(r.map((x) => [x.id, x.gana]), [['puntualidad', 'Lupita'], ['apoyo', 'Chuy'], ['venta', 'Chuy']])
  igual(r[0].tabla[1], { quien: 'Chuy', valor: 50, texto: '50 % de sus días a tiempo' })
  const solo = L.reconocimientos({ ...op, reglas: { ...op.reglas, reconocimientos: { puntualidad: false, apoyo: true, venta: false } } }, datos)
  igual(solo.map((x) => x.id), ['apoyo'])
})

console.log(`${bien} de ${bien + fallas.length} pruebas`)
if (fallas.length) {
  console.log(fallas.map((f) => '  ✗ ' + f).join('\n'))
  process.exit(1)
}

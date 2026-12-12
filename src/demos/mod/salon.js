import { esc, dinero, toca, hoja, relojes } from '../kit.js'
import { mapa, colorDe } from '../../operacion/mapa.js'
import { juntar, separar, grupoDe, nombreGrupo, duenoDe, alertas } from '../../operacion/logica.js'
import { llenarMesas } from '../../operacion/plantilla.js'
import { salonDeMuestra, meseros, mesaDe } from '../piso.js'

// El salón. Lee la operación del negocio (ctx.op): sus mesas en el mapa y quién atiende cada una.
//   mapa  — tableta del encargado: de quién es cada mesa, cuál lleva rato sin atención, juntar
//           mesas para un grupo sin cambiarles el nombre, y acomodar el mapa arrastrando.
//   apoyo — teléfono de quien atiende: pide apoyo con un toque; quien lo toma queda anotado.

export default {
  id: 'salon',
  nombre: 'Salón',
  vistas: {
    mapa: { titulo: 'Así se ve de quién es cada mesa', dispositivo: 'tableta' },
    apoyo: { titulo: 'Así se pide apoyo', dispositivo: 'telefono' },
  },
  montar(el, ctx) {
    return ctx.vista === 'apoyo' ? apoyo(el, ctx) : elMapa(el, ctx)
  },
}

// ───────────────────────── El mapa del salón ─────────────────────────

function elMapa(el, { negocio, nicho, op: opBase, avisar }) {
  const t = relojes()
  const comida = nicho?.familia === 'comida'
  const L = comida ? { una: 'mesa', unas: 'mesas', Una: 'Mesa', ninguna: 'Ninguna mesa' } : { una: 'lugar', unas: 'lugares', Una: 'Lugar', ninguna: 'Ningún lugar' }
  // la demo trabaja sobre una copia: lo que se mueve aquí no cambia lo guardado en el CRM
  let op = { ...opBase, mesas: opBase.mesas.map((m) => ({ ...m })) }
  const vivas = salonDeMuestra(op)
  let grupos = []
  let modo = 'ver' // ver | juntar | acomodar
  let elegida = null
  let marcadas = []
  let mp = null
  const ms = meseros(op)
  const lim = op.reglas.alertaMesa || 10

  const enAlerta = () => new Map(alertas(op, vivas, grupos).map((a) => [a.id, a]))
  const titulo = (id) => {
    const g = grupoDe(grupos, id)
    return g ? `${L.Una}s ${nombreGrupo(op, g.ids)}` : mesaDe(nicho, op.mesas.find((m) => m.id === id))
  }
  const pinta = (m) => {
    if (modo === 'acomodar') return { color: colorDe(op, m.mesero), sub: m.mesero || 'Sin asignar' }
    const v = vivas[m.id]
    const g = grupoDe(grupos, m.id)
    const cabeza = g ? vivas[g.ids[0]] : v
    const a = enAlerta().get(g ? g.ids[0] : m.id)
    if (modo === 'juntar') return { color: colorDe(op, duenoDe(op, grupos, m.id)), clase: marcadas.includes(m.id) ? 'es-elegida' : '', sub: marcadas.includes(m.id) ? 'Elegida' : '' }
    if (cabeza.estado === 'libre') return { clase: 'es-libre', sub: 'Libre' }
    return { color: colorDe(op, duenoDe(op, grupos, m.id)), clase: a ? 'es-alerta' : cabeza.estado === 'cuenta' ? 'es-cuenta' : '', sub: a ? `${cabeza.quieto} min sola` : `${cabeza.personas} pers.` }
  }

  function ficha() {
    if (modo === 'juntar')
      return `<p class="dk-titulo">Juntar ${L.unas}</p><p class="dk-nota dk-mt">Toque las ${L.unas} que van juntas. Se vuelven una sola cuenta y conservan su nombre.</p>
        <p class="dk-fuerte dk-mt-g">${marcadas.length ? marcadas.map((id) => op.mesas.find((m) => m.id === id).nombre).join(' + ') : 'Ninguna todavía'}</p>
        <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-junta ${marcadas.length < 2 ? 'disabled' : ''}>Juntar${marcadas.length >= 2 ? ` ${marcadas.length} ${L.unas}` : ''}</button>
        <button class="dk-btn dk-btn--bloque dk-mt" data-modo="ver">Cancelar</button>`
    if (modo === 'acomodar')
      return `<p class="dk-titulo">Acomodar el salón</p><p class="dk-nota dk-mt">Arrastre cada ${L.una} a su lugar. Sirve cuando se mueve el salón para un evento.</p>
        <button class="dk-btn dk-btn--bloque dk-mt-g" data-nueva>Agregar ${L.una}</button>
        <button class="dk-btn dk-btn--bloque dk-mt" data-reacomoda>Acomodarlas solas</button>
        <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-modo="ver">Listo</button>`
    const m = elegida && op.mesas.find((x) => x.id === elegida)
    if (!m) {
      const cuenta = (n) => op.mesas.filter((x) => duenoDe(op, grupos, x.id) === n && vivas[x.id].estado !== 'libre').length
      const al = alertas(op, vivas, grupos)
      return `<p class="dk-sub">Quién atiende qué</p>
        <div class="dk-lista dk-mt">${ms.map((n) => `<div class="dk-fila"><span class="dk-avatar" style="background:${colorDe(op, n)}">${esc(n.charAt(0))}</span><div class="dk-crece"><p class="dk-fila-t">${esc(n)}</p><p class="dk-fila-s">${cuenta(n)} ${cuenta(n) === 1 ? `${L.una} ocupada` : `${L.unas} ocupadas`}</p></div></div>`).join('')}</div>
        ${
          al.length
            ? `<p class="dk-sub dk-mt-g">Llevan rato solas</p><div class="dk-lista dk-mt">${al.map((a) => `<button class="dk-fila" data-ver="${esc(a.id)}"><div class="dk-crece"><p class="dk-fila-t">${esc(titulo(a.id))}</p><p class="dk-fila-s">${a.quieto} min sin que nadie pase · ${esc(a.mesero || 'sin asignar')}</p></div><span class="dk-chip dk-chip--mal">${a.nivel === 'encargado' ? 'Vaya usted' : 'Avisado'}</span></button>`).join('')}</div>`
            : `<p class="dk-nota dk-mt-g">${L.ninguna} lleva más de ${lim} min sin atención.</p>`
        }`
    }
    const g = grupoDe(grupos, m.id)
    const v = vivas[g ? g.ids[0] : m.id]
    const dueno = duenoDe(op, grupos, m.id)
    const a = enAlerta().get(g ? g.ids[0] : m.id)
    return `<div class="dk-entre"><span class="dk-titulo">${esc(titulo(m.id))}</span>${v.estado === 'libre' ? '<span class="dk-chip">Libre</span>' : v.estado === 'cuenta' ? '<span class="dk-chip dk-chip--alerta">Pidió la cuenta</span>' : '<span class="dk-chip dk-chip--ok">Ocupada</span>'}</div>
      ${v.estado === 'libre' ? `<p class="dk-nota dk-mt">Cuando se siente alguien, le toca a ${esc(dueno || 'quien esté libre')}.</p>` : `<p class="dk-nota dk-mt">${v.personas} personas · abierta hace ${v.min} min · lleva ${dinero(v.total)}</p>`}
      ${a ? `<div class="pi-aviso dk-mt"><b>${v.quieto} min sin que nadie pase.</b> ${a.nivel === 'encargado' ? `${esc(dueno || 'Nadie')} ya tenía el aviso y sigue igual.` : `Ya se le avisó a ${esc(dueno || 'quien esté libre')}.`}</div>` : ''}
      <p class="dk-sub dk-mt-g">La atiende</p>
      <div class="dk-rejilla dk-mt">${ms.map((n) => `<button class="dk-btn dk-btn--chico ${dueno === n ? 'dk-btn--oscuro' : ''}" data-dueno="${esc(n)}">${esc(n)}</button>`).join('')}</div>
      ${v.estado !== 'libre' ? `<button class="dk-btn dk-btn--bloque dk-mt-g" data-pase>Ya pasó alguien</button>` : ''}
      ${g ? `<button class="dk-btn dk-btn--bloque dk-mt" data-separa="${esc(g.id)}">Separar las ${L.unas}</button>` : ''}
      <button class="pi-enlace" data-ver="">Ver todo el salón</button>`
  }

  function pintar() {
    const ocupadas = op.mesas.filter((m) => vivas[m.id].estado !== 'libre').length
    const al = alertas(op, vivas, grupos).length
    el.innerHTML = `
      <header class="dk-barra">
        <div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · salón</p><p class="dk-barra-s">${ocupadas} de ${op.mesas.length} ${L.unas} ocupadas${al ? ` · ${al} ${al === 1 ? 'lleva' : 'llevan'} rato sin atención` : ''}</p></div>
        <button class="dk-btn dk-btn--chico ${modo === 'juntar' ? 'dk-btn--oscuro' : ''}" data-modo="juntar">Juntar ${L.unas}</button>
        <button class="dk-btn dk-btn--chico ${modo === 'acomodar' ? 'dk-btn--oscuro' : ''}" data-modo="acomodar">Acomodar</button>
      </header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1.9fr) minmax(0,1fr)">
        <section class="pi-mapa"><div data-mapa></div><p class="dk-nota dk-mt" style="text-align:center">${modo === 'acomodar' ? `Arrastre una ${L.una} para moverla.` : modo === 'juntar' ? `Toque las ${L.unas} que van juntas.` : `Cada color es de quien atiende. Toque una ${L.una} para verla.`}</p></section>
        <aside data-rueda data-ficha>${ficha()}</aside>
      </div>`
    mp?.destruir()
    mp = mapa(el.querySelector('[data-mapa]'), {
      op,
      grupos,
      elegida: modo === 'ver' ? elegida : null,
      editar: modo === 'acomodar',
      pinta,
      alTocar: (id) => {
        if (modo === 'juntar') {
          const g = grupoDe(grupos, id)
          const ids = g ? g.ids : [id]
          marcadas = marcadas.includes(id) ? marcadas.filter((x) => !ids.includes(x)) : [...marcadas, ...ids.filter((x) => !marcadas.includes(x))]
        } else if (modo === 'ver') elegida = elegida === id ? null : id
        pintar()
      },
      alMover: (id, x, y) => {
        op.mesas = op.mesas.map((m) => (m.id === id ? { ...m, x, y } : m))
        mp.pon({ op })
      },
    })
  }
  /** Solo el mapa y la ficha, sin rehacer todo (lo usa el reloj). */
  function refresca() {
    if (modo !== 'ver') return
    mp?.pon({ op, grupos, elegida })
    const f = el.querySelector('[data-ficha]')
    if (f && !el.querySelector('.dk-velo')) f.innerHTML = ficha()
  }

  toca(el, '[data-modo]', (b) => {
    modo = modo === b.dataset.modo ? 'ver' : b.dataset.modo
    marcadas = []
    elegida = null
    pintar()
  })
  toca(el, '[data-ver]', (b) => {
    elegida = b.dataset.ver || null
    pintar()
  })
  toca(el, '[data-junta]', () => {
    if (marcadas.length < 2) return
    const ocupada = marcadas.find((id) => vivas[id].estado !== 'libre')
    grupos = juntar(op, grupos, marcadas, ocupada ? duenoDe(op, grupos, ocupada) : undefined)
    const g = grupoDe(grupos, marcadas[0])
    // una sola cuenta: se suman las personas y lo consumido en la primera del grupo
    const cab = vivas[g.ids[0]]
    const otras = g.ids.slice(1).map((id) => vivas[id])
    if (otras.some((v) => v.estado !== 'libre') || cab.estado !== 'libre') {
      cab.estado = cab.estado === 'libre' ? 'ocupada' : cab.estado
      cab.personas += otras.reduce((s, v) => s + (v.personas || 0), 0)
      cab.total += otras.reduce((s, v) => s + (v.total || 0), 0)
      cab.min = Math.max(cab.min, ...otras.map((v) => v.min || 0))
      cab.quieto = Math.min(cab.quieto || 0, ...otras.filter((v) => v.estado !== 'libre').map((v) => v.quieto || 0))
    }
    modo = 'ver'
    elegida = g.ids[0]
    marcadas = []
    pintar()
    avisar(`${L.Una}s ${nombreGrupo(op, g.ids)}: ahora son una sola cuenta, de ${g.mesero || 'quien las tome'}`)
  })
  toca(el, '[data-separa]', (b) => {
    const g = grupos.find((x) => x.id === b.dataset.separa)
    grupos = separar(grupos, b.dataset.separa)
    g?.ids.slice(1).forEach((id) => Object.assign(vivas[id], { estado: 'libre', personas: 0, total: 0, min: 0, quieto: 0 }))
    pintar()
    avisar(`Separadas: cada ${L.una} vuelve con su nombre y con quien la atiende`)
  })
  toca(el, '[data-dueno]', (b) => {
    const g = grupoDe(grupos, elegida)
    if (g) grupos = grupos.map((x) => (x.id === g.id ? { ...x, mesero: b.dataset.dueno } : x))
    else op.mesas = op.mesas.map((m) => (m.id === elegida ? { ...m, mesero: b.dataset.dueno } : m))
    pintar()
    avisar(`${titulo(elegida)} ahora es de ${b.dataset.dueno}. Los dos ya lo ven en su celular.`)
  })
  toca(el, '[data-pase]', () => {
    const g = grupoDe(grupos, elegida)
    vivas[g ? g.ids[0] : elegida].quieto = 0
    pintar()
  })
  toca(el, '[data-nueva]', () => {
    let n = op.mesas.length + 1
    while (op.mesas.some((m) => m.id === `m${n}` || m.nombre === String(n))) n++
    op.mesas = [...op.mesas, { id: `m${n}`, nombre: String(n), x: 50, y: 50, sillas: 4, forma: 'cuadrada', zona: op.zonas[0], mesero: ms[0] || '' }]
    vivas[`m${n}`] = { estado: 'libre', personas: 0, min: 0, quieto: 0, total: 0 }
    pintar()
    avisar(`${L.Una} ${n} agregada: arrástrela a su lugar`)
  })
  toca(el, '[data-reacomoda]', () => {
    const base = llenarMesas(op.mesas.length, op.zonas, ms)
    op.mesas = op.mesas.map((m, i) => ({ ...m, x: base[i].x, y: base[i].y }))
    pintar()
  })

  // El tiempo corre: una mesa se va quedando sola y entra en alerta frente a quien mira.
  t.cada(4000, () => {
    const antes = alertas(op, vivas, grupos).length
    for (const m of op.mesas) {
      const v = vivas[m.id]
      if (v.estado === 'libre') continue
      v.min++
      v.quieto++
    }
    const ahora = alertas(op, vivas, grupos)
    if (ahora.length > antes) avisar(`${titulo(ahora[ahora.length - 1].id)} lleva ${lim} min sola: se le avisó a ${ahora[ahora.length - 1].mesero || 'quien esté libre'}`)
    refresca()
  })

  pintar()
  return {
    destruir() {
      t.limpia()
      mp?.destruir()
    },
  }
}

// ───────────────────────── Pedir apoyo ─────────────────────────

function apoyo(el, { negocio, nicho, op, avisar }) {
  const t = relojes()
  const ms = meseros(op)
  const yo = ms[0]
  const otros = ms.slice(1).length ? ms.slice(1) : ['Chuy']
  const comida = nicho?.familia === 'comida'
  const PARA = comida ? ['Llevar bebidas', 'Tomar la orden', 'Limpiar la mesa', 'Cobrar'] : ['Atender a quien llegó', 'Traer algo de bodega', 'Cobrar', 'Cubrirme un momento']
  const mias = op.mesas.filter((m) => m.mesero === yo).slice(0, 4)
  const misMesas = mias.length ? mias : op.mesas.slice(0, 3)
  const cuenta = new Map([[yo, 6], ...otros.map((n, i) => [n, [9, 4, 7][i % 3]])])
  let mio = null // { mesa, para, estado: 'enviado' | 'viene' | 'hecho', quien }
  const piden = [{ id: 1, quien: otros[0], mesa: mesaDe(nicho, op.mesas.find((m) => m.mesero === otros[0]) || op.mesas[op.mesas.length - 1]), para: PARA[0], hace: 1 }]

  function pintar() {
    const tabla = [...cuenta.entries()].sort((a, b) => b[1] - a[1])
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${esc(yo)} · ${misMesas.length} ${comida ? 'mesas' : 'lugares'} a su cargo</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        ${
          mio
            ? `<div class="dk-tarjeta dk-tarjeta--acento dk-aparece">
                <div class="dk-entre"><span class="dk-titulo">${esc(mio.mesa)}</span><span class="dk-chip ${mio.estado === 'hecho' ? 'dk-chip--ok' : 'dk-chip--acento'}">${mio.estado === 'enviado' ? 'Aviso enviado' : mio.estado === 'viene' ? 'Ya viene' : 'Listo'}</span></div>
                <p class="dk-nota dk-mt">${esc(mio.para)}</p>
                <p class="dk-fuerte dk-mt">${mio.estado === 'enviado' ? 'Les llegó a los demás, alguien lo va a tomar.' : mio.estado === 'viene' ? `${esc(mio.quien)} lo tomó y va para allá.` : `${esc(mio.quien)} le apoyó. Quedó anotado a su nombre.`}</p>
                ${mio.estado === 'hecho' ? '<button class="dk-btn dk-btn--bloque dk-mt-g" data-otro>Entendido</button>' : ''}
              </div>`
            : `<button class="dk-btn dk-btn--pri dk-btn--bloque pi-grande" data-pedir>Pedir apoyo</button><p class="dk-nota dk-mt" style="text-align:center">Un toque y les llega a los demás, con la mesa y para qué.</p>`
        }
        <p class="dk-sub dk-mt-g">Le piden apoyo</p>
        ${
          piden
            .map(
              (p) => `<div class="dk-tarjeta dk-mt dk-aparece">
                <div class="dk-entre"><span class="dk-fuerte">${esc(p.quien)} · ${esc(p.mesa)}</span><span class="dk-nota">${p.hace ? `hace ${p.hace} min` : 'ahora'}</span></div>
                <p class="dk-nota dk-mt">${esc(p.para)}</p>
                <button class="dk-btn dk-btn--bloque dk-mt" data-voy="${p.id}">Yo voy</button>
              </div>`,
            )
            .join('') || `<div class="dk-tarjeta dk-mt"><p class="dk-nota">Nadie necesita apoyo ahora.</p></div>`
        }
        <p class="dk-sub dk-mt-g">Apoyos de este mes</p>
        <div class="dk-lista dk-mt">${tabla.map(([n, c], i) => `<div class="dk-fila"><span class="dk-mosaico dk-num" style="font-weight:700">${i + 1}</span><div class="dk-crece"><p class="dk-fila-t">${esc(n)}${n === yo ? ' (usted)' : ''}</p></div><span class="dk-fuerte dk-num">${c}</span></div>`).join('')}</div>
        <p class="dk-nota dk-mt" style="text-align:center">Quien más apoya en el mes se lleva el reconocimiento.</p>
      </div>`
  }

  toca(el, '[data-pedir]', () => {
    let mesa = misMesas[0]?.id
    const h = hoja(el, '')
    const dibuja = () => {
      h.el.innerHTML = `<p class="dk-titulo">¿En cuál?</p>
        <div class="dk-rejilla dk-rejilla--3 dk-mt">${misMesas.map((m) => `<button class="dk-btn dk-btn--chico ${mesa === m.id ? 'dk-btn--oscuro' : ''}" data-m="${esc(m.id)}">${esc(m.nombre)}</button>`).join('')}</div>
        <p class="dk-sub dk-mt-g">¿Para qué?</p>
        <div class="dk-lista dk-mt">${PARA.map((p) => `<button class="dk-fila" data-para="${esc(p)}"><div class="dk-crece"><p class="dk-fila-t">${esc(p)}</p></div><span class="dk-nota">Enviar</span></button>`).join('')}</div>
        <button class="dk-btn dk-btn--bloque dk-mt" data-cerrar>Cancelar</button>`
    }
    dibuja()
    h.el.addEventListener('click', (e) => {
      const m = e.target.closest('[data-m]')
      if (m) {
        mesa = m.dataset.m
        return dibuja()
      }
      const p = e.target.closest('[data-para]')
      if (!p) return
      h.cerrar()
      mio = { mesa: mesaDe(nicho, op.mesas.find((x) => x.id === mesa) || misMesas[0]), para: p.dataset.para, estado: 'enviado', quien: otros[0] }
      pintar()
      t.en(2600, () => {
        if (mio?.estado !== 'enviado') return
        mio.estado = 'viene'
        pintar()
        avisar(`${mio.quien} tomó su aviso`)
      })
      t.en(6200, () => {
        if (mio?.estado !== 'viene') return
        mio.estado = 'hecho'
        cuenta.set(mio.quien, (cuenta.get(mio.quien) || 0) + 1)
        pintar()
      })
    })
  })
  toca(el, '[data-otro]', () => {
    mio = null
    pintar()
  })
  toca(el, '[data-voy]', (b) => {
    const i = piden.findIndex((p) => p.id === +b.dataset.voy)
    if (i < 0) return
    const [p] = piden.splice(i, 1)
    cuenta.set(yo, (cuenta.get(yo) || 0) + 1)
    pintar()
    avisar(`${p.quien} ya sabe que usted va. Se le anotó el apoyo.`)
  })
  let n = 1
  t.cada(14000, () => {
    if (piden.length) return
    const q = otros[n % otros.length]
    piden.push({ id: ++n, quien: q, mesa: mesaDe(nicho, op.mesas.find((m) => m.mesero === q) || op.mesas[n % op.mesas.length]), para: PARA[n % PARA.length], hace: 0 })
    pintar()
    avisar(`${q} pide apoyo`)
  })
  pintar()
  return { destruir: () => t.limpia() }
}

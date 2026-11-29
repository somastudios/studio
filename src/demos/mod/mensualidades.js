import qrcode from 'qrcode-generator'
import { esc, dinero, toca, relojes, tono, iniciales } from '../kit.js'

// Mensualidades.
//   control — tableta: quién pagó, quién debe y a quién se le vence esta semana.
//   acceso  — teléfono en la entrada: al llegar se sabe si la mensualidad está vigente.

export default {
  id: 'mensualidades',
  nombre: 'Mensualidades',
  vistas: {
    control: { titulo: 'Así se ve quién pagó y quién debe', dispositivo: 'tableta' },
    acceso: { titulo: 'Así se revisa la vigencia al llegar', dispositivo: 'telefono' },
  },
  montar(el, ctx) {
    return ctx.vista === 'acceso' ? acceso(el, ctx) : control(el, ctx)
  },
}

const socios = (m) =>
  m.clientes.map((q, i) => {
    const plan = m.servicios[i % m.servicios.length]
    return { quien: q, plan: plan.nombre, cuota: plan.precio || 450, dias: [12, -3, 4, 21, -11, 1][i % 6], avisado: false }
  })
const estado = (d) => (d < 0 ? ['Vencida', 'dk-chip--mal'] : d <= 5 ? ['Por vencer', 'dk-chip--alerta'] : ['Al corriente', 'dk-chip--ok'])

function control(el, { negocio, m, v, avisar }) {
  const lista = socios(m)
  let ver = 'todos'
  function pintar() {
    const ve = lista.filter((s) => ver === 'todos' || (ver === 'vence' ? s.dias >= 0 && s.dias <= 5 : s.dias < 0)).sort((a, b) => a.dias - b.dias)
    const cuenta = (f) => lista.filter(f)
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · mensualidades</p><p class="dk-barra-s">Quién pagó, quién debe y a quién se le vence</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-rejilla dk-rejilla--3">
          <div class="dk-cifra"><p class="dk-cifra-n dk-num">${cuenta((s) => s.dias > 5).length}</p><p class="dk-cifra-e">Al corriente</p></div>
          <div class="dk-cifra"><p class="dk-cifra-n dk-num" style="color:var(--dk-alerta)">${cuenta((s) => s.dias >= 0 && s.dias <= 5).length}</p><p class="dk-cifra-e">Vencen esta semana</p></div>
          <div class="dk-cifra"><p class="dk-cifra-n dk-num" style="color:var(--dk-mal)">${dinero(cuenta((s) => s.dias < 0).reduce((t, s) => t + s.cuota, 0))}</p><p class="dk-cifra-e">Por cobrar, vencido</p></div>
        </div>
        <nav class="dk-tabs" style="padding:14px 0 10px;border:0">${[['todos', 'Todos'], ['vence', 'Por vencer'], ['debe', 'Vencidas']].map(([k, t]) => `<button class="dk-tab" aria-selected="${k === ver}" data-ver="${k}">${t}</button>`).join('')}</nav>
        <div class="dk-lista">
          ${ve
            .map((s) => {
              const [t, c] = estado(s.dias)
              return `<div class="dk-fila"><span class="dk-avatar" style="background:${tono(s.quien)}">${esc(iniciales(s.quien))}</span><div class="dk-crece"><p class="dk-fila-t">${esc(s.quien)}</p><p class="dk-fila-s">${esc(s.plan)} · ${dinero(s.cuota)} · ${s.dias < 0 ? `venció hace ${-s.dias} días` : s.dias === 0 ? 'vence hoy' : `vence en ${s.dias} días`}</p></div>
                <span class="dk-chip ${c}">${t}</span>
                ${s.dias > 5 ? '' : `<button class="dk-btn dk-btn--chico" data-avisa="${lista.indexOf(s)}" ${s.avisado ? 'disabled' : ''}>${s.avisado ? 'Avisado' : 'Recordarle'}</button><button class="dk-btn dk-btn--chico dk-btn--pri" data-paga="${lista.indexOf(s)}">Registrar pago</button>`}</div>`
            })
            .join('') || '<p class="dk-nota" style="padding:14px">Nadie en esta lista.</p>'}
        </div>
      </div>`
  }
  toca(el, '[data-ver]', (b) => {
    ver = b.dataset.ver
    pintar()
  })
  toca(el, '[data-avisa]', (b) => {
    const s = lista[+b.dataset.avisa]
    s.avisado = true
    pintar()
    avisar(`Recordatorio enviado a ${s.quien} por WhatsApp`)
  })
  toca(el, '[data-paga]', (b) => {
    const s = lista[+b.dataset.paga]
    s.dias = 30
    s.avisado = false
    pintar()
    avisar(`Pago de ${dinero(s.cuota)} registrado, ${s.quien} queda al corriente`)
  })
  pintar()
  return { destruir() {} }
}

function qr(texto) {
  const q = qrcode(0, 'M')
  q.addData(texto)
  q.make()
  const n = q.getModuleCount()
  let r = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`
  return `<svg viewBox="0 0 ${n} ${n}" width="118" height="118" fill="var(--dk-tx)" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`
}

function acceso(el, { negocio, m, v, avisar }) {
  const t = relojes()
  const lista = socios(m)
  let i = 0
  let visto = false
  function pintar() {
    const s = lista[i]
    const ok = s.dias >= 0
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">Entrada · ${esc(m.personal[0])}</p></div></header>
      <div class="dk-cuerpo">
        <div class="dk-tarjeta dk-centro" style="flex:none;padding:18px">${qr(`soma:${negocio}:${s.quien}`)}<p class="dk-nota dk-mt">El código de ${esc(s.quien)}</p></div>
        ${
          visto
            ? `<div class="dk-tarjeta dk-mt dk-aparece" style="background:${ok ? 'var(--dk-ok-f)' : 'var(--dk-mal-f)'};border-color:transparent">
                 <div class="dk-entre"><span class="dk-titulo" style="color:${ok ? 'var(--dk-ok)' : 'var(--dk-mal)'}">${ok ? 'Puede pasar' : 'Mensualidad vencida'}</span><span class="dk-avatar" style="background:${tono(s.quien)}">${esc(iniciales(s.quien))}</span></div>
                 <p class="dk-fuerte dk-mt">${esc(s.quien)} · ${esc(s.plan)}</p>
                 <p class="dk-nota">${ok ? (s.dias <= 5 ? `Vigente, vence en ${s.dias} ${s.dias === 1 ? 'día' : 'días'}. Conviene recordárselo.` : `Vigente por ${s.dias} días más.`) : `Venció hace ${-s.dias} días, debe ${dinero(s.cuota)}.`}</p>
                 ${ok ? '' : `<button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt" data-cobra>Cobrar ${dinero(s.cuota)} ahora</button>`}
               </div>`
            : `<div class="dk-tarjeta dk-mt"><p class="dk-nota dk-pulso">Esperando a que alguien enseñe su código…</p></div>`
        }
      </div>
      <footer class="dk-pie"><button class="dk-btn ${visto ? '' : 'dk-btn--pri'} dk-btn--bloque" data-lee>${visto ? 'Siguiente persona' : 'Leer el código'}</button></footer>`
  }
  toca(el, '[data-lee]', () => {
    if (visto) i = (i + 1) % lista.length
    visto = !visto
    pintar()
    if (visto) avisar(lista[i].dias >= 0 ? `${lista[i].quien}: vigente` : `${lista[i].quien}: mensualidad vencida`)
  })
  toca(el, '[data-cobra]', () => {
    lista[i].dias = 30
    pintar()
    avisar(`Pago registrado, ${lista[i].quien} ya puede pasar`)
  })
  pintar()
  // se lee solo la primera vez, para que se entienda sin tocar
  t.en(1600, () => {
    if (visto) return
    visto = true
    pintar()
  })
  return { destruir: () => t.limpia() }
}

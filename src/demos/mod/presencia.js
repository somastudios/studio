import { esc, dinero, toca, tono, iniciales } from '../kit.js'
import { fotosPara, fotoLugar, img } from '../fotos.js'

// Presencia.
//   google  — teléfono: cómo aparece el negocio cuando lo buscan, y lo que le falta a su ficha.
//   resenas — teléfono del cliente: después de su visita se le invita a opinar.
//   sitio   — escritorio: una página que dice qué ofrece, cuánto cuesta y cómo pedirlo.

export default {
  id: 'presencia',
  nombre: 'Presencia',
  vistas: {
    google: { titulo: 'Así lo encuentran en Google', dispositivo: 'telefono', fotos: true },
    resenas: { titulo: 'Así se piden las reseñas', dispositivo: 'telefono' },
    sitio: { titulo: 'Así se ve su página', dispositivo: 'escritorio', fotos: true },
  },
  montar(el, ctx) {
    return { google, resenas, sitio }[ctx.vista](el, ctx)
  },
}

const estrellas = (n, t = 15) => `<span style="letter-spacing:1px;font-size:${t}px;color:#e0a100">${'★'.repeat(Math.round(n))}<span style="color:var(--dk-linea)">${'★'.repeat(5 - Math.round(n))}</span></span>`
/**
 * Un recuadro con una foto (del producto o del lugar), o con el color del producto si no hay.
 * Con foto el recuadro mide tres por dos: más chaparro y del platillo solo se ve una franja.
 */
const cuadro = (p, alto, radio, foto) =>
  foto
    ? `<span class="dk-mosaico dk-mosaico--foto" style="width:auto;height:auto;aspect-ratio:3/2;border-radius:${radio}px">${img(foto)}</span>`
    : `<span class="dk-mosaico" style="width:auto;height:${alto}px;border-radius:${radio}px;background:${tono(p.nombre)}"></span>`
const accion = (v) => (v.cita === 'reservación' ? 'Reservar' : ['cita', 'consulta', 'turno'].includes(v.cita) ? 'Agendar' : 'Pedir')

function google(el, { negocio, m, v, nicho }) {
  const foto = fotosPara(m.productos, nicho)
  const DATOS = [
    { id: 'horario', t: 'Horario', d: 'Abierto · cierra a las 10:00 p. m.' },
    { id: 'fotos', t: 'Fotos', d: '' },
    { id: 'tel', t: 'Teléfono y cómo llegar', d: '' },
    { id: 'menu', t: nicho?.familia === 'comida' ? 'Menú con precios' : 'Lo que ofrece, con precios', d: '' },
  ]
  const tiene = new Set(['tel'])
  function pintar() {
    const pct = Math.round(((1 + tiene.size) / (1 + DATOS.length)) * 100)
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">Buscar</p><p class="dk-barra-s">Lo que ve quien busca «${esc(nicho?.nombre?.toLowerCase() || 'negocio')} cerca de mí»</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-tarjeta">
          ${tiene.has('fotos') ? `<div class="dk-rejilla dk-rejilla--3" style="margin-bottom:12px">${m.productos.slice(0, 3).map((p, k) => cuadro(p, 64, 16, foto(p) && ((k === 0 && fotoLugar(nicho)) || foto(p)))).join('')}</div>` : `<div class="dk-mosaico" style="width:auto;height:64px;border-radius:16px;margin-bottom:12px;background:var(--dk-fondo);color:var(--dk-tx3);font-size:12px;font-weight:600">Sin fotos</div>`}
          <p class="dk-titulo">${esc(negocio)}</p>
          <p class="dk-fila-s">${estrellas(4.6)} 4.6 · ${esc(nicho?.nombre || 'Negocio')}</p>
          <p class="dk-fila-s dk-mt" style="color:${tiene.has('horario') ? 'var(--dk-ok)' : 'var(--dk-mal)'}">${tiene.has('horario') ? DATOS[0].d : 'Horario no disponible'}</p>
          ${tiene.has('menu') ? `<div class="dk-mt">${m.productos.slice(0, 3).map((p) => `<div class="dk-entre" style="padding:3px 0"><span class="dk-fila-s">${esc(p.nombre)}</span><span class="dk-fila-s dk-num">${dinero(p.precio)}</span></div>`).join('')}</div>` : ''}
          <div class="dk-rejilla dk-rejilla--3 dk-mt-g">${['Llamar', 'Cómo llegar', accion(v)].map((b, k) => `<button class="dk-btn dk-btn--chico ${k === 2 ? 'dk-btn--pri' : ''}" ${k < 2 && !tiene.has('tel') ? 'disabled' : ''}>${b}</button>`).join('')}</div>
        </div>
        <div class="dk-tarjeta dk-mt"><div class="dk-entre"><span class="dk-fuerte">Su ficha está al ${pct} %</span><span class="dk-chip ${pct === 100 ? 'dk-chip--ok' : 'dk-chip--alerta'}">${pct === 100 ? 'Completa' : 'Le faltan datos'}</span></div><div class="dk-avance dk-mt"><i style="width:${pct}%"></i></div></div>
        <div class="dk-lista dk-mt">
          ${DATOS.map((d) => `<button class="dk-fila" data-dato="${d.id}"><span class="dk-chip ${tiene.has(d.id) ? 'dk-chip--ok' : ''}" style="width:26px;height:26px;justify-content:center;padding:0">${tiene.has(d.id) ? '✓' : ''}</span><div class="dk-crece"><p class="dk-fila-t">${esc(d.t)}</p></div><span class="dk-nota">${tiene.has(d.id) ? 'Listo' : 'Agregar'}</span></button>`).join('')}
        </div>
        <p class="dk-nota dk-mt" style="text-align:center">Toque lo que falta y vea cómo cambia lo que aparece arriba.</p>
      </div>`
  }
  toca(el, '[data-dato]', (b) => {
    const d = b.dataset.dato
    tiene.has(d) ? tiene.delete(d) : tiene.add(d)
    pintar()
  })
  pintar()
  return { destruir() {} }
}

function resenas(el, { negocio, m, v, avisar }) {
  const quien = m.clientes[2] || m.clientes[0]
  let nota = 0
  let enviado = false
  function pintar() {
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><span class="dk-avatar" style="background:rgb(255 255 255 / .22);color:#fff">${esc(iniciales(negocio))}</span><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">Mensaje para ${esc(quien)}</p></div></header>
      <div class="dk-cuerpo dk-chat" data-rueda>
        <div class="dk-burbuja">Gracias por su visita de hoy. ¿Cómo le fue con nosotros?</div>
        <div class="dk-tarjeta dk-mt" style="text-align:center">
          <div>${[1, 2, 3, 4, 5].map((k) => `<button data-nota="${k}" aria-label="${k} de 5" style="font-size:34px;line-height:1;padding:2px 3px;color:${k <= nota ? '#e0a100' : 'var(--dk-linea)'}">★</button>`).join('')}</div>
          <p class="dk-nota dk-mt">${nota ? `${nota} de 5` : 'Toque una estrella'}</p>
        </div>
        ${
          !nota
            ? ''
            : nota >= 4
              ? `<div class="dk-burbuja dk-mt dk-aparece">Qué gusto. ¿Nos ayuda contándolo en Google? Le toma un minuto.</div>
                 <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt" data-envia ${enviado ? 'disabled' : ''}>${enviado ? 'Reseña publicada' : 'Dejar mi reseña en Google'}</button>`
              : `<div class="dk-burbuja dk-mt dk-aparece">Lamentamos que no fuera lo que esperaba. Cuéntenos qué pasó, lo leerá directamente el dueño.</div>
                 <div class="dk-campo dk-mt">Esperé mucho mi ${esc(v.pedido)}…</div>
                 <button class="dk-btn dk-btn--bloque dk-mt" data-envia ${enviado ? 'disabled' : ''}>${enviado ? 'Enviado al dueño' : 'Enviar en privado'}</button>`
        }
        <p class="dk-nota dk-mt-g" style="text-align:center">Las buenas experiencias llegan a Google; las malas le llegan primero a usted, para arreglarlas.</p>
      </div>`
  }
  toca(el, '[data-nota]', (b) => {
    nota = +b.dataset.nota
    enviado = false
    pintar()
  })
  toca(el, '[data-envia]', () => {
    enviado = true
    avisar(nota >= 4 ? `${quien} dejó ${nota} estrellas en Google` : 'El comentario le llegó solo a usted')
    pintar()
  })
  pintar()
  return { destruir() {} }
}

function sitio(el, { negocio, m, v, nicho, avisar }) {
  const foto = fotosPara(m.productos, nicho)
  const a = accion(v)
  const cats = [...new Set(m.productos.map((p) => p.categoria))].slice(0, 4)
  let cat = cats[0]
  function pintar() {
    const lista = m.productos.filter((p) => p.categoria === cat).slice(0, 4)
    el.innerHTML = `
      <header class="dk-barra"><span class="dk-avatar" style="background:var(--dk-acento);color:#fff">${esc(iniciales(negocio))}</span><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p></div>
        <nav class="dk-tabs dk-tabs--dentro"><span class="dk-tab">Qué ofrecemos</span><span class="dk-tab">Dónde estamos</span><span class="dk-tab">Opiniones</span></nav>
        <button class="dk-btn dk-btn--chico dk-btn--pri" data-accion>${a}</button></header>
      <div class="dk-cuerpo" data-rueda style="padding:0">
        <section style="display:grid;grid-template-columns:1.1fr 1fr;gap:28px;align-items:center;padding:34px 40px;background:var(--dk-acento-f)">
          <div>
            <p class="dk-sub" style="margin-top:0">${esc(nicho?.nombre || 'Negocio')} · abierto hoy hasta las 10:00 p. m.</p>
            <p style="font-size:38px;font-weight:750;line-height:1.02;letter-spacing:-.03em;margin-top:8px">${esc(negocio)}</p>
            <p class="dk-mt" style="font-size:16px;color:var(--dk-tx2);max-width:30em">Vea lo que ofrecemos, cuánto cuesta y ${a === 'Pedir' ? 'pida' : a === 'Reservar' ? 'reserve' : 'agende'} desde aquí, sin llamar.</p>
            <div class="dk-mt-g" style="display:flex;gap:10px"><button class="dk-btn dk-btn--pri" data-accion>${a} ahora</button><button class="dk-btn" data-llegar>Cómo llegar</button></div>
            <p class="dk-fila-s dk-mt-g">${estrellas(4.6, 14)} 4.6 de 5 en Google</p>
          </div>
          <div class="dk-rejilla">${m.productos.slice(0, 4).map((p, k) => cuadro(p, 112, 22, foto(p) && ((k === 0 && fotoLugar(nicho)) || foto(p)))).join('')}</div>
        </section>
        <section style="padding:26px 40px 34px">
          <div class="dk-entre"><p class="dk-titulo">Lo que ofrecemos</p><nav class="dk-tabs dk-tabs--dentro">${cats.map((c) => `<button class="dk-tab" aria-selected="${c === cat}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</nav></div>
          <div class="dk-rejilla dk-rejilla--4 dk-mt-g">
            ${lista.map((p) => `<article class="dk-tarjeta" style="margin:0">${cuadro(p, 74, 16, foto(p))}<p class="dk-fila-t dk-mt">${esc(p.nombre)}</p><div class="dk-entre dk-mt"><span class="dk-num dk-fuerte">${dinero(p.precio)}</span><button class="dk-btn dk-btn--chico" data-accion>${a}</button></div></article>`).join('')}
          </div>
        </section>
      </div>`
  }
  toca(el, '[data-cat]', (b) => {
    cat = b.dataset.cat
    pintar()
  })
  toca(el, '[data-accion]', () => avisar(a === 'Pedir' ? 'Aquí se abriría su pedido en línea' : `Aquí se abriría su agenda para ${a.toLowerCase()}`))
  toca(el, '[data-llegar]', () => avisar('Aquí se abriría el mapa con la ruta'))
  pintar()
  return { destruir() {} }
}

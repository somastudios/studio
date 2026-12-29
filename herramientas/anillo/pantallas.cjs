// Las pantallas de los satélites: una por sistema del catálogo de Studio, con una sola cosa enorme.
//   node herramientas/anillo/pantallas.cjs <carpeta de salida>
// Deja una imagen por sistema y lista.json. `atlas.py` las junta en una sola imagen para la página.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const SALE = process.argv[2]
const SOLO = require.main === module // `celulares.cjs` usa estos mismos dibujos
// `--paradas`: todas verticales y al doble de tamaño, para el anillo de Blender
const PARADAS = process.argv.includes('--paradas')
const RAIZ = path.join(__dirname, '../..')
if (SOLO) fs.mkdirSync(SALE, { recursive: true })

const COLOR = { naranja: ['#ff5a1f', '#fff', '#2a0b00'], amarillo: ['#ffc629', '#17120a', '#fff'], rojo: ['#e3241d', '#fff', '#2c0200'], rosa: ['#ff8fb8', '#3a0818', '#fff'], verde: ['#0b9b57', '#fff', '#012413'], menta: ['#8fe5c1', '#05281a', '#fff'], celeste: ['#7ccaff', '#05203a', '#fff'], morado: ['#6a45f0', '#fff', '#14084a'], hueso: ['#f3f0e8', '#121210', '#fff'], negro: ['#0c0d11', '#fff', '#23252c'], vino: ['#7d1235', '#fff', '#2c0010'], azul: ['#0a4bff', '#fff', '#001a66'] }
const n = (t, s = 1, m = '') => `<b class="n" style="font-size:${s}em;${m}">${t}</b>`
const burbujas = (...l) => `<div class="ch">${l.map(([q, t]) => `<p class="${q}">${t}</p>`).join('')}</div>`
const barras = (l) => `<div class="bs">${l.map(([t, v, c]) => `<p><span>${t}</span><i><u style="width:${v}%;${c ? `background:${c}` : ''}"></u></i></p>`).join('')}</div>`
const lista = (l) => `<ul class="li">${l.map(([t, q, h]) => `<li class="${h || ''}"><em>${h === 'si' ? '✓' : ''}</em><span>${t}</span><b>${q || ''}</b></li>`).join('')}</ul>`
const columnas = (l, hoy) => `<div class="co">${l.map((v, i) => `<i style="height:${v}%" class="${i === hoy ? 'hoy' : ''}"></i>`).join('')}</div>`
const fichas = (l) => `<div class="fi">${l.map((x) => `<div>${x.map((t) => `<p>${t}</p>`).join('')}</div>`).join('')}</div>`
// un código que parece QR (no lleva a ningún lado)
const qr = (s = 7) => {
  const N = 21
  let r = '', x = s * 7919
  const az = () => (x = (x * 16807) % 2147483647) / 2147483647
  const ojo = (a, b) => (a < 7 && b < 7) || (a > N - 8 && b < 7) || (a < 7 && b > N - 8)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!ojo(i, j) && az() > 0.52) r += `<rect x="${i}" y="${j}" width="1.03" height="1.03"/>`
  for (const [a, b] of [[0, 0], [N - 7, 0], [0, N - 7]]) r += `<path fill-rule="evenodd" d="M${a} ${b}h7v7h-7zM${a + 1} ${b + 1}v5h5v-5zM${a + 2} ${b + 2}h3v3h-3z"/>`
  return `<svg class="qr" viewBox="0 0 ${N} ${N}">${r}</svg>`
}
const mesas = `<svg viewBox="0 0 640 300" class="ll">${[[80, 70, 1, 1], [210, 70, 2, 0], [345, 80, 3, 2], [500, 70, 4, 1], [90, 215, 5, 2], [235, 225, 6, 0], [390, 215, 7, 1], [545, 225, 8, 2]].map(([x, y, k, c], i) => `<g fill="${['#ffffff30', '#ffc629', '#7ccaff'][c]}">${i % 3 ? `<circle cx="${x}" cy="${y}" r="52"/>` : `<rect x="${x - 52}" y="${y - 46}" width="104" height="92" rx="20"/>`}</g><text x="${x}" y="${y + 21}" text-anchor="middle" font-size="60" fill="${c ? '#0a2417' : '#fff'}">${k}</text>`).join('')}</svg>`
const mapa = `<svg viewBox="0 0 400 420" class="ll"><g stroke="#05281a22" stroke-width="26" fill="none"><path d="M-20 90h440M-20 250h440M90-20v460M290-20v460M-20 380 420 40"/></g><path d="M80 370V250h210V100" fill="none" stroke="#05281a" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 30"/><path d="M80 370V250h110" fill="none" stroke="#05281a" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><circle cx="190" cy="250" r="34" fill="#e3241d"/><circle cx="190" cy="250" r="13" fill="#fff"/><path d="M290 30c-34 0-58 26-58 58 0 42 58 88 58 88s58-46 58-88c0-32-24-58-58-58z" fill="#05281a"/><circle cx="290" cy="88" r="21" fill="#8fe5c1"/></svg>`
const dona = (v) => `<svg viewBox="0 0 200 200" class="do"><circle cx="100" cy="100" r="74" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="38"/><circle cx="100" cy="100" r="74" fill="none" stroke="currentColor" stroke-width="38" stroke-dasharray="${4.65 * v} 465" transform="rotate(-90 100 100)"/></svg>`
const estrellas = '<svg viewBox="0 0 530 100" class="es">' + [0, 1, 2, 3, 4].map((i) => `<path transform="translate(${i * 107} 0)" d="M50 2l14 33 36 3-27 24 8 36-31-19-31 19 8-36L0 38l36-3z"/>`).join('') + '</svg>'
const semana = `<div class="se">${[[0, 1, 2, 'a'], [1, 0, 1, 'b'], [1, 3, 2, 'c'], [2, 1, 3, 'a'], [3, 0, 2, 'c'], [3, 3, 1, 'b'], [4, 2, 2, 'a'], [5, 0, 1, 'c'], [5, 1, 3, 'b']].map(([d, h, l, c]) => `<i class="${c}" style="grid-column:${d + 1};grid-row:${h + 1}/span ${l}"></i>`).join('')}</div>`
const producto = (f) => `<div class="pr">${f.map(([c, d]) => `<i style="background:${c}"><svg viewBox="0 0 100 100">${d}</svg></i>`).join('')}</div>`

// ruta en Studio · forma (h ancha, v alta) · color · letrero · lo enorme
const P = [
  ['pedidos/cliente', 'v', 'amarillo', 'Pida desde aquí', qr(3)],
  ['pedidos/mostrador', 'h', 'naranja', 'Listo para recoger', n('132', 5.2)],
  ['comandero/mesas', 'v', 'rojo', 'Mesa', n('4', 7.4, 'margin:-.12em 0 -.06em') + lista([['Pastor', '3'], ['Asada', '1'], ['Horchata', '1']])],
  ['comandero/solicitudes', 'v', 'rosa', 'Pide la cuenta la mesa', n('7', 7.4, 'margin-bottom:-.02em')],
  ['cocina/cola', 'h', 'negro', 'En la plancha', fichas([['<b style="color:#ff5a1f">12 m</b>', 'Mesa 2', '3 asada'], ['<b style="color:#ffc629">8 m</b>', 'Mesa 6', '1 volcán'], ['<b>5 m</b>', 'Llevar', '4 pastor']])],
  ['cocina/avisos', 'v', 'verde', 'Mesa 4', n('Ya<br>está', 3.05)],
  ['cocina/agotados', 'h', 'hueso', 'Lo que se acabó', '<div class="ta"><p>Sopa</p><p class="no">Guacamole</p><p>Mole</p></div>'],
  ['salon/mapa', 'h', 'verde', 'De quién es cada mesa', mesas],
  ['comandero/cuenta', 'v', 'morado', 'Con terminal', n('$486', 2.9)],
  ['caja/propinas', 'h', 'amarillo', 'Propinas de hoy', barras([['Lupita', 78], ['Chuy', 52], ['Barra', 92]])],
  ['salon/apoyo', 'v', 'hueso', 'Pedir apoyo', '<i class="bo"></i>'],
  ['tareas/cierre', 'v', 'negro', 'Para cerrar', lista([['Barrer', '', 'si'], ['Sillas', '', 'si'], ['Salsas', '', 'si'], ['Plancha', '', 'pe']])],
  ['tareas/reconocimientos', 'v', 'amarillo', 'Este mes', n('1.º', 4.4) + '<p class="g">Lupita</p>'],
  ['agenda/reservar', 'v', 'celeste', 'Sábado 14', '<div class="ho"><p>9:00</p><p>9:30</p><p class="ya">10:00</p><p>11:30</p></div>'],
  ['agenda/calendario', 'h', 'hueso', 'Esta semana', semana],
  ['whatsapp/recordatorio', 'v', 'menta', '', burbujas(['yo', 'Mañana a las 10, ¿sí viene?'], ['el', 'Sí, ahí nos vemos'])],
  ['agenda/espera', 'v', 'morado', 'Se abrió un lugar', n('4:30', 3.1)],
  ['agenda/anticipo', 'v', 'verde', 'Apartado', n('$200', 2.8)],
  ['fila/turno', 'v', 'naranja', 'Su turno', n('41', 5.6) + '<p class="g">Faltan 3</p>'],
  ['fila/pantalla', 'h', 'azul', 'Pase el turno', n('41', 5.6)],
  ['inventario/existencias', 'h', 'negro', 'Lo que hay', barras([['Harina', 84, '#8fe5c1'], ['Leche', 11, '#ff3b30'], ['Café', 62, '#ffc629']])],
  ['inventario/movimientos', 'v', 'hueso', 'Entraron', n('+24', 3.6) + '<div class="ba"></div>'],
  ['inventario/compras', 'h', 'celeste', 'Hay que pedir', lista([['Leche', '12'], ['Azúcar', '3'], ['Vasos', '200']])],
  ['inventario/caducidades', 'v', 'rojo', 'Vence en', n('3', 6.6, 'margin:-.1em 0 -.05em') + '<p class="g">días</p>'],
  ['inventario/merma', 'v', 'rojo', 'Se echó a perder', n('−2 kg', 2.5)],
  ['caja/venta', 'h', 'hueso', 'Total', `<div class="te">${n('$101', 2.9)}<div>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<i>${k}</i>`).join('')}</div></div>`, n('$101', 3.6)],
  ['caja/corte', 'h', 'verde', 'La caja', n('Cuadra', 3.5), n('Cuadra', 2.62)],
  ['caja/fiado', 'v', 'hueso', 'Me deben', n('$1,240', 2.15) + lista([['Lourdes', '$50'], ['Taller', '$125'], ['Beto', '$25']])],
  ['caja/link', 'v', 'celeste', 'Pagado', n('$480', 2.9)],
  ['seguimiento/embudo', 'h', 'morado', 'Preguntaron', '<div class="em"><i>38</i><i>17</i><i>9</i></div>'],
  ['seguimiento/clientes', 'v', 'rosa', 'Clientes', `<div class="av">${['RM', 'JL', 'PC', 'AN', 'DG', 'TS'].map((k) => `<i>${k}</i>`).join('')}</div>`],
  ['lealtad/reactivar', 'v', 'negro', 'No han vuelto', n('34', 5.4, 'color:#ff8fb8')],
  ['lealtad/tarjeta', 'v', 'azul', 'Le faltan 3', `<div class="sl">${[1, 1, 1, 1, 1, 0, 0, 0].map((k) => `<i class="${k ? 'si' : ''}"></i>`).join('')}</div>`],
  ['lealtad/promos', 'h', 'rosa', 'Martes', n('2 × 1', 4.4)],
  ['whatsapp/auto', 'v', 'verde', '', burbujas(['el', '¿Siguen abiertos?'], ['yo', 'Sí, hasta las 12'], ['el', 'Voy para allá'])],
  ['whatsapp/pedido', 'v', 'hueso', '', burbujas(['el', 'Quiero dos de asada'], ['yo', 'Van dos de asada, $136'], ['el', 'Va']) ],
  ['whatsapp/plantillas', 'v', 'azul', 'Preguntan', '<div class="ho pl"><p>¿Cuánto?</p><p class="ya">¿Dónde?</p><p>¿Hay?</p></div>'],
  ['whatsapp/reporte', 'v', 'negro', 'Hoy', n('$8,420', 2.2, 'color:#8fe5c1') + '<p class="g">63 ventas</p>'],
  ['catalogo/tienda', 'h', 'rosa', 'Tienda', producto([['#fff', '<path fill="#e3241d" d="M30 22 14 34l8 14 8-5v36h40V43l8 5 8-14-16-12c-4 6-10 9-20 9s-16-3-20-9z"/>'], ['#ffc629', '<path fill="#17120a" d="M16 62c0-8 6-10 12-12l14-12c3 6 10 10 18 12l18 5c6 2 8 5 8 11v6H16z"/>'], ['#0a4bff', '<path fill="#fff" d="M32 40h36l6 40H26zM38 40c0-22 24-22 24 0h-6c0-13-12-13-12 0z"/>']])],
  ['catalogo/whatsapp', 'v', 'verde', 'Pedir por mensaje', producto([['#fff', '<circle cx="50" cy="50" r="32" fill="#ff5a1f"/><circle cx="50" cy="50" r="12" fill="#fff"/>'], ['#ffc629', '<path fill="#17120a" d="M18 66c0-22 14-36 32-36s32 14 32 36z"/>']])],
  ['catalogo/menu', 'v', 'naranja', 'Menú de hoy', '<svg viewBox="0 0 300 300" class="ll"><circle cx="150" cy="150" r="140" fill="#fff"/><circle cx="150" cy="150" r="104" fill="none" stroke="#2a0b0022" stroke-width="6"/><path d="M78 168c0-44 32-74 72-74s72 30 72 74z" fill="#ffc629"/><path d="M92 150c12-14 22-4 34-14s24 6 36-6 26 4 44 18l8 20H80z" fill="#0b9b57"/><circle cx="116" cy="140" r="9" fill="#e3241d"/><circle cx="172" cy="132" r="10" fill="#e3241d"/></svg>'],
  ['presencia/google', 'v', 'hueso', 'Aquí estamos', '<svg viewBox="0 0 300 330" class="ll"><path d="M150 6C76 6 22 62 22 134c0 92 128 188 128 188s128-96 128-188C278 62 224 6 150 6z" fill="#e3241d"/><circle cx="150" cy="132" r="50" fill="#f3f0e8"/></svg>'],
  ['presencia/sitio', 'h', 'negro', '', '<div class="si2"><header><i></i><i></i><i></i></header><b>Barbería<br>Norte</b><u>Agendar</u></div>'],
  ['presencia/resenas', 'h', 'amarillo', '¿Cómo le fue?', estrellas],
  ['tablero/hoy', 'h', 'hueso', 'Hoy lleva', `<div class="dd">${n('$20,381', 2.3)}${columnas([48, 55, 74, 100, 82, 40, 66], 6)}</div>`],
  ['tablero/sucursales', 'h', 'celeste', 'Tres locales', '<div class="em su"><i>Centro</i><i>Norte</i><i>Sur</i></div>'],
  ['costos/producto', 'h', 'menta', 'Le queda', `<div class="dd">${n('28 %', 3)}${dona(28)}</div>`],
  ['tareas/checklist', 'v', 'celeste', 'Para abrir', lista([['Luces', '', 'si'], ['Caja', '', 'si'], ['Piso', '', 'pe']])],
  ['tareas/bitacora', 'v', 'amarillo', 'Del otro turno', '<p class="no2">Falla la terminal dos</p>'],
  ['tareas/horarios', 'h', 'negro', 'Quién viene', `<div class="hr">${'1101110110110111011101011101110110'.slice(0, 28).split('').map((k, i) => `<i class="${k === '1' ? ['a', 'b', 'c', 'd'][Math.floor(i / 7)] : ''}"></i>`).join('')}</div>`],
  ['tareas/proceso', 'h', 'naranja', 'Cómo viaja un pedido', '<div class="ps"><i>1</i><s></s><i>2</i><s></s><i>3</i></div>'],
  ['entregas/tablero', 'h', 'azul', 'En camino', fichas([['<b>#319</b>', 'Llega 12:40'], ['<b>#322</b>', 'Llega 1:05'], ['<b>#324</b>', 'Llega 1:30']])],
  ['entregas/rastreo', 'v', 'menta', 'Llega 12:40', mapa],
  ['cotizador/cotizar', 'h', 'rosa', 'Cotización', n('$2,016', 3.7), n('$2,016', 2.75)],
  ['ordenes/orden', 'h', 'amarillo', 'Orden 220', '<div class="av2"><i class="si"></i><i class="si"></i><i></i><i></i></div><p class="g">En proceso</p>'],
  ['expediente/ficha', 'v', 'celeste', 'Expediente', '<div class="fc"><i></i><u></u><u></u><u style="width:60%"></u></div>'],
  ['expediente/formatos', 'v', 'hueso', 'Firme aquí', '<svg viewBox="0 0 300 160" class="ll"><path d="M14 112c30-70 52-92 58-70s-38 84-20 86 34-62 46-60-10 44 4 44 24-44 34-42-8 40 6 38 22-34 34-32-2 26 12 24 34-22 58-28 40 2 40 2" fill="none" stroke="#0a4bff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 146h280" stroke="#1212102e" stroke-width="7"/></svg>'],
  ['mensualidades/control', 'h', 'morado', 'Quién ya pagó', `<div class="me">${'110111111011111101'.split('').map((k) => `<i class="${k === '1' ? 'si' : ''}"></i>`).join('')}</div>`],
  ['mensualidades/acceso', 'v', 'verde', 'Vigente', n('Pase', 3.1)],
]
const CSS = `*{margin:0;box-sizing:border-box}body{width:var(--w);height:var(--h);overflow:hidden;font-family:A;font-weight:400;background:var(--b);color:var(--f);letter-spacing:-.02em}
.p{height:100%;padding:34px 38px 36px;display:flex;flex-direction:column;font-size:40px;line-height:1}.p>h1{font-size:38px;font-weight:400;letter-spacing:-.015em;line-height:1.05;margin-bottom:auto;padding-bottom:14px}.p>div:last-child{flex:0 1 auto;min-height:0;display:flex;flex-direction:column;gap:10px}
.v .p{padding:36px 34px 38px}.v .p>h1{font-size:42px}
.n{font-weight:400;line-height:.86;letter-spacing:-.035em;display:block}.g{font-size:46px}
.ch{display:flex;flex-direction:column;gap:20px;height:100%;justify-content:center;font-size:44px;line-height:1.08;font-weight:400}.ch p{padding:24px 28px 27px;border-radius:38px;max-width:88%;background:#fff;color:#111}.ch .yo{align-self:flex-end;background:#0c0d11;color:#fff;border-bottom-right-radius:8px}.ch .el{align-self:flex-start;border-bottom-left-radius:8px}
.bs p{display:grid;grid-template-columns:3.95em 1fr;align-items:center;font-size:41px;margin-top:20px}.bs i{height:58px;border-radius:16px;background:#8882}.bs u{display:block;height:100%;border-radius:16px;background:var(--f)}
.li{list-style:none;padding:0;font-size:43px}.li li{display:flex;align-items:center;gap:16px;padding:15px 0;border-top:5px solid color-mix(in srgb,var(--f) 24%,transparent)}.li span{flex:1}.li em{display:none;font-style:normal;width:52px;height:52px;border-radius:15px;border:6px solid var(--f);line-height:40px;text-align:center;font-size:38px}.li .si em,.li .pe em{display:block}.li .si em{background:var(--f);color:var(--b)}.li .si span{opacity:.55}
.co{display:flex;gap:11px;align-items:flex-end;height:210px;flex:1}.co i{flex:1;background:color-mix(in srgb,var(--f) 22%,transparent);border-radius:11px}.co .hoy{background:#0a4bff}.dd{display:flex;flex-direction:column;gap:22px}.do{position:absolute;right:36px;top:92px;width:236px;height:236px}
.fi{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;font-size:32px;height:240px}.fi div{background:#ffffff1c;border-radius:22px;padding:22px 20px;display:flex;flex-direction:column;gap:13px;font-weight:400}.fi b{font-size:42px;font-weight:400}
.qr{width:100%;fill:var(--f)}.ll{width:100%;display:block;font-weight:400;font-family:A}.es{width:100%;fill:var(--f)}
.ta p{font-size:66px;line-height:1.12;letter-spacing:-.04em;width:max-content;position:relative}.ta .no{opacity:.92}.ta .no:after{content:'';position:absolute;left:-10px;right:-14px;top:50%;height:13px;background:#e3241d;border-radius:9px;transform:rotate(-2deg)}
.bo{display:block;width:330px;height:330px;border-radius:50%;background:radial-gradient(circle at 38% 30%,#ff6a5e,#e3241d 46%,#a80f0a);box-shadow:0 22px 0 #7a0905,0 40px 50px #0004;margin:0 auto 46px}
.ho p{font-size:62px;padding:21px 28px 24px;border-radius:26px;background:#ffffff55;margin-top:16px;letter-spacing:-.04em}.ho .ya{background:var(--f);color:var(--b)}.ho.pl p{background:#ffffff26;font-size:54px}.ho.pl .ya{background:#fff}
.se{display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(5,1fr);gap:12px;height:266px}.se i{border-radius:15px;background:#ff5a1f}.se .b{background:#0a4bff}.se .c{background:#0b9b57}
.ba{height:170px;background:repeating-linear-gradient(90deg,var(--f) 0 9px,transparent 9px 15px,var(--f) 15px 20px,transparent 20px 34px,var(--f) 34px 50px,transparent 50px 57px)}
.te{display:flex;align-items:flex-end;justify-content:space-between}.te>div{display:grid;grid-template-columns:repeat(3,62px);gap:11px}.te i{height:62px;border-radius:17px;background:#fff;box-shadow:0 5px 0 #0002;font:400 32px/62px A;text-align:center;font-style:normal}
.em{display:flex;align-items:flex-end;gap:14px}.em i{flex:1;font-style:normal;font-size:78px;font-weight:400;letter-spacing:-.05em;background:#ffffff33;border-radius:24px;padding:24px 22px;height:250px}.em i:nth-child(2){height:180px;background:#ffffff70}.em i:nth-child(3){height:120px;padding:18px 22px;background:#fff;color:var(--b)}.su i{font-size:40px!important}.su i:nth-child(1){height:190px}.su i:nth-child(2){height:240px;background:var(--f);color:var(--b)}
.av{display:grid;grid-template-columns:1fr 1fr;gap:16px}.av i{aspect-ratio:1;border-radius:50%;background:var(--f);color:var(--b);font:400 50px/1 A;display:grid;place-items:center;font-style:normal}.av i:nth-child(3n+1){background:#fff;color:var(--f)}
.sl{display:grid;grid-template-columns:1fr 1fr;gap:18px}.sl i{aspect-ratio:1.18;border-radius:28px;border:7px solid #ffffff55}.sl .si{background:#ffc629;border-color:#ffc629}
.pr{display:grid;grid-auto-flow:column;gap:16px}.v .pr{grid-auto-flow:row}.pr i{border-radius:26px;aspect-ratio:.86;display:grid;place-items:center}.v .pr i{aspect-ratio:1.36}.pr svg{width:92%}.v .pr svg{width:64%}
.si2{position:absolute;inset:0;background:linear-gradient(120deg,#1a1411,#6e3014 70%,#ff8a3c);padding:86px 40px 0}.si2 header{position:absolute;inset:0 0 auto;height:52px;background:#ffffff22;display:flex;gap:11px;padding:18px 24px}.si2 header i{width:16px;height:16px;border-radius:50%;background:#fff9}.si2 b{font-size:92px;line-height:.9;letter-spacing:-.055em;font-weight:400}.si2 u{display:block;width:max-content;text-decoration:none;margin-top:28px;background:#fff;color:#111;border-radius:40px;padding:17px 32px 20px;font-size:35px}
.no2{font-size:58px;line-height:1.02;background:#fff;border-radius:30px;padding:36px 30px 42px;transform:rotate(-2deg);letter-spacing:-.04em}
.hr{display:grid;grid-template-columns:repeat(7,1fr);gap:11px;height:250px}.hr i{border-radius:14px;background:#ffffff14}.hr .a{background:#ffc629}.hr .b{background:#ff8fb8}.hr .c{background:#7ccaff}.hr .d{background:#8fe5c1}
.ps{display:flex;align-items:center;padding-bottom:26px}.ps i{width:142px;height:142px;border-radius:50%;background:#fff;color:var(--b);font:400 86px/136px A;text-align:center;font-style:normal;flex:none}.ps s{height:16px;flex:1;background:#fff}
.av2{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px}.av2 i{height:94px;border-radius:22px;background:#17120a2e}.av2 .si{background:var(--f)}
.fc i{display:block;width:210px;height:210px;border-radius:50%;background:var(--f);margin-bottom:22px}.fc u{display:block;height:42px;border-radius:14px;background:color-mix(in srgb,var(--f) 30%,transparent);margin-top:14px}
.me{display:grid;grid-template-columns:repeat(6,1fr);gap:14px;height:250px}.me i{border-radius:18px;border:7px solid #ffffff4d}.me .si{background:#8fe5c1;border-color:#8fe5c1}
.v .fi{grid-template-columns:1fr;height:auto;gap:14px}.v .fi div{flex-direction:row;flex-wrap:wrap;align-items:baseline;gap:4px 16px;padding:18px 24px 24px;font-size:35px}.v .fi b{font-size:66px}.v .fi p:first-child{flex:1 0 100%}
.v .ta p{font-size:57px}.v .ta .no:after{right:-8px;left:-8px}.v .ps{flex-direction:column;padding:0;align-items:flex-start}.v .ps i{width:136px;height:136px;font-size:82px;line-height:128px}.v .ps s{width:16px;height:30px;flex:none;margin-left:60px}
.v .pr i{aspect-ratio:1.86}.v .pr svg{width:46%}.v .si2 b{font-size:77px}.v .si2{padding:92px 30px 0}.v .su i{font-size:33px!important;padding:24px 15px}`
module.exports = { P, CSS, COLOR, RAIZ }
if (SOLO) (async () => {
  const f = fs.readFileSync(path.join(RAIZ, 'src/web/letra/soma-orbita.woff2')).toString('base64')
  const b = await chromium.launch()
  const cola = P.map((x, i) => [i, x])
  await Promise.all([0, 1, 2, 3].map(async () => {
    const p = await b.newPage({ deviceScaleFactor: PARADAS ? 2 : 1 })
    await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${f})}${CSS}</style><body><div id="z"></div>`)
    while (cola.length) {
      const [, [ruta, suya, color, letrero, acostada, parada]] = cola.shift()
      const forma = PARADAS ? 'v' : suya
      const html = (PARADAS && parada) || acostada
      const [w, h] = forma === 'h' ? [640, 400] : [400, 694]
      await p.setViewportSize({ width: w, height: h })
      await p.evaluate(async ([w, h, c, forma, letrero, html]) => {
        const s = document.body.style
        s.setProperty('--w', w + 'px'), s.setProperty('--h', h + 'px'), s.setProperty('--b', c[0]), s.setProperty('--f', c[1])
        document.body.className = forma
        document.getElementById('z').outerHTML = `<div id="z" class="p">${letrero ? `<h1>${letrero}</h1>` : ''}<div style="${letrero ? '' : 'flex:1'}">${html}</div></div>`
        await document.fonts.ready
      }, [w, h, COLOR[color], forma, letrero, html])
      await p.screenshot({ path: path.join(SALE, ruta.replace('/', '-') + '.png') })
    }
  }))
  await b.close()
  fs.writeFileSync(path.join(SALE, 'lista.json'), JSON.stringify(P.map(([ruta, forma, color]) => ({ ruta, forma, color: COLOR[color][0] }))))
  console.log(P.length, 'pantallas,', P.filter((x) => x[1] === 'v').length, 'altas')
})()

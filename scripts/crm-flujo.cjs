// Recorre el CRM a clics, como lo usarían Dalí y Alex, y revisa que cada cosa quede guardada.
//   node scripts/crm-flujo.cjs <puerto> [carpeta] [caso caso…] [--tam cel|lap] [--juntos 4]
// Corre cada caso en un navegador limpio con un mes de datos inventados, en teléfono y en laptop
// a la vez. Con carpeta, deja una hoja por caso con la foto de cada paso.
const fs = require('fs')
const { navegador, pagina, avanza, siembraMes, hojaPorFilas, enTandas } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const sacar = (n) => (args.includes(n) ? args.splice(args.indexOf(n), 2)[1] : null)
const soloTam = sacar('--tam')
const juntos = Number(sacar('--juntos')) || 4
const [puerto = '5180', ...resto] = args
// la carpeta es la que trae diagonal; lo demás son casos
const carpeta = resto.find((x) => x.includes('/')) || null
const pedidos = resto.filter((x) => x !== carpeta)
if (carpeta) fs.mkdirSync(carpeta, { recursive: true })
const TAMS = { cel: { ancho: 390, alto: 844, isMobile: true, hasTouch: true }, lap: { ancho: 1280, alto: 800 } }

const casos = {}
const caso = (id, ruta, fn) => (casos[id] = { ruta, fn })
const cierto = (que, texto) => {
  if (!que) throw new Error(texto)
}

// ───────────────────────── Los casos ─────────────────────────

caso('anotar', '/crm', async (t) => {
  if (t.tam === 'cel') {
    await t.clic('[data-mas]')
    await t.foto('el +')
    await t.clic('[data-op="negocio"]')
  } else await t.clic('[data-anotar]')
  await t.pon('negocio', 'Mariscos El Farito')
  await t.clic('[data-giro="restaurante"]')
  const [fc] = await Promise.all([t.p.waitForEvent('filechooser'), t.p.click('[data-foto]')])
  await fc.setFiles('public/para/tarjeta.png')
  await t.espera(500)
  if (t.tam === 'lap') await t.clic('[data-lugar]')
  await t.clic('.cap-mas summary')
  await t.foto('lleno')
  await t.clic('[data-accion="ok"]')
  await t.espera(700)
  await t.foto('guardado')
  const p = await t.uno('prospectos', (x) => x.negocio === 'Mariscos El Farito')
  cierto(p && p.nicho === 'restaurante', 'no se guardó el negocio')
  cierto(p.ubicacion?.lat, 'no guardó la ubicación')
  cierto((await t.lista('fotos')).some((f) => f.prospecto_id === p.id), 'no guardó la foto')
})

caso('repetido', '/crm', async (t) => {
  await t.p.evaluate(() => document.querySelector('[data-anotar]').click())
  await t.espera(400)
  await t.pon('negocio', 'girasoles')
  await t.espera(300)
  await t.foto('ya existe')
  cierto(/Girasoles/.test(await t.texto('.dlg')), 'no avisa que ya existe')
})

caso('hoy', '/crm', async (t) => {
  await t.foto('hoy')
  const antes = await t.p.locator('[data-pend]').count()
  if (await t.p.locator('[data-demas]').count()) await t.clic('[data-demas]')
  const fila = t.p.locator('[data-pend^="tarea:"]').first()
  const id = (await fila.getAttribute('data-pend')).split(':')[1]
  await fila.locator('[data-haz]').first().click()
  await t.espera(900)
  cierto((await t.uno('tareas', (x, k) => x.id === k, id)).hecha, 'la tarea no quedó hecha')
  await t.foto('hecha, con deshacer')
  await t.clic('.aviso-boton')
  cierto(!(await t.uno('tareas', (x, k) => x.id === k, id)).hecha, 'deshacer no la regresó')
  await t.clic('[data-pend="ruta"] [data-haz]')
  await t.espera(700)
  await t.foto('la ruta')
  cierto(antes > 3, 'hoy salió casi vacío')
})

caso('manana', '/crm', async (t) => {
  const f = t.p.locator('.pend:not(.pend--uno)').first()
  const id = await f.getAttribute('data-pend')
  await f.locator('.pend-luego').click()
  await t.espera(900)
  cierto(!(await t.p.locator(`[data-pend="${id}"]`).count()), 'no se fue para mañana')
  await t.foto('se dejó para mañana')
})

caso('prospectos', '/crm/prospectos', async (t) => {
  await t.pon('q', 'óptica', '.pros-busca input')
  await t.espera(300)
  await t.foto('buscar')
  const v = await t.p.locator('.pros:visible').count()
  cierto(v === 1, `buscar «óptica» dejó ${v} renglones`)
  await t.pon('q', '', '.pros-busca input')
  await t.clic('.crm-nodo >> nth=4')
  await t.foto('solo clientes')
  cierto((await t.p.locator('.pros:visible').count()) === 3, 'el filtro de clientes no dejó 3')
})

caso('agenda', '/crm/agenda', async (t) => {
  const libre = t.p.locator('.semana-dia:not(.con-citas):not(.es-hoy)').first()
  const dia = await libre.getAttribute('data-dia')
  await libre.click()
  await t.espera(400)
  cierto((await t.p.inputValue('.dlg [name="dia"]')) === dia, 'el día tocado no llegó a la cita')
  await t.foto('apartar un día')
  await t.pon('hora', '16:00')
  await t.p.selectOption('.dlg [name="prospecto_id"]', { label: 'Gimnasio Titán' })
  await t.clic('[data-accion="ok"]')
  await t.espera(500)
  cierto(await t.uno('citas', (x, d) => x.inicio && new Date(x.inicio).getHours() === 16 && x.lugar == null, dia), 'no se guardó la cita')
  const f = t.p.locator('.cita', { hasText: 'Café Nogal' })
  await f.locator('[data-toca]').click()
  await t.espera(500)
  await t.foto('confirmar')
  await t.clic('[data-canal="whatsapp"]')
  cierto((await t.abrio()).some((u) => u.startsWith('https://wa.me/52')), 'no abrió WhatsApp')
  await t.espera(400)
  await f.locator('[data-toca]').click() // ya se le escribió: ahora el botón es «Ya confirmó»
  await t.espera(400)
  cierto((await t.uno('citas', (x) => x.tipo === 'visita2' && x.estado === 'confirmada' && x.lugar === 'Café Nogal')) != null, 'no quedó confirmada')
  await f.locator('[data-mas-op]').click()
  await t.espera(400)
  await t.foto('más')
  await t.clic('.crm-opciones >> text=Ya se hizo')
  await t.espera(400)
  await t.foto('hecha')
  await t.clic('.aviso-boton >> nth=-1')
})

caso('cobrar', '/crm/cobranza', async (t) => {
  await t.foto('cobranza')
  const beto = t.p.locator('[data-membresia]', { hasText: 'Barbería Don Beto' })
  await beto.locator('[data-avisar]').click()
  await t.espera(500)
  await t.foto('avisarle')
  cierto(/venció/.test(await t.p.inputValue('[name="mensaje"]')), 'el mensaje no dice que venció')
  await t.clic('.dlg-x')
  await beto.locator('[data-pagar]').click()
  await t.espera(500)
  await t.foto('ya pagó')
  await t.clic('[data-m="efectivo"]')
  await t.clic('[data-accion="ok"]')
  await t.espera(700)
  await t.foto('su recibo')
  const g = await t.uno('pagos', (x) => x.metodo === 'efectivo' && Number(x.monto) === 900)
  cierto(g?.estado === 'confirmado' && g.cubre_hasta, 'el pago no quedó')
  cierto((await t.uno('membresias', (x, k) => x.id === k, g.membresia_id)).vence === g.cubre_hasta, 'la membresía no se extendió')
  await t.clic('.dlg-x')
  await t.espera(300)
  await t.clic('[data-tab="pagos"]')
  await t.espera(500)
  await t.foto('pagos')
})

caso('pausar', '/crm/cobranza', async (t) => {
  const f = t.p.locator('[data-membresia]', { hasText: 'Bar El Gallo' })
  await f.locator('[data-mas-op]').click()
  await t.espera(400)
  await t.foto('opciones de su membresía')
  await t.clic('.crm-opciones >> text=Poner en pausa')
  await t.espera(500)
  cierto((await t.uno('membresias', (x) => x.modalidad === 'semestral')).estado === 'pausada', 'no quedó en pausa')
  await t.clic('.aviso-boton')
  await t.espera(300)
  cierto((await t.uno('membresias', (x) => x.modalidad === 'semestral')).estado === 'activa', 'deshacer no la reactivó')
  await t.clic('[data-registrar]')
  await t.espera(400)
  await t.foto('¿quién pagó?')
})

caso('sistemas', '/crm/sistemas', async (t) => {
  await t.foto('sistemas')
  const f = t.p.locator('[data-sistema]', { hasText: 'Comandas La Casona' })
  await f.locator('[data-mas-op]').click()
  await t.espera(400)
  await t.clic('.crm-opciones .es-peligro')
  await t.espera(500)
  await t.foto('suspender')
  await t.clic('[data-accion="si"]')
  await t.espera(500)
  cierto((await t.uno('sistemas', (x) => x.nombre === 'Comandas La Casona')).estado === 'suspendido', 'no se suspendió')
  await t.foto('suspendido')
  await t.p.locator('[data-sistema]', { hasText: 'Comandas La Casona' }).locator('[data-suspender]').click()
  await t.espera(400)
  cierto((await t.uno('sistemas', (x) => x.nombre === 'Comandas La Casona')).estado === 'activo', 'no se reactivó')
  await t.clic('[data-accesos] >> nth=0')
  await t.espera(400)
  await t.foto('accesos')
  await t.clic('.dlg-x')
  await t.clic('[data-nuevo-sistema]')
  await t.espera(400)
  await t.foto('agregar')
})

caso('expediente', (x) => `/crm/prospecto/${x.tacos}`, async (t) => {
  await t.foto('expediente')
  await t.clic('[data-etapa="demo"]')
  await t.espera(700)
  cierto((await t.negocio('Tacos El Güero')).etapa === 'demo', 'no cambió de etapa')
  await t.foto('cambió de etapa')
  await t.clic('.aviso-boton')
  await t.espera(500)
  cierto((await t.negocio('Tacos El Güero')).etapa === 'visitado', 'deshacer no regresó la etapa')
  await t.clic('[data-mas-exp]')
  await t.espera(400)
  await t.foto('más')
  await t.clic('[data-op="pausa"]')
  await t.espera(500)
  await t.foto('¿por qué?')
  await t.clic('.dlg .crm-opcion >> nth=2')
  await t.clic('[data-accion="ok"]')
  await t.espera(700)
  const p = await t.negocio('Tacos El Güero')
  cierto(p.etapa === 'pausa' && p.motivo, 'no quedó en pausa con su motivo')
  await t.foto('en pausa')
  await t.clic('[data-retomar]')
  await t.espera(600)
  cierto((await t.negocio('Tacos El Güero')).etapa !== 'pausa', 'no se pudo retomar')
  await t.clic('[data-tarea-nueva]')
  await t.espera(400)
  await t.pon('texto', 'Llevarle la muestra del menú')
  await t.foto('un pendiente')
  await t.clic('[data-accion="ok"]')
  await t.espera(500)
  cierto(await t.uno('tareas', (x) => x.texto === 'Llevarle la muestra del menú'), 'no se guardó el pendiente')
  await t.clic('[data-seguimiento]')
  await t.espera(500)
  await t.foto('escribirle')
  await t.clic('.dlg-x')
})

caso('sin-telefono', (x) => `/crm/prospecto/${x.optica}`, async (t) => {
  await t.foto('por visitar')
  await t.p.locator('.exp-b.es-falta').first().click()
  await t.espera(500)
  await t.foto('pide el teléfono')
  await t.pon('telefono', '341 555 0101')
  await t.clic('[data-accion="ok"]')
  await t.espera(500)
  cierto(/3415550101$/.test((await t.negocio('Óptica Central')).telefono), 'no guardó el teléfono')
})

caso('eliminar', (x) => `/crm/prospecto/${x.optica}`, async (t) => {
  await t.clic('[data-mas-exp]')
  await t.espera(400)
  await t.clic('[data-op="borrar"]')
  await t.espera(500)
  await t.foto('eliminar')
  await t.clic('[data-accion="si"]')
  await t.espera(700)
  cierto(!(await t.negocio('Óptica Central')), 'no se eliminó')
})

caso('propuesta', (x) => `/crm/prospecto/${x.cafe}?t=propuesta`, async (t) => {
  await t.foto('sin propuesta')
  await t.clic('[data-propuesta]')
  await t.espera(600)
  await t.foto('la propuesta')
  await t.pon('precio_contado', '15000')
  await t.pon('precio_mensual', '1200')
  await t.foto('con precios')
  await t.clic('[data-accion="ok"]')
  await t.espera(600)
  const q = await t.uno('propuestas', (x) => Number(x.precio_contado) === 15000)
  cierto(q && q.incluye?.length, 'no se guardó con lo que incluye')
  await t.foto('lista')
  await t.clic('[data-mandar]')
  await t.espera(500)
  await t.foto('pide cuenta')
  await t.clic('[data-accion="no"]')
})

caso('dijo-que-si', (x) => `/crm/prospecto/${x.girasol}?t=propuesta`, async (t) => {
  await t.foto('enviada')
  await t.clic('[data-respuesta]')
  await t.espera(400)
  await t.foto('¿qué contestó?')
  await t.clic('[data-op="mensual"]')
  await t.espera(900)
  await t.foto('ya es cliente')
  const p = await t.negocio('Los Girasoles')
  cierto(p.etapa === 'cliente', 'no pasó a cliente')
  cierto(await t.uno('membresias', (x, k) => x.prospecto_id === k && x.modalidad === 'mensual', p.id), 'no se creó su membresía')
  cierto((await t.lista('tareas')).filter((x) => x.prospecto_id === p.id && x.tipo === 'entrega').length >= 6, 'no se creó su entrega')
})

caso('dijo-que-no', (x) => `/crm/prospecto/${x.girasol}?t=propuesta`, async (t) => {
  await t.clic('[data-respuesta]')
  await t.espera(400)
  await t.clic('[data-op="no"]')
  await t.espera(600)
  await t.foto('¿por qué no?')
  await t.clic('.dlg .crm-opcion >> nth=0')
  await t.clic('[data-accion="ok"]')
  await t.espera(600)
  const p = await t.negocio('Los Girasoles')
  cierto(p.etapa === 'perdido' && p.motivo === 'precio', 'no quedó como «no avanzó» con su motivo')
  await t.foto('no avanzó')
})

caso('ajustes', '/crm/ajustes', async (t) => {
  await t.foto('ajustes')
  const abre = async (id) => {
    await t.clic(`[data-ajuste="${id}"]`)
    await t.espera(400)
    await t.foto(id)
  }
  await abre('contacto')
  await t.pon('whatsapp', '341 123')
  await t.clic('[data-accion="ok"]')
  cierto(await t.p.locator('.dlg').count(), 'aceptó un WhatsApp incompleto')
  await t.pon('whatsapp', '341 123 4567')
  await t.clic('[data-accion="ok"]')
  await t.espera(500)
  cierto((await t.ajuste('contacto')).whatsapp === '523411234567', 'no guardó el WhatsApp')
  await abre('banco')
  await t.pon('clabe', '012345678901234567')
  await t.clic('[data-accion="ok"]')
  cierto(await t.p.locator('.dlg').count(), 'aceptó una CLABE que no existe')
  await t.pon('clabe', '032180000118359719')
  await t.clic('[data-accion="ok"]')
  await t.espera(500)
  cierto((await t.ajuste('banco')).clabe === '032180000118359719', 'no guardó la CLABE')
  await abre('metas')
  await t.pon('visitas', '8')
  await t.clic('[data-accion="ok"]')
  await t.espera(500)
  cierto((await t.ajuste('metas')).visitas === 8, 'no guardó la meta')
  for (const id of ['presentan', 'reglas', 'entrega', 'tarjeta', 'claude', 'publicacion']) {
    await abre(id)
    await t.clic('.dlg-x')
    await t.espera(300)
  }
  await t.foto('ya con datos')
})

caso('mensajes', '/crm/ajustes', async (t) => {
  await t.clic('[data-ajuste="mensajes"]')
  await t.espera(400)
  await t.foto('la lista')
  await t.clic('[data-m="cita"]')
  await t.espera(400)
  await t.pon('texto', 'Buenas, {contacto}, nos vemos ')
  await t.p.evaluate(() => { const a = document.querySelector('.dlg [name="texto"]'); a.setSelectionRange(a.value.length, a.value.length) })
  await t.clic('[data-llave="fecha"]')
  await t.foto('editar')
  cierto(/Buenas, Rosa, nos vemos \w+/.test(await t.texto('[data-globo]')), 'la vista previa no llenó los datos')
  await t.clic('[data-accion="ok"]')
  await t.espera(500)
  cierto((await t.ajuste('plantillas')).cita === 'Buenas, {contacto}, nos vemos {fecha}', 'no se guardó el mensaje')
  await t.foto('ya es tuyo')
})

caso('respaldo', '/crm/ajustes', async (t) => {
  await t.clic('[data-ajuste="respaldo"]')
  await t.espera(400)
  await t.foto('opciones')
  const [d] = await Promise.all([t.p.waitForEvent('download'), t.p.click('.crm-opciones >> text=Todo, en un archivo')])
  const j = JSON.parse(fs.readFileSync(await d.path(), 'utf8'))
  cierto(j.tablas.prospectos.length === 12 && j.tablas.pagos.length === 3, 'al respaldo le faltan datos')
  await t.espera(300)
  await t.clic('[data-ajuste="respaldo"]')
  await t.espera(400)
  const [c] = await Promise.all([t.p.waitForEvent('download'), t.p.click('.crm-opciones >> text=Tus negocios')])
  const csv = fs.readFileSync(await c.path(), 'utf8')
  cierto(csv.split('\r\n').length === 13 && /Óptica Central/.test(csv), 'la hoja de negocios salió mal')
})

caso('buscar', '/crm/cobranza', async (t) => {
  if (t.tam === 'cel') await t.clic('.crm-lupa')
  else await t.p.keyboard.press('Control+k')
  await t.espera(400)
  await t.foto('al abrir')
  await t.p.fill('[data-q]', 'optica')
  await t.foto('un negocio')
  cierto(/Óptica Central/.test(await t.texto('.busca .mas-op')), 'no encontró la óptica sin acento')
  await t.p.fill('[data-q]', 'pulpo')
  await t.foto('no existe')
  cierto(/Anotar «Pulpo»/.test(await t.texto('.busca .mas-op')), 'no ofrece anotarlo')
  await t.p.fill('[data-q]', 'clabe')
  await t.p.fill('[data-q]', 'depositar')
  await t.p.keyboard.press('Enter')
  await t.espera(500)
  await t.foto('abre el ajuste')
  cierto(await t.p.locator('.dlg [name="clabe"]').count(), 'Enter no abrió lo elegido')
})

caso('numeros', '/crm/numeros', async (t) => {
  await t.foto('números')
  cierto(/\$10,800/.test(await t.texto('.hoy-lectura')), 'no leyó lo cobrado')
  await t.clic('.num-mes >> nth=4')
  cierto(/no se registró ningún pago/.test(await t.texto('.num-meses + .num-nota')), 'tocar un mes no dice qué pasó')
  await t.clic('[data-metas]')
  await t.espera(400)
  await t.pon('cobrado', '20000')
  await t.clic('[data-accion="ok"]')
  await t.espera(700)
  cierto(await t.p.locator('.num-meta', { hasText: 'Cobrado' }).count(), 'la meta nueva no salió')
  await t.p.locator('.num-t').last().scrollIntoViewIfNeeded()
  await t.foto('hasta abajo')
})

caso('demos', (x) => `/crm/prospecto/${x.tacos}`, async (t) => {
  await t.clic('[data-mas-exp]')
  await t.espera(400)
  await t.clic('[data-op="demos"]')
  await t.p.waitForSelector('.dem-v.es-viva .dk')
  await t.espera(900)
  cierto(/lo que te dijo/i.test(await t.texto('.dem-grupo h2')), 'no salen primero las de lo que dijo')
  cierto(/Tacos El Güero/.test(await t.texto('.dem-v.es-viva .dk')), 'la demo no trae el nombre del negocio')
  await t.foto('sus demos')
  await t.clic('[data-demo]')
  await t.espera(1100)
  await t.foto('una abierta')
  await t.clic('[data-manda]')
  await t.espera(500)
  await t.foto('mandársela')
  const msj = await t.p.inputValue('.dlg [name="mensaje"]')
  cierto(/#\/demo\/[a-z]+\/[a-z]+\?n=taqueria&b=Tacos%20El%20G/.test(msj), 'el mensaje no lleva el enlace de su demo')
  cierto(!/[{}]/.test(msj), 'al mensaje le quedó un dato sin poner')
  await t.clic('[data-canal="whatsapp"]')
  await t.espera(400)
  cierto((await t.abrio()).some((u) => u.includes('wa.me/')), 'no abrió WhatsApp')
  cierto((await t.lista('avisos')).some((a) => a.tipo === 'demo'), 'no quedó anotado que se le mandó')
})

caso('catalogo', '/demos', async (t) => {
  await t.p.selectOption('[data-giro]', 'bar')
  await t.p.fill('[data-nombre]', 'El Faro')
  await t.p.locator('[data-nombre]').blur()
  await t.espera(500)
  await t.p.waitForFunction(() => /El Faro/.test(document.querySelector('.dem-v.es-viva .dk')?.innerText || ''))
  await t.foto('de un bar')
  await t.p.fill('[data-busca]', 'caducidades')
  await t.espera(300)
  cierto((await t.p.locator('.dem:visible').count()) === 1, 'buscar no deja solo la que se busca')
  await t.p.fill('[data-busca]', 'zzz')
  await t.espera(300)
  cierto(await t.p.locator('.dem-nada').isVisible(), 'sin resultados no dice nada')
  await t.foto('sin resultados')
})

// ── Antes, durante y después de una visita ──

const elegido = (t) => t.p.locator('[data-nicho][aria-pressed="true"]').getAttribute('data-nicho', { timeout: 800 }).catch(() => '')

caso('presala', '/presala', async (t) => {
  cierto(await t.p.isDisabled('[data-empezar]'), 'deja empezar sin negocio')
  await t.p.fill('#ps-negocio', 'Barbería Don Beto')
  await t.espera(500)
  cierto((await elegido(t)) === 'barberia', 'el nombre no propuso el giro')
  await t.foto('el nombre propone el giro')
  await t.clic('[data-nicho="bar"]')
  await t.p.fill('#ps-negocio', 'Barbería El Tornillo')
  await t.espera(500)
  cierto((await elegido(t)) === 'bar', 'pisó el giro elegido a mano')
  await t.clic('[data-todos]')
  await t.p.fill('.ps-buscar', 'ferre')
  await t.espera(300)
  await t.foto('buscar un giro')
  await t.p.press('.ps-buscar', 'Enter')
  await t.espera(300)
  cierto((await elegido(t)) === 'ferreteria', 'Enter no eligió lo que se buscó')
  await t.clic('[data-todos]')
  cierto((await elegido(t)) === 'ferreteria', 'al cerrar la lista se perdió el giro')
  await t.clic('[data-va] >> nth=1')
  await t.foto('listo para empezar')
  await t.clic('[data-empezar]')
  await t.espera(2600)
  cierto(/#\/visita\/[^/]+$/.test(t.p.url()), 'no abrió la visita')
  await t.foto('la visita')
  const n = await t.negocio('Barbería El Tornillo')
  cierto(n?.nicho === 'ferreteria', 'no guardó el giro')
  const v = await t.uno('visitas', (x, k) => x.prospecto_id === k, n.id)
  cierto(v?.tipo === 1 && v.presentadores.length === 1, 'no guardó quién va')
  await t.p.goto(t.p.url().replace(/#.*/, '#/presala'))
  await t.espera(700)
  cierto((await t.p.locator('[data-va][aria-pressed="true"]').count()) === 1, 'no recordó quién fue la última vez')
})

caso('presala-anotado', '/presala', async (t) => {
  const b = t.p.locator('[data-p]').first()
  const id = await b.getAttribute('data-p')
  const antes = (await t.lista('prospectos')).length
  await b.click()
  await t.espera(500)
  await t.foto('uno que ya estaba anotado')
  cierto(await t.p.isEnabled('[data-empezar]'), 'con un negocio anotado todavía falta algo')
  await t.clic('[data-empezar]')
  await t.espera(2600)
  cierto((await t.lista('prospectos')).length === antes, 'duplicó el negocio')
  cierto(await t.uno('visitas', (x, k) => x.prospecto_id === k && x.estado === 'en_curso', id), 'no abrió su visita')
})

caso('cierre', (x) => `/visita/${x.otraVisita}/cierre`, async (t) => {
  const ruta = t.p.url()
  const visita = await t.uno('visitas', (x, k) => x.id === k, t.ids.otraVisita)
  const suyo = async () => t.uno('prospectos', (x, k) => x.id === k, visita.prospecto_id)
  const otraVez = async () => {
    await t.p.goto(ruta)
    await t.p.waitForSelector('.ps-hoja')
    await t.espera(700)
  }
  const en = (n) => t.p.evaluate((k) => ((d) => (d.setDate(d.getDate() + k), `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`))(new Date()), n)

  await t.clic('[data-resultado="avisa"]')
  cierto((await t.p.inputValue('[name="cuando"]')) === (await en(3)), 'no propuso tres días')
  await t.p.fill('[name="cuando"]', await en(5))
  await t.clic('[data-animo="abierto"]')
  await t.p.fill('#ps-notas', 'Le gustó lo de los agotados')
  await t.foto('quedó de avisar')
  await t.clic('[data-guardar]')
  await t.espera(700)
  let p = await suyo()
  cierto(p.proxima_fecha === (await en(5)) && /avisar/.test(p.proxima_accion), 'no guardó cuándo recordarlo')
  cierto((await t.uno('visitas', (x, k) => x.id === k, visita.id)).animo === 'abierto', 'no guardó cómo estaba')
  cierto((await t.lista('bitacora')).some((a) => a.prospecto_id === p.id && a.texto === 'Le gustó lo de los agotados'), 'la nota no llegó al expediente')

  await otraVez()
  cierto((await t.p.inputValue('#ps-notas')) === 'Le gustó lo de los agotados', 'al volver a abrir no salen sus notas')
  await t.clic('[data-resultado="agendo"]')
  await t.clic('[data-guardar]')
  await t.espera(700)
  p = await suyo()
  cierto(/Apartar el día/.test(p.proxima_accion) && p.proxima_fecha === (await en(1)), 'agendó sin fecha y nadie se lo va a recordar')

  await otraVez()
  await t.clic('[data-citar]')
  await t.espera(400)
  await t.pon('dia', await en(4))
  await t.pon('hora', '12:00')
  await t.foto('apartar el día')
  await t.clic('[data-accion="ok"]')
  await t.espera(500)
  cierto(/La cita quedó para/.test(await t.texto('.ps-sigue')), 'no dice para cuándo quedó')
  await t.foto('con su cita')
  await t.clic('[data-guardar]')
  await t.espera(700)
  p = await suyo()
  cierto(!p.proxima_fecha && !p.proxima_accion, 'con la cita hecha quedó un pendiente viejo')
  cierto(await t.uno('citas', (x, k) => x.prospecto_id === k && x.tipo === 'visita2' && x.inicio, p.id), 'no guardó la segunda visita')

  await otraVez()
  await t.clic('[data-resultado="no_interesa"]')
  await t.clic('[data-motivo] >> nth=1')
  await t.foto('no le interesó')
  await t.clic('[data-guardar]')
  await t.espera(700)
  p = await suyo()
  cierto(p.etapa === 'perdido' && p.motivo, 'no quedó como perdido con su motivo')

  await otraVez()
  await t.clic('[data-resultado="mal_momento"]')
  await t.clic('[data-nueva]')
  await t.espera(700)
  p = await suyo()
  cierto(p.etapa === 'visitado' && !p.motivo && p.proxima_fecha === (await en(7)), 'corregir la respuesta no corrigió la etapa')
  cierto(/#\/presala/.test(t.p.url()), '«Guardar e ir a otra» no abrió otra visita')
})

caso('entrar', '/entrar', async (t) => {
  // el servidor de verdad no se toca: aquí contesta una copia
  let responde = { status: 400, json: { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' } }
  await t.p.route('**/auth/v1/**', (r) => r.fulfill({ ...responde, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }))
  const correo = '[name="correo"]'
  await t.clic('.en-ok')
  cierto(/Falta tu correo/.test(await t.texto('.a-error')), 'no dice que falta el correo')
  await t.p.fill(correo, 'prueba@ejemplo.mx')
  await t.clic('.en-ok')
  cierto(/Falta tu contraseña/.test(await t.texto('.a-error')), 'no dice que falta la contraseña')
  await t.p.fill('[name="clave"]', 'no-es-esta')
  await t.clic('[data-ver]')
  cierto((await t.p.getAttribute('#en-clave', 'type')) === 'text', 'el ojo no enseña la contraseña')
  await t.clic('[data-modo="crear"]')
  cierto((await t.p.inputValue(correo)) === 'prueba@ejemplo.mx', 'al cambiar de pestaña se borró el correo')
  await t.clic('[data-modo="entrar"]')
  await t.clic('.en-ok')
  await t.p.waitForSelector('.a-error:not([hidden])')
  await t.foto('contraseña equivocada')
  cierto((await t.p.inputValue(correo)) === 'prueba@ejemplo.mx' && (await t.p.inputValue('#en-clave')) === 'no-es-esta', 'el error borró lo escrito')
  cierto(await t.p.isEnabled('.en-ok'), 'después del error no deja intentar otra vez')
})

caso('invitacion', '/entrar?codigo=soma-prueba-0000', async (t) => {
  cierto((await t.p.inputValue('[name="codigo"]')) === 'soma-prueba-0000', 'la invitación no trae el código puesto')
  cierto((await t.p.getAttribute('[data-modo="crear"]', 'aria-pressed')) === 'true', 'la invitación no abre «Crear cuenta»')
  cierto(!/codigo/.test(t.p.url()), 'el código se quedó en la dirección')
  await t.foto('la invitación')
  await t.clic('[data-local]')
  await t.espera(700)
  cierto(/#\/crm/.test(t.p.url()), 'sin cuenta no entra al CRM')
})

// ───────────────────────── Correrlos ─────────────────────────

;(async () => {
  const b = await navegador()
  // un solo mes sembrado: cada caso arranca con una copia
  const sem = await pagina(b, { reloj: false })
  await sem.goto(`http://localhost:${puerto}/#/crm`)
  await sem.waitForSelector('.crm')
  const ids = await siembraMes(sem)
  await sem.waitForTimeout(500)
  const copia = await sem.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith('soma.')))
  await sem.context().close()

  const ajenos = pedidos.filter((x) => !casos[x])
  if (ajenos.length) {
    console.error(`No conozco ${ajenos.join(', ')}. Casos: ${Object.keys(casos).join(' · ')}`)
    process.exit(2)
  }
  const lista = Object.keys(casos).filter((k) => !pedidos.length || pedidos.includes(k))
  const tareas = lista.flatMap((id) => Object.keys(TAMS).filter((t) => !soloTam || t === soloTam).map((tam) => ({ id, tam })))
  const hechos = {}
  await enTandas(tareas, juntos, async ({ id, tam }) => {
    const { ruta, fn } = casos[id]
    const p = await pagina(b, { ...TAMS[tam], geolocation: { latitude: 19.7055, longitude: -103.463, accuracy: 12 }, permissions: ['geolocation', 'clipboard-read', 'clipboard-write'], acceptDownloads: true })
    p.setDefaultTimeout(5000)
    await p.addInitScript((c) => {
      if (!sessionStorage.getItem('sembrado')) {
        for (const [k, v] of c) localStorage.setItem(k, v)
        sessionStorage.setItem('sembrado', '1')
      }
      window.__abrio = []
      window.open = (u) => (window.__abrio.push(String(u)), null)
    }, copia)
    const fotos = []
    const tabla = (n) => p.evaluate((k) => JSON.parse(localStorage.getItem('soma.db.' + k) || '[]').filter((x) => !x.eliminado), n)
    const t = {
      p,
      ids,
      tam,
      espera: (ms) => avanza(p, ms),
      clic: async (sel) => {
        await p.locator(sel).first().click()
        await avanza(p, 260)
      },
      pon: (n, v, sel) => p.fill(sel || `.dlg [name="${n}"]`, v),
      texto: (sel) => p.locator(sel).first().innerText(),
      foto: async (rotulo) => {
        if (!carpeta) return
        const f = `${carpeta}/${id}-${tam}-${fotos.length}.png`
        await p.screenshot({ path: f })
        fotos.push({ f, rotulo })
      },
      lista: tabla,
      uno: async (n, cual, k) => (await tabla(n)).find((x) => cual(x, k)),
      negocio: async (n) => (await tabla('prospectos')).find((x) => x.negocio === n),
      ajuste: async (n) => (await tabla('ajustes')).find((x) => x.id === n)?.valor,
      abrio: () => p.evaluate(() => window.__abrio),
    }
    const t0 = Date.now()
    let mal = null
    try {
      await p.goto(`http://localhost:${puerto}/#${typeof ruta === 'function' ? ruta(ids) : ruta}`)
      await p.waitForSelector('.crm .a-pagina > *, .ps-hoja')
      await avanza(p, 1800)
      await fn(t)
    } catch (e) {
      mal = e.message.split('\n')[0]
      await t.foto('AQUÍ FALLÓ').catch(() => {})
    }
    if (p.errores.length) mal = [mal, ...p.errores].filter(Boolean).join(' · ')
    ;(hechos[id] ||= {})[tam] = { mal, fotos, seg: (Date.now() - t0) / 1000 }
    await p.context().close()
  })
  let fallas = 0
  for (const id of lista) {
    for (const [tam, r] of Object.entries(hechos[id])) {
      if (r.mal) fallas++
      console.log(`${r.mal ? '✗' : '✓'} ${id} · ${tam} · ${r.seg.toFixed(1)} s${r.mal ? `\n    ${r.mal}` : ''}`)
    }
    if (carpeta) {
      const filas = Object.entries(hechos[id]).map(([tam, r]) => ({ rotulo: `${id} · ${tam}`, fotos: r.fotos })).filter((f) => f.fotos.length)
      if (filas.length) await hojaPorFilas(b, filas, `${carpeta}/${id}.png`, { alto: 520 })
    }
  }
  console.log(`${lista.length} casos, ${fallas} con fallas`)
  await b.close()
  process.exit(fallas ? 1 : 0)
})()

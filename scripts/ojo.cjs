// El ojo: ver cualquier pantalla de Soma en segundos, en varios tamaños, sin recorrer la app.
//
//   node scripts/ojo.cjs <qué> [<qué> …] [opciones]
//
// <qué> es una ruta («/crm», «/demo/comandero/mesas?n=bar») o un estado con nombre. Se pueden
// pedir varios de un jalón y salen en una sola hoja, un renglón por pantalla:
//   presala · general · demos · crm · crm:prospectos · crm:expediente · crm:operacion ·
//   crm:agenda · crm:cobranza · crm:sistemas · crm:ajustes · v1:espera · v1:cartel ·
//   v1:negocio · v1:trato · v1:cartas · v1:otra · v1:pesa · v1:frecuencia · v1:diagnostico ·
//   v1:propuesta · v1:entendimos · v1:fecha · v1:gracias · v1:gracias-cita · v2:portada · demo:<módulo>/<vista>
//
// Opciones (las acciones se hacen en el orden en que se escriben, en cada pantalla pedida):
//   --tam lap,tab,cel      tamaños (lap, tab, cel, 1280, 1440, 1920, tab-h, tab-v, cel-chico). Si no, lap y cel.
//   --giro bar             el giro del negocio sembrado (restaurante si no se dice)
//   --negocio "La Casona"
//   --clic <selector>      hace clic y deja pasar 1.2 s
//   --tecla ArrowRight     aprieta una tecla y deja pasar 1.2 s
//   --espera 800           deja pasar ese tiempo
//   --t 0.1,0.4,1.2        en vez de una foto, una por instante (segundos desde la última acción), cuadro por cuadro
//   --alto 400             alto de cada foto en la hoja
//   --hora 21              a qué hora del día se abre: de noche las fachadas van en negro
//   --largo 2400           alto de la pantalla: para ver entera una página que se desplaza (el CRM)
//   --van dali,alex        quiénes presentan esa visita (dali si no se dice)
//   --propuesta '{"precio_contado":0}'  cambia datos de la propuesta sembrada (las láminas v2:…)
//   --recorte .5,0,.5,1    solo ese pedazo de la pantalla (x, y, ancho y alto, de 0 a 1), para ver de cerca
//   --grande               además de la hoja, deja cada foto a tamaño real
//   --salida ruta.png      dónde dejar la hoja (si no, en una carpeta temporal)
//   --puerto 5180          el servidor de desarrollo (si no está arriba, lo levanta)
//
// Imprime una línea con lo que encontró: errores de la página, lo que se sale de la lámina en
// cada tamaño, cuánto tardó y dónde quedó la imagen.
const fs = require('fs')
const os = require('os')
const path = require('path')
const van = process.argv.indexOf('--van')
if (van > 0) process.env.SOMA_VAN = process.argv[van + 1]
const prop = process.argv.indexOf('--propuesta')
if (prop > 0) process.env.SOMA_PROPUESTA = process.argv[prop + 1]
const { TAM, ESTADOS, navegador, pagina, avanza, ponEstado, estadoDe, medir, hojaPorFilas, enTandas, servidor } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const ques = []
while (args.length && !args[0].startsWith('--')) ques.push(args.shift())
if (!ques.length) {
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'))
  process.exit(0)
}
const o = { tam: 'lap,cel', giro: 'restaurante', negocio: 'La Casona', puerto: '5180', pasos: [], t: null, grande: false, salida: '', alto: '' }
for (let i = 0; i < args.length; i++) {
  const k = args[i].replace(/^--/, '')
  if (k === 'grande') o.grande = true
  else if (['clic', 'tecla', 'espera'].includes(k)) o.pasos.push([k, args[++i]])
  else if (k === 't') o.t = args[++i].split(',').map(Number)
  else o[k] = args[++i]
}
for (const q of ques)
  if (!estadoDe(q, o)) {
    console.error(`No conozco «${q}». Estados: ${Object.keys(ESTADOS).join(' · ')} · demo:<módulo>/<vista> · o una ruta que empiece con /`)
    process.exit(2)
  }

;(async () => {
  const t0 = Date.now()
  const puerto = await servidor(+o.puerto)
  const dir = o.salida ? path.dirname(path.resolve(o.salida)) : fs.mkdtempSync(path.join(os.tmpdir(), 'ojo-'))
  fs.mkdirSync(dir, { recursive: true })
  const b = await navegador()
  const tams = o.tam.split(',').filter((t) => TAM[t])
  const informe = { errores: [], fuera: {} }
  const tomas = ques.flatMap((que, i) => tams.map((tam, j) => ({ que, tam, i, j, fotos: [] })))

  await enTandas(tomas, 4, async (toma) => {
    const { que, tam } = toma
    const [ancho, alto] = [TAM[tam][0], +o.largo || TAM[tam][1]]
    const p = await pagina(b, { ancho, alto, hora: +o.hora || 0 })
    const foto = async (rotulo) => {
      const f = path.join(dir, `ojo-${toma.i}-${tam}-${toma.fotos.length}-${Math.random().toString(36).slice(2, 6)}.png`)
      const [x, y, w, h] = (o.recorte || '0,0,1,1').split(',').map(Number)
      const dispara = () => p.screenshot({ path: f, timeout: 20000, ...(o.recorte ? { clip: { x: x * ancho, y: y * alto, width: w * ancho, height: h * alto } } : {}) })
      // a veces Chrome se queda esperando un cuadro que el reloj de mentira no le da: se le da y se repite
      await dispara().catch(async () => {
        await avanza(p, 120)
        await dispara()
      })
      toma.fotos.push({ f, rotulo })
    }
    const fallas = await ponEstado(p, puerto, que, { giro: o.giro, negocio: o.negocio, pasos: o.pasos, sinUltima: !!o.t })
    if (o.t) {
      let va = 0
      for (const t of o.t) {
        await avanza(p, Math.max(0, Math.round((t - va) * 1000)), { fino: true })
        va = t
        await foto(`${t.toFixed(2)} s`)
      }
    } else await foto(tam)
    const m = await p.evaluate(medir).catch(() => ({ fallas: [] }))
    if (m.fallas?.length) (informe.fuera[que] ||= {})[tam] = m.fallas
    informe.errores.push(...fallas.map((e) => `${que} · ${tam}: ${e}`), ...p.errores.map((e) => `${que} · ${tam}: ${e}`))
    await p.close()
  })

  const salida = path.resolve(o.salida || path.join(dir, 'ojo.png'))
  // un renglón por pantalla (o por pantalla y tamaño, si son cuadros de una animación)
  const filas = o.t
    ? tomas.map((x) => ({ rotulo: `${x.que} · ${x.tam}`, fotos: x.fotos }))
    : ques.map((que, i) => ({ rotulo: ques.length > 1 ? que : '', fotos: tomas.filter((x) => x.i === i).flatMap((x) => x.fotos) }))
  const alto = +o.alto || (o.t ? 210 : ques.length > 3 ? 300 : 420)
  await hojaPorFilas(b, filas, salida, { alto })
  const todas = tomas.flatMap((x) => x.fotos.map((y) => y.f))
  if (!o.grande) for (const f of todas) fs.rmSync(f, { force: true })
  await b.close()
  console.log(JSON.stringify({ que: ques, tam: tams, errores: informe.errores, fuera: informe.fuera, ms: Date.now() - t0, hoja: salida, ...(o.grande ? { fotos: todas } : {}) }))
  process.exit(informe.errores.length ? 1 : 0)
})()

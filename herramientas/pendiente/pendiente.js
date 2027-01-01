// El Pendiente: el periódico de lo que no deja dormir. Todo lo que dice está escrito para leerse.
const NOTAS = [
  ['Faltan 300 pesos y nadie dijo nada', 'El dinero se contó tres veces y las tres faltó lo mismo. En la caja nada más estuvo la sobrina, pero el dueño pide que eso no salga de aquí. A las 11:52 puso 300 pesos de los suyos y la caja, ahora sí, cuadró. En su casa dijo que le fue bien.'],
  ['Preguntaron si había y nadie contestó', 'El mensaje llegó a las 6:40 de la tarde. Decía: «¿tiene?». A las 7:15 ya habían comprado en otro lado. El dueño lo leyó a las 11, acostado, y escribió «sí, claro» de todos modos.'],
  ['La cita de las cinco no llegó', 'El que sí venía, el de las cinco y media, se fue porque le dijeron que estaba lleno. La silla pasó la tarde sola. Se le barrió alrededor, aunque no había qué barrer.'],
  ['Lleva seis años sin faltar', 'No es que no se enferme. Se enferma, pero ahí mismo. Sus vecinos lo describen como alguien a quien siempre encuentran. Él también lo describe así, pero con otra cara.'],
  ['Cumple un año la idea que todos dijeron que estaba buenísima', 'La festejada sigue en las notas del celular, entre la lista del súper y una contraseña. Su autor asegura que ya va a empezar. Lo mismo aseguró en la fiesta anterior.'],
  ['Se acabaron las cartulinas el día de la exposición', 'Media escuela pedía blanca y quedaba una morada. El dueño afirma que él sí se acordó de pedir, nada más que se acordó el domingo.'],
  ['La calculadora perdió el cinco', 'La tecla dejó de funcionar en agosto. Desde entonces todo cuesta cuatro o seis, según a quién le toque.'],
  ['Beto prometió pagar el viernes', 'No dijo de qué mes. La cuenta está en la libreta, en la hoja que se mojó.'],
  ['La cena se sirvió a las nueve', 'Y se enfrió a las nueve y cuarto. El interesado seguía contestando mensajes. Dijo «ya voy» en cuatro ocasiones.'],
  ['Tocaron la cortina a las once de la noche', 'Un niño se acordó de la tarea. Se le vendió la cartulina, se le prestaron los plumones y se le dijo que con cuidado.'],
  ['La fila llegó a la banqueta', 'De ahí dio vuelta. Los que dieron vuelta con ella ya no regresaron. Adentro no se dieron cuenta, porque estaban cobrando.'],
  ['Subió un precio en la mañana', 'En la tarde se siguió cobrando el de antes. La diferencia la puso la casa, como siempre.'],
  ['Sobran dos cajas de moños', 'Son de la Navidad de 2023. Según el conteo anterior, también sobraban.'],
  ['El encargo quedó en un papelito', 'El papelito quedó en un pantalón. El pantalón quedó en la lavadora. El cliente quedó de pasar hoy.'],
  ['Se fundió el foco y dieron por cerrado el local', 'Estuvo abierto todo el día. Unos testigos entraron, otros pasaron, vieron oscuro y se siguieron. Los dos dicen la verdad.'],
  ['Le preguntaron cuánto gana y dijo un número', 'Fue el primero que le vino. En el banco lo apuntaron como si fuera cierto. Lleva dieciséis años y nunca se ha pagado.'],
  ['El del refresco llegó a las nueve', 'El dinero, no. Se le pagó con lo que había en el cajón, que era lo del gas.'],
  ['Siete llamadas en una hora', 'Salió una hora y le hablaron siete veces. Preguntaban por la llave chiquita. Estaba en donde siempre.'],
]
const AVISOS = [
  ['SE BUSCA', 'cliente que entró, preguntó y se fue.'],
  ['SE PERDIÓ', 'libreta con todos los fiados.'],
  ['SE BUSCA', 'dueño que pueda salir temprano.'],
  ['SE OFRECE', 'idea muy buena, no sé por dónde empezar.'],
  ['URGE', 'cambio de a veinte. Trato dir.'],
  ['RENTO', 'silla de barbero. Casi no se ha usado.'],
  ['TRASPASO', 'por no poder atender. Inf. aquí mismo, si me encuentra.'],
  ['CAMBIO', 'un domingo libre por lo que sea.'],
  ['SOLICITO', 'quien conteste el cel mientras cobro.'],
  ['VENDO', '14 cajas de algo que compré por la promoción.'],
  ['SE BUSCA', 'la llave chiquita.'],
  ['COMPRO', 'tiempo. Bna. presentación.'],
  ['AGRADEZCO', 'a quien devuelva los envases.'],
  ['SE BUSCA', 'al que apartó y dijo que ahorita volvía.'],
  ['FIADOS', 'hoy no. Mañana sí.'],
  ['EXTRAVIADO', 'encargo del viernes. Estaba en un papelito.'],
  ['OFREZCO', 'recompensa por la tecla del cinco.'],
  ['SE BUSCA', 'el que tenía la cita de las cinco.'],
  ['DIGO QUE BIEN', 'a quien pregunte. Todos los días.'],
  ['URGE', 'dormir. Cualquier zona.'],
]
const FOTOS = ['caja', 'huevos', 'reloj', 'poste', 'campana']
const PIES = { caja: 'La calculadora, minutos antes de que le preguntaran otra vez.', huevos: 'Quedaban treinta. Nadie apuntó cuántos eran.', reloj: 'La hora en que se contestó el último mensaje.', poste: 'El poste dio vueltas toda la tarde. La silla, no.', campana: 'La campana sonó. El dueño estaba atrás.' }

// azar que siempre da lo mismo
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
const baraja = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]] } return l }

const nota = (n, c = '') => `<article class="nota ${c}"><h3>${n[0]}</h3><p>${n[1]}</p></article>`
const aviso = (a) => `<div class="aviso"><b>${a[0]}</b> ${a[1]}</div>`
const foto = (f) => `<figure><img src="sale/foto-${f}.png"><figcaption>${PIES[f]}</figcaption></figure>`
const LLAMAS = ['Pasa a la 6', 'Viene de la portada', 'Sigue en la 4']

function columnas(n, r, alto, conFotos = 1) {
  // cada columna se llena con notas, avisos y una que otra foto, hasta que no cabe más
  const notas = baraja(NOTAS, r), fotos = baraja(FOTOS, r), avisos = baraja(AVISOS, r)
  let k = 0, a = 0, f = 0
  return Array.from({ length: n }, (_, i) => {
    let s = ''
    for (let j = 0; j < 9; j++) {
      const q = r()
      if (q < 0.15 * conFotos && f < fotos.length) s += foto(fotos[f++])
      else if (q < 0.42) s += `<div class="avisos">${[0, 1, 2].map(() => aviso(avisos[a++ % avisos.length])).join('')}</div>`
      else s += nota(notas[k++ % notas.length], r() < 0.28 ? 'grande' : '') + (r() < 0.2 ? `<div class="llama">${LLAMAS[Math.floor(r() * 3)]}</div>` : '')
    }
    return `<div class="col">${s}</div>`
  }).join('')
}
const registro = '<div class="registro"><i style="background:#1f6bff"></i><i style="background:#d4357c"></i><i style="background:#eec22c"></i><i style="background:#1a1716"></i></div>'
const FECHA = 'Jueves 31 de diciembre de 2026'

function hoja(tipo, semilla, extra = {}) {
  const r = azar(semilla * 7919 + 13)
  if (tipo === 'portada') return `<section class="hoja portada">
    <div class="orejas"><div>EL TIEMPO<br><b>Se fue volando</b></div><h1>El Pendiente</h1><div>PRECIO<br><b>Lo que faltó en la caja</b></div></div>
    <div class="folio"><span>${FECHA}</span><span>Diario de lo que no te deja dormir</span><span>Edición de las 11:48 p. m.</span></div>
    <h2 class="ocho ${extra.letra || ''}">${extra.titular}</h2><p class="sumario">${extra.sumario}</p>
    <div class="cuerpo">${columnas(5, r, 900)}</div>${registro}</section>`
  if (tipo === 'clasif') return `<section class="hoja clasif"><div class="folio"><span>${6 + (semilla % 5)}</span><span>Avisos de ocasión</span><span>El Pendiente</span></div>
    <div class="cuerpo">${Array.from({ length: 7 }, () => `<div class="col">${baraja([...AVISOS, ...AVISOS, ...AVISOS], r).slice(0, 46).map(aviso).join('')}</div>`).join('')}</div>${registro}</section>`
  const n = NOTAS[semilla % NOTAS.length]
  return `<section class="hoja interior"><div class="folio"><span>El Pendiente</span><span>${FECHA}</span><span>${2 + (semilla % 9)}</span></div>
    <h2 class="cabeza ${['a', 'b', 'c', 'd'][semilla % 4]}">${extra.titular || n[0]}</h2><p class="sumario">${extra.sumario || n[1]}</p>
    <div class="cuerpo">${columnas(6, r, 1400, 1.6)}</div>${registro}</section>`
}

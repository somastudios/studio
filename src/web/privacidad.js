// El aviso de privacidad de la web. Dice lo mismo que el que se le da a los clientes (src/content/acuerdo.js),
// con lo que de verdad pasa en esta página. Es una base para que la revise un abogado. El domicilio no
// vive en el repositorio: llega de los ajustes de Studio, con lo demás del panel (supabase web_lee).
const bonito = (t) => String(t).replace(/\D/g, '').replace(/^521?(?=\d{10}$)/, '').replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3')

export const aviso = ({ domicilio, correo, whatsapp }) => {
  const seguro = (s) => String(s || '').replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
  return [
    ['Quién guarda los datos', `Soma${domicilio ? `, con domicilio en ${seguro(domicilio)}` : ''}. Para cualquier cosa de este aviso se puede escribir al WhatsApp ${bonito(whatsapp)}${correo ? ` o a ${seguro(correo)}` : ''}.`],
    ['Qué datos se guardan', 'El nombre del negocio, el nombre de quien escribe, su WhatsApp y lo que conteste en el diagnóstico. Se guardan hasta que alguien los manda, antes no salen de su aparato. No se piden datos sensibles, como los de salud o religión.'],
    ['Lo que se queda en el aparato', 'Las respuestas del diagnóstico, para poder seguirlo después. Se borran al borrar los datos del navegador. La página cuenta cuántas visitas tiene sin guardar de quién son, y no lleva publicidad.'],
    ['Para qué se usan', 'Para contestar por WhatsApp y armar la demo. Nada más para eso.'],
    ['Quién más los ve', 'Nadie que los use por su cuenta. Los guarda la empresa que da la base de datos, y solo puede usarlos para eso. Lo que se platique por WhatsApp pasa por WhatsApp.'],
    ['Cómo se borran', 'Basta con pedirlo en ese mismo WhatsApp. También se puede pedir verlos, corregirlos u oponerse a que se usen. Se contesta en 20 días a más tardar, y si procede queda hecho en los 15 siguientes. Si la respuesta no convence, se puede acudir a la Secretaría Anticorrupción y Buen Gobierno.'],
    ['Si este aviso cambia', 'La versión nueva se publica aquí mismo. Esta es del 29 de diciembre de 2026.'],
  ]
    .map(([t, p]) => `<h3>${t}</h3><p>${p}</p>`)
    .join('')
}

// El buzón de la web, contra un Postgres de verdad (scripts/lib/nube.mjs). No toca la base real.
//   node scripts/web.mjs
// Quien no tiene cuenta puede meter su expediente y ver el suyo con su enlace, y nada más: ni la lista,
// ni el de otros, ni lo que escribe el equipo.
import { randomUUID } from 'node:crypto'
import { crearNube, jwt } from './lib/nube.mjs'

let bien = 0
const fallas = []
const cierto = (x, t) => {
  if (x) bien++
  else fallas.push(t)
  console.log(`  ${x ? '✓' : '✗'} ${t}`)
}
const nube = await crearNube()
const { sql } = nube
const [alguien] = await sql(`insert into auth.users (email, clave) values ('alex@soma.mx', 'secreta123') returning id`)
await sql(`insert into public.equipo (id, nombre, rol) values ($1, 'Alex', 'admin')`, [alguien.id])
const [ajeno] = await sql(`insert into auth.users (email, clave) values ('otro@correo.mx', 'secreta123') returning id`)
const EQUIPO = { authorization: `Bearer ${jwt({ sub: alguien.id, role: 'authenticated' })}` }
const AJENO = { authorization: `Bearer ${jwt({ sub: ajeno.id, role: 'authenticated' })}` }
const B = 'http://nube'
const llama = async (fn, cuerpo, cabeceras = {}) => {
  const r = await nube.atiende({ metodo: 'POST', url: `${B}/rest/v1/rpc/${fn}`, cabeceras, cuerpo: JSON.stringify(cuerpo) })
  return { status: r.status, d: r.body ? JSON.parse(r.body) : null }
}
const lee = async (tabla, cabeceras = {}, q = '') => {
  const r = await nube.atiende({ metodo: 'GET', url: `${B}/rest/v1/${tabla}?select=*${q}`, cabeceras })
  return { status: r.status, d: JSON.parse(r.body) }
}
const datos = (mas = {}) => ({
  negocio: 'Tacos El Güero', giro: 'taqueria', contacto: 'Beto', telefono: '341 123 4567', completo: false, avance: 40,
  respuestas: { fila: 'si' }, matices: { fila: { antes: true } }, propias: ['Se va la luz'], marcados: ['Se me va la gente por la fila'], pesa: 'fila', frecuencia: 'diario', extras: { gente: '2-5' }, de: '', ...mas,
})

console.log('El buzón deja meter')
const id = randomUUID()
cierto((await llama('web_guarda', { p_id: id, p_datos: datos() })).d === true, 'sin cuenta se puede mandar un expediente')
cierto((await llama('web_guarda', { p_id: id, p_datos: datos({ completo: true, avance: 100, pesa: 'fila' }) })).d === true, 'y corregirlo con el mismo id')
let [f] = await sql('select * from public.web_expedientes where id = $1', [id])
cierto(f.completo && f.avance === 100 && f.telefono === '3411234567' && f.va === 'nuevo', 'queda completo, con el teléfono en puros números y como nuevo')
await llama('web_guarda', { p_id: id, p_datos: datos({ completo: false, avance: 10 }) })
;[f] = await sql('select * from public.web_expedientes where id = $1', [id])
cierto(f.completo && f.avance === 100, 'una versión vieja que llega tarde no lo regresa a incompleto')
cierto((await sql('select count(*)::int n from public.web_expedientes'))[0].n === 1, 'corregir no crea otro')

console.log('y no deja ver')
cierto((await lee('web_expedientes')).status === 403, 'sin cuenta no se puede leer la tabla')
cierto((await lee('web_telefonos')).status === 403 && (await lee('web_conteo')).status === 403, 'ni los teléfonos ni la cuenta')
cierto((await lee('web_expedientes', AJENO)).d.length === 0, 'una cuenta que no es del equipo no ve ninguno')
cierto((await lee('web_expedientes', EQUIPO)).d.length === 1, 'el equipo sí los ve')
const mete = await nube.atiende({ metodo: 'POST', url: `${B}/rest/v1/web_expedientes`, cabeceras: {}, cuerpo: JSON.stringify({ id: randomUUID(), negocio: 'x' }) })
cierto(mete.status === 403, 'sin cuenta no se escribe directo en la tabla')
cierto((await llama('web_ver', { p_id: randomUUID() })).d === null, 'con un id cualquiera no sale nada')
cierto((await llama('web_llaves', {})).status === 403 && (await llama('web_timbre_valido', { p_timbre: 'x' })).status === 403, 'las llaves de los avisos no se le dan a nadie')
cierto((await llama('web_llaves', {}, EQUIPO)).status === 403, 'ni siquiera al equipo desde el navegador')

console.log('Lo del equipo')
await sql(`update public.web_expedientes set va = 'demo', mensaje = 'El jueves queda.', nota = 'es primo de Toro', actualizado = now() + interval '1 second' where id = $1`, [id])
const v = (await llama('web_ver', { p_id: id })).d
cierto(v.va === 'demo' && v.mensaje === 'El jueves queda.' && v.marcados[0].includes('fila'), 'quien lo mandó ve cómo va y lo que se le dijo')
cierto(!('nota' in v) && !('telefono' in v) && !JSON.stringify(v).includes('primo'), 'pero no la nota del equipo ni su teléfono')
await llama('web_guarda', { p_id: id, p_datos: datos({ completo: true, contacto: 'Roberto' }) })
;[f] = await sql('select * from public.web_expedientes where id = $1', [id])
cierto(f.va === 'demo' && f.nota === 'es primo de Toro' && f.contacto === 'Roberto', 'si corrige algo, lo del equipo se queda como estaba')

console.log('Basura')
cierto((await llama('web_guarda', { p_id: randomUUID(), p_datos: datos({ telefono: '123' }) })).status === 400, 'sin un teléfono de verdad no entra')
cierto((await llama('web_guarda', { p_id: randomUUID(), p_datos: datos({ negocio: ' ' }) })).status === 400, 'sin nombre de negocio tampoco')
cierto((await llama('web_guarda', { p_id: randomUUID(), p_datos: datos({ propias: ['x'.repeat(30000)] }) })).status === 400, 'ni uno gigante')
cierto((await llama('web_guarda', { p_id: randomUUID(), p_datos: [1] })).status === 400, 'ni algo que no es un expediente')
let r
for (let i = 0; i < 5; i++) r = await llama('web_guarda', { p_id: randomUUID(), p_datos: datos({ telefono: '5550001111' }) })
cierto(r.status === 429, 'un mismo teléfono tiene tope por día')
for (let i = 0; i < 45; i++) r = await llama('web_guarda', { p_id: randomUUID(), p_datos: datos({ telefono: String(5551000000 + i) }) })
cierto(r.status === 429, 'y entre todos hay un tope por hora')
cierto((await llama('web_guarda', { p_id: id, p_datos: datos({ contacto: 'Beto' }) })).d === true, 'quien ya estaba adentro sigue pudiendo corregir')
await sql(`update public.web_expedientes set eliminado = now(), actualizado = now() + interval '2 seconds' where id = $1`, [id])
cierto((await llama('web_ver', { p_id: id })).d === null, 'uno borrado ya no se ve ni con su enlace')

console.log('La cuenta')
for (const q of ['visita', 'visita', 'whatsapp', 'algo raro']) await llama('web_cuenta', { p_que: q })
const c = Object.fromEntries((await sql('select que, n from public.web_conteo')).map((x) => [x.que, x.n]))
cierto(c.visita === 2 && c.whatsapp === 1 && Object.keys(c).length === 2, 'suma por día y solo lo que se conoce')

console.log('Lo que se cambia desde Studio')
cierto((await llama('web_lee', {})).d === null, 'sin nada guardado, la página usa lo suyo')
await sql(`insert into public.ajustes (id, valor) values ('web', $1)`, [JSON.stringify({ textos: { 'portada.t': 'Hola' }, secreto: 'no', trabajos: [{ id: 'a', t: 'Alvento', permiso: true, nota: 'dijo que sí el lunes' }, { id: 'b', t: 'Otro' }, { id: 'c', t: 'Escondido', permiso: true, oculto: true }] })])
const w = (await llama('web_lee', {})).d
cierto(w.textos['portada.t'] === 'Hola' && w.trabajos.length === 1 && w.trabajos[0].id === 'a', 'salen los textos y solo los trabajos con permiso')
cierto(!('secreto' in w) && !JSON.stringify(w).includes('lunes'), 'y nada de lo que es del equipo')

console.log(`\n${fallas.length ? '✗' : '✓'} ${bien} bien, ${fallas.length} mal`)
fallas.forEach((x) => console.log('  ✗ ' + x))
process.exit(fallas.length ? 1 : 0)

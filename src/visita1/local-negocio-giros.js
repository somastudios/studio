import { palomita } from './local-piezas.js'
import Trazo from '../core/trazo-vivo.js'
import { cuadra, haceFila, noCuadra, sinFila } from './local-comunes.js'
import { cuartos, fachadaDe } from './local-negocio-cosas.js'
import { viste } from './local-negocio-utiles.js'
import * as escenas from './local-negocio.js'
import * as mas from './local-negocio-mas.js'

// Los 18 giros que comparten escenas. Cada problema dice qué escena lo cuenta; el orden es el de
// `content/nichos/<giro>.js`: primero los que salen en las cartas. De ahí salen también qué se ve
// en cada cuarto mientras no se marca nada (la primera escena que toca en ese cuarto).
//
// Dos problemas de un giro pueden usar la misma escena, pero no en dos cartas seguidas.
//
// Para darle local a un giro nuevo: su gente, su producto y su mueble en `local-negocio-cosas.js`,
// su renglón aquí y su nombre en `local-giros.js` y en `src/para/locales.js`.

const { G } = Trazo

const GIROS = {
  abarrotes: ['tiendas', 'cadena-a-la-vuelta vacio, se-acaba-lo-que-sale seacabo, se-vence-en-el-refri sobra, fiado-en-libreta fiado, no-se-cuanto-vendi cuentas, precio-viejo aviso, vendo-y-no-queda quedapoco, fila-hora-pico fila, no-puedo-salir todoyo, proveedor-llega entregas, consumo-de-la-casa falta, pedidos-a-domicilio entregas, envases-prestados falta, mercancia-parada sobra'],
  barberia: ['cuidado', 'sabado-lleno fila, plantones planton, citas-en-cada-celular doble, barbero-se-lleva-clientes selleva, comisiones cuentas, mensajes-sin-contestar mensajes, falta-barbero todoyo, no-han-vuelto novuelven, no-nos-encuentran vacio, cuanto-entro cuentas, se-acaba-material seacabo, vitrina-no-cuadra falta, productos-en-vitrina sobra, queda-poco quedapoco'],
  carniceria: ['tiendas', 'fila-domingo fila, pedidos-por-audio mensajes, fiado-negocios fiado, se-queda-carne sobra, cuanto-deja-cada-corte quedapoco, encargos-en-papelito papeles, a-como-el-kilo mensajes, entra-mas-de-lo-vendido falta, se-acaba-el-sabado seacabo, limpieza-si-no-reviso todoyo, reparto-tarde entregas, se-van-al-super novuelven, no-saben-que-surto vacio'],
  consultorio: ['salud', 'sala-llena fila, no-llegan planton, telefono-no-para mensajes, expedientes-papel papeles, no-vuelven-seguimiento novuelven, facturas-se-juntan cuentas, celular-personal mensajes, depende-recepcionista todoyo, cambio-ultima-hora doble, solo-recomendacion vacio, no-se-cuanto-entro cuentas, sesiones-paquete fiado, material-se-acaba seacabo, no-se-que-deja quedapoco'],
  dentista: ['salud', 'cancelan-mismo-dia planton, presupuesto-no-regresa novuelven, solo-cuando-duele vacio, preguntan-precio mensajes, radiografias-regadas papeles, quien-me-debe fiado, urgencia-desacomoda doble, ortodoncia-faltan planton, consentimientos papeles, laboratorio-no-llega entregas, cuenta-de-memoria cuentas, falta-material seacabo, material-caduca sobra, que-deja-tratamiento quedapoco'],
  escuela: ['estancia', 'cobranza-colegiaturas fiado, preguntan-no-inscriben novuelven, avisos-no-llegan aviso, faltas-sin-ver planton, horarios-rompecabezas todoyo, inscripciones-papel fila, pago-sin-recibo papeles, no-nos-encuentran vacio, falta-maestro todoyo, cancelan-clase planton, uniformes-libros seacabo, salida-caos fila, adeudos-acumulados fiado, grupos-no-dejan quedapoco'],
  eventos: ['estancia', 'fecha-doble doble, cotizacion-tarda cotiza, cotizo-no-regresan novuelven, temporada-floja vacio, abonos-enredados fiado, cambios-perdidos aviso, depende-de-mi todoyo, visitas-salon planton, anticipo-gastado quedapoco, proveedor-falla planton, entregas-mobiliario entregas, faltantes-mobiliario falta, paquete-no-deja quedapoco, extras-evento cuentas'],
  farmacia: ['tiendas', 'tratamiento-no-vuelve novuelven, creen-que-la-cadena vacio, relevo-de-turno aviso, se-vence-en-el-anaquel sobra, no-hay-y-se-van seacabo, entregas-a-domicilio entregas, preguntan-si-hay mensajes, cual-es-el-generico aviso, espera-del-consultorio fila, registros-de-salubridad papeles, caja-entre-turnos cuentas, faltan-cajas-caras falta, marca-deja-poco quedapoco, oferta-del-mayorista sobra'],
  ferreteria: ['tiendas', 'cotizar-tarda cotiza, mostrador-lleno fila, solo-yo-se-donde todoyo, hay-pero-no-aparece busca, falta-lo-que-sale seacabo, credito-a-maestros fiado, foto-de-la-pieza mensajes, cotizacion-sin-seguimiento novuelven, maestros-recomiendan vacio, encargo-olvidado papeles, granel-no-cuadra falta, notas-a-mano papeles, material-a-obra entregas, precio-de-antes aviso'],
  general: ['otro', 'llegan-pocos vacio, preguntan-y-no-compran novuelven, no-contesto-a-tiempo mensajes, todo-en-mi-cabeza todoyo, se-acaba-sin-aviso seacabo, no-se-cuanto-gano cuentas, vendo-y-no-queda quedapoco, no-vuelven novuelven, se-hace-fila fila, se-olvidan-pendientes papeles, dinero-parado sobra, me-deben fiado, entregas-enredadas entregas, no-saben-que-vendo vacio'],
  gimnasio: ['cuidado', 'quien-debe fiado, vencidos-entran cuela, dejan-de-ir vacio, preguntan-y-no-llegan novuelven, apartan-y-no-llegan planton, cambia-la-clase aviso, caja-entre-turnos cuentas, paquetes-de-clases papeles, apuntamelo fiado, no-salen-las-cuentas quedapoco, nuevo-se-desanima novuelven, hora-pico fila, maquina-descompuesta aviso, se-acaba-el-mostrador seacabo'],
  hotel: ['estancia', 'sobreventa doble, habitaciones-listas aviso, apartan-no-llegan planton, mensajes-tarde mensajes, temporada-baja vacio, comision-plataformas quedapoco, fallas-olvidadas aviso, registro-lento fila, preguntan-lo-mismo mensajes, blancos-perdidos falta, rentas-sin-registro cuela, anticipos-enredados fiado, entrega-cabanas entregas, extras-sin-cobrar cuentas'],
  optica: ['salud', 'ya-estan-mis-lentes mensajes, lentes-no-recogen planton, vuelven-hasta-romperlos novuelven, cotizar-tarda cotiza, armazones-parados sobra, graduaciones-tarjetas papeles, trabajo-se-repite aviso, abonos-en-notas fiado, cadenas-dos-por-uno vacio, examen-sabado fila, falta-armazon falta, garantias-de-memoria papeles, cuanto-salen mensajes, promos-sin-margen quedapoco'],
  papeleria: ['tiendas', 'fila-regreso-a-clases fila, copias-atoran papeles, solo-yo-precios todoyo, encargos-se-pasan aviso, se-acaba-lo-basico seacabo, caja-al-cerrar cuentas, cotizan-y-se-van novuelven, fuera-de-temporada vacio, bodega-sin-contar busca, escuelas-a-credito fiado, entregas-dias-fuertes entregas, preguntan-si-tengo mensajes, sobra-de-temporada sobra, ventas-de-a-diez quedapoco'],
  ropa: ['tiendas', 'mensajes-se-pasan mensajes, talla-hay-que-buscar busca, tallas-sobran-faltan seacabo, apartados-no-vuelven novuelven, mercancia-nueva-aviso aviso, mercancia-no-rota sobra, cambios-discusion papeles, vendido-dos-veces doble, transferencias-sin-confirmar cuentas, solo-yo-se todoyo, comisiones-a-mano cuentas, solo-por-redes vacio, entregas-se-juntan entregas, no-se-cuanto-gano quedapoco'],
  salon: ['cuidado', 'cancelan-servicio-largo planton, se-enciman doble, cuanto-me-cobra mensajes, transferencias-sin-nombre cuentas, tono-se-acaba seacabo, tinte-de-mas quedapoco, formula-en-la-cabeza todoyo, comisiones-a-mano cuentas, mantenimiento-en-otro-lado novuelven, si-no-estoy todoyo, retoque-se-pasa novuelven, fuera-de-temporada vacio, eventos-por-whatsapp mensajes'],
  spa: ['cuidado', 'sesiones-de-paquete fiado, certificados-de-regalo papeles, paquete-a-medias novuelven, una-sola-cabina doble, ficha-del-cliente aviso, plantones planton, explicar-el-laser mensajes, mananas-solas vacio, no-se-animan novuelven, nadie-contesta mensajes, sabanas-limpias seacabo, producto-se-vence sobra, sin-preparacion aviso, paquetes-con-descuento quedapoco'],
  veterinaria: ['salud', 'vacunas-se-pasan novuelven, estetica-sabados fila, ya-esta-mi-perro mensajes, historial-mascota papeles, no-hay-croquetas seacabo, me-quedan-a-deber fiado, alimento-otro-lado novuelven, urgencia-google vacio, consulta-se-junta fila, pension-vacaciones doble, guardias-de-palabra todoyo, vacunas-caducan sobra, caja-revuelta cuentas, alimento-deja-poco quedapoco'],
}

const TIPOS = {
  ...escenas,
  ...mas,
  // las dos que ya vivían en otros locales
  fila: (g) => ({
    ...haceFila('frente', g.quien, g.formados),
    foco: [157, 291, 256], // aquí el mostrador queda más a la derecha: que se vea completo quien atiende
    cabezas: [[238, 256], ...g.formados.map(([x]) => [x, 262])],
    ya: sinFila((n) => G(n, g.cosa(n + 'c') + G(n + 'p', palomita(n + 'q', 0.5)))),
  }),
  cuentas: (g) => ({ ...noCuadra(g.quien), cabezas: [[463, 84]], ya: cuadra }),
}

// Lo que se ve en un cuarto donde, por su lista de problemas, a ese giro nunca le pasa nada.
const RELLENO = { casa: 'mensajes', oficina: 'cuentas', frente: 'vacio', trabajo: 'aviso' }

/**
 * Con todo el local a la vista, varios hilos pueden caer en el mismo cuarto: cada uno se amarra en
 * el primer hueco libre cerca de donde le toca, para que se cuenten todos.
 */
function reparte(ESCENAS, CUARTOS) {
  const puestos = {}
  for (const [id, e] of Object.entries(ESCENAS)) {
    const [x, , w] = CUARTOS[e.cuartos[0]].caja
    const suyos = (puestos[e.cuartos[0]] ??= [])
    const libre = (p) => p > x + 18 && p < x + w - 18 && suyos.every((o) => Math.abs(o - p) >= 28)
    const paso = [0, -30, 30, -60, 60, -90, 90, -120, 120, -150, 150].find((d) => libre(e.ata[0] + d)) ?? 0
    suyos.push(e.ata[0] + paso)
    if (paso) ESCENAS[id] = { ...e, ata: [e.ata[0] + paso, e.ata[1]] }
  }
}

/** El local de un giro, listo para `LOCALES`. */
export function arma(giro) {
  const [familia, mapa] = GIROS[giro]
  const g = viste(giro)
  const hechas = {}
  const ESCENAS = {}
  const RESUELTAS = {}
  const DIA = {}
  for (const par of mapa.split(', ')) {
    const [id, tipo] = par.split(' ')
    const e = (hechas[tipo] ??= TIPOS[tipo](g))
    ESCENAS[id] = e
    RESUELTAS[id] = e.ya
    e.ya.fin ??= 3.2
    DIA[e.cuartos[0]] ??= id
  }
  for (const [cuarto, tipo] of Object.entries(RELLENO)) {
    if (DIA[cuarto]) continue
    const id = (DIA[cuarto] = '_' + cuarto) // no es un problema suyo: ninguna carta lo pide
    ESCENAS[id] = TIPOS[tipo](g)
    RESUELTAS[id] = ESCENAS[id].ya
    ESCENAS[id].ya.fin ??= 3.2
  }
  const CUARTOS = cuartos(giro)
  reparte(ESCENAS, CUARTOS)
  return { CUARTOS, DIA, ESCENAS, RESUELTAS, CABEZAS: Object.values(DIA).flatMap((id) => ESCENAS[id].cabezas), fachada: fachadaDe(giro, familia) }
}

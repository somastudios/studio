import { img } from './fotos.js'

// La foto de un producto, o el dibujo que va en su lugar mientras no la hay. Lo usan la tienda y la página (mod/catalogo.js
// y mod/presencia.js); sus colores están en styles/demo.css.

const matiz = (texto) => {
  let h = 0
  for (const c of String(texto)) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

/** Dibujo abstracto y estable para un producto: cuatro composiciones, color según el nombre. */
export const arte = (nombre, clase = '', foto = null, estilo = '') => {
  if (foto) return `<span class="ct-arte ct-arte--foto ${clase}" style="${estilo}" aria-hidden="true">${img(foto)}</span>`
  const h = matiz(nombre)
  return `<span class="ct-arte ct-arte--${(h + String(nombre).length) % 4} ${clase}" style="--h:${h};${estilo}" aria-hidden="true"><i></i><i></i><i></i></span>`
}

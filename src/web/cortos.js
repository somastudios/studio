// Lo que pasa en cada lugar, en video: primero cómo es hoy y luego cómo queda (herramientas/3d/lugares.py y libreta.py).
// Va a doce cuadros por segundo, como la plastilina. Nada más corre el que se está viendo; su último cuadro es la foto del
// lugar, así que al acabar se queda ella. Si el teléfono no deja correr videos (con ahorro de batería), se ve la pura foto.
import { textura } from './motor/gl.js'

/**
 * `que`: { src, enciende (en qué segundo prende el celular), listo (en cuál ya se puede poner la pantalla viva) }.
 * `alPrincipio`: cuántos segundos se queda en la foto antes de volver a empezar; 0 es que nada más corre una vez.
 */
export function creaCorto(gl, que, { descansa = 7.5 } = {}) {
  let v = null, fresco = false, quiere = false, falla = false, van = 0, deja = 0
  const tex = textura(gl)
  const C = {
    ...que,
    tex,
    /** Cuánto se ve el video y no la foto: 1 mientras corre, y de ahí se va a 0. */
    ve: 0,
    /** Segundos que lleva contando la historia (sigue corriendo ya que acabó el video). */
    t: 0,
    /** Ya llegó un cuadro que enseñar. */
    hay: false,
    /** Ya bajó: en cuanto se llegue, empieza. */
    get lista() { return !falla && v?.readyState >= 2 },
    /** ¿Está contando el antes? Si no hay video, nunca: se ve cómo queda. */
    get antes() { return C.hay && C.ve > 0 && C.t < C.enciende },
    /** Lo va bajando, sin correrlo. */
    pide() {
      if (v || falla) return
      v = document.createElement('video')
      Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: que.src })
      v.setAttribute('playsinline', '')
      v.addEventListener('error', () => ((falla = true), (C.hay = false)))
      v.addEventListener('ended', () => (C.acabo = true))
      // su primer cuadro se sube en cuanto está: si no, al llegar se alcanza a ver la foto del final
      for (const q of ['loadeddata', 'seeked']) v.addEventListener(q, () => (fresco = true))
      if (v.requestVideoFrameCallback) {
        const otro = () => ((fresco = true), v.requestVideoFrameCallback(otro))
        v.requestVideoFrameCallback(otro)
      } else C.siempre = true
    },
    /** Empieza la historia. */
    empieza() {
      C.pide()
      if (falla) return
      quiere = true
      C.acabo = false
      C.t = deja = 0
      if (v.currentTime) v.currentTime = 0
      v.play().then(() => (van = 1), () => (quiere = false)) // con ahorro de batería no corre: se queda la foto
    },
    /** Se deja de ver. */
    para() {
      quiere = false
      C.ve = C.t = deja = 0
      C.hay = C.acabo = false
      if (v && !v.paused) v.pause()
      if (v?.currentTime) v.currentTime = 0 // listo para la que sigue
    },
    /** Suelta el video y su memoria. */
    suelta() {
      C.para()
      if (!v) return
      v.removeAttribute('src')
      v.load()
      v = null
    },
    /** Una vez por cuadro de la página mientras se está en su lugar. */
    cuadro(dt) {
      if (!v || !quiere) return
      if (v.readyState >= 2 && !v.seeking && (fresco || C.siempre) && (!C.acabo || !C.hay)) {
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v)
        fresco = false
        if (!C.hay && v.currentTime < 0.5) (C.hay = true), (C.ve = 1)
      }
      if (!C.hay) return
      C.t = C.acabo ? C.t + dt : Math.max(C.t, v.currentTime)
      if (C.acabo) {
        C.ve = Math.max(0, C.ve - dt / 0.3)
        if (descansa && (deja += dt) > descansa) C.para(), C.empieza()
      }
    },
    /** Para revisar y grabar: se pone en el segundo `t`. */
    async pon(t) {
      C.pide()
      if (v.readyState < 1) await new Promise((r) => v.addEventListener('loadedmetadata', r, { once: true }))
      const fin = v.duration - 0.02
      await new Promise((r) => (v.addEventListener('seeked', r, { once: true }), setTimeout(r, 500), (v.currentTime = Math.min(t, fin) + 0.001)))
      quiere = true
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v)
      C.hay = true
      C.t = t
      C.acabo = t >= fin
      C.ve = C.acabo ? 0 : 1
    },
  }
  return C
}

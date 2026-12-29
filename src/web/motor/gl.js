// Lo mínimo para pintar con la tarjeta de video: programas, texturas y un cuadro que llena la pantalla.

export function contexto(lienzo, opciones = {}) {
  const gl = lienzo.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false, ...opciones })
  if (!gl) return null
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  return gl
}

/**
 * Un programa con sus uniformes: `p.u.tal`. Se manda a compilar y no se espera: el navegador los va haciendo todos a la
 * vez en otro hilo. Los uniformes se buscan la primera vez que se usa alguno.
 */
export function programa(gl, vert, frag) {
  const p = gl.createProgram(), partes = [], aparte = (gl.aparte ??= gl.getExtension('KHR_parallel_shader_compile'))
  for (const [t, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(t)
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src)
    gl.compileShader(s)
    gl.attachShader(p, s)
    partes.push([s, src])
  }
  gl.linkProgram(p)
  let ya = null
  const busca = () => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      if (import.meta.env.DEV) for (const [s, src] of partes) gl.getShaderParameter(s, gl.COMPILE_STATUS) || console.error(gl.getShaderInfoLog(s), src)
      throw new Error(gl.getProgramInfoLog(p) || 'no enlazó')
    }
    ya = {}
    for (let i = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0) - 1; i >= 0; i--) {
      const n = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, '')
      ya[n] = gl.getUniformLocation(p, n)
    }
    return ya
  }
  const q = { p, usado: () => !!ya, lista: () => !aparte || gl.getProgramParameter(p, aparte.COMPLETION_STATUS_KHR), u: new Proxy({}, { get: (_, n) => (ya || busca())[n] }) }
  ;(gl.programas ||= []).push(q)
  return q
}

export function textura(gl, { filtro = gl.LINEAR, repite = false, mip = false, ancla = 0 } = {}) {
  const t = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + ancla)
  gl.bindTexture(gl.TEXTURE_2D, t)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repite ? gl.REPEAT : gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filtro)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro)
  return t
}

/** Baja una imagen y la abre en otro hilo, sin que la página dé un tirón. */
/** Baja un archivo. Los primeros ya vienen en camino: los pidió la página antes de que llegara el programa (web/index.html). */
export async function pide(url, mas) {
  const ya = window.pronto?.[url]
  if (ya) delete window.pronto[url]
  const r = (await ya?.catch(() => null)) || (await fetch(url, mas))
  if (!r.ok) throw new Error(`${url}: ${r.status}`)
  return r
}
export async function abre(url, { premultiplica = false, voltea = false, ...mas } = {}) {
  return abreBlob(await (await pide(url, mas)).blob(), { premultiplica, voltea })
}
export const abreBlob = (b, { premultiplica = false, voltea = false } = {}) => createImageBitmap(b, { premultiplyAlpha: premultiplica ? 'premultiply' : 'none', colorSpaceConversion: 'none', imageOrientation: voltea ? 'flipY' : 'from-image' })

/** Un solo triángulo que tapa toda la pantalla: `v` va de 0 a 1. */
export const PANTALLA = `out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`
export const llena = (gl) => gl.drawArrays(gl.TRIANGLES, 0, 3)

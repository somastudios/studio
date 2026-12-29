// Lo mínimo para pintar con la tarjeta de video: programas, texturas y un cuadro que llena la pantalla.

export function contexto(lienzo, opciones = {}) {
  const gl = lienzo.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false, ...opciones })
  if (!gl) return null
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  return gl
}

/** Un programa con sus uniformes ya buscados: `p.u.tal`. */
export function programa(gl, vert, frag) {
  const p = gl.createProgram()
  for (const [t, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(t)
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src)
    gl.compileShader(s)
    gl.attachShader(p, s)
    if (import.meta.env.DEV && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s), src)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'no enlazó')
  const u = {}
  for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
    const n = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, '')
    u[n] = gl.getUniformLocation(p, n)
  }
  return { p, u }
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
export async function abre(url, { premultiplica = false, voltea = false, ...mas } = {}) {
  const r = await fetch(url, mas)
  if (!r.ok) throw new Error(`${url}: ${r.status}`)
  return abreBlob(await r.blob(), { premultiplica, voltea })
}
export const abreBlob = (b, { premultiplica = false, voltea = false } = {}) => createImageBitmap(b, { premultiplyAlpha: premultiplica ? 'premultiply' : 'none', colorSpaceConversion: 'none', imageOrientation: voltea ? 'flipY' : 'from-image' })

/** Un solo triángulo que tapa toda la pantalla: `v` va de 0 a 1. */
export const PANTALLA = `out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`
export const llena = (gl) => gl.drawArrays(gl.TRIANGLES, 0, 3)

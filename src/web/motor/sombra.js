// La sombra suave que deja un celular en la pared cuando está en el estudio.
import { programa } from './gl.js'

const VERT = `uniform vec2 tam,c,m;uniform vec3 g;out vec2 q;void main(){vec2 v=(vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.)*(m+g.x*2.);q=v;vec2 p=c+vec2(v.x*g.y-v.y*g.z,v.x*g.z+v.y*g.y);gl_Position=vec4(p.x/tam.x*2.-1.,1.-p.y/tam.y*2.,0.,1.);}`
const FRAG = `in vec2 q;out vec4 s;uniform vec2 m;uniform vec3 g;uniform vec2 r;void main(){vec2 k=abs(q)-m+r.x;float d=min(max(k.x,k.y),0.)+length(max(k,0.))-r.x;float a=smoothstep(g.x,-g.x,d);s=vec4(0,0,0,a*a*r.y);}`

export function creaSombra(gl) {
  const { p, u } = programa(gl, VERT, FRAG), vao = gl.createVertexArray()
  /** Centro, medio tamaño, qué tan borrosa, cuánto se ladea, redondez (todo en pixeles) y qué tan oscura. */
  return (W, H, { x, y, w, h, borra, giro = 0, r, a }) => {
    gl.useProgram(p)
    gl.uniform2f(u.tam, W, H)
    gl.uniform2f(u.c, x, y)
    gl.uniform2f(u.m, w, h)
    gl.uniform3f(u.g, borra, Math.cos(giro), Math.sin(giro))
    gl.uniform2f(u.r, r, a)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindVertexArray(vao)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.bindVertexArray(null)
    gl.disable(gl.BLEND)
  }
}

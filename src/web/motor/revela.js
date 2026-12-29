// El revelado: lo que se pinta va en luz de verdad (sin tope) y aquí se vuelve imagen, con el
// resplandor de un lente, la curva de una película, un poco de grano y las orillas más oscuras.
// Es la misma receta de herramientas/anillo/revela.py.
import { llena, PANTALLA, programa, textura } from './gl.js'

const BAJA = `in vec2 v;out vec4 s;uniform sampler2D t;uniform vec2 px;
vec3 a(vec2 o){return texture(t,v+o*px).rgb;}
void main(){vec3 c=a(vec2(0))*.125+(a(vec2(-1,-1))+a(vec2(1,-1))+a(vec2(-1,1))+a(vec2(1,1)))*.125+(a(vec2(-2,0))+a(vec2(2,0))+a(vec2(0,-2))+a(vec2(0,2)))*.0625+(a(vec2(-2,-2))+a(vec2(2,-2))+a(vec2(-2,2))+a(vec2(2,2)))*.03125;s=vec4(c,1);}`
// de lleno a la cuarta parte de un jalón: cuatro lecturas que juntan dieciséis puntos
const PRIMERO = `in vec2 v;out vec4 s;uniform sampler2D t;uniform vec2 px,cabe;
void main(){vec2 q=min(v*cabe,cabe-px*1.5);vec3 c=min(texture(t,q+vec2(-1,-1)*px).rgb,vec3(24.))+min(texture(t,q+vec2(1,-1)*px).rgb,vec3(24.))+min(texture(t,q+vec2(-1,1)*px).rgb,vec3(24.))+min(texture(t,q+vec2(1,1)*px).rgb,vec3(24.));s=vec4(c*.25,1);}`
const SUBE = `in vec2 v;out vec4 s;uniform sampler2D t;uniform vec2 px;uniform vec3 peso;
void main(){vec3 c=texture(t,v).rgb*4.;c+=(texture(t,v+vec2(-1,0)*px).rgb+texture(t,v+vec2(1,0)*px).rgb+texture(t,v+vec2(0,-1)*px).rgb+texture(t,v+vec2(0,1)*px).rgb)*2.;c+=texture(t,v+vec2(-1,-1)*px).rgb+texture(t,v+vec2(1,-1)*px).rgb+texture(t,v+vec2(-1,1)*px).rgb+texture(t,v+vec2(1,1)*px).rgb;s=vec4(c/16.*peso,1);}`
const FIN = `in vec2 v;out vec4 s;uniform sampler2D t,b,azar;uniform vec2 tam,cabe;uniform ivec2 salta;uniform float exposicion,brillo,grano,vineta,velo;uniform vec4 plano;
void main(){
  if(plano.a>=1.){s=vec4(plano.rgb,1.);return;}
  vec4 c=texture(t,min(v*cabe,cabe-.5/tam));vec3 x=(c.rgb*(1.-brillo)+texture(b,v).rgb*brillo)*exposicion;
  vec2 r=(v-.5)*vec2(1.,tam.y/tam.x);x*=1.-vineta*clamp(dot(r,r)/.36,0.,1.);
  float m=max(x.r,max(x.g,x.b)),z=m>.62?.62+.38*(1.-exp(-(m-.62)/.38)):m;x*=z/max(m,1e-6);
  float q=pow(clamp((m-1.4)/3.2,0.,1.),.8);x=mix(x,vec3(z),q);
  vec3 r1=sqrt(max(x,vec3(0.))),r2=sqrt(r1),r3=sqrt(r2);x=.662002687*r1+.684122060*r2-.323583601*r3-.0225411470*x; // la curva sRGB, con puras raíces
  float al=clamp(c.a,0.,1.),y=dot(x,vec3(.333));
  x+=(texelFetch(azar,(ivec2(gl_FragCoord.xy)+salta)&127,0).r*2.-1.)*grano*(.35+.65*(1.-abs(2.*y-.75)))*al;
  s=mix(vec4(clamp(x,0.,1.),al)*(1.-velo),vec4(plano.rgb,1.),plano.a);
}`

export function creaRevelado(gl) {
  const flota = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  gl.getExtension('OES_texture_float_linear')
  const [IN, TI] = flota ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE]
  const pB = programa(gl, PANTALLA, BAJA), pP = programa(gl, PANTALLA, PRIMERO), pS = programa(gl, PANTALLA, SUBE), pF = programa(gl, PANTALLA, FIN)
  const cuadro = (w, h) => {
    const t = textura(gl)
    gl.texImage2D(gl.TEXTURE_2D, 0, IN, w, h, 0, gl.RGBA, TI, null)
    const f = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    return { t, f, w, h }
  }
  // el grano: siempre el mismo pedazo, corrido a otro lugar en cada cuadro
  const azar = textura(gl, { filtro: gl.NEAREST, repite: true })
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 128, 128, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from({ length: 128 * 128 }, () => ((Math.random() + Math.random()) / 2) * 255))
  let base = null, pisos = [], W = 0, H = 0, S = 1
  // qué tanto pesa cada tamaño de resplandor, del más cerrado al más abierto
  const PESO = [[0.54, 0.54, 0.54], [0.18, 0.18, 0.185], [0.115, 0.122, 0.135], [0.075, 0.084, 0.104], [0.046, 0.057, 0.082]]
  return {
    flota: !!flota,
    cuadro,
    mide(w, h) {
      if (w === W && h === H) return
      for (const c of [base, ...pisos]) if (c) gl.deleteTexture(c.t), gl.deleteFramebuffer(c.f)
      ;[W, H] = [w, h]
      base = cuadro(w, h)
      pisos = []
      for (let i = 2; i <= 6; i++) pisos.push(cuadro(Math.max(2, w >> i), Math.max(2, h >> i)))
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    },
    /** De aquí en adelante todo se pinta en luz, hasta que se llame a `fin`. `s`: a qué escala (en movimiento puede ir a menos). */
    empieza(s = 1) {
      S = s
      gl.bindFramebuffer(gl.FRAMEBUFFER, base.f)
      gl.viewport(0, 0, Math.round(W * S), Math.round(H * S))
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    fin({ exposicion = 0.85, brillo = 0.12, grano = 0.02, vineta = 0.42, hora = 0, velo = 0, plano = [0, 0, 0, 0] } = {}) {
      gl.disable(gl.BLEND)
      gl.activeTexture(gl.TEXTURE0)
      const cabe = [Math.round(W * S) / W, Math.round(H * S) / H]
      let de = base
      pisos.forEach((a, i) => {
        const q = i ? pB : pP
        if (i < 2) gl.useProgram(q.p), gl.uniform1i(q.u.t, 0)
        if (!i) gl.uniform2fv(q.u.cabe, cabe)
        gl.bindFramebuffer(gl.FRAMEBUFFER, a.f)
        gl.viewport(0, 0, a.w, a.h)
        gl.bindTexture(gl.TEXTURE_2D, de.t)
        gl.uniform2f(q.u.px, 1 / de.w, 1 / de.h)
        llena(gl)
        de = a
      })
      // de regreso: cada piso se suma al que sigue
      gl.useProgram(pS.p)
      gl.uniform1i(pS.u.t, 0)
      gl.enable(gl.BLEND)
      for (let i = pisos.length - 1; i > 0; i--) {
        const a = pisos[i], b = pisos[i - 1], w = PESO[i], q = PESO[i - 1]
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.f)
        gl.viewport(0, 0, b.w, b.h)
        gl.bindTexture(gl.TEXTURE_2D, a.t)
        gl.uniform2f(pS.u.px, 1 / a.w, 1 / a.h)
        gl.uniform3f(pS.u.peso, ...(i === pisos.length - 1 ? w : [1, 1, 1]))
        // lo que ya estaba ahí entra con su propio peso
        gl.blendColor(q[0], q[1], q[2], 1)
        gl.blendFunc(gl.ONE, gl.CONSTANT_COLOR)
        llena(gl)
      }
      gl.disable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, W, H)
      gl.useProgram(pF.p)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, pisos[0].t)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, base.t)
      gl.uniform1i(pF.u.t, 0)
      gl.uniform1i(pF.u.b, 1)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, azar)
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform1i(pF.u.azar, 2)
      const j = (hora * 61) % 1
      gl.uniform2i(pF.u.salta, (j * 7919) & 127, (j * 104729) & 127)
      gl.uniform2fv(pF.u.cabe, cabe)
      gl.uniform2f(pF.u.tam, W, H)
      gl.uniform4fv(pF.u.plano, plano)
      for (const [k, x] of Object.entries({ exposicion, brillo, grano, vineta, velo })) gl.uniform1f(pF.u[k], x)
      llena(gl)
    },
  }
}

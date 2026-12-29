// El revelado: lo que se pinta va en luz de verdad (sin tope) y aquí se vuelve imagen, con el
// resplandor de un lente, la curva de una película, un poco de grano y las orillas más oscuras.
// Es la misma receta de herramientas/anillo/revela.py.
import { llena, PANTALLA, programa, textura } from './gl.js'

const BAJA = `in vec2 v;out vec4 s;uniform sampler2D t;uniform vec2 px;uniform float primero;
vec3 a(vec2 o){vec3 c=texture(t,v+o*px).rgb;return primero>.5?min(c,vec3(24.)):c;}
void main(){vec3 c=a(vec2(0))*.125+(a(vec2(-1,-1))+a(vec2(1,-1))+a(vec2(-1,1))+a(vec2(1,1)))*.125+(a(vec2(-2,0))+a(vec2(2,0))+a(vec2(0,-2))+a(vec2(0,2)))*.0625+(a(vec2(-2,-2))+a(vec2(2,-2))+a(vec2(-2,2))+a(vec2(2,2)))*.03125;s=vec4(c,1);}`
const SUBE = `in vec2 v;out vec4 s;uniform sampler2D t;uniform vec2 px;uniform vec3 peso;
void main(){vec3 c=texture(t,v).rgb*4.;c+=(texture(t,v+vec2(-1,0)*px).rgb+texture(t,v+vec2(1,0)*px).rgb+texture(t,v+vec2(0,-1)*px).rgb+texture(t,v+vec2(0,1)*px).rgb)*2.;c+=texture(t,v+vec2(-1,-1)*px).rgb+texture(t,v+vec2(1,-1)*px).rgb+texture(t,v+vec2(-1,1)*px).rgb+texture(t,v+vec2(1,1)*px).rgb;s=vec4(c/16.*peso,1);}`
const FIN = `in vec2 v;out vec4 s;uniform sampler2D t,b;uniform vec2 tam;uniform float exposicion,brillo,grano,vineta,hora,velo;uniform vec4 plano;
float az(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec4 c=texture(t,v);vec3 x=(c.rgb*(1.-brillo)+texture(b,v).rgb*brillo)*exposicion;
  vec2 r=(v-.5)*vec2(1.,tam.y/tam.x);x*=1.-vineta*clamp(dot(r,r)/.36,0.,1.);
  float m=max(x.r,max(x.g,x.b)),z=m>.62?.62+.38*(1.-exp(-(m-.62)/.38)):m;x*=z/max(m,1e-6);
  float q=pow(clamp((m-1.4)/3.2,0.,1.),.8);x=mix(x,vec3(z),q);
  x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));
  float al=clamp(c.a,0.,1.),y=dot(x,vec3(.333));
  x+=(az(v*tam+fract(hora)*61.)+az(v*tam+fract(hora)*61.+7.7)-1.)*grano*(.35+.65*(1.-abs(2.*y-.75)))*al;
  s=mix(vec4(clamp(x,0.,1.),al)*(1.-velo),vec4(plano.rgb,1.),plano.a);
}`

export function creaRevelado(gl) {
  const flota = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  gl.getExtension('OES_texture_float_linear')
  const [IN, TI] = flota ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE]
  const pB = programa(gl, PANTALLA, BAJA), pS = programa(gl, PANTALLA, SUBE), pF = programa(gl, PANTALLA, FIN)
  const cuadro = (w, h) => {
    const t = textura(gl)
    gl.texImage2D(gl.TEXTURE_2D, 0, IN, w, h, 0, gl.RGBA, TI, null)
    const f = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    return { t, f, w, h }
  }
  let base = null, pisos = [], W = 0, H = 0
  // qué tanto pesa cada tamaño de resplandor, del más cerrado al más abierto
  const PESO = [[0.3, 0.3, 0.3], [0.24, 0.24, 0.24], [0.18, 0.18, 0.185], [0.115, 0.122, 0.135], [0.075, 0.084, 0.104], [0.046, 0.057, 0.082]]
  return {
    flota: !!flota,
    mide(w, h) {
      if (w === W && h === H) return
      for (const c of [base, ...pisos]) if (c) gl.deleteTexture(c.t), gl.deleteFramebuffer(c.f)
      ;[W, H] = [w, h]
      base = cuadro(w, h)
      pisos = []
      for (let i = 1; i <= 6; i++) pisos.push(cuadro(Math.max(2, w >> i), Math.max(2, h >> i)))
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    },
    /** De aquí en adelante todo se pinta en luz, hasta que se llame a `fin`. */
    empieza() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, base.f)
      gl.viewport(0, 0, W, H)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    fin({ exposicion = 0.85, brillo = 0.12, grano = 0.02, vineta = 0.42, hora = 0, velo = 0, plano = [0, 0, 0, 0] } = {}) {
      gl.disable(gl.BLEND)
      gl.activeTexture(gl.TEXTURE0)
      gl.useProgram(pB.p)
      gl.uniform1i(pB.u.t, 0)
      let de = base
      pisos.forEach((a, i) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, a.f)
        gl.viewport(0, 0, a.w, a.h)
        gl.bindTexture(gl.TEXTURE_2D, de.t)
        gl.uniform2f(pB.u.px, 1 / de.w, 1 / de.h)
        gl.uniform1f(pB.u.primero, i ? 0 : 1)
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
      gl.uniform2f(pF.u.tam, W, H)
      gl.uniform4fv(pF.u.plano, plano)
      for (const [k, x] of Object.entries({ exposicion, brillo, grano, vineta, hora, velo })) gl.uniform1f(pF.u[k], x)
      llena(gl)
    },
  }
}

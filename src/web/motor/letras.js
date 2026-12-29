// La S, la M y la A del logo: metal de verdad, con su grueso y su bisel, flotando en el mismo plano que
// el anillo. La O no está aquí: la O es el planeta con sus 59 pantallas.
import { MAPA } from '../logo.js'
import { abre, llena, PANTALLA, programa, textura } from './gl.js'
import { luces, METAL } from './metal.js'
import { proyecta } from './camara.js'

/** Cuánto mide en el mundo un punto del dibujo, cuando el aro del logo mide `aro` de radio. */
export const escala = (aro) => aro / MAPA.aro
const [X0, Y0, X1, Y1] = MAPA.caja, [OX, OY] = MAPA.o, A0 = X0 - OX, A1 = OY - Y1, B0 = X1 - OX, B1 = OY - Y0
/** El centro del letrero completo, medido desde la O, en puntos del dibujo; y su ancho. */
export const CENTRO = 526 - OX, ANCHO = 634

const FRAG = `
in vec2 v;out vec4 sale;uniform vec2 tam,corre;uniform vec3 ojo;uniform mat3 base;uniform float f,k,barre,claro,alfa,alto;uniform sampler2D mapa;
const vec2 A=vec2(${(X0 - OX).toFixed(1)},${(OY - Y1).toFixed(1)}),B=vec2(${(X1 - OX).toFixed(1)},${(OY - Y0).toFixed(1)});
${METAL}
// distancia a la letra en el plano, en unidades del mundo (adentro es negativa)
float d2(vec2 p){vec2 q=p/k,u=(q-A)/(B-A);vec2 c=clamp(u,.001,.999);float d=(.5-texture(mapa,vec2(c.x,1.-c.y)).r)*32.;return (d+length((u-c)*(B-A)))*k;}
float sd(vec3 p,float g,float b){vec2 w=vec2(d2(p.xy)+b,abs(p.z)-g+b);return min(max(w.x,w.y),0.)+length(max(w,0.))-b;}
void main(){
  vec3 d=normalize(base*vec3((v.x-.5)*tam.x-corre.x,(v.y-.5)*tam.y+corre.y,-f)),o=ojo;
  float g=alto,b=alto*.62;
  // solo entre las dos caras del letrero
  float ta=(g-o.z)/d.z,tb=(-g-o.z)/d.z;if(ta>tb){float x=ta;ta=tb;tb=x;}
  if(d.z==0.||tb<0.)discard;ta=max(ta,0.);
  vec2 pa=(o+d*ta).xy/k;if(pa.x<A.x-30.||pa.x>B.x+30.||pa.y<A.y-40.||pa.y>B.y+40.)discard;
  float t=ta,m=1e9,s=0.;vec3 p=o+d*t;float px=1./f;
  for(int i=0;i<26;i++){p=o+d*t;s=sd(p,g,b);m=min(m,s/(t*px));if(s<t*px*.25)break;t+=max(s,t*px*.2);if(t>tb+.01)break;}
  float cu=clamp(.5-m,0.,1.);if(s<t*px*.5)cu=1.;
  // la orilla se suaviza con la distancia en el plano: así de lejos queda nítida
  float e=d2(p.xy)/(t*px);cu=min(cu,clamp(.5-e,0.,1.));
  if(cu<=.002)discard;
  float h=max(t*px*.6,k*.35);vec2 q=p.xy;
  vec2 gr=vec2(d2(q+vec2(h,0))-d2(q-vec2(h,0)),d2(q+vec2(0,h))-d2(q-vec2(0,h)));gr/=max(1e-5,length(gr));
  vec2 w=max(vec2(d2(q)+b,abs(p.z)-g+b),0.);vec3 n=w.x+w.y<1e-6?vec3(0,0,sign(p.z)):normalize(vec3(gr*w.x,sign(p.z)*w.y));
  sale=vec4(plata(p,n,-d,barre,claro,t*px),1.)*cu*alfa;
}`

export async function creaLetras(gl, base) {
  // primero se baja y luego se escoge dónde guardarla: si se escoge antes, lo que cargue entre tanto (las
  // pantallas del anillo) deja escogido otro lugar, y el logo se guarda encima
  const im = await abre(`${base}logo.webp`), { p, u } = programa(gl, PANTALLA, FRAG), t = textura(gl)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
  im.close?.()
  return {
    /** `o`: aro (radio del anillo con el que se mide), barre, claro y alfa. */
    pinta(k, o) {
      // la caja que ocupan en la pantalla; si alguna esquina queda atrás de la cámara, todo
      const e = escala(o.aro), c = [A0 - 30, B0 + 30].flatMap((x) => [A1 - 40, B1 + 40].flatMap((y) => [-0.11, 0.11].map((z) => proyecta(k, [x * e, y * e, z])))), si = c.every((q) => q.z > 0.05)
      const x0 = si ? Math.max(0, Math.floor(Math.min(...c.map((q) => q.x))) - 2) : 0, x1 = si ? Math.min(k.W, Math.ceil(Math.max(...c.map((q) => q.x))) + 2) : k.W
      const y0 = si ? Math.max(0, Math.floor(Math.min(...c.map((q) => q.y))) - 2) : 0, y1 = si ? Math.min(k.H, Math.ceil(Math.max(...c.map((q) => q.y))) + 2) : k.H
      if (x1 <= x0 || y1 <= y0) return
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(x0, Math.floor(k.H - y1), x1 - x0, Math.ceil(y1 - y0))
      gl.useProgram(p)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.uniform1i(u.mapa, 0)
      gl.uniform2f(u.tam, k.W, k.H)
      gl.uniform2f(u.corre, k.cx, k.cy)
      gl.uniform3fv(u.ojo, k.ojo)
      gl.uniformMatrix3fv(u.base, false, [...k.der, ...k.arr, ...k.atras])
      gl.uniform1f(u.f, k.f)
      gl.uniform1f(u.k, escala(o.aro))
      gl.uniform1f(u.alto, 0.11)
      gl.uniform1f(u.barre, o.barre)
      gl.uniform1f(u.claro, o.claro)
      gl.uniform1f(u.alfa, o.alfa)
      luces(gl, u, o)
      llena(gl)
      gl.disable(gl.BLEND)
      gl.disable(gl.SCISSOR_TEST)
    },
  }
}

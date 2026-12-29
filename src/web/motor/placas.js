// Los bloques de acrílico con una pantalla adentro. No son mallas: a cada pixel se le lanza un rayo que
// entra al vidrio, se dobla, rebota por dentro y ve lo que hay, igual que en Blender. Por eso se ven
// nítidos a cualquier tamaño.
import { programa, textura } from './gl.js'
import { proyecta, punto, resta } from './camara.js'
import { luces, METAL } from './metal.js'

const VERT = `
layout(location=0) in vec4 caja;layout(location=1) in vec4 r0;layout(location=2) in vec4 r1;layout(location=3) in vec4 r2;layout(location=4) in vec4 med;layout(location=5) in vec4 rect;layout(location=6) in vec4 ex;layout(location=7) in vec4 ve;layout(location=8) in vec4 li;
uniform vec2 tam;out vec2 q;flat out vec4 vr0,vr1,vr2,vmed,vrect,vex,vve,vli;
void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));vec2 p=mix(caja.xy,caja.zw,c);q=p;gl_Position=vec4(p.x/tam.x*2.-1.,1.-p.y/tam.y*2.,0.,1.);vr0=r0;vr1=r1;vr2=r2;vmed=med;vrect=rect;vex=ex;vve=ve;vli=li;}`
const FRAG = `
in vec2 q;flat in vec4 vr0,vr1,vr2,vmed,vrect,vex,vve,vli;out vec4 sale;
uniform vec2 tam,corre;uniform vec3 ojo,sol;uniform mat3 base;uniform float f,E,fuerza,cielo,muestras,estudio,barre,claro;uniform sampler2D atlas,propia;
${METAL}
const float PI=3.14159265;
#ifdef PURO_METAL
#define SOMBRA vec4(0)
#else
#define SOMBRA sombraEnPared(D)
#endif
#define MED vmed.xyz
#define ESQ vmed.w
#define BIS vex.w
#define METE (vex.w*1.0526)
#define nivel vex.y
float rr(vec2 p,vec2 b,float r){vec2 k=abs(p)-b+r;return min(max(k.x,k.y),0.)+length(max(k,0.))-r;}
float sd(vec3 p){vec2 w=vec2(rr(p.xz,MED.xz,ESQ)+BIS,abs(p.y)-MED.y+BIS);return min(max(w.x,w.y),0.)+length(max(w,0.))-BIS;}
vec3 nor(vec3 p){
  // el canto: hacia dónde apunta la orilla redonda, y qué tanto dobla el bisel
  vec2 k=abs(p.xz)-MED.xz+ESQ;vec2 g=k.x>0.&&k.y>0.?normalize(k):(k.x>k.y?vec2(1,0):vec2(0,1));g*=sign(p.xz);
  vec2 w=max(vec2(rr(p.xz,MED.xz,ESQ)+BIS,abs(p.y)-MED.y+BIS),0.);
  if(w.x+w.y<1e-6){return abs(p.y)-MED.y>rr(p.xz,MED.xz,ESQ)?vec3(0,sign(p.y),0):vec3(g.x,0,g.y);}
  w=normalize(w);return vec3(g.x*w.x,sign(p.y)*w.y,g.y*w.x);
}
vec3 lee(vec2 uv,float k){vec2 a=clamp(uv,.004,.996);a.y=1.-a.y;if(vli.a>.998)return vli.rgb;vec3 c=vex.z>.5?textureLod(propia,a,k).rgb:textureLod(atlas,vrect.xy+a*vrect.zw,k).rgb;if(vr0.w>0.)c=mix(c,textureLod(propia,a,vr1.w+max(0.,k-nivel)).rgb,vr0.w);return mix(c,vli.rgb,vli.a);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
// lo que brilla por el canto: la luz de su propia pantalla que se escapa por el acrílico
// (contra una pared clara casi no se nota: ahí el vidrio se lee por lo que oscurece)
vec3 canto(vec3 p,vec3 n){float c=clamp((.93-abs(n.y))/.68,0.,1.);if(c<=0.)return vec3(0);if(estudio>.5)c*=1.-.86*smoothstep(.02,.3,dot(vli.rgb,vec3(.333)));vec2 uv=clamp(p.xz/(2.*MED.xz)+.5,vec2(.04,.03),vec2(.96,.97));return lin(lee(uv,nivel+3.4))*fuerza*.62*c*vex.x;}
vec3 ent(vec3 p,vec3 r){
  // en el estudio: dos cajas de luz, una arriba y otra de lado
  if(estudio>.5){vec3 R=r.x*vr0.xyz+r.y*vr1.xyz+r.z*vr2.xyz;return vec3(1.,.98,.96)*(smoothstep(.72,.88,R.z)*.8+smoothstep(.76,.9,R.x)*smoothstep(-.3,.1,R.z)*.5)+vli.rgb*.07;}
  // allá afuera: el planeta, azul donde le da el sol
  vec3 P=vve.xyz+(p.x*vr0.xyz+p.y*vr1.xyz+p.z*vr2.xyz),R=r.x*vr0.xyz+r.y*vr1.xyz+r.z*vr2.xyz;
  float b=dot(P,R),h=b*b-dot(P,P)+1.;vec3 c=vec3(0);
  if(h>0.&&b<0.){vec3 n=P+R*(-b-sqrt(h));float l=dot(n,sol);c+=mix(vec3(.10,.26,.80),vec3(.55,.72,1.),.25+.25*sin(n.x*9.+n.z*13.))*max(0.,l)*E*.16*cielo;}
  else if(h>-.12&&b<0.){vec3 n=normalize(P-R*b);c+=vec3(.25,.55,1.)*exp(-(-h)*34.)*smoothstep(-.1,.5,dot(n,sol))*E*.10*cielo;}
  return c;
}
float ggx(vec3 n,vec3 v,vec3 l,float a){vec3 h=normalize(v+l);float nh=max(0.,dot(n,h)),a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d)*(.04+.96*pow(1.-max(0.,dot(h,v)),5.))*.25/max(.2,dot(n,v)*.5+.5);}
// su sombra en la pared, más suave mientras más lejos le queda
vec4 sombraEnPared(vec3 D){
  if(estudio<.5||D.y<.05)return vec4(0);
  vec3 P=ojo+D*((vve.y+.075-ojo.y)/D.y)-vve.xyz,l=vec3(dot(vr0.xyz,P),dot(vr1.xyz,P),dot(vr2.xyz,P)),s=vec3(dot(vr0.xyz,sol),dot(vr1.xyz,sol),dot(vr2.xyz,sol));
  if(s.y>-.05)return vec4(0);float t=-l.y/s.y;vec3 h=l+s*t;float a=.02+.42*max(0.,t),e=rr(h.xz,MED.xz,ESQ);
  return vec4(0,0,0,.36*(1.-smoothstep(-a,a,e))*vve.w);
}
float fina;
vec4 mira(vec2 px){
  fina=1.;
  vec3 D=normalize(base*vec3(px.x-tam.x*.5-corre.x,-(px.y-tam.y*.5-corre.y),-f));
  vec3 w=ojo-vve.xyz;
  vec3 o=vec3(dot(vr0.xyz,w),dot(vr1.xyz,w),dot(vr2.xyz,w)),d=vec3(dot(vr0.xyz,D),dot(vr1.xyz,D),dot(vr2.xyz,D));
  vec3 iv=1./(d+vec3(1e-7)*(step(0.,d)*2.-1.)),a=(-MED-o)*iv,b=(MED-o)*iv,lo=min(a,b),hi=max(a,b);
  float t0=max(max(lo.x,lo.y),lo.z),t1=min(min(hi.x,hi.y),hi.z);if(t0>t1||t1<0.)return SOMBRA;
  // ¿lo tapa el planeta?
  float B=dot(ojo,D),C=length(ojo-D*B),vis=1.;if(B<0.&&-B<t0)vis=smoothstep(1.-.7/f*-B,1.+.7/f*-B,C);
  if(vis<=0.){fina=0.;return vec4(0);}
  t0=max(t0,0.);float t=t0,s=1e3;vec3 p;bool fuera=false;
  float fi=max(4e-5,t0/f*.2);for(int i=0;i<35;i++){p=o+d*t;s=sd(p);if(s<=fi)break;t+=s;if(t>t1+1e-3){fuera=true;break;}}
  if(fuera||s>max(8e-4,t/f*.7))return SOMBRA;
  vec3 n=nor(p),col=vec3(0),pasa=vec3(1);
  // de metal: es opaca, no hay nada que ver adentro
  if(vr2.w>.999){vec3 nw=n.x*vr0.xyz+n.y*vr1.xyz+n.z*vr2.xyz,P=vve.xyz+p.x*vr0.xyz+p.y*vr1.xyz+p.z*vr2.xyz;
    // acostados, los pedazos se recortan en redondo: así el aro es un círculo y no 59 lados
    float re=abs(vr1.z)>.999?clamp(.5-(abs(length(P.xy)-length(vve.xy))-MED.z)*f/t,0.,1.):1.;
    return vec4(plata(P,nw,-D,barre,claro+vex.x,t/f),1.)*re*vis*vve.w;}
#ifndef PURO_METAL
  vec3 sl=vec3(dot(vr0.xyz,sol),dot(vr1.xyz,sol),dot(vr2.xyz,sol));
  float co=max(0.,dot(n,-d)),Fr=.0387+.9613*pow(1.-co,5.);
  float ro=.07*clamp((.985-abs(n.y))/.185,0.,1.);
  float sombra;{float bl=dot(vve.xyz,sol),ce=length(vve.xyz-sol*bl);sombra=bl>0.?1.:smoothstep(.97,1.03,ce);}
  col+=Fr*ent(p,reflect(d,n))+canto(p,n);
  if(ro>.004)col+=vec3(1.,.97,.93)*ggx(n,-d,sl,max(ro,.03))*max(0.,dot(n,sl))*E*cielo*sombra;
  pasa*=(1.-Fr)*vec3(.97,.985,1.);
  d=refract(d,n,1./1.49);
  float al=1.;
  for(int k=0;k<4;k++){
    // ¿pega en la pantalla?
    float tl=d.y!=0.?-p.y/d.y:-1.;
    if(tl>1e-5){vec3 h=p+d*tl;float en=rr(h.xz,MED.xz-METE,max(.001,ESQ-METE));if(en<0.){
      if(k==0&&en<-2.5*t/f)fina=0.;
      vec2 uv=h.xz/(2.*(MED.xz-METE))+.5;if(d.y<0.)uv.x=1.-uv.x;
      col+=pasa*lin(lee(uv,nivel+(k==0?0.:2.6+float(k)*1.1)))*fuerza*vex.x;pasa=vec3(0);break;}}
    // la siguiente cara por dentro
    vec3 iv=1./(d+vec3(1e-7)*(step(0.,d)*2.-1.)),hi=max((-MED-p)*iv,(MED-p)*iv);float te=min(min(hi.x,hi.y),hi.z);
    float tt=te;vec3 h=p+d*tt;
    for(int i=0;i<14;i++){float g=sd(h);if(abs(g)<6e-5)break;tt-=max(g,-tt*.5);h=p+d*tt;}
    p=h;n=nor(p);col+=pasa*canto(p,n);
    vec3 r=refract(d,-n,1.49);float c=max(0.,dot(d,n)),F=.0387+.9613*pow(1.-c,5.);
    if(dot(r,r)>.1&&(k==3||F<.5)){col+=pasa*(1.-F)*ent(p,r);al=1.-dot(pasa,vec3(.333))*(1.-F);
      // en el estudio: si sale hacia la pared se ve la pared, y si sale de lado, lo oscuro
      if(estudio>.5)al=1.-(1.-al)*.9*smoothstep(.35,.9,r.x*vr0.y+r.y*vr1.y+r.z*vr2.y);
      pasa=vec3(0);break;}
    d=reflect(d,n);pasa*=vec3(.985,.99,1.);
  }
  return vec4(col,al)*vis*vve.w;
#endif
  return vec4(0);
}
void main(){
  vec4 c=vec4(0);
  const vec2 o[4]=vec2[4](vec2(.125,.375),vec2(-.375,.125),vec2(.375,-.125),vec2(-.125,-.375));
  // la cara se mira una o cuatro veces; la orilla de las que están cerca, ocho más, que es donde el
  // vidrio hace ruido. Todas pasan por el mismo renglón, para que el programa se compile rápido
  bool una=muestras<1.5||estudio>.5;int n=una?1:4,van=n;float orilla=0.;
  for(int i=0;i<12;i++){
    if(i>=van)break;
    vec2 e=vec2(0);
    if(i<n){if(!una)e=o[i];}
    else{int j=i-n;vec2 a=o[j&3];e=vec2(a.y,-a.x);e=j<4?e*.62:una?a:e*1.2;}
    c+=mira(q+e);
    if(i<n)orilla=max(orilla,fina);
    if(i==n-1&&orilla>.5&&(estudio>.5||fract(vex.z)>.1))van=n+8;
  }
  c/=float(van);
  if(c.a+c.r+c.g+c.b<=.0005)discard;
  sale=c;
}`

export const TAM = { w: 0.172, h: 0.298, g: 0.046, esq: 0.03, bis: 0.0095 }
export const ANILLO = 2.06
const F = 36

/** El giro que mira hacia afuera del planeta en el ángulo `a` (y se inclina `x` hacia atrás). */
export const deFrente = (a, x = 0, z = 0) => {
  const c = Math.cos(a), s = Math.sin(a), cx = Math.cos(x), sx = Math.sin(x)
  let X = [c, s, 0], Y = [-s * cx, c * cx, sx], Z = [s * sx, -c * sx, cx]
  if (z) {
    const cz = Math.cos(z), sz = Math.sin(z)
    ;[X, Z] = [X.map((v, i) => v * cz + Z[i] * sz), Z.map((v, i) => v * cz - X[i] * sz)]
  }
  return [X, Y, Z]
}

export function creaPlacas(gl) {
  const metal = programa(gl, VERT, '#define PURO_METAL\n' + FRAG)
  let vidrio = null
  const atlas = textura(gl)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
  const vao = gl.createVertexArray(), b = gl.createBuffer(), MAX = 80, d = new Float32Array(MAX * F)
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, b)
  gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW)
  for (let i = 0; i < 9; i++) gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, i * 16), gl.vertexAttribDivisor(i, 1)
  gl.bindVertexArray(null)
  const esquinas = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])))

  /** Dónde cae en la pantalla: su caja, en pixeles, o null si no se ve. */
  const caja = (k, s, sombra) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, atras = 0
    for (const [x, y, z] of esquinas) {
      const P = [0, 1, 2].map((i) => s.pos[i] + s.esc * ((x * s.w * s.R[0][i]) / 2 + (y * s.g * s.R[1][i]) / 2 + (z * s.h * s.R[2][i]) / 2))
      const q = proyecta(k, P)
      if (q.z < 0.02) { atras++; continue }
      x0 = Math.min(x0, q.x), x1 = Math.max(x1, q.x), y0 = Math.min(y0, q.y), y1 = Math.max(y1, q.y)
    }
    if (atras === 8) return null
    if (atras) return [0, 0, k.W, k.H] // está tan cerca que nos rodea: que se calcule en toda la pantalla
    if (sombra) {
      const m = 0.3 * Math.max(x1 - x0, y1 - y0)
      x0 -= m, y0 -= m, x1 += m, y1 += m
    }
    x0 = Math.max(0, x0 - 2), y0 = Math.max(0, y0 - 2), x1 = Math.min(k.W, x1 + 2), y1 = Math.min(k.H, y1 + 2)
    return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null
  }

  return {
    /** El programa del vidrio es el más pesado de todos y nada más hace falta en el portafolio: se pide aparte. */
    traeVidrio: () => (vidrio ||= programa(gl, VERT, FRAG)),
    /** Los pedazos de metal del aro. */
    metal: (n) => Array.from({ length: n }, (_, i) => ({ i, ...TAM, metal: 1, pos: [0, 0, 0], R: deFrente(0), esc: 1, luz: 1, alfa: 0 })),
    /** `los`: las placas a pintar. Cada una: pos, R, esc, w/h/g/esq/bis/mete, rect o tex, luz y alfa. */
    pinta(k, los, o) {
      const ven = []
      for (const s of los) {
        if (s.alfa <= 0) continue
        s.caja = caja(k, s, o.estudio)
        if (!s.caja) continue
        const v = resta(s.pos, k.ojo)
        s.z = -punto(v, k.atras)
        s.d = Math.hypot(...v)
        const c = proyecta(k, s.pos)
        s.x = c.x
        s.y = c.y
        ven.push(s)
      }
      ven.sort((x, y) => y.d - x.d)
      const { p, u } = los.some((s) => !s.metal) ? this.traeVidrio() : metal
      gl.useProgram(p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, atlas)
      gl.uniform1i(u.atlas, 0)
      gl.uniform1i(u.propia, 1)
      gl.uniform2f(u.tam, k.W, k.H)
      gl.uniform2f(u.corre, k.cx, k.cy)
      gl.uniform3fv(u.ojo, k.ojo)
      gl.uniformMatrix3fv(u.base, false, [...k.der, ...k.arr, ...k.atras])
      gl.uniform1f(u.f, k.f)
      gl.uniform3fv(u.sol, o.sol)
      gl.uniform1f(u.E, o.E)
      gl.uniform1f(u.fuerza, o.luz)
      gl.uniform1f(u.cielo, o.cielo ?? 1)
      gl.uniform1f(u.muestras, o.muestras ?? 1)
      gl.uniform1f(u.estudio, o.estudio ? 1 : 0)
      gl.uniform1f(u.barre, o.barre ?? -99)
      gl.uniform1f(u.claro, o.claro ?? 1)
      luces(gl, u, o)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      const echa = (l) => {
        l.forEach((s, n) => {
          const e = s.esc, q = n * F, r = s.rect || [0, 0, 1, 1], ancho = s.pix || 1000
          d.set(s.caja, q)
          // con `propia` una placa del anillo se va volviendo su versión viva, dibujada en grande
          const mez = s.propia && !s.tex ? s.mez || 0 : 0, pix = (s.w * e * k.f) / Math.max(0.05, s.z)
          for (let i = 0; i < 3; i++) d.set([...s.R[i], i === 2 ? s.metal || 0 : i ? Math.max(0, Math.log2(((s.pix || 700) / Math.max(1, pix)) * 0.8)) : mez], q + 4 + i * 4)
          d.set([(s.w * e) / 2, (s.g * e) / 2, (s.h * e) / 2, s.esq * e], q + 16)
          d.set(r, q + 20)
          // cuántos puntos de la imagen caben en un pixel: de ahí sale qué tan suavizada se lee
          d.set([s.luz, Math.max(0, Math.log2((ancho / Math.max(1, pix)) * 0.8)), (s.tex ? 1 : 0) + (pix > 130 * (k.H / 800) ? 0.25 : 0), s.bis * e], q + 24)
          d.set([...s.pos, s.alfa], q + 28)
          d.set([...(s.liso || [0, 0, 0]), s.lisa || 0], q + 32)
        })
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, l.length * F)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.length)
      }
      // van de lejos a cerca; las que traen su propia imagen cortan la tanda
      let tanda = []
      for (const s of ven) {
        if (s.tex || (s.propia && s.mez > 0)) {
          if (tanda.length) echa(tanda), (tanda = [])
          gl.activeTexture(gl.TEXTURE1)
          gl.bindTexture(gl.TEXTURE_2D, s.tex || s.propia)
          echa([s])
        } else tanda.push(s)
      }
      if (tanda.length) echa(tanda)
      gl.bindVertexArray(null)
      gl.disable(gl.BLEND)
      return ven
    },
  }
}

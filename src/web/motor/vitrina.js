// La vitrina de los trabajos (herramientas/3d/vitrina.py): una repisa con un hueco por trabajo. Son dos fotos iguales,
// una apagada y otra prendida; cada hueco pasa de una a otra por su cuenta, y en su celular va la página de verdad.
import { homografia } from '../perspectiva.js'
import { cuantosPasos, enfoca, inversa } from './foto.js'
import { llena, PANTALLA, programa } from './gl.js'

const N = 4
const cada = (f) => Array.from({ length: N }, (_, i) => f(i)).join('')
const FRAG = `in vec2 v;out vec4 sale;
uniform sampler2D no,si,prof,mini,${Array.from({ length: N }, (_, i) => `b${i},p${i}`).join(',')};
uniform vec2 tam,dim,corre;uniform vec3 vista;uniform float luces[${N}],hay,llega,haymini,asoma,foco,borra,muesca[${N}],fino[${N}];uniform int pasos;
uniform vec4 hueco[${N}];uniform mat3 H[${N}];uniform vec3 mm[${N}],pl[${N}];uniform vec2 hoja[${N}];uniform vec4 liso[${N}];
float rr(vec2 p,vec2 b,float r){vec2 k=abs(p)-b+r;return min(max(k.x,k.y),0.)+length(max(k,0.))-r;}
void main(){
  vec2 p=(vec2(v.x,1.-v.y)*tam-vista.yz)/vista.x,q=p/dim;
  // mientras llega la foto buena, su miniatura
  vec3 chica=haymini>.5?textureLod(mini,clamp(p/dim,.01,.99),0.).rgb:vec3(0.);
  if(hay<.5){sale=vec4(chica*asoma,1.);return;}
  // recorre la profundidad de adelante hacia atrás hasta topar con algo; lo que está a la altura de las pantallas no se mueve
  if(pasos>0){
    float M=float(pasos);vec2 a=q-corre*(1.-foco),n=corre/M;float h=1.,z=textureLod(prof,a,0.).r,ha=1.,za=z;
    for(int i=0;i<pasos;i++){if(z>=h)break;ha=h;za=z;h-=1./M;a+=n;z=textureLod(prof,a,0.).r;}
    q=a-n*clamp((z-h)/max(1e-4,(z-h)+(ha-za)),0.,1.)*step(h,z);
  }
  vec2 g=clamp(q,.0008,.9992);float lod=max(0.,borra);
  // de quién es la luz de este punto: del hueco donde está; en la orilla del mueble, del que le queda más cerca
  float suma=0.,luz=0.;
  for(int i=0;i<${N};i++){vec2 k=max(hueco[i].xy-q,q-hueco[i].zw)*dim/((hueco[i].z-hueco[i].x)*dim.x);float d=length(max(k,0.)),w=max(k.x,k.y)<=0.?4e3:exp(-d*d*36.);suma+=w;luz+=w*luces[i];}
  luz/=max(suma,.35);
  vec3 c=textureLod(no,g,lod).rgb,s=textureLod(si,g,lod).rgb;c=sqrt(max(vec3(0.),mix(c*c,s*s,luz)));c=mix(chica,c,llega);
  vec2 pq=p/dim;
  ${cada((i) => `if(pq.x>hueco[${i}].x&&pq.x<hueco[${i}].z&&pq.y>hueco[${i}].y&&pq.y<hueco[${i}].w){vec3 e=H[${i}]*vec3(p,1.);vec2 u=e.xy/e.z,m=(u-.5)*mm[${i}].xy;float d=rr(m,mm[${i}].xy*.5,mm[${i}].z),w=fino[${i}],en=clamp(.5-d/w,0.,1.)*max(luces[${i}]*llega,liso[${i}].a);
  if(en>0.){
    float arr=u.y*mm[${i}].y,k=muesca[${i}]>2.5?length(vec2(m.x,arr-4.6))-1.75:rr(vec2(m.x,arr-5.9),vec2(9.6,2.75),2.75);
    vec2 f=clamp(u,.002,.998);float y=(f.y-hoja[${i}].x)/(hoja[${i}].y-hoja[${i}].x);
    vec3 x=y>0.&&y<1.?textureLod(p${i},vec2(f.x,clamp(y,.002,.998)),0.).rgb:textureLod(b${i},f,0.).rgb;
    x=mix(x,liso[${i}].rgb,liso[${i}].a);en*=mix(clamp(.5+k/w,0.,1.),1.,step(.999,liso[${i}].a));
    // lo que está enfrente del celular (el gato, la mancuerna) lo tapa
    vec2 o=vec2(3.,0.)/dim;float zz=max(textureLod(prof,q,0.).r,max(max(textureLod(prof,q+o.xy,0.).r,textureLod(prof,q-o.xy,0.).r),max(textureLod(prof,q+o.yx,0.).r,textureLod(prof,q-o.yx,0.).r)));
    en*=mix(1.-smoothstep(.012,.026,zz-dot(pl[${i}],vec3(q,1.)))*smoothstep(.03,.11,max(c.r,max(c.g,c.b))+.05),1.,step(.999,liso[${i}].a));
    c=mix(c,x+c*(1.-x)*.7,en);
  }}
`)}
  sale=vec4(c*asoma,1.);
}`

export function creaVitrina(gl) {
  const { p, u } = programa(gl, PANTALLA, FRAG)
  return {
    N,
    /** El mueble completo y centrado entre `a` y `b`, que son el título y el botón (pixeles del lienzo). */
    camara(L, W, a, b, ancho) {
      const [x0, y0, x1, y1] = L.mueble, s = Math.min((W * ancho) / ((x1 - x0) * L.w), (b - a) / ((y1 - y0) * L.h))
      return { s, ox: W / 2 - ((x0 + x1) / 2) * L.w * s, oy: (a + b) / 2 - ((y0 + y1) / 2) * L.h * s }
    },
    /** De esa toma, `k` de camino a meterse en la pantalla `i`, hasta que tapa todo. */
    mete(cam, L, i, W, H, k) {
      const e = L.esq[i], x0 = Math.max(e[0][0], e[3][0]), x1 = Math.min(e[1][0], e[2][0]), y0 = Math.max(e[0][1], e[1][1]), y1 = Math.min(e[2][1], e[3][1])
      const s1 = Math.max(W / ((x1 - x0) * 0.95), H / ((y1 - y0) * 0.9)), P = [(x0 + x1) / 2, (y0 + y1) / 2]
      const s = Math.exp(Math.log(cam.s) + (Math.log(s1) - Math.log(cam.s)) * k), v = 1 - k * k * (3 - 2 * k)
      const px = cam.ox + P[0] * cam.s, py = cam.oy + P[1] * cam.s
      return { s, ox: W / 2 + (px - W / 2) * v - P[0] * s, oy: H / 2 + (py - H / 2) * v - P[1] * s }
    },
    /** `cel`: las cuatro superficies ({ tex, barra, rect, mm, muesca }); `luces`: cuánto lleva prendido cada hueco. */
    pinta(L, W, H, { cam, cel, luces, liso, asoma, corre, reloj }) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, W, H)
      gl.disable(gl.BLEND)
      gl.useProgram(p)
      const pon = (n, t, l) => (gl.activeTexture(gl.TEXTURE0 + n), gl.bindTexture(gl.TEXTURE_2D, t || null), gl.uniform1i(l, n))
      pon(0, L.no, u.no)
      pon(1, L.si, u.si)
      pon(2, L.prof, u.prof)
      pon(3 + N * 2, L.mini, u.mini)
      cel.forEach((c, i) => (pon(3 + i * 2, c.barra, u[`b${i}`]), pon(4 + i * 2, c.tex, u[`p${i}`])))
      L.inversas ||= new Float32Array(L.esq.flatMap((e) => [...inversa(homografia(1, 1, e))]))
      gl.uniform2f(u.tam, W, H)
      gl.uniform2f(u.dim, L.w, L.h)
      gl.uniform3f(u.vista, cam.s, cam.ox, cam.oy)
      gl.uniform2f(u.corre, corre[0], corre[1])
      gl.uniform1i(u.pasos, cuantosPasos(L, cam, corre))
      gl.uniform1f(u.hay, L.si ? 1 : 0)
      gl.uniform1f(u.llega, enfoca(L, reloj, !!L.si))
      gl.uniform1f(u.haymini, L.mini ? 1 : 0)
      gl.uniform1f(u.asoma, asoma)
      gl.uniform1f(u.foco, L.foco)
      gl.uniform1f(u.borra, Math.log2((L.ancho || L.w) / L.w / cam.s) - 0.6)
      gl.uniform1fv(u.luces, luces)
      gl.uniform1fv(u.fino, L.esq.map(([a, b], i) => cel[i].mm[0] / (Math.hypot(b[0] - a[0], b[1] - a[1]) * cam.s))) // cuántos milímetros mide un pixel en cada pantalla
      gl.uniform1fv(u.muesca, cel.map((c) => c.muesca))
      gl.uniform4fv(u.hueco, L.huecos.flat())
      gl.uniformMatrix3fv(u.H, false, L.inversas)
      gl.uniform3fv(u.mm, cel.flatMap((c) => c.mm))
      gl.uniform3fv(u.pl, L.pl.flat())
      gl.uniform2fv(u.hoja, cel.flatMap((c) => [c.rect[1], c.rect[3]]))
      gl.uniform4fv(u.liso, liso.flat())
      gl.bindVertexArray(null)
      llena(gl)
    },
  }
}

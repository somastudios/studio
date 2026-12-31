// El cable (herramientas/3d/cerebro.py): enredado es un cerebro; ordenado es el aro de Soma. No hay ni un cuadro
// guardado. Cada foto trae un mapa que dice en qué parte del cable cae cada punto, y con eso se dibuja solo, se
// retira y le corre luz por dentro.
import { llena, PANTALLA, programa, textura } from './gl.js'
import { abreFoto, turno } from '../fila.js'

const FRAG = `in vec2 v;out vec4 sale;
uniform sampler2D ft,fd,bt,bd,zt;
uniform vec4 caja;uniform vec2 tam,mira;uniform float nivel,u,alfa,luz,cola,cimbra,modo,hora,viento;
// la luz que va pasando por adentro. Se mira en cuatro puntos y se promedia: así no salpica donde el cable se amontona
float paso(sampler2D d,vec2 q,float baja){
  float g=0.;vec2 o=.42/vec2(textureSize(d,0));
  for(int i=0;i<4;i++){vec4 m=textureLod(d,q+o*vec2(i&1,i>>1)*2.-o,0.);float e=luz-m.r+baja;g+=smoothstep(-.010,.0,e)*exp(-max(e,0.)*cola)*m.g*m.g;}
  return g*.25;
}
// lo que ya nació de esta foto
vec4 capa(sampler2D t,sampler2D d,vec2 q,float baja){
  vec4 c=textureLod(t,q,nivel);
  if(c.a<.003||(u>1.&&luz<-1.))return c;
  float s=textureLod(d,q,0.).r-baja,e=luz-s;
  if(u<1.)c*=smoothstep(-.002,.010,u-s);
  // nada más cerca de la luz se hace la cuenta fina
  if(luz>-1.&&e>-.02&&e*cola<5.&&c.r>.2)c.rgb=mix(c.rgb,vec3(1.,.93,.70)*c.a,paso(d,q,baja)*.92*smoothstep(.22,.80,c.r)); // adentro, donde está oscuro, casi no se nota
  return c;
}
void main(){
  vec2 p=vec2(v.x,1.-v.y)*tam,q=(p-caja.xy)/caja.zw;
  float h=max(0.,1.-q.y);q.x-=cimbra*h*h;
  if(q.x<.001||q.x>.999||q.y<.001||(modo>.5&&q.y>.999)){sale=vec4(0.);return;}
  if(modo>2.5){
    // el letrero del final: la planta se mece con el aire (más, lo que más cuelga) y crece de la raíz a la punta
    vec3 l=textureLod(bt,q,0.).rgb*clamp((luz-q.x*1.6)*5.,0.,1.);
    if(textureLod(ft,q,5.).a<.002){sale=vec4(l,0.)*alfa;return;} // ni una hoja cerca
    vec4 m=textureLod(fd,q,0.);
    vec2 o=vec2(sin(hora*1.1+q.x*9.+q.y*3.),.35*sin(hora*.8+q.x*7.))*viento;
    vec2 w=q+o*max(m.g,textureLod(fd,q+o*.5,0.).g)*step(m.b,.5);
    vec4 n=textureLod(fd,w,0.),x=textureLod(ft,w,nivel);
    // cada foco prende cuando le toca; apagado se queda en brasa
    float pr=luz-n.r*1.6,si=n.b>.5?mix(.10,1.,smoothstep(0.,.06,pr)*(1.-.35*smoothstep(.06,.10,pr)*smoothstep(.16,.11,pr))):1.;
    if(n.b<.5)x*=smoothstep(-.004,.016,u-n.r)*min(1.,.25+luz);
    sale=vec4(x.rgb*si+l*(1.-x.a*.55),x.a)*alfa;return;
  }
  if(modo>1.5){sale=textureLod(ft,q,nivel)*alfa;return;}
  // el tallo sigue derecho hasta donde acabe la pantalla
  float baja=max(0.,q.y-.996);q.y=min(q.y,.996);
  if(modo<.5)q+=mira*(textureLod(zt,q,0.).r-.5)*step(baja,0.);
  vec4 a=capa(ft,fd,q,baja*.03);
  if(modo<.5&&a.a<.995)a+=capa(bt,bd,q,baja*.03)*(1.-a.a);
  sale=a*alfa;
}`

export function creaCable(gl) {
  const { p, u } = programa(gl, PANTALLA, FRAG)
  const T = {}
  const sube = (im, dato, mip) => {
    const t = textura(gl, { mip: !!mip })
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
    if (dato) for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST)
    if (mip) gl.generateMipmap(gl.TEXTURE_2D)
    t.ancho = im.width
    im.close()
    return t
  }
  const foto = (w) => ({ premultiplyAlpha: 'premultiply', resizeWidth: Math.max(32, Math.round(w)), resizeQuality: 'high' })
  let trae = null
  return {
    /** El letrero del final: la planta con sus focos, la luz que echan y el mapa de cuándo nace cada hoja. `ancho`: a cuánto se va a ver. */
    traeFinal(L, base, fin, ancho, urge) {
      return (L.va ||= (async () => {
        const [p, l, m] = await Promise.all([abreFoto(`${base}final/planta${fin}.webp`, foto(Math.min(L.w, ancho))), abreFoto(`${base}final/lumbre${fin}.webp`), abreFoto(`${base}final/mapa${fin}.webp`)])
        await turno(urge)
        L.planta = sube(p, false, true)
        await turno(urge)
        L.lumbre = sube(l)
        L.mapa = sube(m, true)
      })().catch(() => void setTimeout(() => (L.va = null), 4000)))
    },
    listo: false,
    /** Las miniaturas del cerebro y del aro (lienzos): es lo que se ve si la señal está mala. */
    minis: (cer, aro) => {
      const chica = (c) => {
        const t = textura(gl)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
        t.ancho = c.width
        return t
      }
      if (cer) T.cerebrito = chica(cer)
      if (aro) T.arito = chica(aro)
    },
    /** Baja sus fotos. `m`: a qué ancho se van a ver el cerebro, el aro y el punto. `t`: '-t' para las de teléfono. */
    trae(base, m, urge, t = '') {
      return (trae ||= (async () => {
        const [g, p] = t ? [760, 340] : [1300, 620], de = [['frente', foto(Math.min(g, m.cerebro))], ['frente-d'], ['fondo', foto(Math.min(g, m.cerebro))], ['fondo-d'], ['cerca'], ['aro', foto(Math.min(g, m.aro))], ['aro-d'], ['punto', foto(Math.min(p, m.punto))]]
        const todo = await Promise.all(de.map(async ([n, o]) => [n, await abreFoto(`${base}cerebro/${n}${o ? t : ''}.webp`, o)]))
        for (const [n, im] of todo) {
          await turno(urge)
          T[n] = sube(im, n.endsWith('-d'))
        }
        this.listo = true
      })().catch(() => void setTimeout(() => (trae = null), 4000)))
    },
    /** Lo pinta encima de lo que haya. Cada cosa: { que, x, y, w, h (pixeles del lienzo), u, alfa, luz, cola, cimbra, mira }. */
    pinta(W, H, cosas) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, W, H)
      gl.useProgram(p)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.enable(gl.SCISSOR_TEST)
      gl.bindVertexArray(null)
      gl.uniform2f(u.tam, W, H)
      const pon = (n, t, l) => (gl.activeTexture(gl.TEXTURE0 + n), gl.bindTexture(gl.TEXTURE_2D, t || null), gl.uniform1i(l, n))
      for (const c of cosas) {
        if (!(c.alfa > 0) || !(c.u > 0)) continue
        const cer = c.que === 'cerebro', x0 = Math.max(0, Math.floor(c.x - c.w * 0.1)), x1 = Math.min(W, Math.ceil(c.x + c.w * 1.1)), y0 = Math.max(0, Math.floor(c.y)), y1 = cer ? H : Math.min(H, Math.ceil(c.y + c.h))
        if (x1 <= x0 || y1 <= y0) continue
        gl.scissor(x0, H - y1, x1 - x0, y1 - y0) // nomás donde cae
        const F = c.L // el letrero del final trae sus propias fotos
        if (!F && !T[cer ? 'frente' : c.que]) continue // todavía no llega
        pon(0, F ? F.planta : cer ? T.frente : T[c.que], u.ft)
        pon(1, F ? F.mapa : cer ? T['frente-d'] : T['aro-d'], u.fd)
        pon(2, F ? F.lumbre : T.fondo, u.bt)
        pon(3, T['fondo-d'], u.bd)
        pon(4, T.cerca, u.zt)
        gl.uniform4f(u.caja, c.x, c.y, c.w, c.h)
        gl.uniform1f(u.nivel, Math.max(0, Math.log2(((F ? F.planta : cer ? T.frente : T[c.que])?.ancho || 1) / c.w)))
        gl.uniform2f(u.mira, c.mira?.[0] || 0, c.mira?.[1] || 0)
        gl.uniform1f(u.u, c.u >= 1 ? 2 : c.u)
        gl.uniform1f(u.alfa, c.alfa)
        gl.uniform1f(u.luz, c.luz ?? -9)
        gl.uniform1f(u.cola, c.cola || 16)
        gl.uniform1f(u.cimbra, c.cimbra || 0)
        gl.uniform1f(u.hora, c.hora || 0)
        gl.uniform1f(u.viento, c.viento || 0)
        gl.uniform1f(u.modo, F ? 3 : cer ? 0 : c.que === 'aro' ? 1 : 2)
        llena(gl)
      }
      gl.disable(gl.SCISSOR_TEST)
      gl.disable(gl.BLEND)
      gl.activeTexture(gl.TEXTURE0)
    },
  }
}

// El planeta y el polvo de su anillo. Es la misma cuenta que hace Blender: un mar que refleja, nubes de
// foto de satélite con su relieve y su sombra, y la atmósfera calculada rayo por rayo.
import { abre, llena, PANTALLA, programa, textura } from './gl.js'

const RA = 1.045, HR = 0.0068, HM = 0.0024 // hasta dónde llega el aire, y qué tan rápido se adelgaza
export const PISO = -0.312

const FRAG = `
in vec2 v;out vec4 sale;
uniform vec2 tam,corre;uniform vec3 ojo,sol,rell,mar;uniform mat3 base;uniform float f,E,giro,luz,gira,radio,cuanto,cielo,prende,noche,canto;uniform vec4 plana;
uniform sampler2D nubes,aire,bandas,brillos,suaves;
const float PI=3.14159265,Ra=${RA},HR=${HR},HM=${HM};
vec2 cruza(vec3 o,vec3 d,float r){float b=dot(o,d),h=b*b-dot(o,o)+r*r;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
vec2 mapa(vec3 n){return vec2((atan(n.y,n.x)-giro)/(2.*PI),acos(clamp(n.z,-1.,1.))/PI);}
float nube(vec3 n,float k){return textureLod(nubes,mapa(n),k).r;}
float tapa(float t){return smoothstep(.02,.62,t)*.98;}
// el polvo: bandas, hilos finos y la luz que le cae de cada pantalla
vec4 polvo(vec3 o,vec3 d){
  float t=(${PISO}-o.z)/d.z;if(t<=0.)return vec4(0);
  vec3 p=o+d*t;float r=length(p.xy);if(r<1.38||r>2.95)return vec4(0);
  vec2 b=texture(bandas,vec2((r-1.38)/1.57,.5)).rg;
  float bl=dot(p,sol),q=sqrt(max(0.,dot(p,p)-bl*bl)),ve=bl>0.?1.:smoothstep(.985,1.02,q);
  float mu=dot(d,sol),k=.66,fase=.25+.75*(1.-k*k)/pow(1.+k*k-2.*k*mu,1.5);
  float hay=cuanto/.34,a=clamp((cuanto*b.r/max(.12,abs(d.z))+b.g*1.15*hay)*.34,0.,.85);
  vec3 col=vec3(.80,.88,1.)*(E*.055*fase*ve)*a*cielo;
  float dy=r-radio;vec3 ll=abs(dy)<.6?texture(brillos,vec2((atan(p.x,-p.y)-gira)/(2.*PI),dy/1.2+.5)).rgb:vec3(0);
  return vec4(col+ll*luz*(.05*hay+.55*a),a);
}
void main(){
  vec3 d=normalize(base*vec3((v.x-.5)*tam.x-corre.x,(v.y-.5)*tam.y+corre.y,-f));vec3 o=ojo;
  vec4 col=vec4(0);
  vec2 s=cruza(o,d,1.),A=cruza(o,d,Ra);
  float px=1./f;bool toca=s.x>0.&&s.x<1e8;
  vec4 po=polvo(o,d);float tp=d.z!=0.?(${PISO}-o.z)/d.z:1e9;
  vec3 luzAire=vec3(0),pasa=vec3(1);
  if(A.y>0.&&A.x<1e8){
    // el aire: se camina por dentro y se junta la luz que rebota hacia acá
    float t0=max(A.x,0.),t1=toca?s.x:A.y;
    const int N=PASOS;float ds=(t1-t0)/float(N);
    vec3 bR=vec3(.046,.108,.265)/HR*vec3(.62,.86,1.12);float bM=.022/HM,oR=0.,oM=0.;vec3 sR=vec3(0),sM=vec3(0);
    for(int i=0;i<N;i++){
      vec3 p=o+d*(t0+ds*(float(i)+.5));float r=length(p),h=max(0.,r-1.),dR=exp(-h/HR)*ds,dM=exp(-h/HM)*ds;oR+=dR;oM+=dM;
      float bl=dot(p,sol),q=sqrt(max(0.,r*r-bl*bl)),ve=bl>0.?1.:smoothstep(.997,1.004,q);
      if(ve>0.){vec2 a=texture(aire,vec2((bl/r+.35)/1.35,sqrt(h/(Ra-1.)))).rg;vec3 T=exp(-(bR*(oR+a.r)+bM*1.1*(oM+a.g)))*ve;sR+=T*dR;sM+=T*dM;}
    }
    float mu=dot(d,sol),k=.78,fR=3./(16.*PI)*(1.+mu*mu),fM=3./(8.*PI)*((1.-k*k)*(1.+mu*mu))/((2.+k*k)*pow(1.+k*k-2.*k*mu,1.5));
    luzAire=E*cielo*(sR*bR*fR+sM*bM*fM);pasa=exp(-(bR*oR+bM*1.1*oM));
  }
  // la orilla del planeta, suave
  float cerca=length(cross(o,d)),lado=dot(o,d)<0.?1.:0.;
  float borde=clamp((1.-cerca)/(px*max(1.,-dot(o,d)))+.5,0.,1.)*lado;
  if(borde>0.){
    float t=toca?s.x:-dot(o,d);vec3 n=normalize(o+d*t);vec3 V=-d;float nv=max(.04,dot(n,V)),nl=dot(n,sol);
    vec2 q=mapa(n);vec2 T=vec2(textureSize(nubes,0));
    float k=max(0.,log2(T.x/(2.*PI)*t*px/mix(1.,sqrt(nv),.7)));
    float c=textureLod(nubes,q,k).r;
    // el relieve de las nubes sale de qué tan rápido cambia el mapa
    float e=exp2(k)/T.x,ey=exp2(k)/T.y,cl=max(.08,length(n.xy));
    float gu=(textureLod(nubes,q+vec2(e,0),k).r-textureLod(nubes,q-vec2(e,0),k).r)/(2.*e)/(2.*PI*cl);
    float gv=(textureLod(nubes,q+vec2(0,ey),k).r-textureLod(nubes,q-vec2(0,ey),k).r)/(2.*ey)/PI;
    vec3 tu=vec3(-n.y,n.x,0.)/cl,tv=cross(n,tu)*-1.;
    vec3 m=normalize(n-.85*.012*(tu*gu+tv*gv));
    float ca=tapa(c);
    // la sombra de las nubes sobre el mar
    float som=1.-tapa(nube(normalize(n+(sol-n*nl)/max(nl,.06)*.0032),k));
    vec3 S=vec3(1.,.97,.93)*E*cielo;
    vec3 H=normalize(sol+V);float nh=max(0.,dot(n,H)),a2=.05,D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)),nl0=max(0.,nl);
    float kk=.28,G=1./((nl0*(1.-kk)+kk)*(nv*(1.-kk)+kk))*.25,F=.0092+.984*pow(1.-max(0.,dot(H,V)),5.);
    vec3 agua=(mar/PI*nl0+D*G*F*nl0)*S*som;
    vec3 nu=vec3(.88,.90,.94)/PI*max(0.,dot(m,sol))*smoothstep(-.02,.06,nl)*S;
    vec3 re=vec3(.30,.52,1.)*noche;
    agua+=mar/PI*re*max(0.,dot(n,rell));nu+=vec3(.88,.90,.94)/PI*re*max(0.,dot(m,rell)*.8+.2);
    // lo que alcanza a pintar el anillo en el lado de la noche
    float g=(atan(n.x,-n.y)-gira)/(2.*PI);vec3 an=texture(suaves,vec2(g,.5)).rgb*7.;
    float la=1.-abs(n.z);nu+=an/7.*luz*.020*la*la;agua+=an/7.*luz*mar*.012*la*la;
    vec3 su=mix(agua,nu,ca);
    col=vec4((su*pasa+luzAire)*borde,borde);
    if(borde<1.)col+=vec4(luzAire*(1.-borde),(1.-dot(pasa,vec3(.333)))*(1.-borde));
  }else col=vec4(luzAire,1.-dot(pasa,vec3(.333)));
  // de lejos es el punto del logo
  if(plana.a>0.)col=mix(col,vec4(plana.rgb*borde,borde),plana.a);
  // el polvo va detrás o delante, según a cuál se llega primero; y el aire también cuenta como planeta: si no, en la
  // orilla el polvo saltaba de atrás a adelante y se veía en escalerita
  if(po.a+po.r+po.b>0.){float tpl=borde>0.||A.y>0.&&A.x<1e8?-dot(o,d):1e9;col=tp<tpl?vec4(po.rgb+col.rgb*(1.-po.a),po.a+col.a*(1.-po.a)):vec4(col.rgb+po.rgb*(1.-col.a),col.a+po.a*(1.-col.a));}
  // el disco como horizonte: en su lugar no se ve lo que va detrás del lienzo
  if(canto>0.&&tp>0.){float r=length((o+d*tp).xy),an=2.*px*tp/max(.05,abs(d.z));col.a=max(col.a,canto*smoothstep(2.95+an,2.95-an,r));}
  sale=col*prende;
}`

// lo que cada pantalla le echa al polvo que tiene cerca, visto desde el anillo: no depende de cuánto haya girado
const BRILLO = `in vec2 v;out vec4 s;uniform sampler2D colores;uniform float radio;const float PI=3.14159265;
void main(){float g=v.x*CUANTOS,dy=(v.y-.5)*1.2;vec3 ll=vec3(0);
for(int i=-2;i<=2;i++){float j=floor(g+.5)+float(i),dx=(g-j)*2.*PI*radio/CUANTOS;vec3 c=texelFetch(colores,ivec2(int(mod(j,CUANTOS)),0),0).rgb;ll+=c*(exp(-(dx*dx+dy*dy*.4)/.026)+.16*exp(-(dx*dx+dy*dy)/.14));}
s=vec4(ll,1);}`
const medio = (() => {
  // cuánto aire hay entre un punto y el sol, para no calcularlo mil veces por cuadro
  const W = 128, H = 48, d = new Float32Array(W * H * 2)
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const c = (i / (W - 1)) * 1.35 - 0.35, h = (j / (H - 1)) ** 2 * (RA - 1), r = 1 + h
      const b = r * c, t = -b + Math.sqrt(Math.max(0, b * b - r * r + RA * RA)), n = 60
      let a = 0, m = 0
      for (let k = 0; k < n; k++) {
        const s = ((k + 0.5) / n) * t, q = Math.max(0, Math.sqrt(r * r + 2 * r * c * s + s * s) - 1)
        a += (Math.exp(-q / HR) * t) / n
        m += (Math.exp(-q / HM) * t) / n
      }
      d.set([Math.min(a, 60), Math.min(m, 60)], (j * W + i) * 2)
    }
  return { W, H, d }
})

/** Las bandas del polvo, iguales siempre: salen de una semilla. */
function bandas() {
  const N = 2048, d = new Uint8Array(N * 2)
  const az = (i) => ((s) => s - Math.floor(s))(Math.sin(i * 127.1 + 11.7) * 43758.5453)
  const ru = (x) => ((i, f) => ((f = f * f * (3 - 2 * f)), az(i) * (1 - f) + az(i + 1) * f))(Math.floor(x), x - Math.floor(x))
  const su = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x))
  const hr = [1.52, 1.66, 1.79, 1.905, 2.225, 2.31, 2.44, 2.6, 2.79], hf = [0.3, 0.55, 0.35, 0.95, 1, 0.4, 0.62, 0.34, 0.22]
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), r = 1.38 + 1.57 * t
    let b = 0.44 * ru(r * 9) + 0.3 * ru(r * 31 + 7) + 0.18 * ru(r * 110 + 3) + 0.08 * ru(r * 330)
    b = 0.12 + 0.88 * su(0.2, 0.86, b) ** 1.4
    b *= 0.42 * (1 - 0.86 * Math.exp(-(((r - 2.36) / 0.022) ** 2)) - 0.5 * Math.exp(-(((r - 1.74) / 0.012) ** 2)))
    b *= su(0, 0.22, t) * (1 - su(0.62, 1, t))
    let h = 0
    hr.forEach((q, k) => (h += hf[k] * (Math.exp(-(((r - q) / 0.0032) ** 2)) + 0.16 * Math.exp(-(((r - q) / 0.016) ** 2)))))
    d[i * 2] = Math.min(255, b * 255)
    d[i * 2 + 1] = Math.min(255, h * 200)
  }
  return { N, d }
}

export function creaPlaneta(gl, { pasos = 16, colores, cuadro }) {
  const cuantos = colores.length / 4
  const { p, u } = programa(gl, PANTALLA, FRAG.replace('PASOS', pasos).replaceAll('CUANTOS', cuantos.toFixed(1)))
  const tN = textura(gl, { repite: true, mip: true })
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]))
  gl.generateMipmap(gl.TEXTURE_2D)
  const tA = textura(gl), m = medio()
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, m.W, m.H, 0, gl.RG, gl.FLOAT, m.d)
  const tB = textura(gl, { mip: true }), b = bandas()
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, b.N, 1, 0, gl.RG, gl.UNSIGNED_BYTE, b.d)
  gl.generateMipmap(gl.TEXTURE_2D)
  const tC = textura(gl, { repite: true })
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cuantos, 1, 0, gl.RGBA, gl.FLOAT, colores)
  const pB = programa(gl, PANTALLA, BRILLO.replaceAll('CUANTOS', cuantos.toFixed(1))), brillos = cuadro(cuantos * 16, 40), tS = textura(gl, { repite: true })
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cuantos * 4, 1, 0, gl.RGBA, gl.FLOAT, null)
  gl.bindTexture(gl.TEXTURE_2D, brillos.t)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  const antes = new Float32Array(cuantos * 4).fill(-1), suaves = new Float32Array(cuantos * 16)
  let radioAntes = -1, version = 0
  /** El color de las pantallas alrededor, emparejado: lo que le llega al planeta de noche. */
  const empareja = (c) => {
    const n = cuantos * 4, lee = (x, q) => ((x = (((x * cuantos - 0.5) % cuantos) + cuantos) % cuantos), c[(Math.floor(x) % cuantos) * 4 + q] * (1 - (x % 1)) + c[((Math.floor(x) + 1) % cuantos) * 4 + q] * (x % 1))
    for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) {
      let s = 0
      for (let j = -3; j <= 3; j++) s += lee((i + 0.5) / n + j * 0.017 + 0.5 / cuantos, q)
      suaves[i * 4 + q] = s / 7
    }
  }
  return {
    async carga(url) {
      const im = await abre(url)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tN)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im)
      gl.generateMipmap(gl.TEXTURE_2D)
      const an = gl.getExtension('EXT_texture_filter_anisotropic')
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4)
      im.close?.()
    },
    /** Qué tan prendida está cada pantalla cambia lo que le cae al polvo y a las nubes. Devuelve en qué versión va: si es la misma, nada cambió. */
    colores(c, radio) {
      let igual = Math.abs(radio - radioAntes) < 1e-4
      for (let i = 0; igual && i < c.length; i++) igual = Math.abs(c[i] - antes[i]) < 2e-3
      if (igual) return version
      antes.set(c)
      radioAntes = radio
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tC)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cuantos, 1, gl.RGBA, gl.FLOAT, c)
      empareja(c)
      gl.bindTexture(gl.TEXTURE_2D, tS)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cuantos * 4, 1, gl.RGBA, gl.FLOAT, suaves)
      gl.bindTexture(gl.TEXTURE_2D, tC)
      gl.bindFramebuffer(gl.FRAMEBUFFER, brillos.f)
      gl.viewport(0, 0, brillos.w, brillos.h)
      gl.disable(gl.BLEND)
      gl.useProgram(pB.p)
      gl.uniform1i(pB.u.colores, 0)
      gl.uniform1f(pB.u.radio, radio)
      llena(gl)
      return ++version
    },
    pinta(k, o) {
      gl.useProgram(p)
      ;[tN, tA, tB, brillos.t, tS].forEach((t, i) => (gl.activeTexture(gl.TEXTURE0 + i), gl.bindTexture(gl.TEXTURE_2D, t)))
      gl.uniform1i(u.nubes, 0)
      gl.uniform1i(u.aire, 1)
      gl.uniform1i(u.bandas, 2)
      gl.uniform1i(u.brillos, 3)
      gl.uniform1i(u.suaves, 4)
      gl.uniform2f(u.tam, k.W, k.H)
      gl.uniform2f(u.corre, k.cx, k.cy)
      gl.uniform3fv(u.ojo, k.ojo)
      gl.uniformMatrix3fv(u.base, false, [...k.der, ...k.arr, ...k.atras])
      gl.uniform1f(u.f, k.f)
      gl.uniform3fv(u.sol, o.sol)
      gl.uniform3fv(u.rell, o.rell)
      gl.uniform3fv(u.mar, o.mar || [0.002, 0.04, 0.34])
      gl.uniform4fv(u.plana, o.plana || [0, 0, 0, 0])
      for (const x of ['E', 'giro', 'luz', 'gira', 'radio', 'cuanto', 'cielo', 'prende', 'noche', 'canto']) gl.uniform1f(u[x], o[x])
      llena(gl)
    },
  }
}

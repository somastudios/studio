// El planeta azul. De lejos es el punto del logo de Soma; de cerca tiene mar, huracanes y atmósfera.
// Es una esfera de verdad: gira, y el sol le pega desde el mismo lado que a la esquina.
import { abre, llena, PANTALLA, programa, textura } from './gl.js'

const FRAG = `
in vec2 v;out vec4 sale;
uniform vec2 tam,centro;uniform float radio,giro,ladeo,rueda,foto,hora,polvo,velo;uniform vec3 sol;uniform sampler2D nubes;uniform vec4 trueno;uniform vec3 fondo;
const float PI=3.14159265;
float azar(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// de un punto de la esfera a su lugar en el mapa
vec2 mapa(vec3 n){float cr=cos(rueda),sr=sin(rueda);n.xy=mat2(cr,-sr,sr,cr)*n.xy;float c=cos(ladeo),s=sin(ladeo);n=vec3(n.x,c*n.y+s*n.z,-s*n.y+c*n.z);return vec2(atan(n.x,n.z)/(2.*PI)+.5+giro,acos(clamp(n.y,-1.,1.))/PI);}
vec3 cielo(float d){return mix(vec3(.02,.10,.52),vec3(.30,.60,1.),d);}
void main(){
  vec2 p=(v*tam-centro)/radio;float r=length(p);vec3 col=fondo;
  float px=1./radio;
  if(r<1.+px){
    float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(p,z);
    float l=dot(n,sol);
    // las derivadas truenan en la costura del mapa: el nivel se saca de qué tan de lado se ve
    vec2 q=mapa(n);float nivel=log2(max(1.,float(textureSize(nubes,0).x)*px/(2.*PI)/max(z,.10)));
    vec3 t=textureLod(nubes,q,nivel).rgb;
    // el mismo mapa, tantito hacia el sol: lo que haya ahí le hace sombra a esto
    vec3 haciaSol=normalize(sol-n*l*.7);
    float s1=textureLod(nubes,mapa(normalize(n+haciaSol*.012)),nivel).g,s2=textureLod(nubes,mapa(normalize(n+haciaSol*.030)),nivel+.7).g;
    float dia=smoothstep(-.10,.42,l),luz=clamp(l*1.15+.04,0.,1.);
    vec3 mar=mix(vec3(.002,.012,.066),vec3(.006,.046,.185),t.b);
    vec3 h=normalize(sol+vec3(0,0,1));float br=max(0.,dot(n,h));
    float brillo=(pow(br,42.)*.34+pow(br,320.)*.85);
    float sombraMar=1.-.62*smoothstep(.15,.8,s2);
    vec3 abajo=mar*(luz*1.55*sombraMar+.03)+vec3(1.,.93,.80)*brillo*luz*sombraMar;
    float relieve=clamp((t.g-s1)*3.1-(s2-t.g)*.9,-1.,1.);
    float tapa=smoothstep(.02,.92,t.r);
    vec3 nube=mix(vec3(.30,.44,.72),vec3(1.12,1.09,1.04),clamp(.60+relieve*.80+t.g*.20,0.,1.))*(luz*1.75+.012);
    vec3 suelo=mix(abajo,nube,tapa);
    // el aire: entre más de lado se ve, más azul
    float aire=pow(1.-z,2.6);
    suelo=mix(suelo,cielo(aire)*luz*1.35,clamp(aire*.90+.045,0.,1.)*dia);
    // donde se mete el sol, una raya cálida
    suelo+=vec3(.62,.24,.05)*exp(-pow((l-.045)/.040,2.))*(.02+.16*tapa);
    suelo*=mix(.0,1.,smoothstep(-.16,.10,l));
    col=mix(vec3(.020,.215,1.),suelo,foto);
    col*=1.-smoothstep(1.-px,1.+px,r)*(1.-foto);
  }
  // la rayita de atmósfera que se ve desde afuera
  if(foto>.001&&r>1.-px*2.){
    vec3 n=vec3(p/max(r,1e-4),0.);float l=dot(n,sol);float dia=smoothstep(-.24,.30,l);
    float a=(r-1.)/.0145;
    vec3 aire=vec3(.62,.84,1.)*exp(-max(a,0.)*2.6)*.95+vec3(.10,.38,1.)*exp(-max(a,0.)*.80)*.62+vec3(.02,.10,.55)*exp(-max(a,0.)*.24)*.10;
    col=mix(col,col+aire*dia,smoothstep(1.-px,1.+px*1.5,r)*foto);
  }
  // el trueno: destello, y una onda que se abre. trueno = (qué tanto deslumbra, radio de la onda, su fuerza, calor)
  if(trueno.x+trueno.z>.001){
    float q=length((v-.5)*vec2(tam.x/tam.y,1.)-(centro/tam-.5)*vec2(tam.x/tam.y,1.));
    float ang=atan(p.y,p.x);
    float rayos=.72+.28*sin(ang*13.+sin(ang*5.)*2.)*sin(ang*7.+1.3);
    // blanco en el centro, azul alrededor, y el calor nada más en la orilla de los rayos
    vec3 frio=vec3(.20,.42,1.);
    col+=trueno.x*(vec3(1.)*exp(-q*q*22.)*4.2+frio*exp(-q*4.2)*2.1*rayos+vec3(1.,.42,.10)*exp(-q*6.5)*trueno.w*(1.4-rayos)*2.2+frio*exp(-q*1.5)*.16*trueno.x);
    float o=(q-trueno.y)/(.012+trueno.y*.05);
    col+=trueno.z*(vec3(.55,.76,1.)*exp(-o*o)*.9+vec3(.12,.30,1.)*exp(-max(0.,-o)*.30)*step(o,0.)*.22);
  }
  col*=1.-velo;
  col=1.-exp(-col*1.55);
  col=pow(col,vec3(1./2.2));
  col=mix(col,vec3(.039,.294,1.),(1.-foto)*step(r,1.)); // sin foto, el azul exacto del punto
  col+=(azar(v*tam+fract(hora)*61.)-.5)*polvo;
  sale=vec4(col,1.);
}`

/** Cuántos pixeles mide el radio del planeta, visto desde esa cámara. */
export const radioPx = (cam, H) => (cam.f * H) / Math.sqrt(cam.lejos ** 2 - 1)

export function creaPlaneta(gl) {
  const { p, u } = programa(gl, PANTALLA, FRAG)
  const t = textura(gl, { repite: true, mip: true })
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 128, 255]))
  gl.generateMipmap(gl.TEXTURE_2D)
  return {
    lista: false,
    async carga(url) {
      const im = await abre(url)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
      gl.generateMipmap(gl.TEXTURE_2D)
      im.close?.()
      this.lista = true
    },
    /** `e`: { x, y, radio } en pixeles del lienzo, con y hacia abajo; `foto`: 0 es el punto, 1 el planeta. */
    pinta(e, W, H, hora) {
      gl.useProgram(p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.uniform2f(u.tam, W, H)
      gl.uniform2f(u.centro, e.x, H - e.y)
      gl.uniform1f(u.radio, Math.max(0.5, e.radio))
      gl.uniform1f(u.giro, e.giro || 0)
      gl.uniform1f(u.ladeo, e.ladeo ?? 0.9)
      gl.uniform1f(u.rueda, e.rueda || 0)
      gl.uniform1f(u.foto, this.lista ? (e.foto ?? 1) : Math.min(e.foto ?? 1, 0))
      gl.uniform1f(u.hora, hora || 0)
      gl.uniform1f(u.polvo, e.polvo ?? 0.022)
      gl.uniform1f(u.velo, e.velo || 0)
      gl.uniform3fv(u.sol, e.sol || SOL)
      gl.uniform4f(u.trueno, ...(e.trueno || [0, 0, 0, 0]))
      gl.uniform3f(u.fondo, ...(e.fondo || [0, 0, 0]))
      gl.uniform1i(u.nubes, 0)
      llena(gl)
    },
  }
}

const norma = (a) => {
  const l = Math.hypot(...a)
  return a.map((x) => x / l)
}
/** De dónde viene el sol, visto desde la cámara: derecha, arriba y un poco de frente. Es el mismo de Blender. */
export const SOL = norma([0.78, 0.46, 0.36])

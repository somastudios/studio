// Los celulares del anillo: doce modelos de los que trae la gente, con sus medidas en milímetros. No son
// mallas: a cada pixel se le lanza un rayo contra la forma exacta, así se ven nítidos de lejos y a pantalla
// completa. El metal, el vidrio y las cámaras reflejan las mismas luces que el planeta.
import { abre, programa, textura, pide } from './gl.js'
import { proyecta, punto, resta } from './camara.js'
import { M, MM } from './formas.js'

const lin = (h) => [1, 3, 5].map((k) => (parseInt(h.slice(k, k + 2), 16) / 255) ** 2.2)

/** De un nombre de modelo, sus dos colores (marco y espalda) y sus señas, a lo que necesita el pintor. */
export function celular(m, marco, espalda, { funda = 0, roto = 0 } = {}) {
  const d = M[m], f = funda * MM
  return {
    modelo: m, w: d.w * MM + 2 * f, h: d.h * MM + 2 * f, g: d.g * MM + 1.4 * f, esq: d.esq * MM + f, bis: Math.min(d.bis * MM + f * 0.8, (d.g * MM + 1.4 * f) * 0.49),
    m0: [d.bisel[0] * MM, d.bisel[1] * MM, d.bisel[2] * MM, d.rp * MM],
    m1: [d.muesca, 0, d.aro * MM + f, roto],
    m2: [...lin(marco), funda ? 0.8 : d.rug],
    m3: [...lin(espalda), d.cam + (funda ? 0.8 : d.rugA)],
  }
}

const VERT = `
layout(location=0) in vec4 caja;layout(location=1) in vec4 r0;layout(location=2) in vec4 r1;layout(location=3) in vec4 r2;layout(location=4) in vec4 med;layout(location=5) in vec4 rect;layout(location=6) in vec4 ex;layout(location=7) in vec4 ve;layout(location=8) in vec4 li;layout(location=9) in vec4 m0;layout(location=10) in vec4 m1;layout(location=11) in vec4 m2;layout(location=12) in vec4 m3;
uniform vec2 tam;out vec2 q;flat out vec4 vr0,vr1,vr2,vmed,vrect,vex,vve,vli,v0,v1,v2,v3,visla;
const float mm=${MM.toFixed(5)};
#define MED med.xyz
#define ARO m1.z
#define CAM floor(m3.w)
// dónde van las cámaras: centro, medio tamaño y redondez de su isla (en milímetros, desde la orilla de arriba)
void isla(out vec2 c,out vec2 s,out float r){
  float W=MED.x-(ARO>1.6*mm?ARO:0.),H=MED.z-(ARO>1.6*mm?ARO:0.),k=CAM;
  if(k<1.5){s=vec2(18.4,18.8);r=9.;c=vec2(W/mm-21.5,H/mm-22.);}
  else if(k<2.5){s=vec2(14.6,14.6);r=8.;c=vec2(W/mm-18.,H/mm-18.);}
  else if(k<3.5){s=vec2(31.5,9.4);r=9.4;c=vec2(0,H/mm-27.);}
  else if(k<4.5){s=vec2(6.4,22.6);r=6.4;c=vec2(W/mm-13.4,H/mm-29.5);}
  else if(k<5.5){s=vec2(18.6,18.6);r=7.;c=vec2(W/mm-23.,H/mm-23.5);}
  else if(k<6.5){s=vec2(W/mm-4.2,16.5);r=14.;c=vec2(0,H/mm-20.8);}
  else if(k<7.5){s=vec2(8.2,16.4);r=8.2;c=vec2(W/mm-13.6,H/mm-21.8);}
  else {s=vec2(5.4,5.4);r=5.4;c=vec2(W/mm-12.4,H/mm-12.);}
  c*=mm;s*=mm;r*=mm;
}
void main(){vec2 ic,is;float ir;isla(ic,is,ir);visla=vec4(ic,is);vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));vec2 p=mix(caja.xy,caja.zw,c);q=p;gl_Position=vec4(p.x/tam.x*2.-1.,1.-p.y/tam.y*2.,0.,1.);vr0=r0;vr1=r1;vr2=vec4(r2.xyz,ir);vmed=med;vrect=rect;vex=ex;vve=ve;vli=li;v0=m0;v1=m1;v2=m2;v3=m3;}`

const FRAG = `
in vec2 q;flat in vec4 vr0,vr1,vr2,vmed,vrect,vex,vve,vli,v0,v1,v2,v3,visla;out vec4 sale;
uniform vec2 tam,corre;uniform vec3 ojo,sol,pared;uniform mat3 base;uniform float f,E,fuerza,cielo,muestras,estudio;uniform sampler2D atlas,propia;
#define MED vmed.xyz
#define ESQ vmed.w
#define BIS vex.w
#define ARO v1.z
#define CAM floor(v3.w)
const float mm=${MM.toFixed(5)};
float rr(vec2 p,vec2 b,float r){vec2 k=abs(p)-b+r;return min(max(k.x,k.y),0.)+length(max(k,0.))-r;}
float cuerpo(vec3 p){vec2 w=vec2(rr(p.xz,MED.xz,ESQ)+BIS,abs(p.y)-MED.y+BIS);return min(max(w.x,w.y),0.)+length(max(w,0.))-BIS;}
float saca(float d2,float y,float alto,float b){vec2 w=vec2(d2+b,abs(y-MED.y)-alto+b);return min(max(w.x,w.y),0.)+length(max(w,0.))-b;}
float sd(vec3 p){
  float d=cuerpo(p);
  if(p.y>MED.y*.4){vec2 c=visla.xy;
    if(CAM>3.5&&CAM<4.5){for(int i=0;i<3;i++){float z=c.y+(1.-float(i))*16.2*mm;d=min(d,saca(length(p.xz-vec2(c.x,z))-6.3*mm,p.y,1.5*mm,.5*mm));}}
    else d=min(d,saca(rr(p.xz-c,visla.zw,vr2.w),p.y,1.9*mm,1.1*mm));}
  if(vex.z>.6||fract(vex.z)>.1){ // los botones, nada más de cerca
    vec3 a=vec3(abs(p.x)-MED.x,p.y,p.z);
    float z=p.x>0.?abs(a.z-MED.z*.26)-MED.z*.10:min(abs(a.z-MED.z*.34),abs(a.z-MED.z*.16))-MED.z*.065;
    vec3 w=vec3(abs(a.x)-.55*mm,abs(a.y)-1.3*mm,z)+.35*mm;d=min(d,min(max(w.x,max(w.y,w.z)),0.)+length(max(w,0.))-.35*mm);}
  return d;
}
vec3 nor(vec3 p){vec3 n=vec3(0);for(int i=0;i<4;i++){vec3 e=vec3((i+3)>>1&1,i>>1&1,i&1)*2.-1.;n+=e*sd(p+e*.00022);}return normalize(n);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 lee(vec2 uv,float k){vec2 a=clamp(uv,.003,.997);a.y=1.-a.y;if(vli.a>.998)return vli.rgb;
  // una página abierta en el celular: arriba la hora, abajo la barra del navegador, y en medio su video
  if(vex.z>1.5)return a.y>vrect.y&&a.y<vrect.w?textureLod(propia,vec2(a.x,clamp((a.y-vrect.y)/(vrect.w-vrect.y),.002,.998)),k).rgb:texture(atlas,a).rgb;
  vec3 c=vex.z>.5?textureLod(propia,a,k).rgb:textureLod(atlas,vrect.xy+a*vrect.zw,k).rgb;if(vr0.w>0.)c=mix(c,textureLod(propia,a,vr1.w).rgb,vr0.w);return mix(c,vli.rgb,vli.a);}
vec3 alMundo(vec3 v){return v.x*vr0.xyz+v.y*vr1.xyz+v.z*vr2.xyz;}
float sombra;
// lo que se refleja: el sol, el planeta, y dos lámparas de estudio que siempre están atrás de la cámara
vec3 ent(vec3 P,vec3 R,float ru){
  if(estudio>.5){ // en el estudio: dos cajas de luz, la pared atrás y lo oscuro de frente
    vec3 K=R*base;float b=mix(.03,.42,ru);
    return pared*.9*smoothstep(.2+b,-.4-b,K.z)+vec3(.012)+vec3(1.,.98,.96)*(smoothstep(.70-b,.88+b,K.y)*1.25+smoothstep(.66-b,.84+b,K.x)*smoothstep(-.4,.2,K.y)*.8+smoothstep(-.80+b,-.92-b,K.x)*.35);}
  vec3 K=R*base,c=vec3(.012,.015,.024)+vec3(.05,.07,.12)*smoothstep(-.4,1.,K.y)*.5;
  float s=max(0.,dot(R,sol));
  c+=vec3(1.,.97,.92)*E*cielo*sombra*(pow(s,mix(1400.,26.,sqrt(ru)))*mix(5.,.16,sqrt(ru))+pow(s,9.)*.012);
  float b=mix(.02,.42,ru);
  c+=vec3(.86,.92,1.)*smoothstep(-.82-b,-.70+b,K.x)*smoothstep(-.34+b,-.52-b,K.x)*smoothstep(-.75,-.2,K.y+.25)*smoothstep(-.35,.25,K.z)*mix(1.25,.55,ru);
  c+=vec3(1.,.96,.90)*smoothstep(.42-b,.56+b,K.y)*smoothstep(.98+b,.84-b,K.y)*smoothstep(-.5,.2,K.z)*mix(.85,.42,ru);
  float q=dot(P,R),h=q*q-dot(P,P)+1.;
  if(h>0.&&q<0.){vec3 n=P+R*(-q-sqrt(h));c+=mix(vec3(.10,.26,.80),vec3(.55,.72,1.),.35)*max(0.,dot(n,sol))*E*.13*cielo;}
  return c;
}
// la luz pareja que le cae a lo que no brilla
vec3 pareja(vec3 P,vec3 N){
  if(estudio>.5)return vec3(.34)+vec3(1.,.98,.95)*.62*max(0.,dot(N,sol))+pared*.12;
  float q=max(0.,dot(N,sol));vec3 K=N*base;vec3 c=vec3(1.,.97,.93)*q*E*.24*cielo*sombra;
  c+=vec3(.62,.72,1.)*(.055+.10*max(0.,K.y)+.13*max(0.,-K.x)*max(0.,K.z+.3))+vec3(.18,.38,1.)*max(0.,-dot(N,normalize(P)))*.16*cielo;return c;
}
// un estrellazo: rayos que salen del golpe y anillos quebrados entre ellos
float az(float x){return fract(sin(x*127.1+311.7)*43758.5453);}
vec2 estrella(vec2 u,out vec2 corre2){
  vec2 c=vec2(MED.x*.42,MED.z*.52),d=u-c;float r=length(d)/mm,a=atan(d.y,d.x)/6.2831853+.5,n=13.,k=a*n;
  float i=floor(k),fr=fract(k),e0=az(i)*.62+.19,e1=az(i+1.)*.62+.19;
  float o=.18*sin(r*.32+i*2.)+.08*sin(r*.9+i);
  float l=min(abs(fr-e0-o),min(abs(fr-1.-e1-o),abs(fr+1.-(az(i-1.)*.62+.19)-o)))*6.2831853*r/n;
  float cu=fr<e0+o?i-1.:i,an=az(cu*3.1)*9.+7.;float w=abs(mod(r+az(cu*7.)*6.,an)-an*.5);
  float raya=smoothstep(.34,.05,l)*smoothstep(75.,26.,r)+smoothstep(.30,.04,w)*smoothstep(34.,10.,r)*step(.35,az(cu+floor(r/an)));
  corre2=(vec2(az(cu*5.+floor(r/an)),az(cu*9.+floor(r/an)))-.5)*mm*2.2*smoothstep(52.,8.,r);
  return vec2(min(raya,1.),smoothstep(5.,1.5,r));
}
vec3 metal(vec3 P,vec3 N,vec3 V,vec3 col,float ru){
  bool si=ru>.66; // funda de silicón
  float F=pow(1.-max(0.,dot(N,V)),5.);vec3 e=ent(P,reflect(-V,N),si?.55:ru),b=pareja(P,N);return si?col*b*1.1+e*.05:e*mix(col*1.05,vec3(1.),F*.6)+col*b*.22;
}
uniform float fino;
float fina;
vec4 mira(vec2 px){
  fina=1.;
  vec3 D=normalize(base*vec3(px.x-tam.x*.5-corre.x,-(px.y-tam.y*.5-corre.y),-f)),w=ojo-vve.xyz;
  vec3 o=vec3(dot(vr0.xyz,w),dot(vr1.xyz,w),dot(vr2.xyz,w)),d=vec3(dot(vr0.xyz,D),dot(vr1.xyz,D),dot(vr2.xyz,D));
  vec3 mb=MED+vec3(.9*mm,2.2*mm,.5*mm),iv=1./(d+vec3(1e-7)*(step(0.,d)*2.-1.)),a=(-mb-o)*iv,b=(mb-o)*iv,lo=min(a,b),hi=max(a,b);
  float t0=max(max(lo.x,lo.y),lo.z),t1=min(min(hi.x,hi.y),hi.z);if(t0>t1||t1<0.)return vec4(0);
  float B=dot(ojo,D),C=length(ojo-D*B),vis=1.;if(B<0.&&-B<t0)vis=smoothstep(1.-.7/f*-B,1.+.7/f*-B,C);
  if(vis<=0.){fina=0.;return vec4(0);}
  t0=max(t0,0.);float t=t0,s=1e3,fi=max(3e-5,t0/f*.2);vec3 p;
  // si el rayo pasa rozando a menos de un pixel, ese punto es orilla: se pinta a medias y no queda en escalerita
  float roza=1e3,tr=t;bool sale0=false;
  for(int i=0;i<41;i++){p=o+d*t;s=sd(p);float q=s*f/max(t,1e-3);if(q<roza){roza=q;tr=t;}if(s<=fi)break;t+=s;if(t>t1+1e-3){sale0=true;break;}}
  if(sale0||s>max(6e-4,t/f*.7)){if(roza>=1.)return vec4(0);t=tr;p=o+d*t;vis*=1.-roza;}
  vec3 P=vve.xyz+alMundo(p),V=-D;
  sombra=1.;if(estudio<.5){float bl=dot(vve.xyz,sol),ce=length(vve.xyz-sol*bl);sombra=bl>0.?1.:smoothstep(.97,1.03,ce);}
  float dg=rr(p.xz,MED.xz,ESQ),pxm=t/f;vec3 col;
  if(p.y<-MED.y+max(BIS*.55,.25*mm)&&dg<-ARO*.98){
    // ── el frente: vidrio, y debajo la pantalla ──
    vec3 n=vec3(0,-1,0);if(BIS>2.4*mm){float c2=smoothstep(-ARO-BIS*.9,-ARO,dg);vec2 g=normalize(p.xz-clamp(p.xz,-MED.xz+ESQ,MED.xz-ESQ)+vec2(1e-6));n=normalize(vec3(g.x*c2*.55,-1.,g.y*c2*.55));}
    vec2 u=p.xz;vec2 rot=vec2(0),cu=vec2(0);if(v1.w>0.){rot=estrella(u,cu);u+=cu;}
    vec2 c0=vec2(0,(v0.z-v0.y)*.5),me=MED.xz-ARO-vec2(v0.x,(v0.y+v0.z)*.5);
    float ds=rr(u-c0,me,v0.w),en=clamp(.5-ds/pxm,0.,1.),mu=1e3,arr=c0.y+me.y;
    float k=v1.x;
    if(k>.5&&k<1.5)mu=rr(u-vec2(0,arr-5.9*mm),vec2(9.6,2.75)*mm,2.75*mm);
    else if(k>1.5&&k<2.5)mu=rr(u-vec2(0,arr),vec2(15.6,6.)*mm,3.*mm);
    else if(k>2.5&&k<3.5)mu=length(u-vec2(0,arr-4.6*mm))-1.75*mm;
    else if(k>3.5&&k<4.5)mu=min(length(u-vec2(0,arr-2.6*mm))-2.1*mm,rr(u-vec2(0,arr),vec2(2.1,2.6)*mm,0.));
    vec3 pan=lin(lee((u-c0)/(2.*me)+.5,vex.y))*fuerza*vex.x;
    col=vec3(.0035,.0036,.0042);
    if(k>4.5){ // los de antes: bocina, y su botón
      float bo=rr(p.xz-vec2(0,MED.z-v0.y*.5-ARO),vec2(4.2,.55)*mm,.55*mm);col+=vec3(.05)*clamp(.5-bo/pxm,0.,1.);
      if(k<5.5){float r=length(p.xz-vec2(0,-MED.z+ARO+v0.z*.5))/mm;col+=vec3(.55,.52,.48)*smoothstep(.55,.1,abs(r-5.2))*(.35+.65*smoothstep(-.4,.8,dot(normalize(p.xz-vec2(0,-MED.z+ARO+v0.z*.5)),vec2(-.6,.8))));}
      else for(int i=-1;i<2;i++){float x=abs(p.x-float(i)*17.*mm);float r=length(vec2(x,p.z+MED.z-ARO-v0.z*.5))/mm;col+=vec3(.16)*smoothstep(.45,.1,abs(r-2.1));}
    }
    float ne=clamp(.5-mu/pxm,0.,1.);col=mix(col,pan,en*(1.-ne));
    if(ne>0.){vec2 l=(u-vec2(k<1.5?6.2*mm:k<2.5?9.*mm:0.,k<1.5?arr-5.9*mm:k<2.5?arr-3.*mm:k<3.5?arr-4.6*mm:arr-2.6*mm))/mm;float r=length(l);col+=ne*vec3(.02,.03,.09)*smoothstep(1.5,.4,r)+ne*vec3(.25,.3,.5)*smoothstep(.35,.1,length(l-vec2(.45,.45)));}
    vec3 N=alMundo(n),R=reflect(D,N);float F=.036+.964*pow(1.-max(0.,dot(N,V)),5.);
    if(rot.x>0.){col=mix(col,vec3(.62,.68,.76)*(.18+.35*fuerza*vex.x),rot.x*.72);col=mix(col,vec3(.5,.55,.62)*.5,rot.y*.6);R=normalize(R+alMundo(vec3(cu.x,0,cu.y))*60.);}
    col+=F*ent(P,R,.02)*mix(.85,.16,en*(1.-ne)*vex.x);
    if(ds<-2.5*pxm&&mu>2.5*pxm&&v1.w<=0.)fina=0.;
  }else{
    vec3 n=nor(p),N=alMundo(n);
    vec2 c=visla.xy,s2=visla.zw;float is=rr(p.xz-c,s2,vr2.w);
    if(n.y>.5&&p.y>MED.y-.2*mm||p.y>MED.y+.05*mm){
      // ── la espalda, y sus cámaras ──
      float ru=fract(v3.w);vec3 R=reflect(D,N);float F=.04+.96*pow(1.-max(0.,dot(N,V)),5.);
      float al=smoothstep(.72,.95,dot(v3.rgb,vec3(.333))*0.+ru); // piel o silicón: ni un reflejo
      col=v3.rgb*pareja(P,N)*1.12+mix(F*ent(P,R,ru*.8),vec3(0),al)+mix(v3.rgb*ent(P,R,.6)*.16,vec3(0),al);
      vec2 l=(p.xz-c)/mm;float k=CAM;bool sube=p.y>MED.y+.9*mm;
      if(sube||k>3.5&&k<4.5){
        // lentes: aro de metal, vidrio negro y un brillo morado muy al fondo
        vec2 L[4];float r=6.2;int nl=3;
        if(k<1.5){L[0]=vec2(7.6,8.4);L[1]=vec2(7.6,-8.4);L[2]=vec2(-8.2,0);r=7.;}
        else if(k<2.5){L[0]=vec2(5.8,6.1);L[1]=vec2(-5.8,-6.1);nl=2;r=6.;}
        else if(k<3.5){L[0]=vec2(20,0);L[1]=vec2(6.5,0);L[2]=vec2(-6.5,0);r=5.6;}
        else if(k<4.5){L[0]=vec2(0,16.2);L[1]=vec2(0,0);L[2]=vec2(0,-16.2);r=6.3;}
        else if(k<5.5){L[0]=vec2(8.4,8.4);L[1]=vec2(-8.4,8.4);L[2]=vec2(8.4,-8.4);L[3]=vec2(-8.4,-8.4);nl=4;r=6.2;}
        else if(k<6.5){float x=s2.x/mm;L[0]=vec2(x-11.,7.2);L[1]=vec2(x-11.,-7.2);L[2]=vec2(x-24.,0);r=6.7;}
        else if(k<7.5){L[0]=vec2(0,8.1);L[1]=vec2(0,-8.1);nl=2;r=6.5;}
        else{L[0]=vec2(0);nl=1;r=4.6;}
        if(k>2.5&&k<3.5){float v=rr(l,vec2(26.5,6.6),6.6);col=mix(col,vec3(.006)+F*ent(P,R,.04),smoothstep(.2,-.1,v));}
        for(int i=0;i<4;i++){if(i>=nl)break;vec2 h=l-L[i];float q2=length(h)/r;if(q2<1.){
          float ang=atan(h.y,h.x);
          vec3 ar=ent(P,normalize(R+alMundo(vec3(h.x,0,h.y)/r*.5)),.16)*mix(vec3(.75),v2.rgb/max(.2,max(v2.r,max(v2.g,v2.b))),.6);
          vec3 vi=vec3(.004,.004,.006)+vec3(.10,.05,.24)*smoothstep(.5,.15,q2)*.35+vec3(.03,.06,.10)*smoothstep(.05,.0,abs(q2-.55))+F*ent(P,R,.01)*1.2+vec3(.8,.85,1.)*smoothstep(.13,.05,length(h/r-vec2(.24,.26)))*.35;
          col=mix(vi,ar,smoothstep(.80,.86,q2));}}
        // el foquito
        vec2 fo=k<1.5?vec2(-8.4,11.):k<2.5?vec2(-6.2,6.8):k<3.5?vec2(-21.,0):k>5.5&&k<6.5?vec2(-s2.x/mm+11.,7.):vec2(99);
        float q3=length(l-fo);col=mix(col,vec3(.72,.66,.52)*(.35+pareja(P,N)*2.),smoothstep(2.6,2.3,q3));
      }else if(k>6.5&&k<7.5||k>3.5&&k<4.5||k>7.5){float q3=length((p.xz-c)/mm-vec2(k>7.5?-9.:-14.,k>7.5?0.:9.));col=mix(col,vec3(.8,.74,.6)*(.3+pareja(P,N)*2.),smoothstep(2.4,2.1,q3));}
      if(is>4.*pxm&&dg<-3.*pxm)fina=0.;
    }else{
      // ── el marco, con sus líneas de antena ──
      vec3 c2=v2.rgb;float ru=v2.w;
      if(ru<.66&&vmed.z>0.){float z=abs(abs(p.z)-MED.z+17.*mm)/mm;c2=mix(c2,c2*.45+.02,smoothstep(.55,.35,z)*step(MED.x-BIS*1.05,abs(p.x)));}
      col=metal(P,N,V,c2,ru<.66?min(.65,ru+.45*clamp(pxm/(1.6*mm)-.15,0.,1.)):ru); // de lejos el brillo se empareja: si no, la orilla titila
      if(p.y<-MED.y+BIS*1.2)col*=mix(.55,1.,smoothstep(0.,.35*mm,dg+ARO)); // la rayita donde se junta con el vidrio
    }
  }
  return vec4(col,1.)*vis*vve.w;
}
void main(){
  // una muestra (o cuatro), y cuatro más nada más en las orillas. Todas pasan por el mismo renglón: si mira() se
  // escribiera en varios lugares, el programa tardaría el triple en compilarse
  vec4 c=vec4(0);const vec2 o[4]=vec2[4](vec2(.125,.375),vec2(-.375,.125),vec2(.375,-.125),vec2(-.125,-.375));
  bool una=muestras<1.5;int n=una?1:4,van=n;float orilla=0.;
  for(int i=0;i<8;i++){
    if(i>=van)break;
    vec2 e=i<n?(una?vec2(0):o[i]):vec2(o[i-n].y,-o[i-n].x)*.7;
    c+=mira(q+e);
    if(i<n)orilla=max(orilla,fina);
    if(i==n-1&&orilla>.5&&fino>.5)van=n+4;
  }
  c/=float(van);if(c.a+c.r+c.g+c.b<=.0005)discard;sale=c;
}`

const F = 52

export async function creaCelulares(gl, base, { chico = false } = {}) {
  const [lista, img] = await Promise.all([pide(`${base}celulares.json`).then((r) => r.json()), abre(`${base}${chico ? 'celulares-c' : 'celulares'}.webp`)])
  const { p, u } = programa(gl, VERT, FRAG)
  const atlas = textura(gl, { mip: true })
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
  gl.generateMipmap(gl.TEXTURE_2D)
  const ancho = img.width // cuántos puntos mide el atlas, para saber qué tan suavizado se lee
  img.close?.()
  const celulares = lista.map((s, i) => ({ ...s, i, ...celular(s.m, s.marco, s.espalda, s), lin: lin(s.color), pos: [0, 0, 0], R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], esc: 1, luz: 1, alfa: 1 }))
  const vao = gl.createVertexArray(), b = gl.createBuffer(), MAX = 40, d = new Float32Array(MAX * F)
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, b)
  gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW)
  for (let i = 0; i < 13; i++) gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, i * 16), gl.vertexAttribDivisor(i, 1)
  gl.bindVertexArray(null)
  const esquinas = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])))
  const caja = (k, s) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, atras = 0
    for (const [x, y, z] of esquinas) {
      const P = [0, 1, 2].map((i) => s.pos[i] + s.esc * (x * (s.w / 2 + MM) * s.R[0][i] + y * (s.g / 2 + 2.2 * MM) * s.R[1][i] + z * (s.h / 2 + 0.5 * MM) * s.R[2][i]))
      const q = proyecta(k, P)
      if (q.z < 0.02) { atras++; continue }
      x0 = Math.min(x0, q.x), x1 = Math.max(x1, q.x), y0 = Math.min(y0, q.y), y1 = Math.max(y1, q.y)
    }
    if (atras === 8) return null
    if (atras) return [0, 0, k.W, k.H]
    x0 = Math.max(0, x0 - 2), y0 = Math.max(0, y0 - 2), x1 = Math.min(k.W, x1 + 2), y1 = Math.min(k.H, y1 + 2)
    return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null
  }
  return {
    celulares,
    /** El rectángulo de la pantalla que un celular de frente tapa por completo, si es grande: [x0, y0, x1, y1], y `de` cuál. */
    hueco(k, los) {
      let mejor = null
      for (const s of los) {
        if (s.alfa < 1 || s.R[1][0] * (s.pos[0] - k.ojo[0]) + s.R[1][1] * (s.pos[1] - k.ojo[1]) + s.R[1][2] * (s.pos[2] - k.ojo[2]) <= 0) continue
        const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) => proyecta(k, [0, 1, 2].map((i) => s.pos[i] + s.esc * ((x * s.w * 0.45 * s.R[0][i]) - (s.g / 2) * s.R[1][i] + z * s.h * 0.45 * s.R[2][i]))))
        if (q.some((v) => v.z < 0.05)) continue
        const x0 = Math.max(0, q[0].x, q[3].x), x1 = Math.min(k.W, q[1].x, q[2].x), y0 = Math.max(0, q[0].y, q[1].y), y1 = Math.min(k.H, q[2].y, q[3].y), a = (x1 - x0) * (y1 - y0)
        if (x1 > x0 && y1 > y0 && a > 0.1 * k.W * k.H && (!mejor || a > mejor.a)) mejor = Object.assign([x0, y0, x1, y1], { de: s, a })
      }
      return mejor
    },
    /** `los`: los que se pintan. Cada uno: pos, R, esc, luz, alfa, y si trae su propia imagen, `tex` o `propia` con `mez`. */
    pinta(k, los, o) {
      const ven = []
      for (const s of los) {
        if (s.alfa <= 0) continue
        s.caja = caja(k, s)
        if (!s.caja) continue
        // atrás de un celular que está enfrente no hace falta calcular a nadie
        const h = o.hueco
        if (h && s !== h.de && s.caja[0] > h[0] && s.caja[1] > h[1] && s.caja[2] < h[2] && s.caja[3] < h[3]) continue
        const v = resta(s.pos, k.ojo)
        s.z = -punto(v, k.atras)
        s.d = Math.hypot(...v)
        const c = proyecta(k, s.pos)
        s.x = c.x
        s.y = c.y
        ven.push(s)
      }
      ven.sort((x, y) => y.d - x.d)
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
      gl.uniform1f(u.fino, o.fino ? 1 : 0) // las orillas con más muestras, cuando la cámara está quieta
      gl.uniform1f(u.estudio, o.estudio ? 1 : 0)
      gl.uniform3fv(u.pared, o.pared || [0, 0, 0])
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      const echa = (l) => {
        l.forEach((s, n) => {
          const e = s.esc, q = n * F, r = s.rect || [0, 0, 1, 1], pix = (s.w * e * k.f) / Math.max(0.05, s.z)
          const mez = s.propia && !s.tex ? s.mez || 0 : 0, puntos = s.tex ? s.pix || 640 : r[2] * ancho
          d.set(s.caja, q)
          for (let i = 0; i < 3; i++) d.set([...s.R[i], i === 0 ? mez : i === 1 ? Math.max(0, Math.log2(((s.pix || 640) / Math.max(1, pix)) * 0.8)) : 0], q + 4 + i * 4)
          d.set([(s.w * e) / 2, (s.g * e) / 2, (s.h * e) / 2, s.esq * e], q + 16)
          d.set(r, q + 20)
          d.set([s.luz, Math.max(0, Math.log2((puntos / Math.max(1, pix)) * 0.8)), (s.barra ? 2 : s.tex ? 1 : 0) + (pix > 110 ? 0.25 : 0), s.bis * e], q + 24)
          d.set([...s.pos, s.alfa], q + 28)
          d.set([...(s.liso || [0, 0, 0]), s.lisa || 0], q + 32)
          d.set(s.m0.map((v) => v * e), q + 36)
          d.set([s.m1[0], s.m1[1], s.m1[2] * e, s.m1[3]], q + 40)
          d.set(s.m2, q + 44)
          d.set(s.m3, q + 48)
        })
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, l.length * F)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.length)
      }
      let tanda = []
      for (const s of ven) {
        if (s.tex || (s.propia && s.mez > 0)) {
          if (tanda.length) echa(tanda), (tanda = [])
          gl.activeTexture(gl.TEXTURE1)
          gl.bindTexture(gl.TEXTURE_2D, s.tex || s.propia)
          if (s.barra) gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, s.barra)
          echa([s])
          if (s.barra) gl.bindTexture(gl.TEXTURE_2D, atlas)
        } else tanda.push(s)
      }
      if (tanda.length) echa(tanda)
      gl.bindVertexArray(null)
      gl.disable(gl.BLEND)
      return ven
    },
  }
}

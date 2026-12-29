// La plata del logo, igual para las letras y para el aro: cepillada, con una luz que la recorre.
// `P` es el lugar en el mundo, `n` hacia dónde mira, `V` hacia la cámara. `barre` es por dónde va la
// luz (en x) y `claro` qué tan prendida está.
export const METAL = `
float azm(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rum(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(azm(i),azm(i+vec2(1,0)),f.x),mix(azm(i+vec2(0,1)),azm(i+vec2(1,1)),f.x),f.y);}
vec3 plata(vec3 P,vec3 n,vec3 V,float barre,float claro,float px){
  // el cepillado: rayitas largas en un solo sentido, que de lejos se vuelven un velo
  float fino=1.-smoothstep(.004,.03,px);
  float ra=mix(.5,rum(vec2(P.x*1.6,P.y*70.))*.6+rum(vec2(P.x*4.,P.y*190.))*.4,fino);
  float velo=rum(P.xy*.42+7.)*.65+rum(P.xy*1.1)*.35;
  n=normalize(n+vec3(0.,(ra-.5)*.10,0.));
  vec3 R=reflect(-V,n);
  // una bóveda de estudio: clara arriba, oscura en el horizonte, con dos paneles
  float sube=R.z*.5+.5;
  vec3 c=mix(vec3(.030,.034,.045),vec3(.40,.415,.44),smoothstep(.35,1.,sube));
  c+=vec3(.90,.94,1.)*smoothstep(.18,.52,R.y)*smoothstep(-.35,.2,R.z)*.50;
  c+=vec3(1.,.95,.88)*smoothstep(.30,.62,R.x)*smoothstep(-.35,.2,R.z)*.42;
  c*=.62+.52*velo+.22*(ra-.5);
  // la luz que pasa: un panel angosto que va de izquierda a derecha por encima
  vec3 L=normalize(vec3(barre,3.,7.)-P*vec3(1,.35,1));vec3 H=normalize(L+V);
  float br=pow(max(0.,dot(n,H)),90.)*1.5+pow(max(0.,dot(n,H)),16.)*.34;
  c+=vec3(1.,.985,.96)*br*(.82+.36*ra);
  return c*claro*1.42;
}`

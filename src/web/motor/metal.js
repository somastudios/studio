// La plata del logo, igual para las letras y para el aro: cepillada, con una luz que la recorre.
// `P` es el lugar en el mundo, `n` hacia dónde mira, `V` hacia la cámara. `barre` es por dónde va la
// luz (en x) y `claro` qué tan prendida está.
export const METAL = `
uniform vec4 lampara,centro;
float azm(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rum(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(azm(i),azm(i+vec2(1,0)),f.x),mix(azm(i+vec2(0,1)),azm(i+vec2(1,1)),f.x),f.y);}
// una luz chica cerca del metal: le pega sobre todo a los cantos que la ven, y el cepillado la rompe
vec3 foquito(vec3 P,vec3 n,vec3 V,vec3 L,vec3 color,float ra){
  vec3 l=L-P;float q=dot(l,l);l/=sqrt(q);float nh=max(0.,dot(n,normalize(l+V)));
  return color*((pow(nh,70.)*3.4+pow(nh,5.)*1.15)*(.6+.8*ra)+.04*max(0.,dot(n,l)))/(1.+q*.05);
}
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
  // la claridad sale del centro y se va abriendo; la A, que es la más lejana, titubea antes de quedarse
  float cl=mix(claro,1.,smoothstep(0.,5.,centro.z-length(P.xy)));if(centro.z>0.&&P.x>12.5)cl*=centro.w;
  c*=cl*1.42;
  // la que da la vuelta al aro, y el punto azul ya prendido en el centro
  if(lampara.w>0.)c+=foquito(P,n,V,lampara.xyz,vec3(.86,.92,1.12),ra)*lampara.w;
  if(centro.x>0.)c+=foquito(P,n,V,vec3(0,0,centro.y),vec3(.05,.20,1.25),ra)*centro.x;
  return c;
}`

/** Le dice al metal dónde están sus luces: `o.lampara` es [x, y, z, cuánto] y `o.centro` [cuánto, a qué altura, hasta dónde llega ya la claridad, cuánto lleva la A]. */
export const luces = (gl, u, o) => (gl.uniform4fv(u.lampara, o.lampara || [0, 0, 1, 0]), gl.uniform4fv(u.centro, o.centro || [0, 1, 0, 1]))


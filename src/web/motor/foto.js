// Un lugar de Blender (herramientas/3d/lugares.py) visto por la cámara de la página: la foto, el sistema
// funcionando en la pantalla del celular, y la profundidad, que hace que lo de adelante se recorra más que lo de
// atrás cuando se mueve el cursor. La pantalla se suma encima del vidrio: así se le siguen viendo los reflejos.
import { llena, PANTALLA, programa, textura } from './gl.js'
import { cae, homografia } from '../perspectiva.js'

const FRAG = `in vec2 v;out vec4 sale;
uniform sampler2D foto,prof,viva;uniform vec2 tam,dim,corre;uniform vec3 vista,pared,mm;uniform vec4 liso,plano;uniform mat3 H;uniform vec3 pl;uniform float foco,muesca,hay,conprof,cual,borra;uniform int pasos;uniform vec4 va,vb;uniform sampler2D orden;uniform vec3 van,fv;uniform float luz,tt,llega,haymini,pant,riega;uniform sampler2D mini;uniform vec3 tinta;
// un foco: jala de más al prender y se asienta. t: segundos desde que le tocó
vec3 foco1(vec3 t){vec3 q=max(t,0.);return step(0.,t)*(1.-exp(-q*26.))*(1.+.55*exp(-q*7.));}
float rr(vec2 p,vec2 b,float r){vec2 k=abs(p)-b+r;return min(max(k.x,k.y),0.)+length(max(k,0.))-r;}
void main(){
  vec2 p=(vec2(v.x,1.-v.y)*tam-vista.yz)/vista.x,q=p/dim;vec3 c=pared;
  if(hay>.5){
    if(conprof>.5&&pasos>0){
      // recorre la profundidad de adelante hacia atrás hasta topar con algo; lo que está a la altura del celular no se mueve
      float N=float(pasos);vec2 a=q-corre*(1.-foco),n=corre/N;float h=1.,z=textureLod(prof,a,0.).r,ha=1.,za=z;
      for(int i=0;i<pasos;i++){if(z>=h)break;ha=h;za=z;h-=1./N;a+=n;z=textureLod(prof,a,0.).r;}
      float x=clamp((z-h)/max(1e-4,(z-h)+(ha-za)),0.,1.);q=a-n*x*step(h,z);
    }
    float lod=max(0.,borra);vec2 g=q*dim;
    // el último huevo tiembla: se ladea alrededor de donde está sentado
    if(cual>2.5&&cual<3.5){vec2 e=(g-va.zw)/vb.xy;float an=-vb.z*(1.-smoothstep(.75,1.25,length(e)));g=va.xy+mat2(cos(an),sin(an),-sin(an),cos(an))*(g-va.xy);}
    // más allá de la foto, la pared se sigue como espejo: arriba en todas, y a la derecha en los números
    vec2 e2=abs(g/dim);if(cual>3.5)e2.x=1.-abs(1.-e2.x);c=textureLod(foto,clamp(e2,.0008,.9992),lod).rgb;
    if(cual>3.5){
      // los números de focos: junto a cada foco la luz llega de un jalón; en la pared, conforme se van juntando
      vec3 m=textureLod(orden,e2,0.).rgb,b=textureLod(viva,clamp(e2,.0008,.9992),lod).rgb,w=vec3(max(0.,1.-2.*m.g),0.,max(0.,2.*m.g-1.));w.y=1.-w.x-w.z;
      float ab=m.b*.68+.004;vec3 q0=van/.72,junta=smoothstep(m.r-ab-.02,m.r+ab+.06,q0)*(1.+.22*smoothstep(1.,1.25,q0)*exp(-max(q0-1.,0.)*4.)),k=mix(foco1(van-m.r*.72),junta,smoothstep(.06,.30,m.b))*fv,ya=smoothstep(1.1,2.2,van);
      // y ya prendidos, una lucecita les sigue dando la vuelta: nada más a los focos, que en la pared se vería como una raya
      k*=1.+ya*.16*smoothstep(.80,.97,b.g)*pow(max(0.,cos((m.r*2.-tt*.34)*6.2832)),6.);
      float i=dot(w,k);c=sqrt(max(vec3(0.),mix(c*c,b*b,i)))*luz;
      // a media luz, lo que en la foto salió casi blanco se vería gris: ahí se le regresa el color
      c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+.9*clamp(min(i*9.,1.)*(1.-i)*1.3,0.,1.)));
      // arriba va el título: ahí, tantito más oscuro
      c*=1.-.20*smoothstep(.70,1.,v.y);
    }else if(cual>.5&&cual<1.5){
      // el poste gira: en una hélice, girar es lo mismo que subir. Se mezclan dos vueltas para que nunca se acabe
      vec2 e=va.zw-va.xy;float l=length(e);e/=l;vec2 n=vec2(-e.y,e.x);float t=dot(g-va.xy,e)/l,s=dot(g-va.xy,n)/mix(vb.x,vb.y,t);
      // abajo se ve la curva del cilindro: de frente las franjas llegan más abajo que en las orillas
      float b0=-.034*sqrt(max(0.,1.-s*s*1.62)),m=smoothstep(1.,.93,abs(s))*smoothstep(b0,b0+.005,t)*smoothstep(.974,.962,t);
      if(m>0.){
        float A=t+vb.z*vb.w,B=A-vb.z,k=mix(mix(1.-vb.w,0.,smoothstep(.89,.958,A)),1.,smoothstep(b0+.07,b0+.006,B));
        vec3 x=textureLod(foto,(va.xy+e*A*l+n*s*mix(vb.x,vb.y,A))/dim,lod).rgb,y=textureLod(foto,(va.xy+e*B*l+n*s*mix(vb.x,vb.y,B))/dim,lod).rgb;
        c=mix(c,mix(y,x,k),m);
      }
    }else if(cual>1.5&&cual<2.5){
      // el segundero, con su sombrita
      vec2 b=va.zw-va.xy,a=g-va.xy,o=a-vb.yz;float bb=dot(b,b),d=length(a-b*clamp(dot(a,b)/bb,0.,1.))-vb.x,ds=length(o-b*clamp(dot(o,b)/bb,0.,1.))-vb.x;
      c*=1.-.3*smoothstep(vb.x*2.6,-vb.x,ds);
      c=mix(c,vec3(.80,.045,.035)*clamp(dot(c,vec3(.42)),0.,1.),clamp(.5-d*vista.x,0.,1.)); // si se apaga la lámpara, él también
    }
  }
  // mientras llega la foto buena, su miniatura: así se ve enfocándose y nunca un hueco
  if(llega<1.){vec2 e3=abs(p/dim);if(cual>3.5)e3.x=1.-abs(1.-e3.x);vec3 a=haymini>.5?textureLod(mini,clamp(e3,.01,.99),0.).rgb:pared;if(cual>3.5)a*=luz;c=mix(a,c,llega);}
  // la tinta que se riega: el mapa dice cuándo llega a cada punto. Primero moja, luego se junta en la orilla y al final tapa
  if(riega>0.){
    float z=textureLod(orden,clamp(p/dim,.002,.998),0.).r,k=riega*1.16-z,moja=smoothstep(-.055,.0,k),llena=smoothstep(.0,.045,k),junta=smoothstep(-.012,.004,k)*(1.-smoothstep(.012,.075,k));
    c*=mix(vec3(1.),vec3(.62,.66,.86),moja);c=mix(c,tinta,llena);c=mix(c,tinta*vec3(.35,.46,.60),junta*.75*step(riega,.995));
  }
  // la pantalla: en milímetros, con sus esquinas redondas y su muesca
  vec3 s=H*vec3(p,1.);vec2 u=s.xy/s.z,m=(u-.5)*mm.xy;float d=rr(m,mm.xy*.5,mm.z),w=max(fwidth(m.x),1e-4),al=1.-(1.-pant)*(1.-liso.a),en=clamp(.5-d/w,0.,1.)*al;
  if(cual<3.5&&en>0.){
    float arr=u.y*mm.y,k=1e3;
    if(muesca>.5&&muesca<1.5)k=rr(vec2(m.x,arr-5.9),vec2(9.6,2.75),2.75);
    else if(muesca>1.5&&muesca<2.5)k=rr(vec2(m.x,arr),vec2(15.6,6.),3.);
    else if(muesca>2.5&&muesca<3.5)k=length(vec2(m.x,arr-4.6))-1.75;
    else if(muesca>3.5&&muesca<4.5)k=min(length(vec2(m.x,arr-2.6))-2.1,rr(vec2(m.x,arr),vec2(2.1,2.6),0.));
    // el sistema encima de la foto y el color liso encima del sistema: si está apagado, no se asoma
    vec3 x=(texture(viva,clamp(u,.002,.998)).rgb*pant*(1.-liso.a)+liso.rgb*liso.a)/max(al,1e-4);
    en*=mix(clamp(.5+k/w,0.,1.),1.,step(.999,liso.a));
    if(conprof>.5&&liso.a<.999){
      // si algo tapa el celular (un limón, por ejemplo), ahí no hay pantalla. Que está enfrente lo dice la
      // profundidad; su orilla exacta la da la foto, que en el vidrio es negra
      vec2 e=vec2(3.,0.)/dim;float z=max(textureLod(prof,q,0.).r,max(max(textureLod(prof,q+e.xy,0.).r,textureLod(prof,q-e.xy,0.).r),max(textureLod(prof,q+e.yx,0.).r,textureLod(prof,q-e.yx,0.).r)));
      en*=1.-smoothstep(.010,.022,z-dot(pl,vec3(q,1.)))*smoothstep(.05,.14,max(c.r,max(c.g,c.b)));
    }
    c=mix(c,x+c*(1.-x)*.8,en);
  }
  sale=vec4(mix(c,plano.rgb,plano.a),1.);
}`

export function creaFoto(gl) {
  const { p, u } = programa(gl, PANTALLA, FRAG)
  /** `chica`: un solo color (la profundidad); `plana`: sin versiones borrosas (el orden de los focos). */
  const sube = (img, chica, plana) => {
    const t = textura(gl, { mip: !chica && !plana })
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, t)
    if (chica) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img), plana || gl.generateMipmap(gl.TEXTURE_2D)
    return t
  }
  const F = {
    sube,
    /**
     * Dónde está la cámara. `L`: el lugar (w, h, esq: las esquinas de la pantalla en pixeles de la foto, de arriba a
     * la izquierda y como el reloj). `pega`: 0 la foto completa, 1 pegada a la pantalla. `V`: cuánto del alto se ve;
     * de ahí para abajo la mesa se sigue. `tope`: dónde empieza el texto, y `techo`, dónde acaba el menú: el celular va en medio.
     */
    camara(L, W, H, pega, V = H, tope = 0, techo = 0) {
      const alta = V > W, [a, b, c, d] = L.esq, x0 = Math.max(a[0], d[0]), x1 = Math.min(b[0], c[0]), y0 = Math.max(a[1], b[1]), y1 = Math.min(c[1], d[1])
      const w = x1 - x0, h = y1 - y0, s0 = Math.max(W / L.w, V / L.h) * (alta ? 1 : 1.02)
      // pegada: que quepa entre la muesca y la orilla de abajo
      const s1 = Math.max(W / (w * 0.95), H / (h * 0.86)), P = [(x0 + x1) / 2, y0 + h * 0.52]
      // parada, el celular se sube lo necesario para que abajo quepa el texto
      const lw = W / s0 / 2, lh = V / s0 / 2, cabe = (v, l, m) => Math.min(l - m, Math.max(m, v))
      const c0 = [cabe(L.w / 2 + (alta ? 0 : L.w * 0.02), L.w, lw), cabe(alta ? y1 - 0.24 * lh : L.h / 2, L.h, lh)]
      if (alta && tope) {
        // si la mesa tiene orilla (`L.orilla`), esa también va arriba del texto
        const base = L.orilla ? L.orilla[1] : y1 + h * 0.035, mide = (base - y0 + h * 0.028) * s0, medio = (techo + tope + mide) / 2
        const abajo = L.orilla ? Math.max(techo + mide, Math.min(tope, medio)) : Math.min(tope, Math.max(techo + mide, medio))
        c0[1] = cabe(base - (abajo - V / 2) / s0, L.h + lh * 0.12, lh - (0.04 * V) / s0)
      } else if (techo) {
        // en compu el celular va aparte del texto: nada más que ni toque el menú ni se corte abajo
        const sube = y0 - h * 0.028 - (techo - V / 2) / s0, baja = y1 + h * 0.035 - (V * 0.488) / s0
        c0[1] = cabe(Math.min(sube, Math.max(baja, L.h / 2)), L.h, lh - (0.05 * V) / s0)
      }
      const s = Math.exp(Math.log(s0) + (Math.log(s1) - Math.log(s0)) * pega), v = 1 - pega * pega * (3 - 2 * pega)
      return { s, ox: W / 2 + v * (P[0] - c0[0]) * s0 - P[0] * s, oy: H / 2 + v * ((V - H) / 2 + (P[1] - c0[1]) * s0) - P[1] * s, s1, P }
    },
    /** `L.foto`, `L.prof`: texturas ya subidas; `viva`: la textura del sistema; `liso` y `plano`: [r, g, b, cuánto]. */
    /** `corto`: el video de lo que pasa ahí (cortos.js); `pantalla`: 0 si el celular anda suelto y su pantalla ya viene en el video; `riega`: cuánto se ha regado la tinta. */
    pinta(L, W, H, { cam, viva, liso, plano, corre, reloj, corto, pantalla = 1, riega = 0, tinta = CERO }) {
      const corre1 = !!corto?.hay && corto.ve > 0, solo = corre1 && (corto.ve === 1 || !L.foto), buena = solo ? corto.tex : L.foto
      const nitida = corre1 ? (solo ? 1 : 1 - corto.ve) : enfoca(L, reloj), borrosa = corre1 && !solo ? corto.tex : L.mini
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, W, H)
      gl.disable(gl.BLEND)
      gl.useProgram(p)
      ;[buena, L.prof, viva].forEach((t, i) => t && (gl.activeTexture(gl.TEXTURE0 + i), gl.bindTexture(gl.TEXTURE_2D, t)))
      gl.uniform1i(u.foto, 0)
      gl.uniform1i(u.prof, 1)
      gl.uniform1i(u.viva, 2)
      gl.uniform2f(u.tam, W, H)
      gl.uniform2f(u.dim, L.w, L.h)
      gl.uniform3f(u.vista, cam.s, cam.ox, cam.oy)
      gl.uniform3fv(u.pared, L.pared)
      gl.uniform3f(u.mm, ...L.mm)
      gl.uniform4fv(u.liso, liso)
      gl.uniform4fv(u.plano, plano)
      gl.uniformMatrix3fv(u.H, false, (L.inversa ||= inversa(homografia(1, 1, L.esq))))
      // qué tan chica se ve la foto, contando la medida a la que de verdad se subió
      gl.uniform1f(u.borra, solo ? 0 : Math.log2((L.ancho || L.w) / L.w / cam.s) - 0.6)
      gl.uniform1f(u.foco, L.foco)
      gl.uniform3fv(u.pl, L.pl || [0, 0, 9])
      gl.uniform1f(u.muesca, L.muesca)
      gl.uniform1f(u.hay, buena ? 1 : 0)
      gl.uniform1f(u.llega, nitida)
      gl.uniform1f(u.pant, (corre1 ? 1 : nitida) * pantalla)
      gl.uniform1f(u.haymini, borrosa ? 1 : 0)
      gl.activeTexture(gl.TEXTURE4)
      gl.bindTexture(gl.TEXTURE_2D, borrosa || null)
      gl.uniform1i(u.mini, 4)
      gl.uniform1f(u.riega, L.riega ? riega : 0)
      gl.uniform3f(u.tinta, tinta[0], tinta[1], tinta[2])
      if (L.riega && riega > 0) gl.activeTexture(gl.TEXTURE3), gl.bindTexture(gl.TEXTURE_2D, L.riega), gl.uniform1i(u.orden, 3)
      gl.uniform1f(u.conprof, L.prof ? 1 : 0)
      gl.uniform2f(u.corre, corre[0], corre[1])
      gl.uniform1i(u.pasos, cuantosPasos(L, cam, corre))
      const [cual, a, b] = L.numeros ? [4, CERO, CERO] : (buena && L.vivo && MUEVE[L.vivo.que](L.vivo, L.vivo.reloj ?? reloj)) || [0, CERO, CERO]
      gl.uniform1f(u.cual, cual)
      gl.uniform4fv(u.va, a)
      gl.uniform4fv(u.vb, b)
      gl.bindVertexArray(null)
      llena(gl)
    },
    /** Dónde está la cámara de los números: la foto llena la pantalla, el primero empieza en `iz`, donde empieza el título, y ninguno sube más allá de `bajo`, donde acaba. */
    camaraFocos(L, W, V, iz, bajo = 0) {
      const s = Math.max(W / L.w, V / L.h) * 1.02, a = W / s / 2, x = Math.min(...L.numeros.map((n) => n[0])) * L.w + (W / 2 - iz) / s
      return { s, ox: W / 2 - Math.min(L.w - a + (V > W ? 0 : L.w * 0.12), Math.max(a, x)) * s, oy: Math.max(V / 2 - (L.h / 2) * s, bajo - L.numeros[0][2] * L.h * s) }
    },
    /** Los números de focos. `van`: cuántos segundos lleva prendido cada uno. */
    focos(L, W, H, { iz, bajo, van, fuerza, luz, corre, reloj, V = H, corrida = [0, 0] }) {
      const cam = F.camaraFocos(L, W, V, iz, bajo)
      cam.ox += corrida[0]
      cam.oy += corrida[1]
      gl.useProgram(p)
      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_2D, L.orden)
      gl.uniform1i(u.orden, 3)
      gl.uniform3fv(u.van, van)
      gl.uniform3fv(u.fv, fuerza)
      gl.uniform1f(u.luz, luz)
      gl.uniform1f(u.tt, reloj)
      F.pinta(L, W, H, { cam, viva: L.si, liso: CERO, plano: L.foto || L.mini ? CERO : NEGRO, corre, reloj })
      return cam
    },
    /** ¿El punto (en pixeles del lienzo) cae en la pantalla del celular? */
    toca(L, cam, x, y) {
      const m = (L.inversa ||= inversa(homografia(1, 1, L.esq))), q = [(x - cam.ox) / cam.s, (y - cam.oy) / cam.s], z = m[2] * q[0] + m[5] * q[1] + m[8]
      const a = (m[0] * q[0] + m[3] * q[1] + m[6]) / z, b = (m[1] * q[0] + m[4] * q[1] + m[7]) / z
      return a > -0.04 && a < 1.04 && b > -0.03 && b < 1.03
    },
    cae,
  }
  return F
}

/** Cuánto lleva de enfocarse una foto: 0 es la pura miniatura. La que ya estaba cuando se llegó a ella sale nítida de una vez. */
export function enfoca(L, reloj, hay = !!L.foto) {
  if (!hay) return (L.tarde = true), (L.desde = null), 0
  if (!L.tarde) return 1
  const k = Math.min(1, Math.max(0, (reloj - (L.desde ??= reloj)) / 0.5))
  if (k === 1) L.tarde = false
  return k * k * (3 - 2 * k)
}
/** Cuántas veces hay que asomarse a la profundidad: si la foto se corre dos pixeles, con dos basta; si nada, ninguna. */
export const cuantosPasos = (L, cam, [x, y]) => {
  const px = Math.max(Math.abs(x) * L.w, Math.abs(y) * L.h) * cam.s
  return px < 0.4 ? 0 : Math.min(10, Math.ceil(px / 2.5) + 2)
}
const CERO = [0, 0, 0, 0], NEGRO = [0, 0, 0, 1], medio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], lejos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** En cada foto hay algo vivo. Blender dejó dicho dónde está (`p`); aquí se dice cómo se mueve. */
const MUEVE = {
  // el poste del barbero: la sexta parte de su alto es una vuelta completa de las franjas
  poste: ({ p: [a, b, c, d] }, r) => [1, [...medio(a, b), ...medio(c, d)], [lejos(a, b) / 2, lejos(c, d) / 2, 1 / 6, (r * 0.42) % 1]],
  // el segundero camina a saltitos y se pasa tantito en cada uno
  reloj: (v, r) => {
    v.h ||= homografia(1, 1, v.p)
    const s = Math.floor(r), t = r - s, k = ((s + 1 - Math.exp(-t * 24) * Math.cos(t * 46)) / 60) * 2 * Math.PI, pt = (q) => cae(v.h, 0.5 + 0.5 * q * Math.sin(k), 0.5 - 0.5 * q * Math.cos(k)), u = lejos(v.p[0], v.p[1])
    return [2, [...pt(-0.17), ...pt(0.63)], [u * 0.0062, u * 0.016, u * 0.022, 0]]
  },
  // el último huevo: cada tanto le da un escalofrío
  huevo: ({ p: [a, b, punta, asiento] }, r) => {
    const t = (r + 1.2) % 3.4, A = lejos(a, b) / 2, B = lejos(punta, asiento) / 2
    return [3, [...asiento, ...medio(punta, asiento)], [A * 1.25, B * 1.2, 0.115 * Math.exp(-t * 2.3) * Math.sin(t * 34) * Math.min(1, t * 14), 0]]
  },
}

/** La inversa de la homografía, por columnas, como la quiere la tarjeta de video. */
export function inversa([a, b, c, d, e, f, g, h]) {
  const A = e - f * h, B = c * h - b, C = b * f - c * e, D = f * g - d, E = a - c * g, F = c * d - a * f, G = d * h - e * g, I = b * g - a * h, J = a * e - b * d, k = 1 / (a * A + b * D + c * G)
  return new Float32Array([A * k, D * k, G * k, B * k, E * k, I * k, C * k, F * k, J * k])
}

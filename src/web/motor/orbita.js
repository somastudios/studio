// Los satélites de Soma, en vivo: cada uno es una pantalla con cuerpo de máquina espacial, y todos
// giran alrededor del planeta. La forma sale de Blender (satelite.bin); la luz se calcula aquí, con
// el mismo sol y el mismo rebote azul que en los renders, para que una cosa no se distinga de la otra.
import { abre, programa, textura } from './gl.js'
import { SOL } from './planeta.js'

const VERT = `
layout(location=0) in vec3 p;layout(location=1) in uvec2 mp;layout(location=2) in vec3 n;layout(location=3) in float ao;layout(location=4) in vec2 uv;
layout(location=5) in vec4 m0;layout(location=6) in vec4 m1;layout(location=7) in vec4 m2;layout(location=8) in vec4 rect;layout(location=9) in vec4 ex;
uniform float esc;uniform vec4 bis;uniform vec4 lente;
flat out int mat;out vec3 vp;out vec3 vn;out vec2 vuv;out float vao;flat out vec4 vrect;flat out vec4 vex;out vec3 vl;
void main(){
  vec3 q=p*esc,r=n;
  if(mp.y>0u){ // las alas giran sobre su bisagra
    float s=mp.y==1u?-1.:1.;float a=s*mix(2.62,.454,ex.x);float c=cos(a),d=sin(a);
    q.xy=mat2(c,d,-d,c)*q.xy;r.xy=mat2(c,d,-d,c)*r.xy;
    q.xy+=mp.y==1u?bis.xy:bis.zw;
  }
  vl=q;
  q=vec3(q.x,q.z,-q.y);r=vec3(r.x,r.z,-r.y);
  vp=vec3(dot(m0,vec4(q,1)),dot(m1,vec4(q,1)),dot(m2,vec4(q,1)));
  vn=vec3(dot(m0.xyz,r),dot(m1.xyz,r),dot(m2.xyz,r));
  mat=int(mp.x);vuv=uv;vao=ao;vrect=rect;vex=ex;
  // lente: distancia focal en x y y, y cuánto se corre el centro
  float z=-vp.z;
  gl_Position=vec4(vp.x*lente.x+lente.z*z,vp.y*lente.y+lente.w*z,(z-.06)*1.004-.06,z);
}`
const FRAG = `
flat in int mat;in vec3 vp;in vec3 vn;in vec2 vuv;in float vao;flat in vec4 vrect;flat in vec4 vex;in vec3 vl;out vec4 sale;
uniform sampler2D atlas,arrugas;uniform vec3 centro,sol;uniform float px,hora;
// lo que se refleja: el planeta abajo, manchas de luz de otras cosas al sol, y negro
vec3 cielo(vec3 r,float ru,vec3 aC,float seno,float luz){
  float c=dot(r,aC),lim=sqrt(max(0.,1.-seno*seno));
  float tapa=smoothstep(lim-.10-ru*.8,lim+.10+ru*.5,c);
  vec3 a=mix(vec3(.10,.30,.78),vec3(.62,.80,1.),.35+.35*sin(r.x*9.+r.z*7.))*luz*tapa;
  float m=sin(r.x*4.3+r.y*2.1+1.)*sin(r.y*3.7-r.z*2.6+.4);
  return a+vec3(1.25,1.08,.86)*smoothstep(.12,.72,m)*(1.-tapa)*.85;
}
void main(){
  vec3 d=normalize(vp),N=normalize(vn);
  // lo que queda detrás del planeta no se ve
  float b=dot(d,centro),lejos=dot(centro,centro)-b*b,ras=sqrt(max(0.,lejos));
  float alfa=1.;
  if(b>0.&&b<length(vp)+.2)alfa=smoothstep(1.-px,1.+px,ras);
  if(alfa<=.003)discard;
  vec3 haciaC=centro-vp;float dC=length(haciaC);vec3 aC=haciaC/dC;float seno=min(.999,1./dC);
  float azul=smoothstep(-.35,.75,dot(-aC,sol));
  float sombra=vex.y;
  vec3 base=vec3(.78,.78,.76);float metal=0.,ru=.45;
  if(mat==2){base=vec3(.012,.012,.014);ru=.5;}
  else if(mat==3){base=vec3(.66,.67,.69);metal=1.;ru=.28;}
  else if(mat==4){base=vec3(.92,.52,.05);metal=.8;ru=.3;}
  else if(mat==5){base=vec3(1.,.55,.15);metal=1.;ru=.2;
    vec3 t=texture(arrugas,vl.xz*1.15+vl.y*vec2(1.1,.7)).xyz*2.-1.;
    vec3 tx=normalize(cross(N,abs(N.y)>.9?vec3(1,0,0):vec3(0,1,0))),ty=cross(N,tx);
    // de lejos las arrugas ya no caben en un pixel: se vuelven un dorado parejo
    float fino=1.-smoothstep(.012,.05,max(fwidth(vl.x),fwidth(vl.z)));
    N=normalize(N*mix(1.,t.z,fino)+(tx*t.x+ty*t.y)*mix(.35,1.,fino));ru=mix(.5,.24,fino);}
  else if(mat==6){ // celda solar: azul profundo con hilos de plata
    vec2 g=abs(fract(vl.xz*10.256+.5)-.5);vec2 w=fwidth(vl.xz*10.256);
    float h=max(1.-smoothstep(.016,.016+w.x*1.4,g.x),1.-smoothstep(.016,.016+w.y*1.4,g.y));h*=1.-smoothstep(.28,.7,max(w.x,w.y));
    vec2 k=floor(vl.xz*10.256+.5);float az=fract(sin(dot(k,vec2(12.9,78.2)))*43758.5);
    base=mix(vec3(.012,.026,.11)*(.8+.5*az),vec3(.30,.34,.44),h);metal=.25;ru=.13;}
  else if(mat==8){base=vec3(.66,.215,.03);metal=.35;ru=.36;}
  vec3 R=reflect(d,N);float nl=max(0.,dot(N,sol)),nv=max(.02,dot(N,-d));
  float F=pow(1.-nv,5.);
  vec3 f0=mix(vec3(.04),base,metal);vec3 fr=f0+(1.-f0)*F*(1.-ru*.7);
  float ref=max(0.,dot(R,sol));
  float e=mix(1400.,14.,sqrt(ru));
  vec3 brillo=vec3(1.,.95,.88)*pow(ref,e)*mix(9.,1.1,sqrt(ru))*sombra*step(0.,dot(N,sol));
  vec3 am=(vec3(.030,.040,.062)+vec3(.09,.25,.62)*azul*clamp(dot(N,aC)*.5+.5,0.,1.)*seno*1.1)*vao;
  vec3 dif=base*(1.-metal)*(vec3(1.,.965,.92)*nl*1.45*sombra*mix(.35,1.,smoothstep(.0,.55,vao))+am);
  if(mat==5)dif+=base*(vec3(1.,.95,.88)*(.16+.62*nl)*sombra+vec3(.05,.10,.22)*azul)*mix(.4,1.,vao);
  vec3 col=dif+fr*(cielo(R,ru,aC,seno,azul)*mix(.35,1.,vao)*mix(1.,.55,ru)+brillo);
  vec3 sal;
  if(mat==0){
    vec3 t=texture(atlas,vrect.xy+vuv*vrect.zw).rgb;
    vec3 g=vec3(.02)+fr*.0+(.04+.96*F)*(cielo(R,.05,aC,seno,azul)*.55)+vec3(1.,.97,.92)*pow(ref,700.)*5.*sombra;
    g=pow(1.-exp(-g*1.55),vec3(1./2.2))*.34;
    sal=t*vex.z*(.94+.06*smoothstep(0.,.10,min(min(vuv.x,1.-vuv.x),min(vuv.y,1.-vuv.y))*2.))+g*(1.-t*.6);
  }else if(mat==7){sal=mix(vec3(.05,.18,.55),vec3(.55,.76,1.),smoothstep(.0,.6,nv))*(.55+.45*vex.z)*1.1;}
  else{col=1.-exp(-col*1.55);sal=pow(col,vec3(1./2.2));}
  // al pasar por atrás, la atmósfera lo tiñe
  if(b>0.&&b<length(vp))sal=mix(sal,vec3(.42,.68,1.),exp(-(ras-1.)*46.)*.8);
  sale=vec4(sal,1.)*alfa*vex.w;
}`

const YO = [1, 0, 0, 0, 1, 0, 0, 0, 1]
const FLOTANTES = 4 * 5 // por satélite: tres renglones de matriz, su lugar en el atlas y sus extras

export async function creaOrbita(gl, base, { chico = false } = {}) {
  const [bin, lista, pant, arr] = await Promise.all([
    fetch(`${base}satelite.bin`).then((r) => r.arrayBuffer()),
    fetch(`${base}pantallas.json`).then((r) => r.json()),
    abre(`${base}${chico ? 'pantallas-c' : 'pantallas'}.webp`),
    abre(`${base}arrugas.webp`),
  ])
  const nc = new DataView(bin).getUint32(0, true)
  const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, nc)))
  const { p, u } = programa(gl, VERT, FRAG)
  const datos = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, datos)
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, 4 + nc), gl.STATIC_DRAW)
  const indices = gl.createBuffer()
  const sats = lista.map((s, i) => ({ ...s, i, alta: s.forma === 'v' }))
  const obras = [] // los trabajos: van aparte porque cada uno trae su video
  const arma = (m, los, cuantos = los.length) => {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, datos)
    const pon = (l, n, t, norma, off) => (gl.enableVertexAttribArray(l), gl.vertexAttribPointer(l, n, t, norma, 16, m.v + off))
    pon(0, 3, gl.SHORT, true, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribIPointer(1, 2, gl.UNSIGNED_BYTE, 16, m.v + 6)
    pon(2, 3, gl.BYTE, true, 8)
    pon(3, 1, gl.UNSIGNED_BYTE, true, 11)
    pon(4, 2, gl.UNSIGNED_SHORT, true, 12)
    const arreglo = new Float32Array(cuantos * FLOTANTES)
    const b = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, arreglo.byteLength, gl.DYNAMIC_DRAW)
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(5 + i)
      gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, FLOTANTES * 4, i * 16)
      gl.vertexAttribDivisor(5 + i, 1)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
    gl.bindVertexArray(null)
    return { m, vao, b, arreglo, los }
  }
  const formas = cab.mallas.map((m, k) => arma(m, sats.filter((s) => s.alta === !!k)))
  const sueltos = cab.mallas.map((m) => arma(m, [], 1))
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, 4 + nc), gl.STATIC_DRAW)
  const tAtlas = textura(gl, { mip: true })
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pant)
  gl.generateMipmap(gl.TEXTURE_2D)
  const an = gl.getExtension('EXT_texture_filter_anisotropic')
  if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8)
  const tArr = textura(gl, { mip: true, repite: true })
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, arr)
  gl.generateMipmap(gl.TEXTURE_2D)

  return {
    sats,
    obras,
    /**
     * `cam`: { lejos, alza, rueda, f, cx, cy } — f es la distancia focal en alturas de pantalla.
     * `donde(s)` llena s con { x, y, z, gy, gx, gz, tam, abre, luz, alfa } en el mundo del planeta.
     */
    pinta(cam, W, H, donde, hora = 0) {
      const ca = Math.cos(cam.alza), sa = Math.sin(cam.alza), cr = Math.cos(cam.rueda), sr = Math.sin(cam.rueda)
      // giro de la cámara: primero se alza y luego se ladea
      const V = [cr, -sr * ca, sr * sa, sr, cr * ca, -cr * sa, 0, sa, ca]
      const fx = (cam.f * 2 * H) / W, fy = cam.f * 2
      for (const s of [...sats, ...obras]) {
        if (s.alfa === 0 && !s.obra) { donde(s); if (s.alfa === 0) { s.prof = -1; continue } } else donde(s)
        const cy = Math.cos(s.gy), sy = Math.sin(s.gy), cx = Math.cos(s.gx || 0), sx = Math.sin(s.gx || 0), cz = Math.cos(s.gz || 0), sz = Math.sin(s.gz || 0)
        // giro propio: Y · X · Z
        const R = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx]
        const k = s.tam
        const M = (s.M ||= new Float32Array(12))
        // `vista`: qué tanto se acomoda respecto a la cámara (1) y no al planeta (0). Lo que cruza enfrente va de uno a otro
        const w = s.vista || 0, D = w >= 1 ? YO : V
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) M[r * 4 + c] = (D[r * 3] * R[c] + D[r * 3 + 1] * R[3 + c] + D[r * 3 + 2] * R[6 + c]) * k
          M[r * 4 + 3] = (V[r * 3] * s.x + V[r * 3 + 1] * s.y + V[r * 3 + 2] * s.z) * (1 - w)
        }
        M[11] -= cam.lejos * (1 - w)
        if (w) (M[3] += s.vx * w), (M[7] += s.vy * w), (M[11] += s.vz * w)
        // la sombra del planeta: si el sol queda tapado, no le pega
        const [a, b, c] = [M[3], M[7], M[11] + cam.lejos]
        const al = a * SOL[0] + b * SOL[1] + c * SOL[2]
        const fuera = Math.sqrt(Math.max(0, a * a + b * b + c * c - al * al))
        s.sombra = al > 0 ? 1 : Math.max(0, Math.min(1, (fuera - 0.96) / 0.09))
        // dónde cae en la pantalla, para poder tocarlo
        const z = -M[11]
        s.prof = z
        s.px = z > 0.05 ? ((M[3] / z) * fx * 0.5 + 0.5 + cam.cx) * W : -1e5
        s.py = z > 0.05 ? (0.5 - (M[7] / z) * fy * 0.5 + cam.cy) * H : -1e5
        s.tpx = ((k * cam.f) / Math.max(0.05, z)) * H
        s.deFrente = -(M[10] * M[11] + M[2] * M[3] + M[6] * M[7]) / (k * Math.hypot(M[3], M[7], M[11]))
        s.tapado = !w && M[11] < -cam.lejos && Math.hypot(s.px - (0.5 + cam.cx) * W, s.py - (0.5 + cam.cy) * H) < (cam.f * H) / Math.sqrt(cam.lejos ** 2 - 1)
      }
      gl.enable(gl.DEPTH_TEST)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tAtlas)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, tArr)
      gl.uniform1i(u.atlas, 0)
      gl.uniform1i(u.arrugas, 1)
      gl.uniform3f(u.centro, 0, 0, -cam.lejos)
      gl.uniform3fv(u.sol, SOL)
      gl.uniform1f(u.px, Math.sqrt(cam.lejos ** 2 - 1) / (cam.f * H))
      gl.uniform1f(u.hora, hora)
      gl.uniform1f(u.esc, cab.esc)
      gl.uniform4f(u.lente, fx, fy, cam.cx * 2, -cam.cy * 2)
      for (const { m, vao, b, arreglo, los } of formas) {
        // de lejos a cerca: las orillas suaves quedan bien
        los.sort((x, y) => y.prof - x.prof)
        let n = 0
        for (const s of los) {
          if (s.alfa === 0 || s.prof < 0.12) continue
          const o = n++ * FLOTANTES
          arreglo.set(s.M, o)
          arreglo.set(s.r, o + 12)
          arreglo[o + 16] = s.abre ?? 1
          arreglo[o + 17] = s.sombra
          arreglo[o + 18] = s.luz ?? 1
          arreglo[o + 19] = s.alfa ?? 1
        }
        if (!n) continue
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, arreglo, 0, n * FLOTANTES)
        gl.uniform4f(u.bis, ...m.bisagras[0], ...m.bisagras[1])
        gl.bindVertexArray(vao)
        gl.drawElementsInstanced(gl.TRIANGLES, m.ni, gl.UNSIGNED_SHORT, m.i, n)
      }
      // los trabajos, uno por uno, con su propia pantalla
      for (const s of obras) {
        if (s.alfa === 0 || s.prof < 0.12 || !s.tex) continue
        const { m, vao, b, arreglo } = sueltos[s.alta ? 1 : 0]
        arreglo.set(s.M, 0)
        arreglo.set([0, 0, 1, 1], 12)
        arreglo.set([s.abre ?? 1, 1, s.luz ?? 1, s.alfa ?? 1], 16)
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, arreglo)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, s.tex)
        gl.uniform4f(u.bis, ...m.bisagras[0], ...m.bisagras[1])
        gl.bindVertexArray(vao)
        gl.drawElementsInstanced(gl.TRIANGLES, m.ni, gl.UNSIGNED_SHORT, m.i, 1)
      }
      gl.bindVertexArray(null)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
    },
    /** El satélite que está bajo el dedo, o null. */
    toca(x, y, holgura = 1.15) {
      let mejor = null
      for (const s of [...obras, ...sats]) {
        if (s.tapado || s.prof < 0.2 || (s.alfa ?? 1) < 0.5) continue
        const w = s.tpx * (s.alta ? 0.44 : 0.86) * holgura, h = s.tpx * (s.alta ? 0.72 : 0.56) * holgura
        if (Math.abs(x - s.px) < w && Math.abs(y - s.py) < h && (!mejor || s.prof < mejor.prof)) mejor = s
      }
      return mejor
    },
  }
}

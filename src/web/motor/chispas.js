// Las chispas del trueno: puntos que salen de un solo lugar, se frenan y se quedan un momento
// girando en un anillo de polvo antes de apagarse. Todo se calcula en la tarjeta de video.
import { programa } from './gl.js'

const VERT = `
layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform float t,alto;uniform vec4 lente;uniform mat3 V;uniform float lejos;out vec4 c;
void main(){
  float vida=a.w,k=1.-exp(-t*(2.2+b.x*2.4));
  vec3 d=a.xyz;float R=(1.1+b.y*2.6);
  // al principio vuelan derecho; luego algo los jala hacia el plano de la órbita
  float jala=smoothstep(.5,2.6,t);
  float g=atan(d.x,d.z)+jala*(t-.5)*(.5+.5*b.x);
  float plano=length(d.xz);
  vec3 p=vec3(sin(g)*mix(plano,1.,jala*.7),d.y*(1.-jala*.93),cos(g)*mix(plano,1.,jala*.7))*R*k;
  p=V*p;p.z-=lejos;
  float z=-p.z;float apaga=smoothstep(0.,.08,t)*(1.-smoothstep(vida*.45,vida,t));
  gl_Position=vec4(p.x*lente.x+lente.z*z,p.y*lente.y+lente.w*z,0.,max(z,.01));
  gl_PointSize=clamp((.004+.016*b.z*b.z)*alto*lente.y*.5/max(z,.25),1.,alto*.02);
  if(z<.1)gl_Position=vec4(2,2,2,1);
  vec3 calor=mix(vec3(1.,.96,.88),mix(vec3(1.,.52,.14),vec3(.35,.62,1.),step(.62,b.w)),smoothstep(0.,.7,t));
  c=vec4(calor,1.)*apaga*(.5+.5*sin(t*(20.+b.w*50.)+b.y*40.)*step(.7,b.x)+.3);
}`
const FRAG = `in vec4 c;out vec4 s;void main(){float r=length(gl_PointCoord-.5)*2.;s=c*pow(max(0.,1.-r),1.8);s.a=0.;}`

export function creaChispas(gl, cuantas = 1500) {
  const { p, u } = programa(gl, VERT, FRAG)
  let x = 7
  const az = () => (x = (x * 16807) % 2147483647) / 2147483647
  const d = new Float32Array(cuantas * 8)
  for (let i = 0; i < cuantas; i++) {
    const z = az() * 2 - 1, g = az() * 6.2832, r = Math.sqrt(1 - z * z)
    d.set([r * Math.cos(g), z, r * Math.sin(g), 1.2 + az() ** 2 * 4.2, az(), az(), az(), az()], i * 8)
  }
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW)
  for (const i of [0, 1]) gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16)
  gl.bindVertexArray(null)
  return {
    pinta(cam, W, H, t) {
      if (t <= 0 || t > 5.6) return
      const ca = Math.cos(cam.alza), sa = Math.sin(cam.alza), cr = Math.cos(cam.rueda), sr = Math.sin(cam.rueda)
      gl.useProgram(p)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      // por columnas
      gl.uniformMatrix3fv(u.V, false, [cr, sr, 0, -sr * ca, cr * ca, sa, sr * sa, -cr * sa, ca])
      gl.uniform1f(u.lejos, cam.lejos)
      gl.uniform1f(u.t, t)
      gl.uniform1f(u.alto, H)
      gl.uniform4f(u.lente, (cam.f * 2 * H) / W, cam.f * 2, cam.cx * 2, -cam.cy * 2)
      gl.bindVertexArray(vao)
      gl.drawArrays(gl.POINTS, 0, cuantas)
      gl.bindVertexArray(null)
      gl.disable(gl.BLEND)
    },
  }
}

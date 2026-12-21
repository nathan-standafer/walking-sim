import { flights } from './bridge-layout.js'
import { access } from './route.js'
import * as T from 'three'
import { rgb } from './builder.js'

// Camera-facing light flares and flat ground contact shadows.
function sprites(list, kind, app) {
  const plane = new T.PlaneGeometry(1, 1)
  const geom = new T.InstancedBufferGeometry()
  geom.index = plane.index
  geom.setAttribute('position', plane.attributes.position)
  geom.setAttribute('uv', plane.attributes.uv)
  for (const [key, n] of [
    ['origin', 3],
    ['tint', 3],
    ['size', 2],
  ]) {
    geom.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(list.flatMap((o) => o[key])), n))
  }
  const material = new T.ShaderMaterial({
    vertexShader: `
      attribute vec3 origin,tint;
      attribute vec2 size;
      varying vec3 C,P;
      varying vec2 V;
      void main(){
        vec3 p=(modelMatrix*vec4(origin,1.)).xyz;
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        vec3 up=vec3(0,1,0);
        #ifdef SHADE
          right=vec3(1,0,0); up=vec3(0,0,1);
        #endif
        #ifdef FLARE
          up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        #endif
        P=p+right*size.x*position.x+up*size.y*position.y;
        V=uv;
        C=tint;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }
    `,
    fragmentShader: `
      varying vec3 C,P;
      varying vec2 V;
      uniform float clip;
      void main(){
        if(P.y<clip)discard;
        vec2 a=abs(V-.5)*2.;
        float r=length(a);
        #ifdef SHADE
          gl_FragColor=vec4(0.,0.,.018,max(0.,1.-r)*.84*C.r);
        #else
          float star=exp(-min(a.x,a.y)*143.)+exp(-abs(a.x-a.y)*189.)*.34;
          float strength=pow(max(0.,1.-r),4.)*(.33+1.8*star)+.36*exp(-21.*r);
          gl_FragColor=vec4(C*strength,1.);
        #endif
      }`,
    uniforms: { clip: app.shared.clip },
    defines: { [kind]: 1 },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: kind === 'FLARE' ? T.AdditiveBlending : T.NormalBlending,
    forceSinglePass: true,
  })
  const mesh = new T.Mesh(geom, material)
  mesh.frustumCulled = false
  return mesh
}
export function life(b) {
  const { app } = b
  const shadows = [],
    flares = []
  function shade(x, y, z, w = 1.1, h = 0.95, opacity = 1) {
    shadows.push({ origin: [x, y + 0.014, z], size: [w, h], tint: [opacity, 1, 1] })
  }
  const glow = (x, y, z, diameter, tint) =>
    flares.push({ origin: [x, y, z], size: [diameter, diameter], tint: rgb(tint) })
  for (const s of [-1, 1]) {
    for (let z = -108; z < 79; z += 3)
      if (!access.some((a) => Math.abs(a - z) < 1.55)) glow(10.09 * s, 1.62, z, 0.96, 0xffac5b)
    for (const f of [-1, 1])
      for (const [a, b, high, low, n] of flights(s !== f)) {
        for (let i = 1; i < n; i += 3) {
          const z = f * (a + ((i + 1) * (b - a)) / n + 0.03),
            y = high - (i * (high - low)) / n - 0.085
          for (const k of [-1, 1]) glow(s * 11.85 + k * 1.15, y, z, 0.54, 0xffce96)
        }
      }
    for (const z of [-117, 85]) {
      for (let i = -4; i <= 4; i++) {
        glow(i * 3, 4.22, z - 3.65 * Math.sign(z), 2.7, 0x6a8cff)
      }
    }
  }
  return {
    glow,
    shade,
    finish(boat) {
      app.scene.add(sprites(shadows, 'SHADE', app), sprites(flares, 'FLARE', app))
      const running = []
      for (const s of [-1, 1]) {
        for (const z of [-4, -2, 0, 2, 4])
          running.push({ origin: [s * 1.85, 1.08, z], size: [1.33, 1.33], tint: [0.16, 0.22, 0.96] })
        running.push({ origin: [s * 1.54, 2.44, 3.83], size: [2.1, 2.1], tint: [1, 0.78, 0.6] })
      }
      boat.add(sprites(running, 'FLARE', app))
    },
  }
}

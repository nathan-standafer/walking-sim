import { access, planters } from './route.js'
import * as T from 'three'
import { random, pick, rgb } from './builder.js'

// Screen-facing photographic cutouts, anchored in world space. Kept separate
// from the surrounding structures so they also face the mirrored eyes.
function sprites(list, kind, app, map = null) {
  const plane = new T.PlaneGeometry(1, 1)
  const geom = new T.InstancedBufferGeometry()
  geom.index = plane.index
  geom.setAttribute('position', plane.attributes.position)
  geom.setAttribute('uv', plane.attributes.uv)
  for (const [key, n] of [
    ['origin', 3],
    ['tint', 3],
    ['size', 2],
    ['crop', 4],
  ]) {
    geom.setAttribute(
      key,
      new T.InstancedBufferAttribute(new Float32Array(list.flatMap((o) => o[key] ?? [0, 0, 1, 1])), n)
    )
  }
  const material = new T.ShaderMaterial({
    vertexShader: `
      attribute vec3 origin,tint;
      attribute vec2 size;
      attribute vec4 crop;
      varying vec3 C,P;
      varying vec2 V;
      varying float D;
      void main(){
        vec3 p=(modelMatrix*vec4(origin,1.)).xyz;
        D=distance(p,cameraPosition);
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        vec3 up=vec3(0,1,0);
        #ifdef SHADE
          right=vec3(1,0,0); up=vec3(0,0,1);
        #endif
        #ifdef FLARE
          up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        #endif
        P=p+right*size.x*position.x+up*size.y*position.y;
        V=crop.xy+uv*crop.zw;
        C=tint;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }
    `,
    fragmentShader: `
      varying vec3 C,P;
      varying vec2 V;
      varying float D;
      uniform float clip;
      uniform sampler2D tex;
      void main(){
        if(P.y<clip)discard;
        vec2 a=abs(V-.5)*2.;
        float r=length(a);
        #if defined(PERSON) || defined(VISITOR)
          vec4 c=texture2D(tex,V);
          #ifdef PERSON
          float stipple=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
          if(c.a<.52||smoothstep(.85,1.45,D)<stipple)discard;
          #else
          if(c.a<.52)discard;
          #endif
          float fog=1.-exp(-max(0.,D-12.)*.004);
          vec3 lit=c.rgb*C+vec3(.009,.008,.024);
          gl_FragColor=vec4(mix(lit,vec3(.16,.14,.24),fog),1.);
        #elif defined(SHADE)
          gl_FragColor=vec4(0.,0.,.018,max(0.,1.-r)*.84*C.r);
        #else
          float star=exp(-min(a.x,a.y)*143.)+exp(-abs(a.x-a.y)*189.)*.34;
          float strength=pow(max(0.,1.-r),4.)*(.33+1.8*star)+.36*exp(-21.*r);
          gl_FragColor=vec4(C*strength,1.);
        #endif
      }`,
    uniforms: { clip: app.shared.clip, tex: { value: map } },
    defines: { [kind]: 1 },
    side: T.DoubleSide,
    transparent: kind === 'SHADE' || kind === 'FLARE',
    depthWrite: kind === 'PERSON' || kind === 'VISITOR',
    blending: kind === 'FLARE' ? T.AdditiveBlending : T.NormalBlending,
    forceSinglePass: true,
  })
  const mesh = new T.Mesh(geom, material)
  mesh.frustumCulled = false
  return mesh
}
export function life(b) {
  const { app, maps } = b
  const people = [],
    passengers = [],
    shadows = [],
    flares = []
  const portraits = [
    [70, 10, 261, 486],
    [326, 24, 498, 488],
    [564, 4, 748, 493],
    [818, 32, 986, 486],
    [1047, 12, 1232, 488],
    [1304, 6, 1499, 494],
    [54, 524, 247, 1019],
    [280, 512, 504, 1014],
    [546, 518, 739, 1020],
    [797, 505, 997, 1016],
    [1054, 532, 1230, 1017],
    [1321, 505, 1498, 1021],
  ]
  function shade(x, y, z, w = 1.1, h = 0.95, opacity = 1) {
    shadows.push({ origin: [x, y + 0.014, z], size: [w, h], tint: [opacity, 1, 1] })
  }
  function portrait(id, h, f = 1) {
    const [l, t, r, b] = portraits[id],
      crop = [l / 1536, 1 - (t + (b - t) * f) / 1024, (r - l) / 1536, ((b - t) * f) / 1024]
    return { crop, size: [(h * (r - l)) / (b - t), h * f] }
  }
  function person(x, y, z, id, aboard = false) {
    const h = 1.56 + 0.27 * random(),
      f = aboard ? 0.57 : 1
    const light = pick([0xe1cefe, 0xf7e3e1, 0xd3dfff, 0xe599a2, 0xaec7ff, 0xdeb2a0])
    const tint = rgb(light, 0.78 + random() * 0.52)
    if (!aboard && x > 0 && Math.abs(z - 30.5) < 5.5) return
    const list = aboard ? passengers : people
    list.push({ origin: [x, y + (h * f) / 2, z], tint, ...portrait(id, h, f) })
    if (!aboard) shade(x, y, z)
  }
  const glow = (x, y, z, diameter, tint) =>
    flares.push({ origin: [x, y, z], size: [diameter, diameter], tint: rgb(tint) })
  for (const s of [-1, 1]) {
    for (let z = -108; z < 79; z += 3)
      if (!access.some((a) => Math.abs(a - z) < 1.55)) glow(10.09 * s, 1.62, z, 0.96, 0xffac5b)
    for (let z = -107; z < 78; z += 2 + random() * 4) {
      if (
        Math.abs(z) < 14 ||
        planters.some((a) => Math.abs(a + 0.65 * s - z) < 2) ||
        access.some((a) => Math.abs(a - z) < 2) ||
        (s < 0 && Math.abs(z + 52) < 10)
      )
        continue
      if (s > 0 && Math.abs(z - 21) < 3.4) continue
      let x = s * (10.9 + random() * 2.38)
      person(x, 2.01, z, pick([1, 2, 3, 8, 11, 5, 7]))
      if (random() > 0.24) person(x + s * 0.22, 2.01, z + 0.75, pick([0, 4, 6, 9, 10]))
      if (random() > 0.73) person(s * 10.87, 2.01, z + 1.5, 4)
    }
    for (let z of [-91, -56, -20, -8, 4, 13, 26, 65]) {
      z += s > 0 ? 2.44 : 0
      const x = s * (s < 0 ? 9.66 : 9.46)
      if ((s < 0 && z === 26) || z === 4 || z === 13) continue
      person(x, 1.35, z, pick(s < 0 ? [3, 4, 5, 6] : [2, 8, 9]))
      person(x - s * 0.09, 1.35, z + 0.78, pick(s < 0 ? [0, 1, 7] : [10, 11, 4]))
    }
    for (let x = -13; x <= 13; x += 0.7 + random() * 0.78) {
      if (Math.abs(x) < 2.4 || Math.abs(x) > 9.4) continue
      const z = s * (5.5 + 1.35 * (1 - (x / 11.5) ** 2) - 0.49)
      person(x, 5.715, z, pick([0, 1, 3, 5, 6, 7, 8, 9, 10, 11]))
      if (random() > 0.46) person(x, 5.715, z - s * (2.75 + random() * 1.7), pick([2, 3, 4, 5, 6, 7, 10]))
    }
    for (const f of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        person(f * (6.8 + i * 0.81), 5.715, s * (1.76 + random() * 0.48), pick([0, 2, 3, 4, 6, 8, 9, 10]))
    }
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 2; j++) {
        if (random() > 0.21)
          person(s * (0.53 + 0.64 * j), 1.22, -3.06 + i * 0.93, pick([0, 1, 2, 3, 4, 5, 8, 11]), true)
      }
    }
    for (let i = 0; i < 22; i += 2) {
      let z = s * (5.93 + i * 0.332),
        y = 5.65 - (i * 3.7) / 22
      for (let a of [-1, 1]) glow(11.85 * a, y, z, 0.92, 0x8aa2ff)
    }
    for (const z of [-117, 85]) {
      for (let i = -4; i <= 4; i++) {
        glow(i * 3, 4.22, z - 3.65 * Math.sign(z), 2.7, 0x6a8cff)
      }
    }
  }
  app.scene.add(sprites(people, 'PERSON', app, maps.people))
  return {
    glow,
    shade,
    // Keep the three close-up positions occupied even without the optional GLB.
    // These figures have collision volumes, so they can stay visible at close range.
    visitorSprites(locations) {
      const styles = { Camilo: [9, 1.78], Juliette: [8, 1.64], Vivian: [10, 1.71] }
      const list = locations.map(([name, x, z]) => {
        const [id, h] = styles[name]
        const floor = x < 15 ? 2.01 : 2.025
        shade(x, floor, z, 0.77, 0.52, 0.7)
        return {
          origin: [x, floor + h / 2, z],
          tint: x < 15 ? [0.95, 0.92, 1.1] : [1.14, 1.13, 1.1],
          ...portrait(id, h),
        }
      })
      const mesh = sprites(list, 'VISITOR', app, maps.people)
      mesh.name = 'VisitorSprites'
      app.scene.add(mesh)
      return (camera) => {
        mesh.visible = Math.abs(camera.position.z - 30.5) < 53
      }
    },
    finish(boat) {
      app.scene.add(sprites(shadows, 'SHADE', app), sprites(flares, 'FLARE', app))
      boat.add(sprites(passengers, 'PERSON', app, maps.people))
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

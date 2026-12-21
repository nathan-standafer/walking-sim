import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rgb } from './builder.js'

// Enamel shop sculpture. Model in sign coordinates, with positive depth
// projecting over the footpath. All of the shells share a single draw.
export function octopus({ app, box, pole }) {
  const pieces = []
  const scarlet = 0xdb1c32,
    red = 0xab1222,
    cream = 0xffce96,
    ink = 0x201126
  function paint(g, color) {
    const n = g.attributes.position.count
    g.setAttribute('color', new T.Float32BufferAttribute(Array(n).fill(rgb(color)).flat(), 3))
    pieces.push(g)
  }
  function oval(x, y, z, w, h, d, color, roll = 0) {
    const g = new T.SphereGeometry(1, 44, 28).scale(w, h, d).rotateZ(roll).translate(x, y, z)
    paint(g, color)
  }
  function arm(points, width, color, suckers = true) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const count = points.length * 9
    const g = new T.TubeGeometry(path, count, 1, 20, false)
    const pos = g.attributes.position
    const normal = g.attributes.normal
    const direction = new T.Vector3()
    const radius = (t) => width * (0.052 + 0.948 * Math.pow(1 - t, 0.63))
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        p = path.getPointAt(t),
        r = radius(t)
      for (let j = 0; j <= 20; j++) {
        const k = i * 21 + j
        direction.fromBufferAttribute(normal, k)
        pos.setXYZ(k, p.x + r * direction.x, p.y + r * direction.y, p.z + r * direction.z)
      }
    }
    paint(g, color)
    if (!suckers) return
    // Follow the curve's tangent around each curl. Tilt towards the river
    // to expose the inner rim of the suckers, including on the raised tips.
    const tangent = new T.Vector3(),
      axis = new T.Vector3(),
      front = new T.Vector3(0, 0, 1)
    const len = path.getLength()
    const winding = Math.sign(path.getTangentAt(0.26).x) || 1
    for (let t = 0.21; t < 0.93; t += (0.83 * radius(t) + 0.023) / len) {
      const p = path.getPointAt(t),
        r = radius(t)
      path.getTangentAt(t, tangent)
      axis.crossVectors(tangent, front).normalize()
      axis.multiplyScalar(winding)
      axis.z = 0.9 + 0.32 * Math.sin(10 * t)
      axis.normalize()
      p.addScaledVector(axis, r * 0.94)
      const rot = new T.Quaternion().setFromUnitVectors(front, axis)
      const lip = new T.TorusGeometry(0.259 * r, 0.104 * r, 7, 12)
      lip.applyQuaternion(rot).translate(p.x, p.y, p.z)
      paint(lip, cream)
    }
  }
  arm(
    [
      [-0.45, -0.08, 0.46],
      [-1.38, 0.11, 0.48],
      [-1.95, 0.65, 0.47],
      [-2.65, 0.64, 0.43],
      [-2.88, 0.21, 0.4],
      [-2.44, 0.05, 0.54],
      [-2.27, 0.32, 0.51],
    ],
    0.323,
    red
  )
  arm(
    [
      [0.19, -0.26, 0.35],
      [1.29, 0.15, 0.45],
      [1.66, 0.81, 0.67],
      [2.24, 0.93, 0.75],
      [2.89, 0.31, 0.71],
      [3.45, 0.48, 0.66],
      [3.35, 0.87, 0.63],
      [3.08, 0.74, 0.62],
    ],
    0.352,
    scarlet
  )
  arm(
    [
      [-0.71, -0.29, 0.63],
      [-1.65, -0.41, 0.58],
      [-2.45, -0.86, 0.47],
      [-3.55, -0.47, 0.56],
      [-4.04, -0.55, 0.38],
      [-4.28, -0.15, 0.34],
      [-4.03, 0.05, 0.39],
    ],
    0.286,
    scarlet
  )
  arm(
    [
      [0.21, -0.47, 0.52],
      [1.34, -0.39, 0.81],
      [2.18, 0.02, 0.86],
      [3.42, -0.47, 0.59],
      [4.18, -0.34, 0.38],
      [4.37, 0.04, 0.45],
      [4.13, 0.09, 0.46],
    ],
    0.317,
    red
  )
  arm(
    [
      [-0.38, -0.43, 0.81],
      [-1.29, -0.75, 0.96],
      [-1.39, -1.18, 0.81],
      [-1.95, -1.27, 0.78],
      [-2.24, -1.08, 0.82],
    ],
    0.299,
    red
  )
  arm(
    [
      [0.11, -0.45, 0.74],
      [1.31, -0.98, 1.01],
      [2.14, -0.72, 0.96],
      [2.78, -1.07, 0.88],
      [3.61, -1.03, 0.72],
      [3.71, -0.8, 0.68],
    ],
    0.307,
    scarlet
  )
  arm(
    [
      [-0.31, -0.36, 1.08],
      [-0.74, -0.87, 1.26],
      [-0.53, -1.34, 1.12],
      [-0.94, -1.43, 1.19],
      [-1.07, -1.21, 1.24],
    ],
    0.323,
    scarlet
  )
  arm(
    [
      [0.1, -0.36, 1.07],
      [0.98, -0.83, 1.36],
      [0.76, -1.32, 1.27],
      [0.38, -1.2, 1.33],
      [0.42, -0.92, 1.42],
    ],
    0.328,
    red
  )
  oval(-0.26, 0.302, 0.684, 1.131, 1.007, 0.874, scarlet, -0.23)
  for (const s of [-1, 1]) {
    const x = -0.24 + s * 0.526
    oval(x, 0.168, 1.409, 0.281, 0.206, 0.14, ink, 0.22 * s)
    oval(x, 0.161, 1.459, 0.246, 0.166, 0.133, 0xffb624, 0.22 * s)
    oval(x + 0.052, 0.147, 1.577, 0.066, 0.121, 0.045, ink)
    oval(x + 0.027, 0.205, 1.617, 0.028, 0.031, 0.017, 0xfffbe5)
    oval(x, 0.363, 1.418, 0.34, 0.078, 0.135, red, 0.32 * s)
  }
  oval(-0.238, -0.235, 1.492, 0.301, 0.253, 0.29, red)
  paint(new T.TorusGeometry(0.201, 0.102, 18, 42).translate(-0.238, -0.248, 1.734), scarlet)
  oval(-0.238, -0.248, 1.76, 0.159, 0.159, 0.04, ink)
  const mesh = new T.Mesh(
    mergeGeometries(pieces),
    new T.ShaderMaterial({
      uniforms: { clip: app.shared.clip },
      vertexShader: `
      attribute vec3 color;
      varying vec3 P,N,C;
      void main(){
        P=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        C=color;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
      fragmentShader: `
      varying vec3 P,N,C;
      uniform float clip;
      void main(){
        if(P.y<clip)discard;
        vec3 n=normalize(N),v=normalize(cameraPosition-P);
        vec3 r=reflect(-v,n);
        float top=max(0.,dot(n,normalize(vec3(-.22,.86,-.39))));
        float foot=max(0.,dot(n,normalize(vec3(-.54,-.78,.32))));
        vec3 c=C*(vec3(.38,.28,.49)+vec3(.67,.65,1.)*top+vec3(.55,.38,.24)*foot);
        float fleck=sin(P.y*72.+sin(P.z*81.))*sin(P.z*62.+P.x*73.);
        c*=.965+.055*fleck;
        c+=vec3(.84,.74,1.)*pow(max(0.,dot(r,normalize(vec3(.32,.8,-.19)))),17.);
        c+=vec3(.22,.41,.98)*pow(max(0.,1.-abs(dot(n,v))),3.)*smoothstep(-.6,.8,-n.z);
        c+=vec3(.81,.46,.23)*pow(max(0.,dot(r,normalize(vec3(-.6,-.91,.64)))),24.);
        gl_FragColor=vec4(c,1.);
      }`,
    })
  )
  mesh.name = 'Takoyaki • lacquered octopus'
  mesh.rotation.y = -Math.PI / 2
  mesh.position.set(14.53, 7.183, 41)
  app.scene.add(mesh)
  // Recessed fins, backlighting and a run of individual spotlights.
  box(14.88, 7.12, 41, 0.63, 3.04, 9.87, 0x251e35)
  for (let i = -21; i <= 21; i++) box(14.53, 7.12, 41 + 0.222 * i, 0.077, 2.925, 0.039, 0x535465, 'steel')
  for (const s of [-1, 1]) {
    box(14.423, 7.082, 41 + s * 4.79, 0.115, 2.806, 0.102, 0x82aeff, 'flat')
    box(14.456, 7.12 + s * 1.385, 41, 0.121, 0.056, 9.582, 0xa4cbff, 'flat')
    for (const k of [1.6, 3.52]) {
      const z = 41 + s * k
      pole([13.85, 8.516, z], [13.498, 8.294, z], 0.086, 0x565061)
      pole([13.498, 8.294, z], [13.566, 8.174, z], 0.109, 0xffedc4, 'flat')
    }
  }
}

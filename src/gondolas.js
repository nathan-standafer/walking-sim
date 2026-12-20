import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carCount, gondolaPose, shellRadius } from './ebisu.js'

const pi = Math.PI,
  berry = 0xb41d3b,
  black = 0x1d1825,
  nickel = 0xb8b0a8
const paint = 0,
  metal = 1,
  strip = 2,
  lamp = 3,
  inside = 4,
  badge = 5

// Cross-sections run from the back of the barrel towards the river.
// All solids in each moving assembly are drawn as a single instanced mesh.
function assembly() {
  const parts = []
  function add(shape, c, finish = paint) {
    // RoundedBoxGeometry is non-indexed. Keep the revolution surfaces indexed.
    if (!shape.index) shape.setIndex(Array.from({ length: shape.attributes.position.count }, (_, i) => i))
    const count = shape.attributes.position.count
    const value = [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, finish]
    const layers = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) layers.set(value, i * 4)
    shape.setAttribute('layer', new T.BufferAttribute(layers, 4))
    parts.push(shape)
  }
  function box(x, y, z, w, h, d, color, kind, bevel = 0) {
    const shape = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new T.BoxGeometry(w, h, d)
    add(shape.translate(x, y, z), color, kind)
  }
  function axle(x, y, z, r, length, color, kind = metal) {
    add(new T.CylinderGeometry(r, r, length, 12).rotateZ(-pi / 2).translate(x, y, z), color, kind)
  }
  function spin(profile, color, kind = paint, steps = 56) {
    add(lathe(profile, steps), color, kind)
  }
  return { add, box, axle, spin, build: () => mergeGeometries(parts) }
}

function lathe(profile, steps = 56) {
  return new T.LatheGeometry(
    profile.map(([x, r]) => new T.Vector2(r, x)),
    steps
  ).rotateZ(-pi / 2)
}

function carrier() {
  const { box, axle, spin, build } = assembly()
  const r = shellRadius
  spin(
    [
      [-1.394, 0],
      [-1.394, 1.19],
      [-1.34, 1.36],
      [-1.21, 1.46],
      [-0.98, 1.49],
      [0.86, 1.49],
      [1.07, 1.47],
      [1.12, 1.42],
    ],
    berry
  )
  // Pressed bands around the painted skin, split seals and faceted drive ring.
  for (const x of [-1.04, -0.89, 0.72, 0.92]) {
    spin(
      [
        [x - 0.026, 1.48],
        [x - 0.013, 1.51],
        [x + 0.024, 1.51],
        [x + 0.039, 1.48],
      ],
      x < 0 ? 0x4b2937 : 0x77142c,
      metal,
      40
    )
  }
  spin(
    [
      [0.99, 1.47],
      [1.06, r],
      [1.137, r],
      [1.201, 1.475],
      [1.21, 1.319],
      [1.15, 1.267],
      [1.04, 1.26],
    ],
    0x8d152d
  )
  spin(
    [
      [1.206, 1.452],
      [1.23, 1.44],
      [1.23, 1.337],
      [1.207, 1.323],
    ],
    0x542337,
    metal
  )
  spin(
    [
      [1.216, 1.43],
      [1.255, 1.419],
      [1.255, 1.353],
      [1.216, 1.341],
    ],
    0xffffff,
    strip,
    80
  )
  spin(
    [
      [1.161, 1.3],
      [1.18, 1.253],
      [1.162, 1.228],
      [1.091, 1.211],
      [1.04, 1.204],
    ],
    black
  )
  spin(
    [
      [1.121, 1.212],
      [1.126, 1.197],
      [1.081, 1.177],
    ],
    nickel,
    metal
  )
  spin(
    [
      [1.094, 1.182],
      [0.91, 1.289],
      [0.78, 1.313],
      [-1.06, 1.313],
      [-1.29, 1.17],
      [-1.29, 0],
    ],
    0x483747,
    inside
  )
  for (let i = 0; i < 16; i++) {
    const a = (2 * pi * (i + 0.5)) / 16
    axle(1.205, 1.486 * Math.cos(a), 1.486 * Math.sin(a), 0.022, 0.022, nickel)
  }
  // The shoes engage two guide rails on the inward side of the circuit.
  for (const s of [-1, 1]) {
    const x = s * 0.97
    box(x, 0, -1.51, 0.23, 1.38, 0.31, 0x95152e, paint, 0.041)
    for (const f of [-1, 1]) {
      box(x, 0.55 * f, -1.633, 0.174, 0.22, 0.37, berry)
      axle(x, 0.55 * f, -1.72, 0.142, 0.27, black)
      axle(x, 0.55 * f, -1.72, 0.107, 0.303, 0xa08081)
      axle(x, 0.55 * f, -1.72, 0.054, 0.341, 0x5d4242)
    }
  }
  box(0, 0, -1.534, 1.94, 0.32, 0.153, 0x89182a)
  return build()
}

function compartment() {
  const { box, add, axle, build } = assembly()
  box(0, -0.987, 0, 1.38, 0.106, 1.508, 0x38313f, inside)
  box(0, -0.868, 0, 1.41, 0.162, 1.71, 0x423841, inside, 0.051)
  for (const x of [-0.302, 0.04, 0.345]) box(x, -0.773, 0, 0.025, 0.028, 1.66, 0x746363, metal)
  for (const s of [-1, 1]) box(-0.19, -0.972, s * 0.466, 0.66, 0.29, 0.071, 0x3a3238, metal)
  box(0, -1.12, 0, 0.317, 0.41, 0.25, black, metal)
  box(-0.274, -0.631, 0, 0.48, 0.362, 1.926, 0x482139, inside)
  // Twin rear doors with rounded window recesses and a centre latch.
  for (const s of [-1, 1]) {
    box(-0.626, 0.049, s * 0.48, 0.09, 1.514, 0.946, 0xe6dbc2, inside, 0.044)
    box(-0.626, 0.29, s * 0.47, 0.141, 0.76, 0.702, 0x4f3841, inside, 0.07)
    box(-0.626, 0.29, s * 0.47, 0.154, 0.67, 0.63, 0x27334a, metal, 0.073)
    box(-0.626, 0.04, s * 0.064, 0.167, 0.237, 0.027, nickel, metal)
    for (const h of [-0.54, 0.663]) box(-0.626, h, s * 0.918, 0.18, 0.131, 0.056, nickel, metal)
    for (let i = 0; i < 5; i++) box(-0.68, -0.27 - i * 0.038, s * 0.49, 0.008, 0.015, 0.524, 0x574654, inside)
  }
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.503
    box(-0.253, -0.456, z, 0.486, 0.105, 0.494, 0xba3952, inside, 0.047)
    box(-0.492, -0.112, z, 0.138, 0.639, 0.494, 0x9b2846, inside, 0.054)
    box(-0.495, 0.163, z, 0.143, 0.082, 0.462, 0xf1aa69, inside, 0.027)
  }
  // Lap bar, brushed grip and warm cabin lighting.
  for (const s of [-1, 1]) {
    box(0.162, -0.372, s * 0.973, 0.04, 0.407, 0.057, nickel, metal)
    axle(0.164, -0.184, s * 0.981, 0.049, 0.076, 0x382835)
  }
  box(0.159, -0.183, 0, 0.055, 0.055, 1.949, 0xd4c7b3, metal, 0.026)
  box(0, 0.986, 0, 0.45, 0.097, 1.382, 0x978881, inside, 0.045)
  box(0.143, 0.934, 0, 0.188, 0.041, 0.733, 0xffefc8, lamp)
  box(0, 1.02, 0, 0.22, 0.284, 0.227, 0x44333c, inside)
  box(0.73, -0.851, 0, 0.178, 0.166, 0.386, 0x312936, metal, 0.027)
  add(new T.PlaneGeometry(0.347, 0.126).rotateY(pi / 2).translate(0.822, -0.84, 0), 0xffffff, badge)
  return build()
}

function numbers() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#2f1725'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff4d1'
  ctx.font = 'bold 49px sans-serif'
  for (let i = 0; i < carCount; i++)
    ctx.fillText(String(i + 1).padStart(2, '0'), (i % 8) * 128 + 64, Math.floor(i / 8) * 64 + 50)
  return new T.CanvasTexture(canvas)
}
const vertexShader = /*glsl*/ `
  attribute vec4 layer;
  varying vec3 P,N,local;
  varying vec4 surface;
  varying vec2 plate;
  void main(){
    local=position;
    P=(instanceMatrix*vec4(position,1.)).xyz;
    N=mat3(instanceMatrix)*normal;
    surface=layer;
    plate=(vec2(float(gl_InstanceID%8),3.-float(gl_InstanceID/8))+uv)/vec2(8.,4.);
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }
`
const fragmentShader = /*glsl*/ `
  varying vec3 P,N,local;
  varying vec4 surface;
  varying vec2 plate;
  uniform float clip;
  uniform vec3 led;
  uniform sampler2D bank,labels;
  void main(){
    if(P.y<clip) discard;
    vec3 v=normalize(cameraPosition-P),n=normalize(N);
    if(dot(n,v)<0.) n=-n;
    vec3 r=reflect(-v,n);
    float radial=length(local.yz);
    float edge=pow(1.-clamp(dot(v,n),0.,1.),3.);
    float haze=1.-exp(-max(0.,distance(cameraPosition,P)-16.)*.004);
    #ifdef WINDOW
      // Spill onto the ribbed wall fades away above the roofline.
      if(local.x<0.){
        if(P.y>39.1 || abs(P.z+52.4)>12.1)discard;
        float spill=1.-smoothstep(.0,2.48,radial);
        gl_FragColor=vec4(led*(.53+.08*cos(P.z*31.416)),spill*.51);
        return;
      }
      // A shallow convex window reflects the opposite bank. At a grazing
      // angle the reflections grow stronger and the gasket catches the LEDs.
      vec2 hit=P.zy+r.zy*(15.-P.x)/max(.1,r.x);
      vec2 at=vec2(.5+(hit.x+15.)/224.,hit.y/36.);
      vec2 mask=smoothstep(vec2(0.),vec2(.07),min(at,1.-at));
      vec3 image=textureLod(bank,at,1.64).rgb*mask.x*mask.y*smoothstep(.1,.35,r.x);
      vec3 reflection=vec3(.035,.061,.115)+.65*image;
      reflection+=vec3(.22,.2,.24)*exp(-abs(r.y+.246)*39.);
      float halo=exp(-abs(radial-1.193)*9.);
      reflection+=led*(halo*.34+.081*edge);
      gl_FragColor=vec4(mix(reflection,vec3(.112,.119,.203),haze),.306+.41*edge+.16*halo);
    #else
      float kind=surface.w;
      vec3 c=surface.rgb;
      float highlight=exp(-abs(r.y-.33)*14.)+.6*exp(-abs(r.y+.55)*24.);
      if(kind<1.5){
        float sun=.46+.21*n.y+.23*n.x+.104*n.z;
        // The inward side catches light reflected by the painted truss.
        c+=vec3(.31,.19,.05)*max(0.,-n.z)*max(0.,-local.z)*.41;
        c+=led*.117*exp(-abs(local.x-.89)*2.1);
        c+=vec3(.19,.14,.13)*pow(abs(n.y),14.);
        float glow=exp(-abs(local.x-1.225)*5.9);
        c+=vec3(.25,.19,.14)*exp(-abs(r.y-.41)*23.);
        c*=1.-.27*exp(-abs(abs(local.x)-.91)*12.);
        c*=vec3(1.12,.95,1.03)*sun;
        c+=vec3(1.,.8,.77)*(.109*edge+.21*highlight)*(.34+.66*abs(n.x));
        c+=led*glow*(.048+.254*exp(-abs(radial-1.397)*15.));
        if(kind>.5) c+=vec3(.19,.191,.24)*highlight+.13*edge;
      } else if(kind<2.5){
        float a=atan(local.z,local.y);
        float join=smoothstep(.006,.025,abs(fract(a*2.546479+.5)-.5));
        join=mix(join,1.,smoothstep(.042,.19,fwidth(a)));
        float core=1.-smoothstep(.009,.037,abs(radial-1.386));
        core=mix(core,.41,smoothstep(.04,.093,fwidth(radial)));
        c=(led+vec3(1.,.95,.92)*core*.36)*(.24+.76*join);
      }else if(kind<3.5) c*=1.25;
      else if(kind<4.5){
        c*=vec3(1.09,.948,.83)*(.59+.23*n.y+.12*abs(n.x));
        c+=led*(.042+.09*max(n.x,0.))*smoothstep(.45,1.22,radial);
        c+=vec3(.21,.141,.062)*max(0.,n.y)*exp(-abs(local.y-.61)*1.34);
        c*=.74+.26*smoothstep(-.64,.42,local.y);
        c*=1.-.44*smoothstep(.58,1.29,abs(local.z));
      } else c=texture2D(labels,plate).rgb;
      gl_FragColor=vec4(mix(c,vec3(.113,.12,.204),haze),1.);
    #endif
  }
`
// All cabins change colour together, as seen in night photographs.
const colors = [
  [1.35, 0.074, 0.366],
  [1.18, 0.067, 0.83],
  [0.548, 0.15, 1.35],
  [0.119, 0.789, 1.13],
  [0.036, 1.64, 0.691],
  [1.31, 0.68, 0.12],
]
export function gondolas(app, bank) {
  const led = new T.Vector3()
  const uniforms = {
    led: { value: led },
    bank: { value: bank },
    clip: app.shared.clip,
    labels: { value: numbers() },
  }
  function batch(name, geometry, glass = false) {
    const m = new T.InstancedMesh(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        defines: glass ? { WINDOW: 1 } : {},
        side: T.DoubleSide,
        transparent: glass,
        depthWrite: !glass,
        forceSinglePass: true,
      }),
      carCount
    )
    m.name = name
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // The set of instances moves within the same fixed volume.
    m.boundingSphere = new T.Sphere(new T.Vector3(-11.93, 43.58, -52.4), 35.5)
    app.scene.add(m)
    return m
  }
  const shells = batch('Gondola carriers', carrier())
  const cabins = batch('Gondola interiors', compartment())
  const dome = []
  for (let i = 0; i <= 9; i++) {
    const u = i / 9
    dome.push([1.077 + 0.411 * (1 - u * u), 1.187 * u])
  }
  const wall = new T.PlaneGeometry(4.95, 4.95).rotateY(pi / 2).translate(-2.61, 0, 0)
  const windows = batch('Gondola glazing', mergeGeometries([wall, lathe(dome, 48)]), true)
  const frame = new T.Matrix4()
  const seats = Array.from({ length: carCount }, () => new T.Matrix4())
  const target = new T.Vector3()
  function update(t) {
    const q = T.MathUtils.euclideanModulo(t / 5.5 + 4, colors.length),
      i = Math.floor(q) % colors.length
    led
      .fromArray(colors[i])
      .lerp(target.fromArray(colors[(i + 1) % colors.length]), T.MathUtils.smoothstep(q % 1, 0.54, 1))
    for (let j = 0; j < carCount; j++) {
      const { x, y, z, roll, yaw } = gondolaPose(j, t)
      shells.setMatrixAt(j, frame.makeRotationX(roll).setPosition(x, y, z))
      windows.setMatrixAt(j, frame.identity().setPosition(x, y, z))
      cabins.setMatrixAt(j, seats[j].makeRotationY(yaw).setPosition(x, y, z))
    }
    shells.instanceMatrix.needsUpdate =
      windows.instanceMatrix.needsUpdate =
      cabins.instanceMatrix.needsUpdate =
        true
  }
  return { seats, update }
}

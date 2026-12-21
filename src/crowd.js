import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { people } from './shop-layout.js'
import {
  arcadeCrowd,
  streetCrowd,
  updateStreet,
  cruiseCrowd,
  stationCrowd,
  wheelCrowd,
} from './crowd-paths.js'
import { handProps } from './crowd-props.js'
import { pose } from './crowd-motion.js'

const vertexShader = /*glsl*/ `
  attribute vec4 skinIndex,skinWeight;
  attribute float actor;
  uniform highp sampler2D palettes;
  varying vec3 P,N,bind,colors;
  varying vec2 st;
  varying vec4 fabric;
  mat4 bone(float i){
    ivec2 start=ivec2(int(i)*4,int(actor));
    return mat4(texelFetch(palettes,start,0),texelFetch(palettes,start+ivec2(1,0),0),
                texelFetch(palettes,start+ivec2(2,0),0),texelFetch(palettes,start+ivec2(3,0),0));
  }
  void main(){
    mat4 skin=bone(skinIndex.x)*skinWeight.x;
    if(skinWeight.y>0.)skin+=bone(skinIndex.y)*skinWeight.y;
    if(skinWeight.z>0.)skin+=bone(skinIndex.z)*skinWeight.z;
    if(skinWeight.w>0.)skin+=bone(skinIndex.w)*skinWeight.w;
    mat4 body=instanceMatrix*skin;
    P=(body*vec4(position,1.)).xyz;
    N=normalize(mat3(body)*normal);
    bind=position;st=uv;
    fabric=texelFetch(palettes,ivec2(60,int(actor)),0);
    colors=texelFetch(palettes,ivec2(61,int(actor)),0).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`
const fragmentShader = /*glsl*/ `
  varying vec3 P,N,bind,colors;
  varying vec2 st;
  varying vec4 fabric;
  uniform sampler2D albedo;
  uniform float toque;
  uniform float clip;
  void main(){
    if(P.y<clip)discard;
    vec3 n=normalize(N);
    vec3 view=normalize(cameraPosition-P);
    vec3 base=texture2D(albedo,st).rgb;
    float lightness=dot(base,vec3(.24,.65,.11));
    float hands=smoothstep(.157,.204,abs(bind.x))*(1.-smoothstep(.86,.91,bind.y))*smoothstep(.65,.72,bind.y);
    float skin=smoothstep(.024,.12,base.r-base.b)*max(hands,smoothstep(1.39,1.48,bind.y)*(1.-smoothstep(.082,.14,abs(bind.x))));
    float shirt=(1.-smoothstep(.026,.084,abs(bind.x)))*smoothstep(.063,.13,bind.z)*smoothstep(.3,.58,lightness)*(1.-smoothstep(1.36,1.43,bind.y));
    float neckline=1.454+.064*smoothstep(.088,.166,abs(bind.x))-.147*toque;
    float hair=smoothstep(neckline-.016,neckline+.016,bind.y);
    float locks=(1.-smoothstep(.003,.023,lightness))*smoothstep(1.02,1.41,bind.y);
    float jacket=smoothstep(.788,.866,bind.y)*(1.-hair);
    float fabricZone=(1.-skin)*(1.-hair)*(1.-.68*shirt)*(1.-locks);
    vec3 dye=mix(colors,fabric.rgb,jacket);
    dye=mix(mix(vec3(.026),fabric.rgb,.52),dye,smoothstep(.075,.119,bind.y));
    float weave=sin(51.*bind.y+3.*sin(bind.x*17.));
    float check=sin(68.*(bind.x+bind.z*.66));
    float printWeight=smoothstep(.73,.99,fabric.a)*jacket*(1.-smoothstep(5.,12.,distance(cameraPosition,P)));
    float thread=sin(213.*bind.y+15.*bind.x)*sin(304.*(bind.x+bind.z));
    float crisp=1.-smoothstep(.0018,.007,length(fwidth(bind)));
    dye*=1.+printWeight*(.34*weave+.36*check+.31*weave*check)+.08*thread*crisp;
    float folds=sin(bind.y*94.+4.*sin(bind.x*17.)+3.*bind.z);
    dye*=1.+.026*folds*(1.-smoothstep(4.,11.,distance(cameraPosition,P)));
    base=mix(base,base*.05+dye*1.24*pow(max(.001,lightness),.68),fabricZone*.95);
    vec3 key=normalize(vec3(-tanh(.6*P.x)*.36,.85,-.27));
    vec3 sky=vec3(.19,.153,.24);
    vec3 warm=vec3(1.04,.82,.61);
    vec3 neon=vec3(.23,.41,.91);
    float side=tanh(.6*P.x);
    float flank=dot(n,normalize(vec3(side*.89,.39,.23)));
    vec3 lit=sky+warm*max(0.,dot(n,key))*.76+vec3(1.,.61,.33)*max(0.,flank)*(.45+.25*sin(P.z*1.43));
    lit+=neon*max(0.,dot(n,normalize(vec3(-side,.16,.52))))*.67;
    lit+=vec3(.47,.098,.13)*max(0.,-n.z)*(.58+.42*sin(P.x*.73+P.z*.5));
    float inside=smoothstep(14.6,15.65,abs(P.x));
    vec3 lamp=normalize(vec3(-side*.43,1.,sin(P.z*1.74)*.44));
    lit=mix(lit,vec3(.27,.187,.175)+vec3(1.2,.85,.56)*max(0.,dot(n,lamp))+
      vec3(.166,.18,.31)*max(0.,-side*n.x),inside);
    float rim=pow(1.-abs(dot(n,view)),3.);
    float spec=pow(max(0.,dot(n,normalize(view+key))),27.);
    float ground=P.y>5.61?5.72:abs(P.x)<7.?1.32:abs(P.x)>10.?2.01:1.35;
    base*=1.-.32*skin;
    base*=1.-.25*exp(-abs(bind.y-1.443)*25.);
    vec3 color=base*lit+(.008+.019*skin)*spec+.012*rim*vec3(.84,.76,1.);
    color*=.49+.51*smoothstep(0.,.63,P.y-ground);
    color/=1.+color*(.34+.32*inside);
    vec3 display=pow(max(vec3(.0),color),vec3(.455));
    float fog=1.-exp(-max(0.,distance(P,cameraPosition)-12.)*.005);
    gl_FragColor=vec4(mix(display,vec3(.13,.13,.22),fog),1.);
  }`
const jackets = [
  0xc68664, 0x25446b, 0x82444d, 0xd6bf99, 0x746952, 0x366561, 0x433f50, 0x941e2f, 0x343538, 0x567699,
  0xeee1cd, 0x352d2c, 0x8b7057, 0x294448, 0x849088, 0x9b819d,
]
const trousers = [0x343345, 0x30456a, 0x6e5d4c, 0x9eb2ca, 0x555559, 0x272e37, 0x403e49]
const V = T.Vector3,
  M = T.Matrix4
const world = new M(),
  matrix = new M()
const yawQuaternion = new T.Quaternion(),
  up = new V(0, 1, 0),
  origin = new V(),
  size = new V()
const modelsPath = '/models/crowd.glb'
export const loadCrowd = () => new GLTFLoader().loadAsync(window.embedded?.[modelsPath] ?? modelsPath)

// Render one batch per figure and detail level. A single matrix texture
// carries the independent pose of every instance into all reflection passes.
export function buildCrowd(app, library, occupants, cabins, upstairs) {
  const { scene, shared } = app
  const actors = [],
    batches = [],
    figures = {}
  let seed = 7329
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const pick = (list) => list[Math.floor(random() * list.length)]
  const lastCoats = new Map()
  const add = (info) => {
    const name = info.name
    const small = [
      'street',
      'shoulderbag',
      'pleats',
      'coat',
      'parka',
      'sweater',
      'grandma',
      'ladle',
    ].includes(name)
    const scale =
      (name === 'ladle' ? 1.044 : name === 'chef' ? 1.105 : small ? 0.91 : 0.974) + 0.105 * (random() - 0.5)
    const id = actors.length
    const a = {
      id,
      phase: random() * Math.PI * 2,
      tempo: 0.81 + random() * 0.35,
      scale,
      width: scale * (0.9 + 0.19 * random()),
      stride: 1.18 + 0.142 * random(),
      coat: pick(jackets),
      pants: pick(trousers),
      pattern: random(),
      ...info,
    }
    if (a.coat === lastCoats.get(name)) a.coat = jackets[(jackets.indexOf(a.coat) + 5) % jackets.length]
    lastCoats.set(name, a.coat)
    if (a.action === 'cook') {
      a.coat = pick([0xf2e1d4, 0xfff8e2, 0x344556, 0xf9f6f1, 0x532c26])
      if (name === 'chef' || name === 'ladle') a.pants = a.coat
      a.pattern = 0
    }
    if (a.seat) a.y += a.seat + 0.098 - a.scale * 0.872
    actors.push(a)
  }
  streetCrowd(add, random)
  const street = actors.slice()
  cruiseCrowd(add)
  occupants.forEach(add)
  if (!__HAS_VISITOR_MESHES__) {
    people.forEach(([, x, z, yaw, phase], i) =>
      add({
        name: ['jacket', 'coat', 'barista'][i],
        action: ['photo', 'browse', 'talk'][i],
        mart: true,
        x,
        z,
        y: x < 15 ? 2.01 : 2.025,
        yaw,
        phase,
      })
    )
  }
  const startArcades = actors.length
  arcadeCrowd(add, random)
  street.push(...actors.slice(startArcades))
  wheelCrowd(add, cabins.length)
  const startQueue = actors.length
  stationCrowd(add)
  street.push(...actors.slice(startQueue))
  // Append the new diners without reseeding the promenade, boat or wheel.
  upstairs.forEach(add)
  const pixels = new Float32Array(actors.length * 64 * 4)
  const palettes = new T.DataTexture(pixels, 64, actors.length, T.RGBAFormat, T.FloatType)
  palettes.needsUpdate = true
  library.scene.updateMatrixWorld(true)
  library.scene.traverse((src) => {
    if (!src.isSkinnedMesh) return
    const { figure, lod } = src.userData
    const count = actors.filter((a) => a.name === figure).length
    if (!count) return
    const g = src.geometry
    const attribute = new T.InstancedBufferAttribute(new Float32Array(count), 1)
    g.setAttribute('actor', attribute)
    const map = src.material.map
    map.anisotropy = 2
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        palettes: { value: palettes },
        albedo: { value: map },
        toque: { value: figure === 'chef' || figure === 'ladle' ? 1 : 0 },
        clip: shared.clip,
      },
    })
    const mesh = new T.InstancedMesh(g, material, count)
    mesh.name = figure + ' LOD ' + lod
    mesh.frustumCulled = false
    mesh.count = 0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    batches.push(mesh)
    const model = (figures[figure] ??= {
      levels: [],
      joints: src.skeleton.bones.map((b) => b.getWorldPosition(new V())),
    })
    model.levels[lod] = mesh
  })
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clip: shared.clip },
      vertexShader: `varying vec2 st; varying float y;
    void main(){vec4 p=instanceMatrix*vec4(position,1.);y=p.y;st=uv;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec2 st;varying float y;uniform float clip;void main(){
    if(y<clip) discard;
    float f=max(0.,1.-length(2.*st-1.));gl_FragColor=vec4(.008,.004,.02,f*f*.92);}`,
    }),
    actors.length * 3
  )
  shadows.name = 'Crowd contact shadows'
  shadows.frustumCulled = false
  scene.add(shadows)
  const props = handProps(app, actors)
  for (const a of actors) {
    const offset = a.id * 256
    a.joints = figures[a.name].joints
    new T.Color(a.coat).toArray(pixels, offset + 240)
    pixels[offset + 243] = a.pattern
    new T.Color(a.pants).toArray(pixels, offset + 244)
  }
  function shade(x, y, z, w, d, yaw) {
    matrix
      .makeRotationY(yaw)
      .scale(size.set(w, 1, d))
      .setPosition(x, y + 0.014, z)
    shadows.setMatrixAt(shadows.count++, matrix)
  }
  function update(camera, t, boat) {
    const eye = camera.position
    boat.updateMatrix()
    updateStreet(street, t, eye)
    for (const batch of batches) batch.count = 0
    shadows.count = 0
    props.begin()
    for (const a of actors) {
      origin.set(a.x, a.y, a.z)
      const ride = a.aboard ? boat.matrix : cabins[a.gondola]
      if (ride) origin.applyMatrix4(ride)
      const dist = Math.hypot(eye.x - origin.x, eye.z - origin.z, eye.y - origin.y - 1.42)
      const shop = a.room !== undefined
      if (dist > (shop ? 43 : a.gondola !== undefined ? 54 : 91) || dist < 0.43) continue
      const level = dist < (shop ? 6 : 8) ? 0 : dist < (shop ? 15 : 21) ? 1 : 2
      const mesh = figures[a.name].levels[level]
      if (a.track) {
        const dx = eye.x - a.x,
          dz = eye.z - a.z
        const across = dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw)
        const forward = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)
        a.lookAt =
          (1 - T.MathUtils.smoothstep(dist, 1.11, 3.58)) *
          T.MathUtils.smoothstep(forward, 0, 1) *
          Math.atan2(across, Math.max(0.6, forward)) *
          0.68
      }
      const matrices = pose(a, t)
      for (let i = 0; i < 15; i++) matrices[i].toArray(pixels, a.id * 256 + i * 16)
      world.compose(
        origin.set(a.x, a.y, a.z),
        yawQuaternion.setFromAxisAngle(up, a.yaw),
        size.set(a.width, a.scale, a.scale)
      )
      if (ride) world.premultiply(ride)
      mesh.geometry.attributes.actor.setX(mesh.count, a.id)
      mesh.setMatrixAt(mesh.count++, world)
      if (!ride && !shop) shade(a.x, a.y, a.z, 1.37, 1.08, a.yaw)
      if (dist < 19 && !a.seat) {
        for (const j of [5, 11]) {
          origin.copy(a.joints[j]).applyMatrix4(matrices[j]).applyMatrix4(world)
          shade(origin.x, a.y, origin.z, 0.36, 0.57, a.yaw)
        }
      }
      if (dist < 26) props.attach(a, matrices, world)
    }
    props.end()
    for (const mesh of batches) {
      mesh.visible = !!mesh.count
      if (!mesh.visible) continue
      mesh.geometry.attributes.actor.needsUpdate = true
      mesh.instanceMatrix.needsUpdate = true
    }
    shadows.instanceMatrix.needsUpdate = palettes.needsUpdate = true
  }
  return { actors, update }
}

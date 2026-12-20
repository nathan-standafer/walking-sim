import { people } from './shop-layout.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Pose the head, upper spine and raised hand around anatomical pivots.
// The same motion must appear in the glass and in both reflection cameras.
const vertex = /*glsl*/ `
  varying vec3 n,p,rest;
  varying vec2 st;
  uniform float time,phase,turn,bow;
  mat2 rotateBy(float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
  }
  void main(){
    rest=position;
    vec3 local=position;
    vec3 N=normal;
    float lift=smoothstep(.79,1.5,local.y);
    #ifdef Vivian
      float neck=smoothstep(1.41,1.51,position.y);
      mat2 yaw=rotateBy(-turn*neck);
      local.xz=yaw*(local.xz+vec2(.014,.046))-vec2(.014,.046);
      N.xz=yaw*N.xz;
      mat2 nod=rotateBy(bow*(lift*.65+neck*.35));
      local.yz=nod*(local.yz-vec2(1.07,-.07))+vec2(1.07,-.07);
      N.yz=nod*N.yz;
    #elif defined(Camilo)
      float wrist=smoothstep(1.67,1.777,local.y)*smoothstep(.28,.35,local.z);
      mat2 gesture=rotateBy(wrist*.285*sin(5.7*time)*smoothstep(.1,.85,sin(time*.84)));
      local.xy=gesture*(local.xy-vec2(.276,1.731))+vec2(.276,1.731);
      N.xy=gesture*N.xy;
    #else
      float neck=smoothstep(1.32,1.42,position.y);
      mat2 nod=rotateBy((.16+.135*sin(time*.72))*neck);
      local.yz=nod*(local.yz-vec2(1.32,-.117))+vec2(1.32,-.117);
      N.yz=nod*N.yz;
      mat2 yaw=rotateBy(neck*.17*sin(.51*time));
      local.xz=yaw*(local.xz+vec2(.17,.12))-vec2(.17,.12);
      N.xz=yaw*N.xz;
    #endif
    local.x+=lift*.008*sin(1.24*time+phase);
    local.y+=lift*.003*sin(1.7*time+phase);
    n=normalize(mat3(modelMatrix)*N);
    p=(modelMatrix*vec4(local,1.)).xyz;
    st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
const fragment = /*glsl*/ `
  varying vec3 n,p,rest;
  varying vec2 st;
  uniform sampler2D albedo;
  uniform float clip;
  void main(){
    if(p.y<clip)discard;
    vec3 N=normalize(n);
    vec3 V=normalize(cameraPosition-p);
    vec3 base=texture2D(albedo,st).rgb;
    #ifdef Vivian
      // Dyed fabric, edging and a small two-tone badge on the original folds.
      if(rest.y<1.455 && rest.y>.77 && base.b>base.r*.8){
        vec3 dye=vec3(.007,.135,.114);
        if(rest.y>1.328) dye=vec3(.01,.038,.088);
        if(abs(rest.y-1.324)<.006)dye=vec3(1.,.48,.04);
        if(rest.z>-.028 && abs(rest.x-.071)<.047 && abs(rest.y-1.263)<.022){
          dye=rest.y>1.275?vec3(.94,.49,.06):vec3(.99);
          if(abs(rest.y-1.258)<.005&&abs(rest.x-.07)<.031&&fract(rest.x*120.)<.65)dye=vec3(.021);
        }
        base*=dye;
      }
    #endif
    vec3 key=normalize(vec3(.47,.76,-.32));
    vec3 side=normalize(vec3(-.95,.35,.34));
    vec3 shade=vec3(.26,.21,.26)+vec3(.99,.71,.51)*max(0.,dot(N,key))+
      vec3(.18,.39,.75)*max(0.,dot(N,side));
    float inside=smoothstep(14.,16.,p.x);
    vec3 storeKey=normalize(vec3(19.,5.25,30.5)-p);
    shade=mix(shade,vec3(.36,.33,.32)+vec3(.59,.56,.53)*max(0.,dot(N,storeKey))+
      vec3(.25,.3,.36)*max(0.,N.y)+vec3(.12,.2,.29)*max(0.,N.x)*smoothstep(21.,23.,p.x), inside);
    float rim=pow(1.-max(0.,dot(N,V)),3.);
    vec3 color=base*shade+.018*rim*vec3(.39,.69,1.);
    color*=.65+.35*smoothstep(2.02,2.44,p.y);
    vec3 display=pow(max(vec3(.0),color),vec3(.455));
    gl_FragColor=vec4(mix(display,vec3(.13,.13,.22),1.-exp(-max(0.,distance(p,cameraPosition)-12.)*.004)),1.);
  }`
export async function visitors(app, street) {
  if (!__HAS_VISITOR_MESHES__) return street.visitorSprites(people)
  const path = '/models/visitors.glb'
  const library = await new GLTFLoader().loadAsync(window.embedded?.[path] ?? path)
  const group = new T.Group()
  const turn = { value: 0 },
    bow = { value: 0 }
  app.scene.add(group)
  function place(name, x, z, yaw, phase) {
    const person = library.scene.getObjectByName(name)
    const body = person.isMesh ? person : person.children.find((m) => m.material.map)
    const map = body.material.map
    for (const child of person.children) if (child.material.name === 'Cornea') child.visible = false
    map.anisotropy = 4
    body.material = new T.ShaderMaterial({
      uniforms: {
        albedo: { value: map },
        time: app.shared.time,
        clip: app.shared.clip,
        phase: { value: phase },
        turn,
        bow,
      },
      defines: { [name]: 1 },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
    })
    const floor = x < 15 ? 2.01 : 2.025
    person.position.set(x, floor, z)
    person.rotation.y = yaw
    group.add(person)
    // Fit independent contact shadows from vertices at the soles.
    const pos = body.geometry.attributes.position
    for (const s of [-1, 1]) {
      const center = new T.Vector3()
      let count = 0
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) > 0.028 || pos.getX(i) * s <= 0) continue
        center.x += pos.getX(i)
        center.z += pos.getZ(i)
        count++
      }
      if (!count) continue
      center.divideScalar(count).applyQuaternion(person.quaternion).add(person.position)
      street.shade(center.x, floor, center.z, 0.44, 0.39, 0.68)
      street.shade(center.x, floor, center.z, 0.98, 0.82, 0.19)
    }
  }
  people.forEach((data) => place(...data))
  let near = false,
    start = -10,
    last = 0
  return (camera, t) => {
    group.visible = Math.abs(camera.position.z - 30.5) < 53
    const x = camera.position.x - 17.43,
      z = camera.position.z - 26.45
    const d = Math.hypot(x, z)
    const follow = d < 4 && z > 0 ? T.MathUtils.clamp(Math.atan2(x, z), -0.47, 0.47) : 0
    turn.value += (follow - turn.value) * (1 - Math.exp(-Math.max(0, t - last) * 5))
    if (d < 2.8 && !near) {
      start = t
      near = true
    }
    if (d > 3.8) near = false
    bow.value = 0.2 * Math.sin(PI * T.MathUtils.clamp((t - start) / 1.57, 0, 1)) + 0.017 * Math.sin(1.7 * t)
    last = t
  }
}
const PI = Math.PI

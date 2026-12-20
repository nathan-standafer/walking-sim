// Local axes for a room seen from the street: right, up, depth into the room.
// One indexed mesh per address keeps the depth layers together for culling.
// All small props are appended after the architecture for distance-based LOD.
import * as T from 'three'
import { rgb } from './builder.js'

export const paint = 0,
  wood = 1,
  steel = 2,
  tile = 3,
  lit = 4,
  cloth = 5,
  ceramic = 7,
  brass = 8
const textures = [
  'shops',
  'kitchens',
  'staff',
  'products',
  'posters',
  'retail',
  'market',
  'type',
  'venues',
  'people',
  'dishes',
]
const vertexShader = /*glsl*/ `
  attribute vec3 color;
  attribute float kind;
  uniform float time;
  varying vec3 local,world,tint;
  varying vec2 st;
  flat varying int surface;
  void main(){
    local=position;
    tint=color; st=uv;
    surface=int(kind+.5);
    if(surface==12){
      float height=smoothstep(.74,1.52,local.y);
      local.x+=height*.015*sin(time*1.64+local.z*7.+modelMatrix[3].z);
      local.y+=height*.009*cos(time*1.7+modelMatrix[3].z+local.x);
    }
    world=(modelMatrix*vec4(local,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
const fragmentShader = /*glsl*/ `
  varying vec3 local,world,tint;
  varying vec2 st;
  flat varying int surface;
  uniform sampler2D shops,kitchens,staff,products,posters,retail,market,type,venues,people,dishes,grain,contact;
  uniform float bar;
  uniform vec3 warmth;
  uniform vec2 room;
  uniform float clip;
  float noiseAt(vec2 p){return texture2D(grain,p/256.).r;}
  float grid(vec2 p){
    vec2 q=abs(fract(p+.5)-.5);
    vec2 e=smoothstep(vec2(.007),vec2(.008)+fwidth(p),q);
    return min(e.x,e.y);
  }
  void main(){
    if(world.y<clip) discard;
    vec3 P=vec3(local.xy,-local.z);
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    vec3 v=normalize(cameraPosition-world);
    vec3 r=reflect(-v,n);
    float edge=min(room.x-abs(P.x),room.y-P.z);
    float ao=(.61+.39*smoothstep(.0,.48,edge))*(.6+.4*smoothstep(0.,.4,P.y));
    float pools=pow(.5+.5*cos(3.14159*P.x),2.);
    float ceilingLight=.86+.27*pools+.055*sin(P.z*5.2);
    vec3 col=tint;
    if(surface>=10){
      vec4 albedo=vec4(1.);
      if(surface==10)albedo=texture2D(shops,st);
      if(surface==11)albedo=texture2D(kitchens,st);
      if(surface==12)albedo=texture2D(staff,st);
      if(surface==13)albedo=texture2D(products,st);
      if(surface==14)albedo=texture2D(posters,st);
      if(surface==15)albedo=texture2D(retail,st);
      if(surface==16)albedo=texture2D(market,st);
      if(surface==17)albedo=texture2D(type,st);
      if(surface==18)albedo=texture2D(venues,st);
      if(surface==19)albedo=texture2D(people,st);
      if(surface==20)albedo=texture2D(dishes,st);
      if(albedo.a<.49)discard;
      col*=albedo.rgb;
      if(surface==12)col*=warmth*(.72+.29*smoothstep(.75,1.44,P.y))*(.91+.17*pools);
      if(surface==11)col*=(.67+.28*smoothstep(0.,.6,P.y))*(.78+.22*smoothstep(0.,.57,room.x-abs(P.x)));
      if(surface==13)col*=ao*ceilingLight;
      if(surface==18)col*=.94+.08*noiseAt(P.xy*207.)+.13*pools;
      if(surface==19)col*=ceilingLight*warmth*(.65+.47*smoothstep(.06,1.3,P.y));
    }else if(surface!=4){
      float grainVal=noiseAt(vec2(P.x+P.z,P.y)*217.);
      float light=.78+.25*n.y-.06*n.z-.075*sign(world.x)*n.x;
      vec3 lightColor=mix(vec3(.83,.78,.96),warmth,smoothstep(-.58,.42,P.z));
      col*=lightColor*light*ao*ceilingLight*(.95+.095*grainVal);
      col*=1.-.48*(1.-smoothstep(.17,1.18,abs(P.z-bar)))*(1.-smoothstep(.06,1.,P.y));
      float spec=pow(max(0.,1.-abs(r.y-.53)),14.);
      float fresnel=pow(clamp(1.-abs(dot(n,v)),0.,1.),3.);
      if(surface==1){
        float timber=noiseAt(vec2(P.x*2.5+P.z*3.4,P.y*138.+P.z*58.));
        col*=.78+.34*timber+.13*grainVal;
        col+=vec3(.22,.145,.068)*(spec+.32*fresnel);
      }
      if(surface==2||surface==8){
        vec3 shine=surface==2?vec3(.97,.93,.88):vec3(1.,.68,.24);
        col+=shine*(.11+.45*spec+.23*fresnel+.34*pow(max(0.,sin(21.*r.y+P.x*.67)),12.))*(.73+.3*grainVal);
      }
      if(surface==3){
        vec2 q=vec2(P.x,P.z+P.y)/.46;
        col*=.63+.37*grid(q);
        col+=warmth*(.025+.16*spec+.12*fresnel)*(.64+.36*pools);
        if(P.y<.05)col*=texture2D(contact,vec2(.5+.5*P.x/room.x,P.z/room.y)).r;
      }
      if(surface==5)col*=.91+.09*sin(39.*P.x);
      if(surface==7)col+=warmth*(.44*spec+.13*fresnel);
    }
    float mist=1.-exp(-max(0.,distance(cameraPosition,world)-12.)*.004);
    gl_FragColor=vec4(mix(col,vec3(.14,.125,.205),mist),1.);
  }`
const cube = new T.BoxGeometry()
const white = 0xffffff
export function shopfront(b, unit, depth, warmth) {
  const { side, z, width, style } = unit
  // Bake soft footprints once. The floor can receive shadows through glass
  // even when its depth isn't the closest one in the camera buffer.
  const floor = document.createElement('canvas')
  floor.width = floor.height = 128
  const ctx = floor.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 128, 128)
  function shadow(x, d, w, l, k = 0.68) {
    ctx.save()
    ctx.translate(128 * (0.5 + x / width), (128 * d) / depth)
    ctx.scale((64 * w) / width, (64 * l) / depth)
    const gradient = ctx.createRadialGradient(0, 0, 0.13, 0, 0, 1)
    gradient.addColorStop(0, 'rgba(0,0,0,' + k + ')')
    gradient.addColorStop(1, 'transparent')
    ctx.fillStyle = gradient
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  const pos = [],
    tint = [],
    uv = [],
    kind = [],
    indices = []
  const vertex = (x, y, d, color, material, u = 0, v = 0) => {
    pos.push(x, y, -d)
    tint.push(...color)
    kind.push(material)
    uv.push(u, 1 - v)
  }
  function box(x, y, d, w, h, l, c, m = paint) {
    const p = cube.attributes.position.array,
      start = pos.length / 3,
      color = rgb(c)
    for (let i = 0; i < p.length; i += 3) vertex(x + w * p[i], y + h * p[i + 1], d - l * p[i + 2], color, m)
    for (const index of cube.index.array) indices.push(start + index)
  }
  // A radius / height profile, with an optional offset for a second ring.
  function turn(x, y, d, profile, c, m = paint, n = 10) {
    const color = rgb(c)
    let first = pos.length / 3
    for (const [radius, offset] of profile) {
      for (let i = 0; i < n; i++) {
        const t = (i * 2 * Math.PI) / n
        vertex(x + radius * Math.sin(t), y + offset, d + radius * Math.cos(t), color, m)
      }
    }
    for (let j = 1; j < profile.length; j++) {
      for (let i = 0; i < n; i++) {
        const k = first + i,
          l = first + ((i + 1) % n)
        indices.push(k, l, l + n, k, l + n, k + n)
      }
      first += n
    }
  }
  function drum(x, y, d, r, h, c, m, n = 10) {
    turn(
      x,
      y,
      d,
      [
        [r, -h / 2],
        [r, h / 2],
        [0, h / 2],
      ],
      c,
      m,
      n
    )
  }
  // Crop in source pixels. 'a' turns around the vertical axis, 'curve'
  // wraps the artwork around cylindrical or folded surfaces.
  function picture(key, crop, x, y, d, w, h, a = 0, c = white, curve = 0, flip = false) {
    const [left, top, sw, sh] = crop
    const im = b.maps[key].image
    const mat = 10 + textures.indexOf(key),
      color = rgb(c)
    const steps = curve ? 10 : 1
    for (let k = 0; k <= steps; k++) {
      const t = k / steps,
        u = (t - 0.5) * w
      const r = curve * 4 * (t - 0.5) ** 2
      const X = x + u * Math.cos(a) - r * Math.sin(a),
        D = d + u * Math.sin(a) + r * Math.cos(a)
      const start = pos.length / 3
      for (let v of [0, 1])
        vertex(
          X,
          y + (0.5 - v) * h,
          D,
          color,
          mat,
          (left + (flip ? 1 - t : t) * sw) / im.width,
          (top + v * sh) / im.height
        )
      if (k) indices.push(start - 2, start - 1, start, start, start - 1, start + 1)
    }
  }
  function glass(x, y, d, w, h) {
    const X = side * (15 + d),
      Z = z + side * x
    b.quad(
      [
        [X, 2.03 + y - h / 2, Z - w / 2],
        [X, 2.03 + y + h / 2, Z - w / 2],
        [X, 2.03 + y + h / 2, Z + w / 2],
        [X, 2.03 + y - h / 2, Z + w / 2],
      ],
      white,
      'pane'
    )
  }
  const coarse = () => indices.length
  function finish(simpleCount) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute('kind', new T.Uint8BufferAttribute(kind, 1))
    geometry.setIndex(indices)
    geometry.computeBoundingSphere()
    const contact = new T.CanvasTexture(floor)
    contact.flipY = false
    const mat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      uniforms: {
        ...b.app.shared,
        ...Object.fromEntries(textures.map((k) => [k, { value: b.maps[k] }])),
        bar: { value: unit.counter ?? -10 },
        contact: { value: contact },
        warmth: { value: new T.Vector3(...warmth) },
        room: { value: new T.Vector2(width / 2, depth) },
      },
    })
    const mesh = new T.Mesh(geometry, mat)
    mesh.position.set(side * 15, 2.03, z)
    mesh.rotation.y = (-side * Math.PI) / 2
    mesh.name = 'Shop ' + style + ' ' + side + '/' + z
    mesh.userData.shop = { ...unit, depth, simpleCount }
    b.app.scene.add(mesh)
    return mesh
  }
  return { box, drum, turn, picture, glass, shadow, coarse, finish }
}

// One transparent batch for every hotplate. Advect two scales of noise
// upwards while broadening each wisp near the hoods.
export function steamMaterial(shared) {
  return new T.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: /*glsl*/ `
      varying vec3 p;
      varying vec2 st;
      void main(){
        p=position;st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: /*glsl*/ `
      varying vec3 p;
      varying vec2 st;
      uniform float time,clip;
      uniform sampler2D grain;
      void main(){
        if(p.y<clip)discard;
        float h=st.y;
        vec2 q=vec2(p.z*7.6,p.y*4.-time*1.53);
        float a=texture2D(grain,q/256.).r;
        float x=st.x-.5+(.043+.074*h)*sin(q.x+time+h*5.)+.14*(a-.5);
        float g=texture2D(grain,(q*2.57+a)/256.).r;
        float shape=(1.-smoothstep(.02,.32+.12*h,abs(x)))*smoothstep(0.,.13,h)*(1.-h);
        float alpha=shape*(.08+.46*smoothstep(.21,.86,a*.62+g*.38));
        gl_FragColor=vec4(1.21,1.084,.937,alpha);
      }`,
  })
}

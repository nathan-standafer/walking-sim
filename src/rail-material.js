import * as T from 'three'

// Render both banks once without the railings. The material intersects a
// reflection ray with the façades so nearby signs move across a handrail
// with the eye. Blurring with mip levels keeps brushed metal soft.
const bankWidth = 224,
  bankHeight = 36,
  bankZ = -15
export function bankTexture({ renderer, scene }, side) {
  const rt = new T.WebGLRenderTarget(2048, 384, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const camera = new T.OrthographicCamera(-bankWidth / 2, bankWidth / 2, bankHeight, 0, 10.5, 38)
  camera.position.set(0, 0, bankZ)
  camera.lookAt(side, 0, bankZ)
  renderer.setRenderTarget(rt)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  return rt.texture
}

const vertex = /*glsl*/ `
  attribute vec3 color;
  attribute float finish;
  varying vec3 P, N, tint;
  varying vec2 st;
  varying float kind;
  void main(){
    P=position;
    N=normal;
    tint=color;
    st=uv;
    kind=finish;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }
`
const fragment = /*glsl*/ `
  varying vec3 P,N,tint;
  varying vec2 st;
  varying float kind;
  uniform sampler2D east,west,stone,wood,steelRough,steelDetail;
  uniform float clip;

  vec3 lights(vec3 r, float rough){
    float side=r.x>=0.?1.:-1.;
    float t=(14.7-side*P.x)/max(.085,abs(r.x));
    vec2 hit=P.zy+t*r.zy;
    vec2 uv=vec2(.5+side*(hit.x+${(-bankZ).toFixed(1)})/${bankWidth.toFixed(1)},hit.y/${bankHeight.toFixed(1)});
    float visible=smoothstep(.06,.24,abs(r.x))*smoothstep(.0,.07,uv.y)*(1.-smoothstep(.81,1.,uv.y))
        *(1.-smoothstep(.4,.5,abs(uv.x-.5)));
    // Limit sharpness near the horizon, where adjacent rays diverge.
    float lod=1.1+rough*4.7+min(1.8,log2(1.+t*.043));
    vec3 c=side>0.?textureLod(east,uv,lod).rgb:textureLod(west,uv,lod).rgb;
    vec3 horizon=mix(vec3(.058,.072,.12),vec3(.21,.219,.286),exp(-abs(r.y)*6.));
    vec3 env=mix(horizon,c,visible);
    env+=vec3(.16,.192,.25)*exp(-abs(r.y+.09)*15.);
    return env;
  }
  void main(){
    if(P.y<clip)discard;
    vec3 V=normalize(cameraPosition-P);
    float d=distance(cameraPosition,P);
    vec3 n=normalize(N);
    if(dot(V,n)<0.)n=-n;
    vec3 T=normalize(abs(n.y)>.96 ? vec3(n.y,-n.x,0.) : vec3(-n.z,0.,n.x));
    vec3 B=cross(n,T);
    float facing=pow(1.-clamp(dot(n,V),0.,1.),4.);
    float near=1.-smoothstep(3.,18.,d);
    float ao=.68+.32*smoothstep(0.,.117,min(abs(P.y-5.72),min(abs(P.y-1.35),abs(P.y-2.01))));
    vec3 local=mix(vec3(.77,.79,1.03),vec3(1.13,.82,.65),.5+.46*sin(.29*P.z+.319*P.x));
    local+=vec3(.19,.04,.009)*max(0.,cos(P.z*.91+P.x*1.4));
    vec3 base;
    float spec, rough;
    bool metal=kind<.5;
    if(kind>.5&&kind<1.5){
      vec3 rock=texture2D(stone,st).rgb;
      float speck=dot(rock,vec3(.33))-.38;
      base=(rock*vec3(.88,1.,1.14)+speck*.34)*tint;
      spec=.24+.38*facing;
      rough=.146+speck*.13;
      n=normalize(n+T*speck*.044*near);
    }else if(kind>1.5&&kind<2.5){
      vec3 fiber=texture2D(wood,st).rgb;
      base=fiber*tint*vec3(1.89,1.63,1.47);
      spec=.182+.31*facing;
      rough=.28+.31*(.29-fiber.r);
      n=normalize(n+B*(fiber.r-.31)*.11*near);
    }else{
      vec2 brushing=st;
      float wear=texture2D(steelRough,brushing).r;
      vec2 bump=texture2D(steelDetail,brushing).rg-.5;
      n=normalize(n+near*(T*bump.x+B*bump.y)*.19);
      rough=.09+.45*wear;
      spec=.64+.27*facing;
      base=tint*(.34+.51*wear);
      local=mix(local,vec3(.955,.964,.995),.43);
    }
    vec3 r=reflect(-V,n);
    vec3 env=lights(r,rough);
    float sky=.8+.24*n.y+.081*n.x+.046*n.z;
    if(metal){
      // A curved piece of brushed metal presents a compressed image of the
      // bright deck, the dark gap below the cap, and the lights over the water.
      float down=clamp(-r.y,0.,1.);
      float deck=exp(-abs(down-.64)*7.);
      env+=deck*vec3(.224,.216,.25);
      env+=vec3(.124,.098,.072)*smoothstep(.71,1.,down);
      float lip=exp(-abs(r.y-.32)*26.);
      vec3 strip=mix(vec3(.67,.79,1.),vec3(1.,.77,.48),.5+.5*sin(P.z*.5+P.x*.8));
      env+=strip*(.54*lip+.34*exp(-abs(r.y+.195)*44.));
      env*=.66+.34*smoothstep(.02,.23,abs(r.y+.37));
      env*=.85+.25*texture2D(steelRough,st*vec2(.46,1.9)).r;
    }
    vec3 c=base*sky*local+env*spec;
    // Narrow highlight from the strip below the bridge lip.
    float bridge=smoothstep(5.4,5.72,P.y)*(1.-smoothstep(6.67,6.78,P.y));
    c+=vec3(.093,.139,.198)*bridge*exp(-abs(P.y-6.655)*6.);
    if(metal){
      c*=1.-.64*bridge*exp(-abs(P.y-6.665)*23.);
      c*=1.-.66*bridge*exp(-abs(P.y-5.894)*21.);
      c*=1.-.45*exp(-abs(P.y-2.38)*23.);
      c+=vec3(.074,.076,.103)*pow(abs(n.y),6.);
    }
    c*=ao;
    c=mix(c,vec3(.13,.13,.22),1.-exp(-max(0.,d-12.)*.004));
    gl_FragColor=vec4(c,1.);
  }
`

export function railMaterial(app, maps, eastBank) {
  const uniforms = { clip: app.shared.clip }
  for (const [name, map] of Object.entries({
    stone: maps.granite,
    wood: maps.handrail,
    steelRough: maps.steelRough,
    steelDetail: maps.steelDetail,
  })) {
    map.wrapS = map.wrapT = T.RepeatWrapping
    uniforms[name] = { value: map }
  }
  return new T.ShaderMaterial({
    uniforms: { ...uniforms, east: { value: eastBank }, west: { value: bankTexture(app, -1) } },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
  })
}

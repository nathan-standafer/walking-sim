import * as T from 'three'
import { shelves, counter } from './shop-layout.js'

const vertexShader = /*glsl*/ `
  attribute vec3 color;
  varying vec3 p,c;
  varying vec2 st;
  void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    p=w.xyz; c=color; st=uv;
    gl_Position=projectionMatrix*viewMatrix*w;
  }`
const fragmentShader = /*glsl*/ `
  varying vec3 p,c;
  varying vec2 st;
  uniform sampler2D tex,grain,reflection;
  uniform mat4 projector;
  uniform float clip;
  uniform vec4 fixtures[5];
  float grainAt(vec2 q){return texture2D(grain,q/256.).r;}
  float rectDistance(vec2 q,vec2 b){
    return length(max(abs(q)-b,0.));
  }
  float seam(vec2 q,float width){
    vec2 edges=abs(fract(q+.5)-.5);
    vec2 edge=smoothstep(vec2(width),width+fwidth(q),edges);
    return min(edge.x,edge.y);
  }
  void main(){
    if(p.y<clip)discard;
    vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
    vec3 v=normalize(cameraPosition-p),r=reflect(-v,normal);
    vec3 col=c;
    float alpha=1.;
    float t=grainAt(p.xz*148.+p.y*186.);
    float wall=min(5.4-abs(p.z-30.5),24.68-p.x);
    float above=p.y-2.025;
    float lamp=abs(mod(p.z-30.5+1.22,2.44)-1.22);
    float falloff=.95+.08*cos(lamp*2.6)+.025*sin(4.*p.x);
    #if defined(PACKAGE) || defined(PRINT)
      col*=texture2D(tex,st).rgb;
    #endif
    #if defined(TILE)
      vec2 coord=p.xz/.57;
      float speckle=.5*t+.32*grainAt(coord*14.)+.18*grainAt(coord*3.);
      col*=.83+.042*grainAt(floor(coord)*13.)+speckle*.14;
      col*=.75+.25*seam(coord,.0024);
      float occ=1.;
      for(int i=0;i<5;i++){
         float d=rectDistance(p.xz-fixtures[i].xy, fixtures[i].zw-.03);
         occ*=1.-.6*exp(-d*6.);
      }
      occ*=1.-.66*exp(-abs(p.x-23.9)*6.5);
      col*=falloff*occ;
      vec4 h=projector*vec4(p,1.);
      vec2 uv=h.xy/h.w*.5+.5;
      vec2 noise=vec2(speckle-.5,t-.5)*.01;
      vec3 mirrored=texture2D(reflection,uv+noise,1.9).rgb;
      mirrored+=texture2D(reflection,uv-noise,1.9).rgb;
      mirrored+=texture2D(reflection,uv+noise.yx,1.9).rgb;
      col=mix(col,mirrored/3.,.13+.21*pow(1.-abs(v.y),3.));
      col+=.18*pow(max(0.,mirrored.r/3.),6.);
    #elif defined(PANE)
      float angle=pow(1.-abs(dot(v,normal)),3.);
      col=vec3(.32,.61,.68)+.27*angle;
      float streak=pow(max(0.,cos(p.z*2.21+p.x*3.2-p.y*.6)),18.);
      col+=.27*streak;
      alpha=.084+.39*angle+.08*streak;
      if(abs(p.x)<15.2 && abs(cameraPosition.x)>=8. && abs(cameraPosition.x)<14.87 && cameraPosition.x*p.x>0.){
        vec4 q=projector*vec4(p,1.);
        vec3 outside=texture2D(reflection,q.xy/q.w*.5+.5).rgb;
        alpha+=.18;
        col=col*.2+outside*.99;
      }
    #elif defined(PRINT)
      col*=.97+.03*t;
    #else
      float brightness=.82+.17*normal.y+.04*normal.z-.05*normal.x;
      vec3 bounce=mix(vec3(1.02,.962,.87),vec3(.86,.97,1.16),smoothstep(21.,24.,p.x));
      float shadow=(.61+.39*smoothstep(0.,.25,above))*(.81+.19*smoothstep(.0,.34,wall));
      col*=bounce*brightness*falloff*shadow*(.98+.04*t);
      #ifdef PACKAGE
        col*=1.24;
        float spec=pow(max(0.,1.-abs(r.y-.62)),7.);
        col+=.09*spec+.05*pow(1.-abs(dot(normal,v)),3.);
      #elif defined(NORI)
        float glint=grainAt(vec2((p.x+p.y*.42)*190.,p.y*60.));
        col=col*(.5+.43*t)+.19*pow(glint,4.)+.07*pow(1.-abs(dot(v,normal)),3.);
      #elif defined(WOOD)
        float stripes=grainAt(vec2((p.z+p.x)*124.,p.y*3.8));
        col*=.89+.22*stripes;
        col*=.71+.29*smoothstep(.01,.042,abs(fract((p.x+p.z)*9.)-.5));
      #elif defined(CEILING)
        col=c*(.76+.17*exp(-lamp*3.)+.06*seam(p.xz/vec2(.61,1.22),.004));
      #else
        col+=.034*pow(max(0.,1.-abs(r.y-.54)),12.);
      #endif
    #endif
    gl_FragColor=vec4(mix(col,vec3(.154,.147,.21),1.-exp(-max(0.,distance(p,cameraPosition)-13.)*.004)),alpha);
  }`
// Use a second reflected view for the glass only near the storefront. Clip the
// virtual camera's frustum to the facade so the shop itself can't occlude it.
function glassReflection(app) {
  const rt = new T.WebGLRenderTarget(640, 384)
  const camera = new T.PerspectiveCamera()
  const projector = new T.Matrix4()
  const clip = new T.Plane(),
    q = new T.Vector4(),
    plane = new T.Vector4()
  const direction = new T.Vector3()
  let last = -1
  function render(t) {
    const eye = app.camera
    const bank = Math.sign(eye.position.x)
    if (
      Math.abs(eye.position.x) < 8 ||
      Math.abs(eye.position.x) >= 14.87 ||
      bank * eye.getWorldDirection(direction).x < -0.85 ||
      (t - last >= 0 && t - last < 0.04 && t !== 0)
    )
      return false
    last = t
    camera.copy(eye)
    camera.position.x = bank * 30 - eye.position.x
    eye.getWorldDirection(direction)
    direction.x *= -1
    camera.lookAt(direction.add(camera.position))
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    projector.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    clip.setComponents(-bank, 0, 0, 14.8).applyMatrix4(camera.matrixWorldInverse)
    plane.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant)
    const m = camera.projectionMatrix.elements
    q.set((Math.sign(plane.x) + m[8]) / m[0], (Math.sign(plane.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14])
    plane.multiplyScalar(2 / plane.dot(q))
    m[2] = plane.x
    m[6] = plane.y
    m[10] = plane.z + 1
    m[14] = plane.w
    app.renderer.setRenderTarget(rt)
    app.renderer.render(app.scene, camera)
    return true
  }
  return { reflection: { value: rt.texture }, projector: { value: projector }, render }
}
export function finishes(b) {
  const { maps, mats, app } = b
  const { reflection, projector, render } = glassReflection(app)
  const flooring = app.paving.uniforms
  const fixtures = { value: [...shelves, counter].map(([x, z, w, d]) => new T.Vector4(x, z, w / 2, d / 2)) }
  function material(flag, map = null) {
    return new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines: { [flag]: 1 },
      uniforms: {
        ...app.shared,
        tex: { value: map },
        fixtures,
        reflection: flag === 'TILE' ? flooring.reflection : reflection,
        projector: flag === 'TILE' ? flooring.projector : projector,
      },
      transparent: flag === 'PANE',
      depthWrite: flag !== 'PANE',
      side: T.DoubleSide,
      forceSinglePass: true,
    })
  }
  mats.retail = material('PRINT', maps.retail)
  mats.posters = material('PRINT', maps.posters)
  mats.products = material('PACKAGE', maps.products)
  mats.nori = material('NORI')
  mats.store = material('FITTING')
  mats.wood = material('WOOD')
  mats.panelling = material('CEILING')
  mats.tile = material('TILE')
  mats.pane = material('PANE')
  for (const side of [-1, 1]) {
    mats['slider' + side] = mats.store
    mats['glazing' + side] = mats.pane
  }
  app.mirrorGlass = (t) => {
    mats.pane.visible = false
    render(t)
    mats.pane.visible = true
  }
  app.shopTile = mats.tile
}

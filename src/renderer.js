import * as T from 'three'

const vertex = /*glsl*/ `
 varying vec2 vUv;
 varying vec3 P, tint;
 attribute vec3 color;
 void main(){
    vec4 pos=vec4(position,1.);
    #ifdef USE_INSTANCING
        pos=instanceMatrix*pos;
    #endif
    pos=modelMatrix*pos;
    P=pos.xyz;
    tint=color;
    vUv=uv;
    gl_Position=projectionMatrix*viewMatrix*pos;
 }`

const preamble = /*glsl*/ `
 varying vec2 vUv;
 varying vec3 P,tint;
 uniform sampler2D tex,grain;
 uniform float time,clip;
 uniform vec2 boat;
 uniform float heading;
 vec3 mist(vec3 col,float d){
    float f=1.-exp(-max(0.,d-12.)*.004);
    return mix(col,vec3(.115,.122,.217)+vec3(.061,.035,.036)*exp(-abs(P.y)*.09),f);
 }
 float noise(vec2 u){return texture2D(grain,u/256.).r;}
 vec3 spill(vec3 p){
    vec3 c=vec3(.78,.74,.89);
    c+=vec3(-.24,.08,.46)*(1.-smoothstep(1.,23.,abs(p.z-25.)));
    c+=vec3(.38,.08,-.08)*(1.-smoothstep(1.,32.,abs(p.z+44.)));
    c+=vec3(.16,-.05,.08)*sin(p.z*.6);
    c*=mix(vec3(.86,.98,1.15),vec3(1.14,.95,.85),smoothstep(8.,15.,abs(p.x)));
    c*=.84+.16*sin(p.z*.94+p.x*.62);
    return c;
 }
`
const solid = /*glsl*/ `
 void main(){
    if(P.y<clip)discard;
    float distanceToEye=distance(cameraPosition,P);
    vec3 c=tint;
    #ifdef SURFACE
        vec3 normal=normalize(cross(dFdx(P),dFdy(P)));
        vec3 view=normalize(cameraPosition-P);
        vec3 r=reflect(-view,normal);
        float light=.69+.24*normal.y+.12*normal.x+.06*normal.z;
        c*=spill(P)*light;
        float n=noise(vec2(P.z*2.,P.y*72.+P.x*35.));
        c*=.9+n*.2;
        #ifdef STEPS
          vec2 q=P.xz+vec2(0.,P.y);
          float rim=abs(abs(P.x)-11.85);
          float freckles=.19*noise(q*127.)+.08*noise(q*57.);
          c=tint*(vec3(.52,.485,.49)+spill(P)*.3+freckles)*(.69+.31*abs(normal.y));
          c*=1.-.38*smoothstep(.94,1.33,rim);
          c+=vec3(.15,.107,.088)*exp(-9.*abs(rim-1.13));
        #endif
        #ifdef TATAMI
          vec2 room=P.xz-vec2(13.58,6.13);
          float y=mod(P.y-5.72,3.08);
          float slat=abs(fract((room.x+room.y)*6.7)-.5);
          float glow=.72+.18*n+.13*smoothstep(.04,.17,slat);
          vec2 bays=sin((room-vec2(.12))*1.069);
          float ceiling=pow(abs(bays.x*bays.y),4.);
          float wash=pow(max(0.,sin((P.z+P.x)*2.14)),3.);
          c=tint*glow*(.77+.21*wash+.12*sin(y))+
            vec3(.46,.31,.175)*ceiling+vec3(.22,.135,.03)*smoothstep(1.9,3.,y);
          c+=vec3(.07,.041,.012)*sin(floor(P.y/3.08)*1.88);
        #endif
        #ifdef RESTAURANT_GLASS
          float col=sin(r.x*18.+r.z*8.);
          float reflected=pow(max(0.,col),3.);
          float sky=smoothstep(-.28,.23,r.y);
          c=vec3(.119,.094,.18)+(.26+.73*reflected)*mix(vec3(.98,.34,.09),vec3(.12,.47,1.),sky);
          c+=vec3(.56,.28,.23)*pow(max(0.,cos(r.y*24.)),21.);
        #endif
        #ifdef LINING
          // Gradual falloff at the joints with the floor, walls and soffit.
          vec2 edge=min(vUv,1.-vUv);
          float ao=.54+.46*smoothstep(0.,.14,min(edge.x*1.9,edge.y));
          vec2 q=vec2(P.z,P.y+P.x);
          float pool=pow(.5+.5*cos(q.x*2.46+.28*q.y),3.);
          float grain=noise(q*vec2(94.,5.));
          c=tint*ao*(.76+.16*grain+.42*pool+.055*n);
        #endif
        #ifdef CANAL_GLASS
          // Project the skyline across the channel onto each pane using its
          // actual normal, including the curved bays and their side returns.
          vec2 hit=P.zy+r.zy*30./max(.26,abs(r.x));
          vec2 grid=hit/vec2(1.64,3.43);
          vec2 win=1.-smoothstep(vec2(.19,.12),vec2(.28,.21),abs(fract(grid)-.5));
          float lamps=noise(floor(grid)*3.)*win.x*win.y;
          c=mix(vec3(.072,.092,.16),vec3(.48,.62,.94),lamps);
          float signLight=pow(max(0.,cos(.795*hit.x)),22.);
          c+=mix(vec3(1.3,.22,.13),vec3(.15,.53,1.3),.5+.5*sin(hit.x*.27))*signLight;
          c=mix(c,vec3(.11,.13,.23),smoothstep(23.,37.,hit.y));
          c+=vec3(.065,.06,.13)*pow(1.-abs(dot(normal,view)),3.);
        #endif
        #ifdef APRON
          float pool=pow(.5+.5*cos(1.37*P.x+.29),2.);
          vec3 spillLight=P.z>0.?vec3(.49,.58,.89):vec3(.75,.59,.52);
          c=tint*(spillLight*(.73+.26*pool+.11*n)+vec3(.17,.127,.08)*sin(.54*P.x));
          c*=.89+.23*vUv.y;
          c+=spillLight*(.39*pow(vUv.y,7.)+.19*pow(max(0.,1.-abs(r.y)),8.));
        #endif
        #ifdef TRUSS
          float lamp=exp(-.0028*pow(abs(P.y-25.),2.));
          vec3 gold=vec3(.876,.833,.74)*tint;
          c=gold*(.48+.27*normal.x+.1*normal.z+.16*normal.y+.25*lamp);
          c+=vec3(.164,.13,.058)*pow(max(0.,r.x),9.);
        #endif
        #ifdef ALUMINUM
          float band=.06*sin(P.z*1.47+r.z*2.7)+.12*pow(max(0.,1.-abs(r.y-.07)),8.);
          c=tint*vec3(.805,.756,.73)*(.88+band+.09*n);
          c+=vec3(.065,.041,.021)*exp(-abs(P.y-8.1)*1.1);
        #endif
        #ifdef ARCADE_SCREEN
          vec2 px=floor(vUv*vec2(48.,36.))/vec2(48.,36.);
          float offset=floor(P.y*.3)+floor(P.z);
          float speed=offset+time*.67;
          vec3 bright=vec3(1.31,1.23,.83);
          if(mod(offset,2.)<1.){
            float lane=abs(px.x-.5-.17*sin(speed+px.y*3.));
            float w=.08+.58*(1.-px.y);
            float dash=step(.63,fract(4.*px.y+speed*4.));
            c*=.22+.39*px.y+smoothstep(.69,.77,px.y);
            if(px.y<.71&&lane<w)c=mix(vec3(.13,.11,.21),bright,step(w-.072,lane)*dash);
            if(length(px-vec2(.5,.75))<.117)c=bright;
          }else{
            float freq=floor(px.x*9.);
            float level=.49+.21*cos(speed*3.+freq)+.18*sin(freq*3.+speed*6.);
            c*=.14+step(px.y,level)*step(.1,fract(px.x*9.))*(.67+.46*px.y);
          }
        #endif
        #ifdef CONCRETE
          // Form ties and water streaks on the exposed cast window surrounds.
          vec2 wall=P.zy+vec2(.13,.06)*P.x;
          vec2 ties=fract(wall/.79)-.5;
          float hole=length(ties);
          float aa=clamp(length(fwidth(wall)),.002,.09);
          float pits=noise(floor(wall*118.));
          float drip=noise(wall*vec2(11.,.46));
          c*=.767+.16*pits+.176*drip;
          c*=.58+.42*smoothstep(.029-aa,.035+aa,hole);
        #endif
        #ifdef CLINKER
          // Staggered glazed brick. Suppress fine joints under minification,
          // keeping the variation in the glaze and the longer rain streaks.
          vec2 wall=vec2(P.x+P.z,P.y);
          vec2 uv=wall*vec2(3.97,10.48);
          vec2 pixel=max(fwidth(uv),vec2(.001));
          uv.x+=.5*mod(floor(uv.y),2.);
          vec2 edge=abs(fract(uv)-.5);
          vec2 lines=smoothstep(vec2(.47,.44)-.44*pixel,vec2(.483,.46)+.44*pixel,edge);
          lines*=1.-smoothstep(.21,.95,pixel);
          float glaze=noise(floor(uv)*3.);
          float drip=noise(wall*vec2(26.,.53));
          c*=.62+.48*glaze+.29*drip-.34*max(lines.x,lines.y);
          c+=vec3(.12,.068,.047)*glaze*pow(max(0.,1.-abs(r.y-.12)),9.);
        #endif
        #ifdef MASONRY
          // Small ceramic tiles, grout and rain streaks on the canal fronts.
          vec2 wall=vec2(P.x+P.z,P.y);
          vec2 joint=abs(fract(wall*vec2(5.,9.))-.5);
          vec2 aa=max(fwidth(wall)*vec2(5.,9.),vec2(.002));
          vec2 seam=smoothstep(vec2(.466)-aa,vec2(.488)+aa,joint);
          float streak=noise(vec2(wall.x*19.,P.y*.5));
          c*=.88+.25*streak-.18*max(seam.x,seam.y);
          c*=vec3(.71,.68,.74)+vec3(.31,.15,.034)*exp(-.24*abs(P.y-5.4));
          c+=vec3(.086,.042,.016)*pow(max(0.,cos(P.z*1.46)),7.);
        #endif
        #ifdef STEEL
            vec3 glint=vec3(.92,.76,.84)+.4*sin(r.x*12.+P.z*.68+vec3(0,1,3));
            c+=glint*(.37*pow(max(0.,1.-abs(r.y-.46)),12.)+.41*pow(max(0.,1.-abs(r.y-.05)),35.)+.11*abs(r.y))*(.66+n*.34);
        #endif
        #ifdef GLASS
          c=vec3(.076,.088,.141)+.07*vec3(.86,.91,1.)*sin(r.y*22.+r.z*3.);
          c+=vec3(.4,.16,.08)*pow(max(0.,1.-abs(r.y+.42)),9.);
          c+=vec3(.12,.19,.39)*smoothstep(.12,.98,sin(13.*r.z))*max(0.,-r.y);
        #endif
        #ifdef MODEL
            c=pow(tint, vec3(.45455))*spill(P)*(.91+normal.y*.13+normal.z*.06);
            if(tint.r>.92&&tint.g>.38)c=mix(c,pow(tint, vec3(.44))*1.14,.8);
            #ifdef PAPER
              float glow=1.-abs(normal.y)*.35;
              float rib=.95+.05*sin(P.y*333.)*(1.-smoothstep(.001,.016,fwidth(P.y)));
              c*=rib*glow*(.97+.055*sin(P.z*1.7));
            #endif
            if(P.y>4.18 && P.y<=5.71 && abs(P.z)<=9.1 && abs(P.x)<=15.1) {
               vec3 stone=pow(tint,vec3(.45455));
               c=stone*(mix(vec3(.83,.72,.71),vec3(.61,.67,.78),smoothstep(-5.,5.,P.z))+.085*cos(P.x*1.5));
               c*=.86+.19*noise(vec2(P.x+P.z,P.y)*115.);
               c+=vec3(.13,.14,.17)*exp(-abs(P.y-5.42)*5.);
            }
            if(length(P.xz-boat)<5.52&&P.y<2.6){
               c=pow(tint,vec3(.5))*vec3(.83,.76,.73)*(.84+.21*normal.y+.15*normal.z);
               c+=vec3(.043,.037,.088)*sin(P.z*2.76);
               if(abs(P.y-1.78)<.034&&tint.r>.8)c=vec3(1.32,1.04,.65);
               c*=smoothstep(-.28,.52,P.y);
            }
        #endif
    #endif
    #ifdef MAPPED
       vec4 sampleColor=texture2D(tex,vUv);
       if(sampleColor.a<.45) discard;
       c*=sampleColor.rgb;
       if(abs(P.x)>14.93&&P.y<5.75){
          float sep=abs(fract(P.z/9.+.5)-.5);
          c*=.64+.44*smoothstep(0.,.116,sep);
       }
       #ifdef WINDOWS
         float fresnel=pow(1.-abs(normalize(cameraPosition-P).x),3.);
         float neon=pow(.5+.5*sin(P.z*1.78+P.y*.06+cameraPosition.z*.19),11.);
         c+=vec3(.067,.105,.2)*(fresnel+.48*neon);
         c*=.91+.093*noise(P.zy*61.);
       #endif
       #ifdef DISPLAY
         // Cabinet joints and diode pitch are physical, independent of atlas size.
         // Filter each axis separately as the camera looks along the river.
         vec3 N=normalize(cross(dFdx(P),dFdy(P)));
         vec2 wall=vec2(abs(N.x)>.5?P.z:P.x,P.y);
         vec2 pixel=max(vec2(.0001),fwidth(wall));
         vec2 modules=wall*vec2(.78125,1.04167);
         vec2 dist=abs(fract(modules+.5)-.5);
         vec2 seam=(1.-smoothstep(vec2(.001),.003+pixel*.64,dist))*(.007/(pixel+.007));
         vec2 dots=cos(wall*vec2(314.159,314.159))*(1.-smoothstep(.003,.011,pixel));
         float scale=.845+.078*noise(floor(modules)+vec2(23.,7.));
         scale+=.132*(dots.x+dots.y)-.54*max(seam.x,seam.y);
         float slats=cos(48.*wall.x)*(1.-smoothstep(.035,.093,pixel.x));
         float scan=cos(86.*wall.y)*(1.-smoothstep(.018,.056,pixel.y));
         scale+=.034*slats+.043*scan+.023*sin(P.y*1.54+.47*P.z);
         scale+=.046*exp(-1.33*abs(P.y-6.3))*pow(max(0.,cos(P.z*3.02)),3.);
         vec3 view=normalize(cameraPosition-P);
         float grazing=1.-abs(dot(view,N));
         c=c*scale*(1.-.18*grazing*grazing);
         c+=vec3(.025,.046,.081)*(.55+grazing);
         if(P.z>25.04 && P.z<35.96 && P.x>14.45 && P.x<14.6)
           c+=vec3(.009,.05,.084)*pow(max(0.,cos((P.y+time*1.96)*.81)),9.);
       #endif
       #ifdef LED
         c*=1.+.018*cos(P.z*2.6+time*.9);
       #endif
    #endif
    #ifdef RESTAURANT_GLASS
      gl_FragColor=vec4(mist(c,distanceToEye),.094+.16*pow(1.-abs(dot(view,normal)),3.));
    #elif defined(CANAL_GLASS)
      gl_FragColor=vec4(mist(c,distanceToEye),.15+.49*pow(1.-abs(dot(view,normal)),3.));
    #elif defined(GUARD)
      gl_FragColor=vec4(mist(c,distanceToEye),.34);
    #else
      gl_FragColor=vec4(mist(c,distanceToEye),1.);
    #endif
 }`

// Both reflective surfaces sample renders from mirrored virtual eyes. Their
// projection is wider to provide off-screen samples for the displaced rays.
const mirror = /*glsl*/ `
 uniform mat4 projector;
 uniform sampler2D reflection;
 vec2 project(){
    vec4 p=projector*vec4(P,1.);
    return p.xy/p.w*.5+.5;
 }
`
const ground = /*glsl*/ `
 void main(){
   vec2 uv=P.xz/3.4;
   vec3 tiles=texture2D(tex,uv).rgb;
   float wall=abs(abs(P.x)-10.35);
   if(P.y>4.4){
      // Inlaid stone compass and the through strip between both arcades.
      float r=length(P.xz);
      vec2 q=abs(P.xz);
      float spoke=min(min(q.x,q.y),abs(q.x-q.y)*.7071);
      float aa=min(.06,fwidth(r)*.66);
      float disk=1.-smoothstep(8.12-aa,8.14+aa,r);
      float stripe=1.-smoothstep(1.91,1.93,q.y);
      float value=mix(.84-.27*stripe,1.-.24*smoothstep(1.89,1.94,r)*(1.-smoothstep(.11,.16,spoke)),disk);
      value-=.129*(1.-smoothstep(.86,.93,abs(r-5.81)));
      value-=.19*(1.-smoothstep(.05,.081,abs(r-8.13)));
      value-=.11*(1.-smoothstep(.028,.047,abs(r-1.92)));
      value-=.34*(1.-smoothstep(.125,.151,abs(q.x-12.06)));
      vec2 joints=abs(fract(P.xz*vec2(1.6667,3.3333)+.5)-.5);
      value*=.78+.22*smoothstep(.0,.021+aa,min(joints.x,joints.y));
      value*=.92+.15*noise(floor(P.xz*vec2(1.6667,3.3333)));
      vec3 tile=tiles*vec3(.85,.786,.82)*value;
      tile+=spill(P)*.105*max(.5,q.y/5.);
      if(abs(P.x)>14.04){
        vec2 p=P.xz*vec2(3.5,5.);
        p.x+=.5*mod(floor(p.y),2.);
        vec2 line=abs(fract(p)-.5);
        float border=1.-smoothstep(.42,.51,max(line.x,line.y));
        float lane=step(2.3,abs(P.z))-.89*step(2.51,abs(P.z));
        tile=tiles*vec3(.93,.78,.71)*(.81+.22*border+.21*lane);
        tile*=vec3(.76,.78,.87)+vec3(.35,.24,.09)*smoothstep(1.3,3.7,abs(P.z));
        tile+=vec3(.2,.145,.07)*exp(-pow(abs(abs(P.z)-2.83)*2.,2.))*(.61+.39*sin(P.x*2.52));
      }
      // Contact shadow underneath the curved granite base.
      float railGap=sqrt(max(30.25,81.-P.x*P.x))-q.y;
      float railSpan=1.-smoothstep(10.33,10.59,q.x)+smoothstep(13.16,13.3,q.x);
      if (railGap<0.){
        tile=tiles*vec3(.68,.63,.69)+spill(P)*.093;
        railGap=min(1.-vUv.y,-railGap);
      }
      tile*=1.-.66*railSpan*exp(-max(.0,railGap-.116)*6.5);
      float sheen=smoothstep(6.83,7.31,cameraPosition.y);
      if(sheen>0.){
        vec2 ripple=vec2(noise(uv*87.),noise(uv*116.))-.5;
        vec3 lights=texture2D(reflection,project()+ripple*vec2(.014,.048),1.9).rgb;
        float gloss=.06+.15*noise(uv*5.8);
        tile+=lights*sheen*gloss*smoothstep(.8,6.,distance(P,cameraPosition));
      }
      gl_FragColor=vec4(tile,1.);
      return;
   }
   float d=distance(cameraPosition,P);
   float puddles=smoothstep(.28,.75,.56*noise(uv*3.3)+.34*noise(uv*14.)+.1*noise(uv*83.));
   float scatter=noise(uv*107.);
   // Wet cross-grained deck planks below the stone promenade. Fade the
   // bolt heads and hairline gaps before they shimmer at grazing angles.
   if(P.y<1.4){
     float row=P.z*5.;
     float footprint=max(.001,fwidth(row));
     float fade=1.-smoothstep(.09,.6,footprint);
     float board=noise(vec2(floor(row)*5.,5.));
     float along=abs(P.x);
     float wood=noise(vec2(along*2.,P.z*154.+board*71.));
     float seam=1.-smoothstep(.006,.024+footprint,abs(fract(row)-.5));
     vec2 offset=vec2((fract(along*1.25)-.5)*.8,(abs(fract(row-.5)-.5)-.053)*.2);
     float bolt=1.-smoothstep(.005,.011+footprint*.08,length(offset));
     vec3 plank=vec3(.426,.325,.265)*(.67+.34*board+.25*wood);
     tiles=plank*(.85+.37*scatter)*(1.-(.61*seam+.56*bolt)*fade);
     puddles*=1.-.69*fade*seam;
     scatter+=.14*(wood-.5);
   }
   vec3 c=tiles*spill(P)*(.84-.24*puddles);
   vec2 lamp=vec2(wall,mod(P.z+1.5,3.)-1.5);
   float lamps=exp(-length(lamp*vec2(1.45,3.7)))*1.75*(1.-smoothstep(10.37,10.45,abs(P.x)));
   if(abs(P.x)>10.35) c*=.79+.21*cos(P.z*1.5);
   c+=tiles*lamps*vec3(1.91,1.32,.86);
   c*=.42+.58*smoothstep(0.,.3,wall);
   c*=.55+.45*smoothstep(0.,.9,abs(abs(P.x)-14.72));
   float shopPool=exp(-.64*abs(14.92-abs(P.x)))*(.77+.23*cos(P.z*2.1));
   c+=tiles*vec3(1.16,.64,.34)*shopPool;
   c+=tiles*vec3(1.02,1.13,1.18)*exp(-.37*max(0.,15.-P.x))*(1.-smoothstep(4.2,6.5,abs(P.z-30.5)));
   if(P.y<1.4){
      float toRail=(1.-vUv.y)*2.95;
      float toFoot=length(vec2(toRail-.09,mod(P.z+1.,2.)-1.));
      c*=1.-.63*exp(-toFoot*4.1)-.22*exp(-toRail*2.);
   }
   vec2 r=project()+vec2(scatter-.5,noise(uv*150.)-.5)*vec2(.018,.058)*(1.15-puddles*.77);
   vec3 shine=texture2D(reflection,r).rgb;
   float street=smoothstep(7.9,8.5,abs(cameraPosition.x))*smoothstep(6.5,6.9,cameraPosition.y);
   c+=shine*(1.-street)*(.13+.62*puddles)*(.43+.57*smoothstep(0.,5.,d));
   c*=.48+.52*smoothstep(3.,9.,abs(P.z));
   gl_FragColor=vec4(mist(c,d),1.);
 }`
const river = /*glsl*/ `
 // Long glints from the brightest signs. Project the reflected view
 // through the rippled surface to the individual fixtures on shore.
 float glint(vec3 light, vec2 ray, float slope, float wave) {
   vec3 gap=light-P;
   float along=dot(gap.xz,ray);
   float across=dot(gap.xz,vec2(-ray.y,ray.x))-wave*along;
   float width=.86+.029*max(0.,along);
   float aim=(gap.y-slope*along)/(.1*max(0.,along)+1.);
   return smoothstep(0.,5.,along)*exp(-.63*across*across/(width*width)-.26*aim*aim);
 }
 void main(){
    vec2 uv=project();
    vec2 q=P.xz;
    float d=distance(P,cameraPosition);
    float t=time;
    vec2 a=vec2(q.x+.07*q.y,q.y+.09*q.x);
    float wind=noise(a*vec2(.77,1.7)+vec2(.1,.73)*t);
    float n=noise(a*vec2(1.6,6.8)-vec2(.34,2.1)*t+wind*.86);
    float f=noise(q*vec2(3.4,19.)+vec2(-.4,3.5)*t+n*.91);
    float k=noise((q.yx+vec2(.05,.09)*t)*vec2(34.,11.)+vec2(f,n)*.6);
    vec2 delta=q-boat;
    vec2 axis=vec2(sin(heading),cos(heading));
    float lateral=abs(dot(delta,vec2(axis.y,-axis.x))), aft=dot(delta,axis);
    float calm=1.-smoothstep(17.,48.,abs(P.z+48.));
    float wake=exp(-.95*abs(lateral-1.87-.19*aft))*smoothstep(-6.,.4,aft)*exp(-max(aft,0.)*.063);
    float dy=(wind-.5)*.037+(n-.5)*.071+(f-.5)*.053+(k-.5)*.032;
    dy*=1.-.54*calm;
    dy+=wake*.082*sin(12.*lateral-3.*aft+t*2.+n);
    float dx=((f-.5)*.027+(wind-.5)*.015+(k-.5)*.011);
    vec2 distortion=vec2(dx*(1.-.63*calm),dy)*(.5+smoothstep(0.,12.,d)*.6)*(1.-.54*smoothstep(23.,74.,d));
    vec2 coord=uv+distortion;
    float boatDist=length(vec2(lateral,abs(aft)*.43));
    coord.y+=mix(.068,.018,calm)*smoothstep(.0,2.8,7.5-abs(P.x))*smoothstep(2.5,6.,boatDist);
    vec3 c=texture2D(reflection,coord).rgb;
    vec3 soft=texture2D(reflection,coord+vec2(.002,.014)).rgb+texture2D(reflection,coord-vec2(.002,.014)).rgb;
    c=.66*c+.17*soft;
    c+=.135*(texture2D(reflection,coord+vec2(0.,.052)).rgb+texture2D(reflection,coord-vec2(0.,.052)).rgb);
    c=c*vec3(.88,.93,1.02)+vec3(.004,.018,.026);
    c=mix(c,max(vec3(.009,.013,.015),c*vec3(.94,.887,.79)-vec3(.073,.067,.056)),calm);
    c+=vec3(.38,.245,.092)*exp(-1.9*abs(lateral-1.86))*(1.-smoothstep(3.7,5.2,abs(aft)))*(.76+.45*n);
    c*=.97+(f-.5)*.32;
    c+=wake*(.04+.33*smoothstep(.58,.82,k))*vec3(.55,.74,.89);
    if(calm>.0) {
      vec3 eye=cameraPosition-P;
      vec2 ray=-normalize(eye.xz);
      float slope=eye.y/length(eye.xz)+.76*(n-.5)+.31*(f-.5);
      float wave=.064*(f-.5)+.031*(k-.5);
      vec3 sparkle=vec3(1.,.71,.24)*glint(vec3(-9.96,6.7,-52.4),ray,slope,wave);
      sparkle+=vec3(.75,.59,.46)*glint(vec3(-13.86,9.2,-66.4),ray,slope,wave);
      sparkle+=vec3(.71,.78,.99)*glint(vec3(-12.78,9.5,-24.1),ray,slope,wave);
      sparkle+=vec3(.72,.47,.28)*glint(vec3(-12.78,6.3,-15.2),ray,slope,wave);
      c+=calm*sparkle*(.15+.94*k*k)*smoothstep(1.3,2.19,boatDist);
    }
    c*=.54+.46*smoothstep(0.,.87,7.49-abs(P.x));
    gl_FragColor=vec4(c,1.);
 }`
const sky = /*glsl*/ `
 void main(){
    vec3 dir=normalize(P-cameraPosition);
    float haze=pow(1.-clamp(abs(dir.y),0.,1.),4.);
    float n=noise(dir.xz*7.+dir.y*5.)*.7+noise(dir.xz*31.+dir.y*32.)*.3;
    vec3 night=vec3(.009,.009,.041)+vec3(.105,.076,.163)*haze*(n+.5)+vec3(.017,.014,.049)*n;
    float cityLight=noise(dir.xz*3.+dir.y*3.);
    vec3 clouds=vec3(.051,.044,.052)+vec3(.045,.036,.032)*cityLight;
    clouds+=vec3(.081,.065,.132)*pow(haze,.65)*(.65+.56*n);
    gl_FragColor=vec4(mix(night,clouds,smoothstep(13.,57.,-cameraPosition.z)),1.);
 }`
const screenVertex = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const downsample = `
 varying vec2 v;
 uniform sampler2D src;
 uniform vec2 stepSize;
 uniform float first;
 void main(){
    vec3 s=vec3(0.);
    for(int i=-1;i<=1;i++){
       for(int j=-1;j<=1;j++){
          vec3 c=texture2D(src,v+vec2(float(i),float(j))*stepSize).rgb;
          float peak=max(c.r,max(c.g,c.b));
          s+=c*mix(1.,smoothstep(.71,1.,peak),first);
       }
    }
    gl_FragColor=vec4(s/9.,1.);
 }`
const grade = `
 varying vec2 v;
 uniform sampler2D src,nearBlur,midBlur,farBlur,halo,depth;
 uniform vec2 tanHalf;
 uniform float shop;
 vec3 positionAt(vec2 uv){
   float z=texture2D(depth,uv).x;
   float d=(.045*415.)/(415.-z*(415.-.045));
   return vec3((uv*2.-1.)*tanHalf,-1.)*d;
 }
 // Short-range contact shading on shelves, trim and people.
 float ambient(vec2 uv){
   vec3 p=positionAt(uv);
   vec3 dx=dFdx(p),dy=dFdy(p);
   if(p.z < -14.||abs(dx.z)+abs(dy.z)>.065)return 1.;
   vec3 n=normalize(cross(dx,dy));
   float obscured=0.;
   float angle=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
   vec2 dir=vec2(cos(angle),sin(angle));
   for(int i=0;i<16;i++){
     float t=(float(i)+.45)/16.;
     vec2 offset=dir*(.018+.196*t*t)/(-2.*p.z*tanHalf);
     vec3 delta=positionAt(uv+offset)-p;
     float d=length(delta);
     obscured+=max(0.,(dot(n,delta)-.0025)/max(.002,d)-.048)*(1.-smoothstep(.06,.32,d));
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   return 1.-min(.42,obscured*.078)*shop;
 }
 void main(){
    vec2 offset=(v-.5)*.00094;
    vec3 c=texture2D(src,v).rgb;
    c.r=mix(c.r,texture2D(src,v+offset).r,.56);
    c.b=mix(c.b,texture2D(src,v-offset).b,.56);
    vec3 bloom=texture2D(nearBlur,v).rgb*.135+texture2D(midBlur,v).rgb*.24+texture2D(farBlur,v).rgb*.28+texture2D(halo,v).rgb*.34;
    if(shop>.001)c*=ambient(v);
    c+=bloom*(.95-c*.88);
    c=mix(vec3(dot(c,vec3(.26,.64,.10))),c,1.12);
    c=(c-.37)*1.072+.37;
    c*=1.-.23*pow(length(v-.5),1.6);
    c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5)*.019;
    gl_FragColor=vec4(c,1.);
 }`
const target = (depthBuffer = true) => new T.WebGLRenderTarget(1, 1, { depthBuffer })
const U = (value) => ({ value })
export function createRenderer(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.045, 415)
  const waterRT = target(),
    floorRT = target(),
    colorRT = target(),
    blur = [0, 1, 2, 3].map(() => target(false))
  colorRT.samples = 4
  colorRT.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  floorRT.texture.generateMipmaps = true
  floorRT.texture.minFilter = T.LinearMipmapLinearFilter
  const grain = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => Math.random() * 256),
    256,
    256,
    T.RedFormat
  )
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = grain.minFilter = T.LinearFilter
  grain.needsUpdate = true
  const shared = { grain: U(grain), time: U(0), clip: U(-100), boat: U(new T.Vector2()), heading: U(0) }
  function surface(code, defs = {}, uniforms = {}) {
    return new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: vertex,
      fragmentShader: preamble + code,
      uniforms: { ...shared, ...uniforms },
      defines: defs,
    })
  }
  const material = (kind, map) =>
    surface(
      solid,
      map
        ? {
            MAPPED: 1,
            ...(kind === 'display'
              ? { DISPLAY: 1 }
              : kind === 'sign'
                ? { LED: 1 }
                : kind === 'windows'
                  ? { WINDOWS: 1 }
                  : {}),
          }
        : kind === 'flat'
          ? {}
          : {
              SURFACE: 1,
              ...(kind === 'restaurantGlass' ? { RESTAURANT_GLASS: 1 } : {}),
              ...(kind === 'lining' ? { LINING: 1 } : {}),
              ...(kind === 'canalGlass' ? { CANAL_GLASS: 1 } : {}),
              ...(kind === 'steps' ? { STEPS: 1 } : {}),
              ...(kind === 'tatami' ? { TATAMI: 1 } : {}),
              ...(kind === 'apron' ? { APRON: 1 } : {}),
              ...(kind === 'truss' ? { TRUSS: 1 } : {}),
              ...(kind === 'aluminum' ? { ALUMINUM: 1 } : {}),
              ...(kind === 'guard' ? { GLASS: 1, GUARD: 1 } : {}),
              ...(kind === 'masonry' ? { MASONRY: 1 } : {}),
              ...(kind === 'clinker' ? { CLINKER: 1 } : {}),
              ...(kind === 'concrete' ? { CONCRETE: 1 } : {}),
              ...(kind === 'arcadeScreen' ? { ARCADE_SCREEN: 1 } : {}),
              ...(kind === 'steel'
                ? { STEEL: 1 }
                : kind === 'model'
                  ? { MODEL: 1 }
                  : kind === 'paper'
                    ? { MODEL: 1, PAPER: 1 }
                    : kind === 'glass'
                      ? { GLASS: 1 }
                      : {}),
            },
      { tex: U(map) }
    )
  const skies = new T.Mesh(new T.SphereGeometry(340, 32, 16), surface(sky))
  scene.add(skies)
  const mirrorCam = new T.PerspectiveCamera()
  function reflective(shader, rt) {
    return surface(
      mirror + shader,
      {},
      { reflection: U(rt.texture), projector: U(new T.Matrix4()), tex: U(null) }
    )
  }
  const water = new T.Mesh(new T.PlaneGeometry(15, 500).rotateX(-Math.PI / 2), reflective(river, waterRT))
  const paving = reflective(ground, floorRT)
  scene.add(water)
  const post = new T.Mesh(new T.PlaneGeometry(2, 2))
  post.frustumCulled = false
  const filter = (shader, uniforms) =>
    new T.ShaderMaterial({ vertexShader: screenVertex, fragmentShader: shader, uniforms })
  const down = filter(downsample, { src: U(null), stepSize: U(new T.Vector2()), first: U(0) })
  const finish = filter(grade, {
    src: U(colorRT.texture),
    nearBlur: U(blur[0].texture),
    midBlur: U(blur[1].texture),
    farBlur: U(blur[2].texture),
    halo: U(blur[3].texture),
    depth: U(colorRT.depthTexture),
    tanHalf: U(new T.Vector2()),
    shop: U(0),
  })
  const resize = (scale = 1) => {
    let w = innerWidth,
      h = innerHeight
    camera.aspect = w / h
    camera.fov = camera.userData.fov ?? (camera.aspect < 1 ? 78 : 65)
    camera.updateProjectionMatrix()
    const factor = Math.min(devicePixelRatio, Math.sqrt(2800000 / (w * h))) * scale
    w = Math.round(w * factor)
    h = Math.round(h * factor)
    renderer.setSize(w, h, false)
    colorRT.setSize(w, h)
    waterRT.setSize(Math.ceil(w * 0.78), Math.ceil(h * 0.78))
    floorRT.setSize(Math.ceil(w * 0.46), Math.ceil(h * 0.46))
    blur.forEach((b, i) => b.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))))
  }
  function reflected(height, rt, mat, cut) {
    mirrorCam.copy(camera)
    mirrorCam.position.y = height * 2 - camera.position.y
    mirrorCam.rotation.set(-camera.rotation.x, camera.rotation.y, -camera.rotation.z, 'YXZ')
    mirrorCam.zoom = 0.78
    mirrorCam.updateProjectionMatrix()
    mirrorCam.updateMatrixWorld()
    mat.uniforms.projector.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse)
    shared.clip.value = cut
    renderer.setRenderTarget(rt)
    renderer.render(scene, mirrorCam)
  }
  let previous = '',
    reflectedAt = -10
  function draw(t, boat) {
    shared.time.value = t
    shared.heading.value = boat.rotation.y
    shared.boat.value.set(boat.position.x, boat.position.z)
    skies.position.copy(camera.position)
    camera.updateMatrixWorld()
    const key =
      camera.matrixWorld.elements.join(',') + ':' + camera.fov + ':' + colorRT.width + ':' + colorRT.height
    water.visible = paving.visible = false
    if (previous !== key || t - reflectedAt > 0.066) {
      if (app.shopTile) app.shopTile.visible = false
      reflected(0, waterRT, water.material, 0)
      const inside = camera.position.x > 13.2 && Math.abs(camera.position.z - 30.5) < 6
      const shopping = camera.position.y > 6.83
      const height = shopping ? 5.72 : inside ? 2.025 : 1.35
      reflected(height, floorRT, paving, height + 0.019)
      if (app.shopTile) app.shopTile.visible = true
      previous = key
      reflectedAt = t
    }
    shared.clip.value = -100
    water.visible = paving.visible = true
    app.mirrorGlass?.(t)
    renderer.setRenderTarget(colorRT)
    renderer.render(scene, camera)
    post.material = down
    let src = colorRT
    for (const b of blur) {
      down.uniforms.src.value = src.texture
      down.uniforms.first.value = src === colorRT ? 1 : 0
      down.uniforms.stepSize.value.set(0.92 / src.width, 0.92 / src.height)
      renderer.setRenderTarget(b)
      renderer.render(post, camera)
      src = b
    }
    renderer.setRenderTarget(null)
    const tanHalf = Math.tan((camera.fov * Math.PI) / 360)
    finish.uniforms.tanHalf.value.set(camera.aspect * tanHalf, tanHalf)
    finish.uniforms.shop.value =
      1 -
      T.MathUtils.smoothstep(
        Math.hypot(Math.max(0, 15 - camera.position.x), Math.max(0, Math.abs(camera.position.z - 30.5) - 5)),
        3,
        7
      )
    post.material = finish
    renderer.render(post, camera)
  }
  resize()
  const app = { scene, camera, draw, material, paving, resize, renderer, shared }
  return app
}

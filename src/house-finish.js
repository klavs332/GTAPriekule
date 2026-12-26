// How a computer draws the walls, roofs and windows of the ordinary houses. The surface comes from
// house-skins.js and is laid over a wall in metres, so that a brick is a brick on every house. A window
// is one flat rectangle in the mesh: its reveal, sashes, curtains and the room behind them are
// worked out for every pixel from where the eye looks through it.
import * as T from 'three';
import {skins,scans} from './house-skins.js';
import {litWindow,paneNumber} from './night.js';
import {townFinish} from './facade-light.js';
import {winter,december} from './season.js';
import {ultra} from './device.js';
import {roomCode} from './house-rooms.js';

const vec=a=>`vec${a.length}(${a.map(v=>Number(v).toFixed(4)).join(',')})`;
/** The layer of a tile of the mesh, -1 for plain paint, doors and glass. */
const layerOf='slot<.5?-1.:slot<6.5?slot-1.:slot<15.5?-1.:slot<19.5?slot-10.:-1.';

// p is measured in metres from the lower left corner of the opening, `ray` is the look of the eye
// with x to the right, y up and z into the house.
const plainRoom=`
float houseEdge(float d,float foot){return clamp(d/foot+.5,0.,1.);}
/** Curtains, a pot on the sill and the room, as if lit by the daylight on the wall. */
vec3 houseRoom(vec2 g,vec3 ray,vec2 size,float seed,float foot,out float dark){
 vec2 per=ray.xy/ray.z;
 float kind=fract(seed*7.31),tone=fract(seed*31.7),more=fract(seed*113.3);
 // The box of the room: the sill is some 85 cm above its floor.
 vec3 at=vec3(g,0.);
 float back=(tone<.5?3.4:4.6)/ray.z,side=((ray.x>0.?size.x+.5+more:-.6-tone)-g.x)/(abs(ray.x)<1e-4?1e-4:ray.x),
  level=((ray.y>0.?size.y+.42:-.86)-g.y)/(abs(ray.y)<1e-4?1e-4:ray.y),t=min(back,min(side,level));
 at+=ray*t;
 vec3 paper=tone<.3?vec3(.62,.55,.42):tone<.55?vec3(.46,.52,.44):tone<.8?vec3(.60,.57,.52):vec3(.55,.42,.36);
 vec3 room;
 if(level<=back&&level<=side)room=ray.y>0.?vec3(.66,.65,.62):vec3(.22,.13,.075);
 else {
  room=paper;
  if(back<=side){
   // A wardrobe, a door or a picture on the far wall.
   vec2 q=at.xy-vec2(size.x*(.1+.8*more),0.);
   if(tone<.6?abs(q.x)<.55&&q.y<1.05:abs(q.x)<.42&&q.y<1.18)room=vec3(.15,.085,.045)*(.7+.5*step(.02,abs(q.x)));
   else if(abs(q.x-1.1)<.26&&abs(q.y-.86)<.19)room=vec3(.20,.22,.18);
  }
 }
 room*=.20/(1.+at.z*at.z*.20)+.030;
 dark=1.;
 // On the sill inside.
 vec2 f=g+per*.07;
 float pot=fract(seed*5.13);
 if(pot<.42&&foot<.05){
  vec2 q=f-vec2(size.x*(pot<.2?.27:.71),0.);
  float grow=.13+.22*more,leaf=length((q-vec2(0.,.13+grow*.75))/vec2(.55+.5*tone,1.))+.09*sin(atan(q.y-.2,q.x)*7.+seed*40.)-grow*.62;
  float green=houseEdge(-leaf,foot),clay=houseEdge(min(.062+.12*q.y-abs(q.x),.125-q.y),foot);
  room=mix(room,vec3(.075,.13,.045)*(.55+.9*townNoise(q*37.+seed*90.)),green);
  if(tone>.55)room=mix(room,more<.5?vec3(.55,.07,.10):vec3(.62,.42,.50),green*smoothstep(.70,.82,townNoise(q*26.+seed*31.)));
  room=mix(room,vec3(.36,.15,.075)*(.8+q.x*3.),clay);
 }
 vec2 c=g+per*.10;
 float fold=.5+.5*(1.-smoothstep(.03,.07,foot))*sin(c.x*41.+1.7*sin(c.x*11.+seed*60.)+seed*9.);
 vec4 cloth=vec4(0.);
 if(kind<.28)cloth=vec4(vec3(.60,.59,.55)*(.66+.34*fold),.80-.16*fold); // a net curtain
 else if(kind<.46)cloth=vec4(vec3(.62,.60,.55)*(.66+.34*fold),(.86-.12*fold)*houseEdge(size.y*.56+.012*fold-c.y,foot)); // half of the window
 else if(kind<.74){ // drapes drawn to the sides
  float open=size.x*(.16+.13*tone)*(1.-.32*(1.-smoothstep(.2,max(.3,size.y*.62),c.y)));
  vec3 dye=more<.25?vec3(.34,.12,.09):more<.5?vec3(.50,.40,.24):more<.75?vec3(.22,.28,.24):vec3(.56,.53,.47);
  cloth=vec4(dye*(.5+.5*fold),houseEdge(open-min(c.x,size.x-c.x),foot));
 }else if(kind<.86){ // a blind let down some way
  float slat=foot<.014?.80+.20*sin(c.y*190.):.9;
  cloth=vec4((tone<.5?vec3(.62,.60,.54):vec3(.50,.42,.30))*slat,houseEdge(c.y-size.y*(.25+.6*more),foot));
 }
 cloth.a*=step(-.02,c.y);
 dark=1.-cloth.a;
 return mix(room,cloth.rgb*.62,cloth.a);
}`;
const windowCode=`${ultra?roomCode.trimEnd():plainRoom}
/** Paints an opening. Returns the colour, with the share of clear glass in front of it in w. */
vec4 houseWindow(vec2 p,vec2 size,vec3 ray,float deep,float sash,float seed,vec3 paint,float foot,vec3 sun,out vec3 lean,out float tilt,out float room){
 lean=vec3(0.);tilt=seed;room=0.;
 vec2 per=ray.xy/ray.z,q=p+per*deep;
 float over=max(max(-q.x,q.x-size.x),max(-q.y,q.y-size.y));
 // What the lintel and the side of the opening keep the sun from.
 vec2 lit=q+sun.xy/max(sun.z,.05)*deep;
 float rim=min(min(lit.x,size.x-lit.x),min(lit.y,size.y-lit.y));
 houseShade=mix(.06,1.,smoothstep(-.02,.02,rim));
 vec3 wood=(sash>11.5&&sash<12.5?vec3(.165,.098,.060):vec3(.76,.75,.70))*(.88+.12*townNoise(q*vec2(40.,40.)+seed*50.));
 bool transom=mod(sash,2.)<.5;
 vec2 off=vec2(q.x-size.x*.5,q.y-size.y*.667);
 float three=sash>13.5?1.:0.;
 // Distance to the nearest edge of a pane, inside it above zero.
 float post=three>.5?abs(abs(off.x)-size.x*.15):abs(off.x),slim=three>.5?.036:.044;
 if(size.x<.62)post=1.;
 float rail=transom&&size.y>.7?abs(off.y):1.;
 float ends=min(min(q.x,size.x-q.x),min(q.y,size.y-q.y));
 float pane=min(min(post-slim,rail-.038),ends-.062);
 float glass=houseEdge(pane,foot);
 // The fixed frame, the gap to the sash, and the putty round the glass.
 float gap=1.-houseEdge(abs(ends-.034)-.0035,foot);
 if(post<.5)gap=max(gap,1.-houseEdge(abs(post)-.0025,foot));
 wood*=1.-.45*gap*(1.-glass);
 wood*=.86+.14*smoothstep(.0,.03,ends);
 vec3 col=wood;
 if(glass<1.){
  // The bevel of the sash catches the light on one side.
  float bevel=smoothstep(-.016,-.004,pane)*(1.-smoothstep(.02,.05,foot));
  vec2 way=pane==ends-.062?(min(q.x,size.x-q.x)<min(q.y,size.y-q.y)?vec2(q.x<size.x*.5?1.:-1.,0.):vec2(0.,q.y<size.y*.5?1.:-1.)):
   pane==post-slim?vec2(three>.5?sign(abs(off.x)-size.x*.15)*sign(off.x):sign(off.x),0.):vec2(0.,sign(off.y));
  lean=vec3(way*bevel*.55,0.)*(1.-glass);
 }
 if(glass>0.){
  vec2 cell=vec2(three>.5?floor((off.x+size.x*.15)/(size.x*.3)):step(0.,off.x),transom?step(0.,off.y):0.);
  tilt=fract(seed+cell.x*.37+cell.y*.61);
  float dark;
  vec3 inner=houseRoom(q+per*.025,ray,size,seed,${ultra?'vec2(fract(seed*7.31),fract(seed*5.13)),sun,':''}foot,dark);${ultra?`
  if(post<.9&&three<.5)houseBow=houseBowl(q,vec2(cell.x>.5?size.x*.5+slim:.062,rail>.9||cell.y<.5?.062:size.y*.667+.038),vec2(cell.x>.5?size.x-.062:size.x*.5-slim,rail<.9&&cell.y<.5?size.y*.667-.038:size.y-.062))*(tilt<.35?-.020:.013);`:''}
  // The sash throws a thin shade on the pane, dust gathers in its corners.
  inner*=.72+.28*smoothstep(.0,.035,pane-.03*per.y);
  inner+=vec3(.030,.028,.024)*(1.-smoothstep(.0,.05,pane));
  col=mix(col,inner,glass);room=glass*dark;
 }
 float wall=houseEdge(over,foot);
 if(wall>0.){
  // The side of the opening, darker the deeper, with the sheet-metal sill below.
  float tx=(ray.x>0.?size.x-p.x:-p.x)/(abs(ray.x)<1e-4?1e-4:ray.x),ty=(ray.y>0.?size.y-p.y:-p.y)/(abs(ray.y)<1e-4?1e-4:ray.y),t=min(tx,ty),z=clamp(ray.z*t/deep,0.,1.);
  bool across=tx<ty;
  vec3 stone=across||ray.y>0.?paint*(.95-.30*z)*(across?1.:.72):vec3(.46,.47,.46);
  col=mix(col,stone,wall);glass*=1.-wall;room*=1.-wall;
  lean=mix(lean,across?vec3(-sign(ray.x)*2.2,0.,0.):vec3(0.,-sign(ray.y)*2.2,0.),wall);
  // It lies half as deep as the sash, so the shade on it is shorter.
  houseShade=mix(houseShade,1.-.55*z,wall);
 }
 return vec4(col,glass);
}
/** The slope of a bevel round a rectangle: pressed in, -1..1 across its edge. */
vec2 houseBevel(vec2 p,vec2 mid,vec2 half_,float w,out float in_){
 vec2 q=p-mid,d=half_-abs(q);float e=min(d.x,d.y);
 in_=e;
 float on=smoothstep(0.,w*.4,e)*(1.-smoothstep(w*.6,w,e));
 return on*(d.x<d.y?vec2(sign(q.x),0.):vec2(0.,sign(q.y)));
}
/** Doors: 7 with panels, 8 with a glazed upper half, 9 of upright planks. */
vec4 houseDoor(vec2 p,vec2 size,vec3 ray,float slot,float seed,vec3 paint,float foot,out vec3 lean,out float room){
 lean=vec3(0.);room=0.;
 float fine_=1.-smoothstep(.012,.04,foot),ends=min(min(p.x,size.x-p.x),size.y-p.y);
 float frame=slot>8.5?.05:.075,leaves=size.x>1.38?2.:1.,wide=(size.x-2.*frame)/leaves;
 vec2 q=vec2(mod(p.x-frame,wide),p.y);
 float left=step(wide,p.x-frame),mid=min(q.x,wide-q.x);
 vec3 col=paint*(.93+.14*(townNoise(p*vec2(31.,3.)+seed*70.)-.5));
 float glass=0.;
 // Rain and boots wear the lower edge.
 col*=1.-.30*(1.-smoothstep(.0,.42,p.y))*(.5+.5*townNoise(p*vec2(9.,14.)+seed*20.));
 if(slot>8.5){
  float board=fract(q.x/.145),d=min(board,1.-board)*.145;
  col*=.90+.16*townHash(vec2(floor(q.x/.145)+left*7.,seed*50.));
  col*=mix(1.,.38,(1.-houseEdge(d-.004,foot))*fine_);
  lean.x=(board<.5?-1.:1.)*(1.-smoothstep(.004,.014,d))*.5*fine_;
  // Hinges of flat iron.
  float strap=max(abs(abs(p.y-size.y*.5)-size.y*.34)-.028,abs(q.x-(left>.5?wide-.3:.3))-.3);
  col=mix(col,vec3(.035),houseEdge(-strap,foot)*.85);
 }else{
  vec2 centre=vec2(wide*.5,0.),half_=vec2(wide*.5-.115,0.);
  float in_;vec2 slope=vec2(0.);
  for(int i=0;i<2;i++){
   vec4 r=i==0?vec4(.20,size.y*(slot>7.5?.43:.40),0.,0.):vec4(size.y*(slot>7.5?.50:.47),size.y-.20,0.,0.);
   vec2 m=vec2(centre.x,(r.x+r.y)*.5),h=vec2(half_.x,(r.y-r.x)*.5);
   vec2 b=houseBevel(q,m,h,.034,in_);
   if(i==1&&slot>7.5){
    glass=houseEdge(in_-.022,foot);
    // A bar across the glass.
    float bar=houseEdge(abs(q.y-m.y)-.014,foot);glass*=bar;
   }
   slope+=b;
   col*=1.-.35*(1.-smoothstep(.0,.014,abs(in_)))*fine_;
  }
  lean.xy=slope*.75*fine_;
  if(glass>0.){
   vec3 inner=vec3(.030,.028,.025)+vec3(.30,.29,.26)*step(.45,fract(seed*3.7))*(.72+.28*sin(q.x*47.));
   col=mix(col,inner,glass);room=glass;
  }
 }
 // The frame round the leaf, a gap, the threshold and the handle.
 float jamb=1.-houseEdge(ends-frame,foot);
 col=mix(col,paint*1.06+.03,jamb);lean*=1.-jamb;glass*=1.-jamb;
 col*=1.-.62*(1.-houseEdge(abs(ends-frame)-.004,foot));
 col*=1.-.6*(1.-houseEdge(mid-.003,foot))*(1.-jamb);
 col=mix(col,vec3(.30,.29,.27),1.-houseEdge(p.y-.035,foot));
 vec2 grip=vec2(q.x-(leaves>1.5&&left>.5?.07:wide-.07),p.y-1.03);
 float plate=max(abs(grip.x)-.021,abs(grip.y)-.115),bar=max(abs(grip.x+(leaves>1.5&&left>.5?-.05:.05))-.06,abs(grip.y-.03)-.010);
 col=mix(col,vec3(.40,.38,.33),houseEdge(-min(plate,bar),foot));
 return vec4(col,glass);
}
`;

/** The finish of the houses on a computer, `sheet` is the texture of house-skins.js. */
export function houseFinish(sheet){
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 material.onBeforeCompile=s=>{
  s.uniforms.houseSkin={value:sheet};
  s.vertexShader='attribute float tile;attribute vec4 about;flat varying float cell;flat varying float pane;flat varying vec3 houseFace;varying vec4 houseAbout;varying vec2 houseUv;\n'+
   s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\ncell=tile;pane='+paneNumber+';houseFace=normal;houseAbout=about;houseUv=uv;');
  s.fragmentShader='flat varying float cell;flat varying float pane;flat varying vec3 houseFace;varying vec4 houseAbout;varying vec2 houseUv;\n'+
   s.fragmentShader.replace('#include <clipping_planes_pars_fragment>',`#include <clipping_planes_pars_fragment>
   uniform mediump sampler2DArray houseSkin;
   const vec2 houseSize[${skins.length}]=vec2[](${skins.map(a=>vec(a.slice(1))).join(',')});
   float houseShade=1.,houseGlass=0.,houseTilt=.5,houseRoomy=0.;${ultra?'vec2 houseBow=vec2(0.);':''}
   vec3 houseLean=vec3(0.);
   ${windowCode}`)
   .replace('#include <map_fragment>',`
   float slot=floor(cell+.5),layer=${layerOf};
   vec3 spot=cameraPosition-vViewPosition*mat3(viewMatrix),N=normalize(houseFace);
   float level_=length(N.xz);
   vec3 across=level_>.06?vec3(N.z,0.,-N.x)/level_:vec3(1.,0.,0.),down=normalize(cross(across,N));
   vec2 lay=vec2(dot(spot,across),dot(spot,down)),layX=dFdx(lay),layY=dFdy(lay);
   float foot=max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
   // The narrower side of a slanting pixel keeps thin things crisp.
   float crisp=max(.0012,min(length(layX)+length(layY),foot*1.5)*.75);
   float home=fract(houseAbout.z*.61803),age=fract(houseAbout.z*.2707+.13);
   vec3 paint=vColor;
   // Patches of some 4 and 1.4 metres, streaks of 40 and 9 cm.
   vec2 patches=textureGrad(houseSkin,vec3(lay/11.+home*vec2(7.,3.),10.),layX/11.,layY/11.).rg,
    streaks=textureGrad(houseSkin,vec3(lay/vec2(9.,13.)+home*vec2(3.,5.),10.),layX/vec2(9.,13.),layY/vec2(9.,13.)).ba;
   if(layer>-.5){
    int k=int(layer);
    vec2 size=houseSize[k];
    // Every house starts its courses somewhere else.
    vec2 put=lay/size+vec2(home*5.,home*3.);${ultra?`
    // The mesh says where the eaves are: sheets and tiles are laid from there upwards.
    bool laid=N.y>.3&&houseAbout.w>1.5&&houseAbout.w<2.5;
    if(laid)put.y=houseUv.y*4./size.y;`:''}
    vec4 skin=textureGrad(houseSkin,vec3(put,layer),layX/size,layY/size);
    vec2 slope=skin.xy*2.-1.;
    slope*=step(.004,abs(slope));
    float rise=N.y>.5&&${winter}?.22:1.;
    houseLean=vec3(slope*rise,0.);
    float m=skin.w,luma=dot(paint,vec3(.33));
    float big=patches.r,mid_=patches.g;
    vec3 col=paint*(.90+.20*big*.6+.12*(mid_-.5));
    if(slot<1.5){
     col=mix(col,vec3(.30,.28,.25)*(.5+luma),m*.42*smoothstep(.35,.9,age));
     houseLean*=.8+1.1*age; // some renders are smooth, others rough
    }else if(slot<2.5)col=mix(col,vec3(.27,.245,.21),m*.60*smoothstep(.35,.95,age));
    else if(slot<3.5){
     float row=floor(put.y*24.),near_=1.-smoothstep(.01,.035,foot);
     vec2 brick=vec2(floor(put.x*8.+mod(row,2.)*.5),row);
     float hue=${ultra?'0.':'townHash(mod(brick,64.))-.5'};
     // Fired clay is browner than its paint: strong reds are held back.
     col=mix(vec3(dot(col,vec3(.42,.40,.18))),col,1.-.26*smoothstep(.35,.85,1.-paint.b/max(.01,paint.r)));
     col*=1.+near_*hue*vec3(.10,.0,-.12);
     col=mix(col,vec3(.50,.475,.43)*(.50+.72*luma),m*.88);
    }else if(slot<4.5){
     ${ultra?'':'col*=1.+.09*(townHash(floor(put*vec2(12.,8.)))-.5)*(1.-smoothstep(.03,.12,foot));'}
     col=mix(col,vec3(.10,.115,.055),m*(.25+.5*age));
    }else if(slot<5.5)col=mix(col,vec3(.20,.095,.045),m*.62*smoothstep(.45,1.,age));
    else if(slot<6.5)col=mix(col,vec3(luma)*vec3(1.08,1.,.90)+vec3(.012,.010,.007),m*(.2+.45*age)*(1.-.6*smoothstep(.3,.8,1.-min(paint.r,min(paint.g,paint.b))/max(.01,max(paint.r,max(paint.g,paint.b))))));
    else if(slot<16.5)col=mix(col,mix(vec3(.42,.43,.31),vec3(.40,.33,.14),step(.8,mid_)),m*(.25+.45*age));
    else if(slot<17.5)col*=1.-.16*m;
    else if(slot<18.5)col=mix(col,vec3(.46,.45,.42)*(.55+.65*luma),m*.75);
    col*=skin.z*1.07;${ultra?`
    // The scan knows how one brick or board differs from the next.
    float scan=${scans.map(([k],i)=>`k==${k}?${skins.length+i}.:`).join('')}-1.;
    if(scan>0.)col*=textureGrad(houseSkin,vec3(put,scan),layX/size,layY/size).rgb*2.217;
    #if NUM_DIR_LIGHTS > 0
    {
     // Low sun does not reach into the joints and under the laps.
     float climb=dot(directionalLights[0].direction*mat3(viewMatrix),N),pit=slot>2.5&&slot<3.5||slot>17.5&&slot<18.5?m:smoothstep(.80,.45,skin.z);
     houseShade=1.-.6*pit*(1.-smoothstep(.15,.8,climb))*(1.-smoothstep(.012,.05,foot));
    }
    #endif`:''}
    if(N.y<.5){
     // Rain has washed the wall in streaks, splashed earth on its foot and greened the shady side.
     float above=houseAbout.x*.1-.55,under=houseAbout.y*.1,rag=streaks.x,thin=streaks.y;
     float soil=1.-smoothstep(.0,.55+.75*mid_,above),north=smoothstep(.25,.9,-N.z);
     col*=1.-(rag*.45+thin*thin*smoothstep(.35,.8,mid_)*.9)*.17*(.5+.6*age);
     col*=1.-.22*(1.-smoothstep(.0,.9,under))*thin;
     col=mix(col,col*vec3(.60,.54,.44)+vec3(.008,.007,.004),soil*(.35+.35*age));
     col=mix(col,vec3(.13,.155,.085)*(.35+luma),north*(1.-smoothstep(.1,1.3+big*1.5,above))*smoothstep(.35,.75,big*.5+rag*.5)*(.25+.45*age));
     // Below a sill the drips run down: this face of the mesh is only that stain.
     if(houseAbout.w>.5${ultra?'&&houseAbout.w<1.5':''}){
      float d=townNoise(vec2(houseUv.x*13.+home*30.,houseUv.y*.7))*.6+townNoise(vec2(houseUv.x*37.+home*70.,houseUv.y*1.3))*.4;
      col*=1.-(.12+.34*age)*(1.-smoothstep(.045,.085,foot))*(1.-houseUv.y)*smoothstep(.30,.75,d)*smoothstep(0.,.06,houseUv.x)*smoothstep(1.,.94,houseUv.x);
     }${ultra?`
     // Damp has risen from the ground, the strip under the eaves stays dry and clean, and below it dirty water has run.
     float wear=.5+.5*age,damp=1.-smoothstep(.12,.30+.5*rag+.35*mid_,above),dry=1.-smoothstep(.12,.32+.2*thin,under);
     col*=mix(vec3(1.),vec3(.69,.67,.62),damp*wear);
     col*=1.+.05*dry-.12*wear*(1.-dry)*smoothstep(.42,.72,thin*.55+rag*.45)*(1.-smoothstep(.5,2.2+2.*big,under));
     // One end of a wall has faded more than the other.
     float fade=townNoise(lay*vec2(.15,.24)+home*23.);
     col*=mix(vec3(1.06,1.05,1.03),vec3(.88,.89,.90),smoothstep(.2,.85,fade));
     if(slot<1.5){
      // Mended places: newer render in a slightly other tone.
      vec2 at=lay*vec2(.45,.6)+home*vec2(37.,19.);
      float blot=townNoise(at)+.16*(townNoise(at*5.3)-.5)+.05*(townNoise(at*17.)-.5),mend=smoothstep(.745-foot*.4,.755+foot*.4,blot);
      col*=mix(vec3(1.),home<.5?vec3(1.07,1.07,1.08):vec3(.90,.905,.92),mend*wear);
     }
     // Corners are knocked about and near the ground frost has broken the render: flakes are missing down to the brick,
     // on the plinth down to the rubble. The mesh gives the metres to both ends of the wall. Most houses are looked after.
     float flaky=smoothstep(.30,.80,fract(home*7.3+.21))*(1.-smoothstep(.035,.09,foot));
     if(slot<1.5&&houseAbout.w>2.5&&flaky>.01){
      float end=min(houseUv.x,houseUv.y);bool plinth=above<.355;
      vec2 at=lay+home*vec2(61.,17.);
      float bias=max(.36*(1.-smoothstep(.02,.22,end)),plinth?.17+.10*smoothstep(.12,.32,above):.24*(1.-smoothstep(.36,.75,above)));
      float limit=1.-.42*bias/.36*flaky,rough=townNoise(at*vec2(2.7,3.3))*.62+townNoise(at*9.3)*.26+townNoise(at*31.)*.12;
      float missing=smoothstep(-.004-foot*.3,.004+foot*.3,rough-limit);
      if(limit<.93&&rough>limit-.05){
       vec2 brickAt=lay/houseSize[2];
       vec4 inner=textureGrad(houseSkin,vec3(brickAt,2.),layX/houseSize[2],layY/houseSize[2]);
       vec3 under=plinth?col*(.52+.30*townNoise(at*23.)):mix(vec3(.36,.17,.105)*(.7+.6*big),vec3(.40,.375,.33),inner.w*.8)*inner.z;
       // The broken edge above throws a shade on what lies bare, the one below catches the light.
       float over=townNoise((at-vec2(0.,.014))*vec2(2.7,3.3))*.62+townNoise((at-vec2(0.,.014))*9.3)*.26+townNoise((at-vec2(0.,.014))*31.)*.12;
       under*=mix(.55,1.,smoothstep(-.006,.012,over-limit));
       col=mix(col*(1.+.10*smoothstep(-.03,0.,rough-limit)),under,missing);
       houseLean*=1.-.6*missing;
      }
     }`:''}
    }else{
     float run=streaks.x,shady=smoothstep(-.1,.5,-N.z);
     col*=1.-.22*run*(.4+.6*age);
     if(slot>3.5&&slot<4.5||slot>15.5)col=mix(col,vec3(.085,.105,.04)*(.5+luma),shady*smoothstep(.45,.85,big*.55+mid_*.45)*(.18+.42*age));${ultra?`
     // Every roof has aged in broad patches. Moss sits in the shade and holds on near the gutter, lichen is pale.
     float spread=townNoise(lay*vec2(.21,.34)+home*29.);
     col*=mix(vec3(1.10,1.08,1.04),vec3(.80,.82,.85),smoothstep(.15,.85,spread*.65+mid_*.35));
     if(slot>3.5&&slot<4.5||slot>15.5&&slot<16.5){
      float grain=townNoise(lay*7.)*.6+townNoise(lay*19.)*.4*(1.-smoothstep(.02,.06,foot))+.2*smoothstep(.02,.06,foot);
      col=mix(col,vec3(.075,.095,.03)*(.6+luma),smoothstep(.62,.80,mid_*.45+grain*.40+streaks.y*.15+.12*shady)*(.25+.45*age)*(.35+.65*shady)${winter?'*.4':''});
      col=mix(col,vec3(.36,.365,.30)*(.6+luma),smoothstep(.70,.84,big*.35+grain*.65)*(.12+.25*age));
     }
     if(slot>15.5&&slot<16.5||slot>4.5&&slot<5.5){
      // Sheets came from other batches, some have been replaced, and each has weathered in its own way.
      bool wavy=slot>15.5;float close_=1.-smoothstep(.03,.10,foot),lap,lane;vec2 sheet;
      if(wavy){
       vec2 q=put*2.;sheet=floor(q);lap=1.-fract(q.y);lane=.5+.5*cos(put.x*87.9646);
      }else{
       float c=floor(put.x*4.),k=mod(c,4.),q=(put.y*4.8-k*1.31+mod(k,2.)*.7-1.2)/2.4;
       sheet=vec2(c,floor(q));lap=1.-fract(q);lane=1.;
      }
      float batch=townHash(sheet+floor(home*50.)),swap=townHash(sheet*1.7+9.+floor(home*31.)),own=townHash(sheet+27.);
      // Paint bleaches and turns to chalk, first where the sun reaches it.
      float most=max(paint.r,max(paint.g,paint.b)),painted=smoothstep(.18,.50,1.-min(paint.r,min(paint.g,paint.b))/max(.01,most));
      float grey=dot(col,vec3(.36,.52,.12)),bleach=clamp(.18+.38*age+.45*(spread-.5)+.22*(own-.5),0.,.7);
      col=mix(col,vec3(grey)*vec3(1.10,1.,.93),painted*bleach);
      col*=1.+(wavy?.19:.11)*(batch-.5);
      if(wavy&&swap>.94)col=mix(col,painted>.5?col*vec3(.74,.72,.72):vec3(.44,.44,.43),.75);
      // Rain carries dirt down the troughs. It stays where it dries: above the lap of the next sheet and on the lowest rows.
      float run2=townNoise(vec2(lay.x*(wavy?6.67:9.),lay.y*.55)+home*40.),low=wavy?1.-smoothstep(.0,.30,lap):1.-smoothstep(.0,.16,lap);
      float eaves=laid?exp(-max(0.,-houseUv.y*4.)*1.1):0.;
      float dirt=(.35+.65*(1.-lane)*close_)*smoothstep(.35,.85,run2)*.30+low*.17*(.5+own)+eaves*.20*(.4+run2);
      col*=mix(vec3(1.),vec3(.52,.49,.43),clamp(dirt*(.45+.75*age),0.,.7));
      if(wavy){
       // Old paint has flaked off the crests down to the grey cement.
       float flake=townNoise(lay*vec2(5.,2.1)+own*13.)*.55+townNoise(lay*vec2(23.,9.))*.30+.15*lane;
       col=mix(col,vec3(.33,.315,.285)*(.75+.35*skin.z),painted*smoothstep(.74-.08*age,.88-.08*age,flake+.10*(spread-.5))*(.25+.40*age));
       // Round spots of lichen: pale grey ones, and yellow ones towards the ridge.
       float spots=smoothstep(.35,.75,m)*smoothstep(.25,.65,big*.5+mid_*.5+.25*(own-.5));
       col=mix(col,own<.35?vec3(.47,.40,.17):vec3(.52,.53,.47),spots*(.30+.45*age)*close_);
       // Black algae on the shaded side of old cement.
       col*=1.-.30*(1.-painted)*age*smoothstep(.45,.8,streaks.x*.5+mid_*.5);
      }else{
       // Rust creeps out of the folds, and the zinc has gone blotchy where it was never painted.
       float eaten=smoothstep(.50,.86,townNoise(lay*vec2(3.1,1.3)+home*17.)*.5+townNoise(lay*11.)*.25+.42*(1.-smoothstep(.0,.10,lap))+.12*own)*(.25+.75*age);
       col=mix(col,vec3(.235,.105,.045)*(.7+.6*run2),eaten*.55);
       col*=1.+.12*(1.-painted)*(townNoise(lay*2.3)-.5);
      }
     }`:''}
    }
    diffuseColor.rgb=col;
   }else if(slot<.5){
    // Painted boards, sheet and stone: only a little dirt and wear.
    diffuseColor.rgb=paint*(.89+.08*patches.g+.07*streaks.x);
   }else{
    vec2 size=houseAbout.xy*.025,p=vec2(houseUv.x,1.-houseUv.y)*size;
    vec3 eye=normalize(spot-cameraPosition);
    vec3 ray=vec3(dot(eye,across),-dot(eye,down),max(.06,-dot(eye,N)));
    vec3 sun=vec3(0.,0.,1.);
    #if NUM_DIR_LIGHTS > 0
     vec3 to=directionalLights[0].direction*mat3(viewMatrix);
     sun=vec3(dot(to,across),-dot(to,down),dot(to,N));
    #endif
    vec4 made;
    if(slot>6.5&&slot<9.5)made=houseDoor(p,size,ray,slot,pane,paint,crisp,houseLean,houseRoomy);
    else {
     float sash=slot>25.5?slot-16.:slot>19.5?slot-10.:slot;
     made=houseWindow(p,size,ray,houseAbout.w*.01,sash,pane,vec3(.66,.64,.59)*paint,crisp,sun,houseLean,houseTilt,houseRoomy);
     made.rgb*=mix(paint,vec3(1.),made.w);
    }
    houseLean.y=-houseLean.y;
    diffuseColor.rgb=made.rgb;houseGlass=made.w;
   }`)
   .replace('#include <color_fragment>','')
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   if(faceDirection>0.&&dot(houseLean,houseLean)>0.){
    vec3 bent=N*sqrt(max(.1,1.-min(.9,dot(houseLean.xy,houseLean.xy))))+across*houseLean.x+down*houseLean.y;
    normal=normalize((viewMatrix*vec4(bent,0.)).xyz);
   }`)
   .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo(directionalLights[0],directLight);','getDirectionalLightInfo(directionalLights[0],directLight);directLight.color*=houseShade;'))
   .replace('#include <emissivemap_fragment>',litWindow('pane','houseGlass*(1.+1.6*houseRoomy)')+(december?`
   // On a grey morning a lamp burns in some of the rooms by day too.
   if(nightState[2].y<=0.&&fract(pane*571.3)<.24)totalEmissiveRadiance+=houseGlass*vec3(1.,.66,.32)*(.05+.45*pow(dot(diffuseColor.rgb,vec3(.33)),.6))*(1.+1.4*houseRoomy);`:''));
 };
 return townFinish(material,{key:'houses-fine',uv:'houseUv',glass:'houseGlass',clean:true,tilt:'houseTilt',bow:'across*houseBow.x-down*houseBow.y',metal:ultra?'slot>4.5&&slot<5.5?1.:slot>3.5&&slot<4.5?.40:slot>15.5&&slot<16.5?.25:0.':'slot>4.5&&slot<5.5?1.:0.'});
}

// With ultra graphics: the room behind a window of a house or a block of flats. Nothing of it is in the mesh. The look of
// the eye is followed through the glass to a wall, the floor or the ceiling, past a lamp, a shelf or a table on its way.
// Needs townNoise and townHash of facade-light.js.
export const roomCode=`
float houseEdge(float d,float foot){return clamp(d/foot+.5,0.,1.);}
/** g is the spot on the pane in metres from its lower left corner, ray the look with z into the room, sun the way to the
 * sun with z out of it. look picks what hangs in the window (x) and stands on its sill (y), 0..1.
 * The result is lit like the wall outside. dark is 1 where no cloth hides the room. */
vec3 houseRoom(vec2 g,vec3 ray,vec2 size,float seed,vec2 look,vec3 sun,float foot,out float dark){
 vec2 per=ray.xy/ray.z;
 float kind=look.x,tone=fract(seed*31.7),more=fract(seed*113.3),which=fract(seed*57.9);
 // The box of the room: the sill is some 85 cm above its floor.
 vec2 low=vec2(-.6-tone,-.86),high=vec2(size.x+.5+more,size.y+.42);
 vec3 at=vec3(g,0.);
 float back=(tone<.5?3.4:4.6)/ray.z,side=((ray.x>0.?high.x:low.x)-g.x)/(abs(ray.x)<1e-4?1e-4:ray.x),
  level=((ray.y>0.?high.y:low.y)-g.y)/(abs(ray.y)<1e-4?1e-4:ray.y),t=min(back,min(side,level));
 at+=ray*t;
 vec3 paper=tone<.3?vec3(.62,.55,.42):tone<.55?vec3(.46,.52,.44):tone<.8?vec3(.60,.57,.52):vec3(.55,.42,.36),room;
 vec2 rim=min(at.xy-low,high-at.xy);
 float nook=1.;
 if(level<=back&&level<=side){
  nook=rim.x;
  // Floorboards, on most floors with a rug.
  room=ray.y>0.?vec3(.66,.65,.62):vec3(.26,.155,.09)*(.8+.4*townHash(vec2(floor(at.x*7.),3.)));
  if(ray.y<0.&&more>.35&&abs(at.x-size.x*.5)<.8&&abs(at.z-1.9)<1.)room=more<.6?vec3(.30,.10,.08):vec3(.30,.27,.21);
 }else{
  room=paper;nook=rim.y;
  if(back<=side){
   nook=min(rim.x,rim.y);
   // A wardrobe, a door or a picture on the far wall.
   vec2 q=at.xy-vec2(size.x*(.1+.8*more),0.);
   if(tone<.6?abs(q.x)<.55&&q.y<1.05:abs(q.x)<.42&&q.y<1.18)room=(tone<.3?vec3(.19,.11,.06):vec3(.40,.38,.34))*(.7+.5*step(.02,abs(q.x)));
   else if(abs(q.x-1.1)<.26&&abs(q.y-.86)<.19)room=vec3(.20,.22,.18);
  }
 }
 room*=mix(.5,1.,smoothstep(.0,.55,nook));
 // What stands or hangs in the middle of the room, as thin as a screen.
 float z=1.3+1.2*fract(seed*19.7);
 if(z<at.z){
  vec2 w=g+per*z;
  float mid=size.x*(.25+.5*more),blur=max(foot,.004);
  if(which<.34){
   // A lamp on its cord.
   vec2 q=vec2(abs(w.x-mid),high.y-w.y);
   float shade=houseEdge(min(.09+.16*clamp((q.y-.50)/.24,0.,1.)-q.x,min(q.y-.50,.74-q.y)),blur);
   float on=max(shade,houseEdge(min(.006-q.x,.5-q.y),blur));
   room=mix(room,mix(vec3(.05),tone<.5?vec3(.70,.60,.42):vec3(.62,.63,.60),shade)*(.7+.5*(1.-smoothstep(.0,.25,q.x))),on);at.z=mix(at.z,z,on);
  }else if(which<.60){
   // Shelves with books at one side.
   vec2 q=vec2(more<.5?w.x-low.x-.15:high.x-.15-w.x,w.y-low.y);
   float on=houseEdge(min(min(q.x,1.05-q.x),1.95-q.y),blur);
   vec2 book=vec2(floor(q.x/.047),floor(q.y/.325)),in_=vec2(fract(q.x/.047),fract(q.y/.325)*.325);
   float h=townHash(book+seed*70.),tall=.17+.09*h;
   vec3 spine=h<.3?vec3(.36,.12,.08):h<.5?vec3(.14,.20,.28):h<.7?vec3(.55,.50,.40):h<.85?vec3(.16,.26,.16):vec3(.05);
   vec3 shelf=mix(vec3(.025,.016,.01),mix(vec3(.13),spine,1.-smoothstep(.01,.05,foot))*(.75+.4*in_.x),step(in_.y,tall)*step(.03,in_.y));
   room=mix(room,in_.y<.03?vec3(.27,.17,.10):shelf,on);at.z=mix(at.z,z,on);
  }else if(which<.84){
   // A table with two chairs, just higher than the sill.
   vec2 q=vec2(w.x-mid,w.y+.10);
   float x=abs(abs(q.x)-.62),on=houseEdge(min(.75-abs(q.x),.022-abs(q.y)),blur);
   on=max(on,houseEdge(min(.21-x,.24-q.y),blur)*(1.-.75*houseEdge(min(min(.165-x,.17-q.y),abs(x-.06)-.012),blur)*(1.-smoothstep(.02,.05,foot))));
   room=mix(room,vec3(.30,.19,.11)*(q.y>.0?1.15:.7),on);at.z=mix(at.z,z,on);
  }else{
   // A rubber plant as high as a man.
   vec2 q=vec2(w.x-(more<.5?low.x+.5:high.x-.5),w.y-.45);
   float leaf=houseEdge(.36-length(q*vec2(1.,.55))-.30*townNoise(q*9.+seed*50.),blur);
   room=mix(room,vec3(.07,.13,.05)*(.4+1.3*townNoise(q*17.+seed*20.)),leaf);at.z=mix(at.z,z,leaf);
  }
 }
 // By day a room is dark behind the glass: light falls on its floor and is soon gone.
 vec3 dim=room*.17*(1.25-.5*clamp(at.y/max(.5,size.y),0.,1.))/(1.+at.z*at.z*.24)+.010;
 // Where the sun reaches in through the pane it lights a patch of the floor or the wall.
 if(sun.z>.06&&(kind<.28?false:kind>.86||kind>.46&&kind<.74)){
  vec2 hole=at.xy+sun.xy/sun.z*at.z,in_=min(hole,size-hole);
  dim+=room*vec3(.40,.37,.32)*smoothstep(-.03,.05,min(min(in_.x,in_.y),abs(hole.x-size.x*.5)-.05))*smoothstep(.06,.25,sun.z);
 }
 room=dim;dark=1.;
 // On the sill inside.
 vec2 f=g+per*.07;
 float pot=look.y;
 if(pot<.42&&foot<.05){
  vec2 q=f-vec2(size.x*(pot<.2?.27:.71),0.);
  float grow=.13+.22*more,leaf=length((q-vec2(0.,.13+grow*.75))/vec2(.55+.5*tone,1.))+.09*sin(atan(q.y-.2,abs(q.x)<1e-4?1e-4:q.x)*7.+seed*40.)-grow*.62;
  float green=houseEdge(-leaf,foot),clay=houseEdge(min(.062+.12*q.y-abs(q.x),.125-q.y),foot);
  room=mix(room,vec3(.075,.13,.045)*(.35+.7*townNoise(q*37.+seed*90.)),green);
  if(tone>.55)room=mix(room,more<.5?vec3(.42,.05,.08):vec3(.46,.31,.37),green*smoothstep(.70,.82,townNoise(q*26.+seed*31.)));
  room=mix(room,vec3(.26,.11,.055)*(.8+q.x*3.),clay);
 }
 // Cloth hangs in soft folds of uneven width. What lies deeper in a fold gets less of the light.
 vec2 c=g+per*.10;
 float near=1.-smoothstep(.03,.07,foot),wave=c.x+.035*sin(c.x*7.+seed*60.)+.02*sin(c.y*1.7+seed*17.);
 float fold=.5+.5*near*(.62*sin(wave*43.+1.7*sin(c.x*11.+seed*60.))+.38*sin(wave*97.+seed*33.));
 vec4 cloth=vec4(0.);
 if(kind<.28)cloth=vec4(vec3(.66,.65,.62)*(.60+.40*fold)*(.80+.20*smoothstep(-.1,size.y,c.y)),.74-.22*fold); // a net curtain
 else if(kind<.46)cloth=vec4(vec3(.66,.64,.59)*(.60+.40*fold),(.84-.14*fold)*houseEdge(size.y*.56+.012*fold-c.y,foot)); // half of the window
 else if(kind<.74){ // drapes drawn to the sides
  float open=size.x*(.16+.13*tone)*(1.-.32*(1.-smoothstep(.2,max(.3,size.y*.62),c.y)));
  vec3 dye=more<.25?vec3(.34,.12,.09):more<.5?vec3(.50,.40,.24):more<.75?vec3(.22,.28,.24):vec3(.56,.53,.47);
  float edge=open+.012*sin(c.y*9.+seed*70.)-min(c.x,size.x-c.x);
  cloth=vec4(dye*(.40+.60*fold),houseEdge(edge,foot));
  // The room is a little darker beside the cloth.
  room*=1.-.35*smoothstep(-.12,0.,edge);
 }else if(kind<.86){ // a blind let down some way
  float slat=foot<.014?.80+.20*sin(c.y*190.):.9;
  cloth=vec4((tone<.5?vec3(.62,.60,.54):vec3(.50,.42,.30))*slat,houseEdge(c.y-size.y*(.25+.6*more),foot));
 }
 cloth.a*=step(-.02,c.y);
 dark=1.-cloth.a;
 return mix(room,cloth.rgb*.29,cloth.a);
}
/** How far the spot q lies from the middle of its pane between lo and hi, -1..1: the panes of sealed glass are bowed. */
vec2 houseBowl(vec2 q,vec2 lo,vec2 hi){return clamp((q-(lo+hi)*.5)/max(vec2(.05),(hi-lo)*.5),-1.,1.);}
`;

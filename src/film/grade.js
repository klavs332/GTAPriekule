// The look of the acted scenes, as a lens for post.js. player.js sets its numbers, tools/studija.mjs shows the actors in it.
import {LENS} from '../view-fit.js';

/** The colours of 2005: warm light, cool shadows, fine grain, and a lens that is sharp in one place. */
export const GRADE=LENS+`
 #define FILM
 uniform float lensGrade,lensTime,lensStop,lensLift;uniform vec4 lensFocus,lensSight;uniform highp sampler2D lensDepth;uniform sampler2D lensCut; // lensFocus: metres, how shallow, height of the picture 0..1, width
 float filmDice(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 float filmFar(vec2 at){return lensSight.x*lensSight.y/(lensSight.y-texture2D(lensDepth,at).r*(lensSight.y-lensSight.x));}
 float filmSoft(float z){return clamp((abs(1./max(z,.12)-1./lensFocus.x)-.055)*.012*lensFocus.y*lensFocus.z,0.,.019);}
 float filmCut(vec2 at,float wide){ // the figure, cut out with blunt scissors
  float m=0.;vec2 h=vec2(textureSize(image,0));h=vec2(h.y/h.x,1.);
  vec2 cell=floor(at/h*34.);at+=(vec2(filmDice(cell),filmDice(cell+7.))-.5)*.010*h;
  for(int i=0;i<14;i++){float a=float(i)*2.39996,r=wide*sqrt((float(i)+.5)/14.);m=max(m,texture2D(lensCut,at+vec2(cos(a),sin(a))*r*h).r);}
  return m;
 }
 vec3 film(vec2 at,vec3 c){
  vec2 whole=vec2(textureSize(image,0));
  if(lensFocus.y>0.){
   float z=filmFar(at),r=filmSoft(z),turn=6.2832*filmDice(gl_FragCoord.xy);
   // Look a little further than the own softness, so that a soft edge reaches over a sharp one.
   float reach=max(r,.0045*min(1.,lensFocus.y));vec3 sum=c;float weight=1.;
   if(reach*whole.y>1.)for(int i=0;i<18;i++){
    float a=turn+float(i)*2.39996,d=sqrt((float(i)+.5)/18.)*reach;vec2 p=at+vec2(cos(a),sin(a))*d*vec2(whole.y/whole.x,1.);
    float zs=filmFar(p),rs=filmSoft(zs),w=zs>z+.08*z?min(rs,r):rs;w=smoothstep(d*.75,d*1.05+.0004,w);
    vec3 s=texture2D(image,p).rgb;w*=1.+2.*smoothstep(.8,1.,max(s.r,max(s.g,s.b)));sum+=s*w;weight+=w;
   }
   c=mix(c,sum/weight,min(1.,lensGrade*4.));
  }
  c=mix(c,pow(max(c,0.),vec3(1./(1.+lensLift))),lensGrade); // more light for faces in the shade
  float l=dot(c,vec3(.3,.59,.11));vec3 g=mix(vec3(l),c,.90);
  g*=mix(vec3(.85,.96,1.03),vec3(1.055,1.01,.92),smoothstep(.08,.70,l));
  // Keep the detail on the lit cheek and in the dark folds of the overalls.
  g=clamp(g,0.,1.);g=mix(g,g*g*(3.-2.*g),.26)+vec3(.016,.022,.024)*(1.-g);
  vec2 q=(at*2.-1.)/lensFocus.wz;g*=1.-.17*smoothstep(.34,1.85,dot(q,q));
  float n=filmDice(floor(gl_FragCoord.xy*(720./whole.y))+floor(lensTime*24.)*vec2(17.3,9.1))-.5;g+=n*(.040-.022*smoothstep(.2,.9,l));
  c=mix(c,g,lensGrade);
  if(lensStop>0.){
   float ink=dot(c,vec3(.3,.59,.11)),in0=filmCut(at,.0045),rim=filmCut(at,.019);
   vec2 dot0=fract(mat2(.707,.707,-.707,.707)*(gl_FragCoord.xy/whole.y*150.))-.5;float print=smoothstep(.0,.16,ink*1.05-dot(dot0,dot0)*1.5+.02);
   vec3 back=mix(vec3(.050,.085,.062),vec3(.60,.47,.20),print*.62+.18*ink);
   vec3 man=clamp((c-.04)*1.32,0.,1.);
   vec3 cut=mix(mix(back,vec3(.90,.87,.77)*(.9+.12*n),step(.5,rim)),man,step(.5,in0));
   c=mix(c,cut,lensStop);
  }
  return clamp(c,0.,1.);
 }`;

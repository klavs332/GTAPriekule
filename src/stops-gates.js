import {CONCRETE} from './street-surface.js';
import {ultra} from './device.js';
// The school shelter stands on its mapped footprint. The two facing
// Uzvaras iela are set behind the boarding strips, clear of the bays.
const school=[-399.07,84.57,.40489],west=[-302.43,151.34,1.7145],east=[-281.38,175.45,-1.4271];
function outline([x,z,yaw],points){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return points.map(([u,d])=>[x+c*u+s*d,z-s*u+c*d]);
}
export const gatePads=[
  outline(school,[[-5,-1],[-5,2.95],[5.3,2.95],[8.8,.66],[8.8,-.81]]),
  outline(west,[[-8.1,.42],[-5.7,-1],[4.4,-1],[5,2.31],[-6.3,2.31]]),
  outline(east,[[-6.5,-1],[8.8,-1],[8.8,1.77],[5.3,2.1],[-6.5,2.1]])
];
export const gateBays=[
  outline(school,[[-7,6.65],[-4.7,2.95],[5.3,2.95],[13,6.04],[13,7]]),
  outline(west,[[-16.4,6],[-6.2,2.31],[8.6,2.31],[17,5.47],[17,6.2]]),
  outline(east,[[-16,5.1],[-6.5,2.1],[6.9,2.1],[15.4,4.73],[15.4,5.1]])
];

export function gateStops({site,stop,beam}){
  function shelter(frame,code){
    const {at,part,object,glass}=site(...frame);
    const enclosed=frame===school,w=enclosed?2.16:1.71;
    const frameColor=enclosed?0x434d49:0x754436,wood=enclosed?0x59463c:0x754c41;
    const leg=(u,y,d,v,h,e,r=.023)=>beam(at(u,y,d),at(v,h,e),r,r,frameColor,true);
    // The shallow barrel roof bends across the shelter. Each hoop and the
    // rear mullion under it belong to the same assembly when struck.
    function draw(){
      const top=d=>2.58-.18*d*d;
      const ribs=[-w,-w/3,w/3,w];
      for(let j=0;j<16;j++){
        const d=(j+.5)*.11-.88;
        part(0,top(d),d,2*w+.32,.049,.118,enclosed?0x96948a:0xb4a896);
      }
      for(const d of [-.88,.88])part(0,top(d)-.014,d,2*w+.34,.079,.053,frameColor);
      for(const u of ribs){
        part(u,1.19,-.56,.068,2.54,.07,frameColor);
        // The feet are cast in concrete.
        if(ultra)part(u,.045,-.56,.19,.24,.19,0x99948a,CONCRETE);
        part(u,.065,-.56,.117,.30,.115,frameColor);
        for(let j=0;j<8;j++){
          const d=j*.22-.88,e=d+.22;
          leg(u,top(d)-.027,d,u,top(e)-.027,e,.033);
        }
        leg(u,1.94,-.56,u,2.48,.06);
      }
      for(const h of [.26,2.14])part(0,h,-.56,2*w,.048,.057,frameColor);
      for(const u of [-2*w/3,0,2*w/3])glass(u,1.2,-.56,2*w/3-.055,1.85);
      if(enclosed){
        for(const u of [-w,w]){
          part(u,1.19,.56,.065,2.54,.065,frameColor);
          for(const y of [.26,2.14])part(u,y,0,.057,.048,1.12,frameColor);
          glass(u,1.2,0,1.06,1.83,Math.PI/2);
        }
      }else{
        // A small framed information board on the right-hand pane.
        const u=2*w/3;
        part(u,1.47,-.502,1.26,.775,.074,frameColor);
        part(u,1.47,-.458,1.18,.698,.02,0xd7d3bf);
        part(u,1.47,-.441,1.08,.61,.018,frame===west?0xa9a585:0xada99c);
        if(frame===west){
          part(u,1.36,-.428,.99,.24,.01,0x849391);
          part(u,1.52,-.422,.99,.049,.01,0xd3c09d);
          for(const d of [-.39,-.18,.18,.39]){
            part(u+d,1.435,-.419,.045,.15,.016,0xb7af8d);
            part(u+d,1.62,-.425,.19,.12+Math.abs(d)*.31,.014,0x847b4b);
          }
          for(let i=0;i<5;i++){
            const x=u-.47+i*.19;
            leg(x,1.54+.088*Math.sin(i*.628),-.41,x+.19,1.54+.088*Math.sin((i+1)*.628),-.41,.019);
          }
        }
      }
      // Slatted wooden seat with rounded steel armrests.
      for(const u of [-1.12,1.12]){
        leg(u,-.09,.32,u,.705,.32,.029);
        leg(u,.43,-.25,u,1.095,-.32,.029);
        leg(u,.456,-.27,u,.456,.32,.029);
        for(let j=0;j<8;j++){
          const a=j*Math.PI/8,b=a+Math.PI/8;
          leg(u,.705+.22*Math.sin(a),.035+.285*Math.cos(a),
            u,.705+.22*Math.sin(b),.035+.285*Math.cos(b),.029);
        }
      }
      for(const u of [-.81,.81])leg(u,.456,-.24,u,.456,-.56,.043);
      for(let j=0;j<4;j++)part(0,.51,-.175+j*.132,2.27,.064,.121,wood);
      for(const h of [.895,1.045])part(0,h,-.248,2.27,.137,.062,wood);
      // Swing bin underneath a curved handle.
      const bin=-w-.59;
      part(bin,.436,-.23,.316,.46,.307,0x645346);
      part(bin,.68,-.23,.349,.048,.349,frameColor);
      part(bin,.708,-.23,.282,.012,.279,0x292926);
      for(const u of [bin-.19,bin+.19])leg(u,-.07,-.23,u,.797,-.23,.017);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/8,b=a+Math.PI/8;
        leg(bin+.19*Math.cos(a),.797+.19*Math.sin(a),-.23,
          bin+.19*Math.cos(b),.797+.19*Math.sin(b),-.23,.017);
      }
    }
    if(enclosed)draw(); // building 1308149117 already supplies the collision
    else object(-w-.59,w,.51,2.61,draw);
    const post=at(enclosed?-3.82:-4.19,0,.54);
    stop(code,post.x,post.z,frame[2]+Math.PI/2,{timetable:frame===east});
  }
  shelter(school,15835);shelter(west,13223);shelter(east,13222);
}

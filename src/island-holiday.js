// The pair of snowmen and the two open light frames on the Priekule roundabout.
// Dimensions, bearings and the far side of the display are estimates from the road photo.
import {Vector3} from 'three';
import {roadHeight} from './height.js';
import {mound} from './jump.js';
import {island} from './roundabout.js';

const tau=2*Math.PI;
function snowman(scale){
  return ({ball,rod,light})=>{
    const black=0x20232b,hat=0x202936,snow=0xf5f8f6;
    const p=(x,y,z)=>[x*scale,y*scale,z*scale];
    const sphere=(x,y,z,r,c)=>ball(p(x,y,z),r*scale,c);
    sphere(0,.74,0,1,snow);
    sphere(0,1.93,0,.8,snow);
    sphere(0,2.94,0,.54,snow);
    // Buttons and a smile following the curved surface, all facing local +Z.
    for(const [y,r,offsets] of [[.74,1,[.15,.49]],[1.93,.8,[-.3,.04,.39]]])
      for(const h of offsets)sphere(0,y+h,Math.sqrt(r*r-h*h),.047,black);
    const face=(x,y)=>p(x,2.94+y,Math.sqrt(.54**2-x*x-y*y)+.005);
    function stroke(path,r){
      for(let i=1;i<path.length;i++)rod(face(...path[i-1]),face(...path[i]),r*scale,black);
    }
    for(const s of [-1,1]){
      ball(face(s*.18,.12),.049*scale,black);
      stroke([[s*.12,.237],[s*.19,.259],[s*.26,.247]],.017);
    }
    stroke([[-.2,-.146],[-.13,-.207],[-.05,-.229],[.04,-.23],[.13,-.205],[.2,-.15]],.022);
    rod(p(0,2.9,.51),p(0,2.85,.89),.091*scale,0xf15824,.012*scale,12);
    const ring=(y,h,r,R,c)=>rod(p(0,y,0),p(0,h,0),r*scale,c,R*scale,28);
    ring(3.307,3.319,.001,.645,black);
    ring(3.319,3.35,.645,.645,hat);
    ring(3.35,3.36,.645,.34,hat);
    ring(3.35,4.12,.34,.368,hat);
    ring(3.36,3.45,.35,.353,black);
    ring(4.12,4.123,.368,.001,hat);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      light(p(.959*Math.sin(a),.44,.959*Math.cos(a)),0x703607,1.35*scale);
    }
  };
}

function frame(height,radius,turns){
  return ({rod,light,ball})=>{
    const wire=0x73736a,metal=0xe0ded0;
    const at=(a,t,r=radius*(1-t))=>[Math.cos(a)*r,t*height,Math.sin(a)*r];
    for(let i=0;i<4;i++){
      const a=i*tau/4+.68;
      rod(at(a,-.045),at(a,1),.026,metal,.019);
      for(let j=2;j<19;j++)light(at(a,j/19,radius*(1-j/19)+.024),0xffda8b,.13);
    }
    // A continuous strand wound loosely on one frame and tightly on the other.
    const steps=turns*20;
    const point=i=>{
      const t=.065+.906*i/steps,a=tau*i/20;
      return at(a+.68,t-.012*Math.sin(2*a)**2,radius*(1-t));
    };
    for(let i=0;i<steps;i++){
      const a=point(i);
      rod(a,point(i+1),.006,wire,.006,3);
      if(i%2===0)light(a,i%6?0xffc763:0xffecb6,.14);
    }
    light(at(0,1),0xffde9d,.24);
    // Suspended baubles with little gold caps.
    for(let i=0;i<7;i++){
      const y=height*(.18+i*.095),size=i>4?.108:.134;
      // Pick the nearest turn above the ball at its bearing.
      const bearing=(1+8*i)%20,turn=Math.round((.49+i*.075)*turns-bearing/20);
      const anchor=point(turn*20+bearing);
      const [x,,z]=anchor;
      rod([x,y,z],anchor,.005,wire,.005,3);
      rod([x,y+size*.92,z],[x,y+size+.032,z],.035,0xd7b66b);
      ball([x,y,z],size,i%2?0xe7be77:0xca183c);
      light([x-.38*size,y+.61*size,z+.72*size],0xffebc6,.117);
    }
  };
}

export function islandDecorations(put){
  const road=roadHeight(),axis=new Vector3();
  const ground=(x,z)=>road(x,z)+mound(x,z)+.11;
  // The wide foot and the narrower hat or tip both rest on the sloping flower bed.
  function place(name,u,v,yaw,radius,height,tip,draw){
    function fall(group,x,z,angle,dx,dz,lift){
      const y=ground(x,z),end=ground(x+dx*height,z+dz*height);
      const tilt=angle*(1+Math.atan2(y+radius-end-tip,height)*2/Math.PI);
      group.quaternion.setFromAxisAngle(axis.set(dz,0,-dx),tilt);
      group.position.set(x,y+lift+radius*Math.sin(tilt),z);
    }
    return put(island.x+u,island.z+v,name,radius,height,draw,{ground,yaw,fall});
  }
  return [
    place('Lielais sniegavīrs',1.87,.88,.59,1,4.123,.55,snowman(1)),
    place('Mazais sniegavīrs',-2.37,-.76,-2.62,.76,4.123*.76,.42,snowman(.76)),
    place('Gaismas egle',-.74,1.31,0,.92,3.42,0,frame(3.42,.92,6)),
    place('Gaismas egle',.19,-1.37,0,.97,3.84,0,frame(3.84,.97,14))
  ];
}

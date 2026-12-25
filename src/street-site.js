import {roadHeight} from './height.js';

export function streetSite({box,obstacle,reserve,vec,pane}){
  const ground=roadHeight();
  // A local frame facing the road. Positive depth goes towards the viewer.
  function site(x,z,yaw){
    const y=ground(x,z),s=Math.sin(yaw),c=Math.cos(yaw);
    const at=(u,h,d=0)=>vec(x+u*c+d*s,y+h,z-u*s+d*c);
    function part(u,h,d,w,b,t,color,kind){
      const p=at(u,h,d);
      box(p.x,p.y,p.z,w,b,t,color,yaw,kind);
    }
    function object(a,b,radius,height,draw,kind='sign'){
      const p=at(a,0),q=at(b,0);
      reserve(x,z,2.4);
      obstacle({kind,x:p.x,z:p.z,x2:q.x,z2:q.z,radius,height},at(0,0),draw);
    }
    function glass(u,h,d,w,height,turn=0){
      const p=at(u,h,d);
      pane(p.x,p.y,p.z,w,height,yaw+turn);
    }
    return {at,part,object,glass};
  }
  return site;
}

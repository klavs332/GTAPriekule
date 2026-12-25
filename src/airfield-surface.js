import {airfieldPads,runway,runwayLength as length,runwayWidth} from './airfield.js';

// Old, unmarked agricultural strip. Paint the shoulders first so that
// there is no grassy lip across the taxiway or the entrance to the apron.
export function paintAirfield(c,path,stroke,high,winter){
  c.save();
  for(const p of airfieldPads){
    path(p);c.closePath();
    if(!winter){
      stroke('#92836684',1.64);
      stroke('#b4a07db6',.81);
      stroke('#675f51',.28);
    }else stroke('#bcc2ca',.52);
  }
  for(const [i,p] of airfieldPads.entries()){
    path(p);c.closePath();
    c.fillStyle=winter?'#c9ced3':['#969491','#908e89','#a09d98','#908e85','#969491','#969491','#969491','#a09d98'][i];
    c.fill();
  }
  // Coordinates from the northwestern end, in metres. The same curves
  // run through both low and high resolution tiles in the distance.
  const [[x,z],[a,b]]=runway,dx=(a-x)/length,dz=(b-z)/length;
  c.transform(dx,dz,dz,-dx,x,z);
  const half=runwayWidth/2;
  if(!winter){
    c.lineCap='butt';
    const courses=[-half,-10.2,-5.27,-.23,4.76,9.82,half];
    for(let i=1;i<courses.length;i++){
      const t=courses[i-1];
      c.fillStyle=['','#64594415','#fcf5e908','#5149490c','#eae4cf0e','#48444108','#7064441c'][i];
      c.fillRect(0,t,length,courses[i]-t);
      if(i===1||!high)continue;
      const p=[];
      for(let d=0;d<length;d+=2)p.push([d,t+.042*Math.sin(d*.29+i)+.021*Math.sin(d*1.12)]);
      path(p);stroke('#524e482a',.26);stroke('#322f2d5a',.072);
    }
  }
  // Tyre traces fan out from the narrow taxiway, with two faded arcs
  // on the open asphalt at the turn. No painted runway numbers here.
  for(const side of [-.78,.78]){
    const t=155+side;
    c.beginPath();c.moveTo(t,98);c.bezierCurveTo(t+2,79,t-.5,63,t,31);
    c.bezierCurveTo(t,5+side,162,side,195,side);
    c.bezierCurveTo(233,side,281,side+1,388,side+.12);
    stroke(winter?'#9ba3a996':'#36343318',winter?.62:1.04);
    if(winter||!high)continue;
    stroke('#423c3812',.36);
    c.beginPath();c.arc(161,-1,8.35+side,.7,5.67);
    stroke('#29272826',.21);
    c.beginPath();c.arc(159.7,-1.58,8.25+side,2.4,6.53);
    stroke('#2d2b2c19',.22);
  }
  c.restore();
}

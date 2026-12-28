// Raiņa iela 3/5. Wing setbacks from VZD 64150030008001, roof levels from
// LĢIA 3141-21-42. Street details follow the supplied 25 Dec walk at 05–29 s.
// The rear elevation and the decoration on the boards are approximations.
import * as T from 'three';
import {handOver} from './memory.js';
import {festive} from './season.js';

const wall=0xaaa6a4,white=0xf8f6f3,red=0x8b383d,iron=0x45434a;
const glass=0x344354,stone=0x86817e,zinc=0x616268,brick=0xa4553f;
const pillars=[-7.73,-5.84,-3.04,-1.15],leftWindows=[-19.63,-15.05,-10.48];

// Draw both printed boards together. No source frames are embedded.
function displays({add,box}){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=768;
  const g=canvas.getContext('2d');
  function bottle(x,y,angle,color,label,h){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(h/220,h/220);
    g.fillStyle=color;
    g.beginPath();g.moveTo(-34,0);g.lineTo(-34,-128);
    g.bezierCurveTo(-34,-170,-13,-145,-13,-199);g.lineTo(-13,-212);
    g.lineTo(13,-212);g.lineTo(13,-199);
    g.bezierCurveTo(13,-145,34,-170,34,-128);g.lineTo(34,0);g.fill();
    g.fillStyle=label;g.fillRect(-15,-219,30,18);g.fillRect(-34,-124,68,79);
    g.fillStyle='#fffcde';g.fillRect(-26,-98,52,5);g.fillRect(-21,-85,42,3);
    g.fillStyle='#46252991';g.fillRect(-19,-77,38,3);g.fillRect(-12,-70,24,2);
    g.fillStyle='#d5b672';g.fillRect(-14,-198,28,4);
    g.fillStyle='#ffffff51';g.fillRect(-28,-137,7,128);
    g.fillStyle='#22171f48';g.fillRect(22,-137,11,132);g.restore();
  }
  for(const side of [false,true]){
    const height=side?472:296;
    g.save();g.translate(0,side?296:0);
    g.beginPath();g.rect(0,0,1024,height);g.clip();
    g.fillStyle='#f7eeea';g.fillRect(0,0,1024,height);
    g.fillStyle='#c32961';g.beginPath();g.moveTo(0,0);g.lineTo(785,0);
    g.quadraticCurveTo(710,height*.78,496,height);g.lineTo(0,height);g.fill();
    if(!side){
      g.fillStyle='#fffcf6';g.font='800 61px Arial';
      g.fillText('VEIKALS',27,92,252);g.fillText('SHOP',27,154);
    }
    g.fillStyle='#352634';g.font='bold italic 66px Georgia';g.fillText('Kiwi',837,77);
    g.font='600 16px Arial';g.fillText('M A R K E T',892,98);
    g.translate(side?494:603,height+10);g.scale(side?1.54:1,side?1.54:1);
    bottle(-182,-14,-.51,'#54883d','#e2c48e',195);
    bottle(-119,12,-.22,'#ac5d24','#efd092',248);
    bottle(-59,0,-.093,'#34414b','#9db8d4',274);
    bottle(10,9,.21,'#426841','#edf1d8',269);
    bottle(76,10,.37,'#dcd6cd','#c9bc90',242);
    bottle(143,5,.54,'#543933','#cc2d36',182);
    bottle(202,1,.69,'#e1aa3a','#f7e9cc',159);
    g.restore();
  }
  const positions=[],uv=[];
  function panel(x,y,z,w,h,top,bottom){
    box(x,y,z-.055,w+.098,h+.098,.094,iron);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      positions.push(x+w*(u-.5),y+h*(v-.5),z);
      uv.push(u,1-(v?top:bottom)/canvas.height);
    }
  }
  panel(-4.44,3.54,9.82,7.23,2.067,1,295);
  panel(1.95,1.71,6.96,4.87,2.21,297,767);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  const map=handOver(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  add(new T.Mesh(geo,new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x393237})));
}

// A single transparent mesh for the lamps, strings and their soft falloff.
function lights({add,box}){
  const points=[],colors=[],indices=[];
  function glow(x,y,z,r,color,turn=false){
    const tint=new T.Color(color),n=10;
    let k=points.length/3;
    points.push(x,y,z);colors.push(1,.93,.58,1);
    for(const [scale,opacity] of [[.18,1],[.32,.81],[1,0]]){
      for(let j=0;j<n;j++){
        const a=Math.PI*2*j/n,u=Math.cos(a)*r*scale,v=Math.sin(a)*r*scale;
        points.push(x+(turn?0:u),y+v,z+(turn?u:0));
        colors.push(tint.r,tint.g,tint.b,opacity);
        const p=k+1+j,q=k+1+(j+1)%n;
        if(scale===.18)indices.push(k,p,q);
        else indices.push(p-n,p,q,p-n,q,q-n);
      }
      k+=n;
    }
  }
  for(const x of pillars)for(const y of [2.41,4.68]){
    box(x,y,9.84,.31,.23,.13,0x9f151a);
    glow(x,y,9.92,.59,0xff0a11);
  }
  for(const x of leftWindows){
    for(let i=0;i<7;i++)for(let j=0;j<(i%3)+2;j++)
      glow(x-.8+.266*i,2.72-j*.111,8.982,.055,0xffdd9c);
    for(let i=-1;i<=1;i++)glow(x+i*.61,.99,8.98,.36,0x304cff);
  }
  for(let i=0;i<31;i++){
    glow(-5.41+i*.065,2.35-.07*Math.sin(i*.48)**2,7.19,.092,0xffae38);
    glow(-27.47,4.36-i*.119,2.77+i*.18,.142,0xffcc58,true);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  geo.setIndex(indices);
  add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})));
}

export function rainaShop(kit){
  const {box,shape,roof,local,put,drum}=kit;
  function wing(x0,x1,z0,z1,h){
    const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
    box(x,h/2,z,w,h,d,wall);
    box(x,-.34,z,w+.096,1.23,d+.096,stone);
    box(x,h-.087,z,w+.14,.159,d+.14,red);
  }
  // Two different eaves meet behind the main pediment.
  wing(-22.51,-8.09,-5.8,8.85,8.35);
  wing(-8.09,24.4,-5.52,6.79,7.8);
  wing(-26.1,-21.91,-.46,9.31,6.9);
  wing(4.88,8.55,6.75,7.35,7.86);
  wing(5.15,13.16,-12.16,-5.49,6.68);
  wing(13.16,24.39,-10.85,-5.48,6.59);
  wing(-.52,3.02,-9.07,-5.48,6.96);
  roof(-13.35,8.363,1.525,19.24,15.46,2.38,zinc,5.91);
  roof(10.285,7.819,.635,29.03,13.16,2.51,zinc,4.11);
  roof(-24.13,6.906,4.44,4.63,10.43,.68,zinc,1.68);
  box(14.78,6.74,-8.88,19.89,.149,6.82,zinc,0,-.057);
  box(1.26,7.01,-7.2,3.86,.13,4.13,zinc,0,-.07);
  box(-22.66,7.78,1.77,.5,2.78,.6,brick);
  box(-22.66,9.186,1.77,.61,.112,.68,iron);
  function gable(x,y,z,w,h,d,face){
    shape([[-w/2,0],[w/2,0],[0,h]],face,x,y,z-d,d);
    box(x,y,z,w+.13,.158,.29,red);
    for(const s of [-1,1])
      box(x+s*w/4,y+h/2,z-d/2,Math.hypot(w/2,h)+.25,.134,d+.28,red,-s*Math.atan2(h,w/2));
  }
  function pane(x,y,z,w,h,n,transom=0){
    box(x,y,z+.016,w+.18,h+.2,.071,0x4e494a);
    box(x,y,z+.059,w+.036,h+.025,.051,white);
    box(x,y,z+.091,w-.089,h-.087,.032,glass);
    const split=transom?y+h*transom:y+h/2;
    if(transom)box(x,split,z+.122,w,.063,.042,white);
    for(let j=1;j<n;j++){
      const top=transom>0?split:y+h/2;
      box(x-w/2+w*j/n,(top+y-h/2)/2,z+.12,.068,top-y+h/2,.045,white);
    }
    box(x,y-h/2-.06,z+.13,w+.22,.064,.305,red);
  }
  function door(x,y,z,w,color){
    box(x,y+1.106,z+.026,w+.199,2.292,.088,iron);
    box(x,y+1.068,z+.099,w,2.132,.099,color);
    box(x+.33*w,y+1.017,z+.18,.042,.216,.066,iron);
    box(x,y-.15,z+.246,w+.33,.34,.61,stone);
  }
  // Left wing and the steel staircase up to the side entrance.
  pane(-24.01,5.43,9.31,1.56,1.41,2);
  door(-24.01,.094,9.31,.99,white);
  box(-24.12,1.49,9.47,.137,1.029,.026,iron);
  box(-24.03,3.42,9.35,2.3,.99,.069,0x959493);
  for(const x of leftWindows){
    pane(x,5.54,8.85,2.02,1.83,3,.178);
    pane(x,1.867,8.85,2.02,1.925,3);
  }
  local(-26.1,0,-Math.PI/2,()=>{
    pane(5.07,5.19,0,1.4,1.27,2);
    door(1.86,3.58,0,1.11,iron);
    box(1.86,3.5,.684,1.93,.171,1.405,iron);
    box(1.86,4.44,1.34,1.94,.054,.074,iron);
    for(const x of [.91,2.79])box(x,3.99,1.34,.056,.94,.06,iron);
    for(let i=0;i<21;i++){
      const x=2.926+i*.265,y=3.409-i*.173;
      box(x,y-.032,.698,.29,.069,1.346,0x353639);
      if(i%5===0)box(x,y+.38,1.337,.043,.879,.059,iron);
    }
    box(8.207,-.21,.698,.43,.236,1.41,stone);
    for(const z of [.096,1.339]){
      box(5.581,1.65,z,6.72,.24,.102,iron,-.578);
      box(5.581,2.53,z,6.63,.068,.063,0xa9a6a4,-.578);
    }
    box(1.962,1.591,.63,1.41,3.696,1.23,red);
    box(7.23,5.12,.06,2.23,.56,.117,white);
    put(new T.CylinderGeometry(.402,.402,.066,14),0x897864,6.34,5.12,.156,0,Math.PI/2);
    put(new T.CylinderGeometry(.289,.289,.076,14),0xdbd6c6,6.34,5.12,.164,0,Math.PI/2);
  });
  // Deep, open two-storey portico. The pillars carry the balcony rail
  // and a continuous band of shop graphics, leaving three views through.
  const cx=-4.44;
  box(cx,4.058,6.83,7.21,8.116,.038,0x5d5156);
  box(cx,7.572,8.151,7.31,1.29,3.041,wall);
  gable(cx,8.206,10.031,8.162,1.746,5.91,0xdfa479);
  put(new T.CylinderGeometry(.375,.375,.104,24),iron,cx,8.873,10.072,0,Math.PI/2);
  put(new T.CylinderGeometry(.321,.321,.114,24),0x212329,cx,8.873,10.09,0,Math.PI/2);
  box(cx,3.995,8.14,7.28,.244,3.047,0x645355);
  box(cx,4.662,9.563,7.219,.109,.143,0x785040);
  box(cx,.02,8.19,7.32,.225,3.198,stone);
  for(const x of pillars){
    box(x,3.537,9.37,.64,6.968,.641,0xc17b80);
    box(x,.365,9.37,.755,.833,.76,0xaaa091);
    for(const y of [.763,6.906])box(x,y,9.37,.738,.095,.743,0xc1ac9e);
    box(x,6.26,9.695,.632,.033,.021,0xd18d8f);
    box(x,.864,9.699,.637,.147,.025,0xbfb1a5);
  }
  // Pale chips where the lower column paint has peeled away.
  for(const [x,y,w,h] of [[-2.9,.92,.16,.41],[-3.14,.91,.193,.165],
    [-2.84,1.73,.11,.214],[-1.28,1.38,.096,.134],[-5.65,1.06,.08,.15]]){
    shape([[-w,0],[w,0],[w,.47*h],[.38*w,.3*h],[.45*w,.83*h],
      [-.23*w,h],[-.68*w,.89*h],[-.5*w,.51*h],[-w,.58*h]],0xd7c9bc,x,y,9.697,.016);
  }
  for(const s of [-1,1]){
    door(cx+s*.535,.154,6.837,1.02,0xc4c3bd);
    box(cx+s*.535,1.543,7.001,.812,1.092,.041,0x302a2d);
    pane(cx+s*1.6,5.48,6.88,1.46,1.8,2);
  }
  for(const [x,color] of [[-2.187,0xd49d22],[-6.803,0x345149]]){
    box(x,.803,8.155,.917,1.019,.791,color);
    box(x,1.311,8.155,1.01,.122,.847,color);
    box(x,1.404,8.155,.424,.054,.083,iron);
    box(x,.893,8.563,.394,.174,.022,0xd9d3bb);
    for(const s of [-1,1])put(new T.CylinderGeometry(.107,.107,.099,9),iron,x+s*.325,.226,8.426,0,Math.PI/2);
  }
  // Right-hand stairwell with a small matching pediment, then glazed bays.
  for(const x of [.33,1.992,3.654])pane(x,5.37,6.79,1.08,1.88,1,.19);
  gable(6.72,7.868,7.762,4.59,1.139,4.056,0xd2a090);
  pane(6.72,4.85,7.35,1.084,2.552,1,.1);
  door(6.72,.194,7.35,1.179,white);
  gable(6.72,2.704,8.294,2.411,.582,1.084,white);
  for(const x of [11.263,16.12,20.977]){
    pane(x,5.353,6.79,3.34,1.988,4,.154);
    if(x===16.12){
      box(x,1.701,6.971,3.83,3.13,.42,0x8f8985);
      box(x,1.591,7.202,3.134,2.643,.062,iron);
      door(x,.286,7.225,1.24,0x73777b);
      box(x,1.72,7.388,.991,1.499,.046,glass);
      box(x,3.271,7.461,4.038,.169,1.49,red);
    }else pane(x,1.718,6.79,3.36,2.671,4,-.212);
  }
  for(const [x,z,h] of [[-26,9.31,6.89],[-8.37,8.85,8.29],[4.66,6.79,7.831],[24.19,6.79,7.8]]){
    drum(x,h/2,z+.14,.067,h,red,.067,9);
    box(x,.17,z+.225,.136,.229,.147,red,0,.68);
  }
  local(0,-5.8,Math.PI,()=>{
    for(const x of [2.81,6.35,9.76,13.08,16.55,20.11])
      for(const y of [1.84,5.37])pane(x,y,0,1.61,1.85,2);
  });
  displays(kit);
  if(festive)lights(kit);
}

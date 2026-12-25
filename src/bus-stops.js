// ATD stop codes (data.gov.lv/dati/dataset/pieturvietas). One record per
// boarding point. Register positions are for finding the right stretch of
// street; the actual post is on the verge, often beyond the end of the bay.
export const stopNames={
  15753:'Priekule',15754:'Priekule',13379:'Priekule',1170:'Priekule',
  15835:'Skola',13040:'Slimnīca',13041:'Slimnīca',
  15847:'Smilšu iela',15848:'Smilšu iela',
  13222:'Zviedru vārti',13223:'Zviedru vārti',
  1166:'Jūrnieki',11301:'Jūrnieki'
};

// Reuse the same bus symbol, with a different lower panel on each route.
export function busPainter(region,ctx,paper){
  for(const [i,name] of [...new Set(Object.values(stopNames))].entries()){
    region('bus:'+name,290*i,1480,282,52,()=>{
      ctx.fillStyle='#153e95';ctx.fillRect(0,0,282,52);
      ctx.fillStyle=paper;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='600 35px "Segoe UI",sans-serif';ctx.fillText(name,141,25,258);
    });
  }
  // A ruled timetable in a metal holder. No invented departure times.
  region('schedule',972,0,46,171,()=>{
    ctx.fillStyle='#777b79';ctx.fillRect(0,0,46,171);
    ctx.fillStyle='#e2e0d6';ctx.fillRect(2,2,42,167);
    for(let i=0;i<3;i++){
      ctx.fillStyle=i===0?'#26618a':'#6f93a2';ctx.fillRect(5,6+54*i,36,6);
      ctx.fillStyle='#515659';
      for(let j=0;j<7;j++){
        ctx.fillRect(6,16+54*i+j*5,7,1);
        ctx.fillRect(17,16+54*i+j*5,22-j%3*4,1);
      }
    }
  });
}

export function busSigns({box,signpost,sign,reserve}){
  return (code,x,z,yaw,{short=false,timetable=false}={})=>{
    const name=stopNames[code];
    reserve(x,z);
    signpost(x,z,2.7,2.83,y=>{
      // Join the two printed faces. Otherwise the far face is visible
      // through the near one when approaching the sign from the side.
      box(x,y+(short?2.47:2.41),z,.602,short?.612:.85,.092,0x8f979a,yaw);
      sign(x,y+2.47,z,.59,short?.60:.72,yaw,'bus',{flat:true});
      if(!short)sign(x,y+2.053,z,.59,.117,yaw,'bus:'+name,{flat:true});
      if(timetable){
        box(x,y+1.57,z,.215,.66,.097,0x73797b,yaw);
        sign(x,y+1.57,z,.21,.65,yaw,'schedule',{flat:true});
      }
      for(const h of [.48,1.08])box(x,y+h,z,.066,.069,.066,0xe1b971,yaw);
    },code);
  };
}

// Moto Vespa, mohamed ouartassi, CC BY 4.0. Original link in docs/auto.md.
// node tools/car_model.mjs .work/vespa/moto_vespa.glb vespa && node tools/car_ao.mjs vespa
// The GLB is already in metres, nose towards -Z. Use one wheel at both axles.
const roles=['rubber','paint','grip','chrome','leather','tail','blinker','steel','lamp','dial','dial'];
export const vespa={
 base:1.229,radius:.2095,track:0,pictures:{},
 ease:{paint:[.8,.001,.18,.01],chrome:[.65,.002,.14,.012],rubber:[.56,.002,.14,.01]},
 sort:pieces=>pieces,
 prepare(pieces){
  for(const p of pieces){
   const id=Number(p.node.slice(7));
   if(id>=69)continue;
   const group=id>=65?'wheel':[13,14,15,56,57,59,60,61].includes(id)?'bars':
    [17,28,41,43,44,45,52].includes(id)?'fork':'body';
   const role=roles[p.materialIndex];
   p.part={group,role};
   p.g.translate(.025,0,.2805);
   if(group==='wheel')p.g.translate(0,-.2095,.6145);
  }
  for(let i=pieces.length-1;i>=0;i--)if(!pieces[i].part)pieces.splice(i,1);
 }
};

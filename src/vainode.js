import village from '../data/vainode.json';
import houses from '../data/vainode_houses.json';
import trees from '../data/vainode_trees.json';

import purmsati from '../data/purmsati.json';
import purmsatiHouses from '../data/purmsati_houses.json';
import purmsatiTrees from '../data/purmsati_trees.json';

export const addVainode=town=>addVillage(town,village,houses,trees);
export const addPurmsati=town=>addVillage(town,purmsati,purmsatiHouses,purmsatiTrees);

function addVillage(town,village,houses,trees){
 for(const key of ['roads','zones','streams'])town[key].push(...village[key]);
 for(const b of houses){
  b.original=b.p;
  town.buildings.push(b);
 }
 town.trees.push(...trees);
}

// Only the farms in the compressed gap between the two surveys are invented.
export function vainodeHouse(i,x,z,l,w,a=0,n=1,role='house',name=''){
 const c=Math.cos(a),s=Math.sin(a),shed=role==='barn',eaves=shed?3.4:3*n+.8;
 const p=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>[x+(u*l*c-v*w*s)/2,z+(u*l*s+v*w*c)/2]);
 const rise=role==='flats'?0:Math.min(3.9,w*(shed?.15:.31));
 return {i,x,z,l,w,a,n,p,original:p,name,shed,kind:role,address:'',shop:'',survey:{role},
  cad:{source:'Spēlei veidots modelis'},measure:{height:eaves+rise,eaves,roof:rise?'gable':'flat',guess:true}};
}

import * as T from 'three';
import {enamel,assembly} from './car.js';
import {finish} from './car-finish.js';
import {lens} from './car-lens.js';
import {carPanels} from './imported.js';

// Black Snow, Mercedes-Benz CLS [w219], CC BY 4.0. Retain the game's wheels, seats and functional cockpit.
export function*clsBody(body,materials,low){
 for(const child of body.children)child.geometry.dispose();
 body.clear();
 const {paint,lamp,tail,facet}=materials;
 for(const m of [lamp,tail,facet])m.vertexColors=false;
 lamp.color.setHex(0xc0cddb);tail.color.setHex(0xaa0816);facet.color.setHex(0xd2d8e0);
 const black=enamel(0x16171b),chrome=finish(enamel(0xa6acb4,200,0x939597),'alloy'),
  glass=finish(enamel(0x14212c,260,0x41444a),'glass'),clear=finish(enamel(0x8999ae,250,0x494949),'clear'),amber=enamel(0xdb9239);
 for(const m of [glass,clear]){m.transparent=true;m.depthWrite=false;m.opacity=m===glass?.46:.19}
 const mats={paint,black,chrome,glass,clear,amber,lamp,tail};
 yield*carPanels('cls500',{chassis:body,cabin:body,lod:low?1:0,mats});
 for(const o of body.children){
  o.name=o.name.slice(5);
  if(o.name==='tail'){
   o.geometry.computeBoundingBox();
   const box=o.geometry.boundingBox;
   if(box.max.y<.6){o.material=black;o.name='diffuser'}
   else if(box.min.y<1)lens(o,'cls500');
  }
 }
 const a=assembly(body);
 a.box(black,[0,.33,0],[1.54,.18,4.35]);
 for(const x of [-.745,.745])for(const z of [-1.519,1.335])a.add(new T.CylinderGeometry(.358,.358,.16,32),black,[x,.335,z],[0,0,Math.PI/2]);
 for(const side of [-1,1])a.box(facet,[side*.516,.806,2.317],[.074,.023,.009],.004,[0,side*.305,0]);
 const g=yield*a.steps();for(const o of g.children)o.name=o.material===facet?'facet':'liner';
}

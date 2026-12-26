// What the start page lets the game do while the player sets things up, see start-page.js: everything that needs neither the
// scene nor the graphics card. Each step is short, so that the page keeps answering, and may be left out: the town
// (world.js) then makes it itself. A step does nothing to what the player may still choose.
import {town} from './town.js';
import {loadCar} from './car-assets.js';
import {texturesReady} from './imported.js';
import {fineReady} from './fine.js';
import {ready} from './ground.js';
import {isLandmark,landmark} from './landmarks.js';
import {houseSkins} from './house-skins.js';
import {foliage} from './foliage.js';
import {plantAtlas} from './plant-atlas.js';
import {detailsAtlas} from './road-details.js';
import {blockAtlas} from './block-kit.js';
import {leafAtlas,barkPictures} from './tree-pictures.js';
import {kinds,treeShapes} from './tree-shapes.js';
const made=new Map();
/** The landmark of a building, taken from what is already made. */
export function landmarkOf(b){
 const model=made.get(b.i)||landmark(b.i,b.measure);
 made.delete(b.i);return model;
}
/** The steps in the order in which they help the most. `cars` are those needed first. */
export const ahead=cars=>[
 ...cars.map(kind=>async()=>{await loadCar(kind);await texturesReady(kind)}),
 ()=>ready,fineReady,
 foliage,blockAtlas,houseSkins,plantAtlas,leafAtlas,barkPictures,detailsAtlas,
 ...kinds.map((_,type)=>()=>treeShapes(type)),
 ...town.buildings.filter(b=>isLandmark(b.i)).map(b=>()=>{made.set(b.i,landmark(b.i,b.measure))})
];

// Finer surfaces for strong computers: relief, roughness and other pictures that lie over the
// ordinary ones. Everything else goes without them, so nothing may depend on them.
import * as T from 'three';
import {ultra} from './device.js';
const waiting=[];
/**
 * A picture from data/materials as a repeating texture, or null unless the graphics are ultra.
 * `colour` is true for colours and false for relief and roughness. The picture itself comes a little later.
 * `always` gives it to every level. `ready` takes the picture itself instead of the texture.
 */
export function fine(url,{colour=false,anisotropy=16,always=false,ready}={}){
 if(!ultra&&!always)return null;
 const texture=new T.Texture();
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=anisotropy;
 texture.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;
 waiting.push(new T.ImageLoader().loadAsync(url).then(image=>{if(ready)return ready(image);texture.image=image;texture.needsUpdate=true}));
 return texture;
}
/** All of them have arrived. */
export const fineReady=()=>Promise.all(waiting);

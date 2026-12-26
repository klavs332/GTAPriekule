// Finer surfaces for strong computers: relief, roughness and other pictures that lie over the
// ordinary ones. Everything else goes without them, so nothing may depend on them.
import * as T from 'three';
import {ultra} from './device.js';
import {asset} from './stream.js';
const waiting=[];
/**
 * A picture from data/materials as a repeating texture, or null unless the graphics are ultra.
 * `colour` is true for colours and false for relief and roughness. The picture itself comes a little later.
 * `always` gives it to every level.
 */
export function fine(url,{colour=false,anisotropy=16,always=false}={}){
 if(!ultra&&!always)return null;
 const texture=new T.Texture();
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=anisotropy;
 texture.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;
 waiting.push(Promise.resolve(asset(url)).then(from=>new T.ImageLoader().loadAsync(from)).then(image=>{texture.image=image;texture.needsUpdate=true}));
 return texture;
}
/** All of them have arrived. */
export const fineReady=()=>Promise.all(waiting);

import fs from 'node:fs';
import {resolve} from 'node:path';
// Bundle only the processed files selected by the local photo manifest.
// Never embed original names, GPS or unselected photos from the directory.
export function wallImages(){
 const {photos}=JSON.parse(fs.readFileSync('data/photos.json','utf8'));
 const list=photos.map(({file,building,wall,width,height})=>{
   if(!/^data\/photos\/[a-f0-9]{16,40}\.jpg$/.test(file)||
      !Number.isSafeInteger(building)||!Number.isInteger(wall)||wall<0||
      !(width>0&&height>0))throw Error('Nederīgs data/photos.json ieraksts');
   const bytes=fs.readFileSync(resolve(file));
   return {building,wall,aspect:width/height,url:'data:image/jpeg;base64,'+bytes.toString('base64')};
 });
 return {__WALL_IMAGES__:JSON.stringify(list)};
}

import gc8 from '../data/cars/gc8.bin';
import gc8AO from '../data/cars/gc8.ao.bin';
import gsx from '../data/cars/gsx.bin';
import gsxAO from '../data/cars/gsx.ao.bin';
import c5 from '../data/cars/c5.bin';
import c5AO from '../data/cars/c5.ao.bin';
import {perf} from './perf-log.js';
import cls500 from '../data/cars/cls500.bin';
import cls500Visibility from '../data/cars/cls500.ao.bin';
import civic from '../data/cars/civic.bin';
import civicVisibility from '../data/cars/civic.ao.bin';
import a4 from '../data/cars/a4.bin';
import a4Visibility from '../data/cars/a4.ao.bin';
import golf from '../data/cars/golf.bin';
import golfVisibility from '../data/cars/golf.ao.bin';
import bora from '../data/cars/bora.bin';
import boraVisibility from '../data/cars/bora.ao.bin';
import e91 from '../data/cars/e91.bin';
import e91Visibility from '../data/cars/e91.ao.bin';
import e91pfl from '../data/cars/e91pfl.bin';
import e91pflVisibility from '../data/cars/e91pfl.ao.bin';
import e39 from '../data/cars/e39.bin';
import e39Visibility from '../data/cars/e39.ao.bin';
import b6 from '../data/cars/b6.bin';
import b6Visibility from '../data/cars/b6.ao.bin';
import passat from '../data/cars/passat.bin';
import passatVisibility from '../data/cars/passat.ao.bin';
import tt from '../data/cars/tt.bin';
import ttVisibility from '../data/cars/tt.ao.bin';
import golf3 from '../data/cars/golf3.bin';
import golf3Visibility from '../data/cars/golf3.ao.bin';
import e90 from '../data/cars/e90.bin';
import e90Visibility from '../data/cars/e90.ao.bin';
import e46t from '../data/cars/e46t.bin';
import e46tVisibility from '../data/cars/e46t.ao.bin';
import e36 from '../data/cars/e36.bin';
import e36Visibility from '../data/cars/e36.ao.bin';
import m4 from '../data/cars/m4.bin';
import m4Visibility from '../data/cars/m4.ao.bin';
import m5e60 from '../data/cars/m5e60.bin';
import m5e60Visibility from '../data/cars/m5e60.ao.bin';
import g63 from '../data/cars/g63.bin';
import g63Visibility from '../data/cars/g63.ao.bin';
import bmw from '../data/cars/bmw.bin';
import visibility from '../data/cars/bmw.ao.bin';
import zigulis from '../data/cars/zigulis.bin';
import zigulisAO from '../data/cars/zigulis.ao.bin';
import twingo from '../data/cars/twingo.bin';
import twingoAO from '../data/cars/twingo.ao.bin';
import vespa from '../data/cars/vespa.bin';
import vespaAO from '../data/cars/vespa.ao.bin';
export const files={vespa:{raw:vespa,visibility:vespaAO},gc8:{raw:gc8,visibility:gc8AO},gsx:{raw:gsx,visibility:gsxAO},c5:{raw:c5,visibility:c5AO},cls500:{raw:cls500,visibility:cls500Visibility},civic:{raw:civic,visibility:civicVisibility},a4:{raw:a4,visibility:a4Visibility},e91:{raw:e91,visibility:e91Visibility},e91d:{raw:e91pfl,visibility:e91pflVisibility},bmw:{raw:bmw,visibility},golf:{raw:golf,visibility:golfVisibility},bora:{raw:bora,visibility:boraVisibility},tt:{raw:tt,visibility:ttVisibility},e39:{raw:e39,visibility:e39Visibility},b6:{raw:b6,visibility:b6Visibility},passat:{raw:passat,visibility:passatVisibility},e90:{raw:e90,visibility:e90Visibility},golf3:{raw:golf3,visibility:golf3Visibility},e46t:{raw:e46t,visibility:e46tVisibility},e36:{raw:e36,visibility:e36Visibility},m4:{raw:m4,visibility:m4Visibility},m5e60:{raw:m5e60,visibility:m5e60Visibility},g63:{raw:g63,visibility:g63Visibility},zigulis:{raw:zigulis,visibility:zigulisAO},twingo:{raw:twingo,visibility:twingoAO}};

// The two variants share the body of the original model. Other cars
// (including the Getz) are built entirely from code.
function model(kind){
 return files[kind==='e36ti'?'e36':kind==='golf3t'?'golf3':kind==='vespa70'?'vespa':kind];
}
export function loadCar(kind){
 const file=model(kind);
 if(!file?.raw?.load)return Promise.resolve();
 return file.pending??=Promise.all([file.raw.load(),file.visibility.load()]).then(([raw,visibility])=>{
  file.raw=raw;file.visibility=visibility;
 }).finally(()=>{file.pending=null});
}

// Called by the drawing loop. Never make a promise on every frame, or
// start a second request if the player catches up with the background.
export function available(kind,request=false){
 const file=model(kind);
 if(!file?.raw?.load)return true;
 if(file.raw.ready&&file.visibility.ready){
  perf.event('auto dati',kind);file.raw=file.raw.value;file.visibility=file.visibility.value;
  return true;
 }
 if(request&&!file.pending&&(!file.retry||performance.now()>=file.retry)){
  loadCar(kind).catch(()=>{file.retry=performance.now()+5000});
 }
 return false;
}

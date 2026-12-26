// node tools/telefona-skati.mjs .work/varianti
// Pieci 844 x 390 ekrānuzņēmumi no uzbūvētās spēles. iela.png un trase.png ir
// tie paši kadri bez paziņojumiem (#tour, #meetCall, #toast, #clock un #bend).
// kopa.png ir zvans ar uzaicinājumu un mērķi, teksts.png ir atbildēts zvans
// bez skaņas, likums.png ir bremzēšanas norāde trasē. Attēlus glabā ārpus Git.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.argv[2]||'.work/varianti';
const template=readFileSync(new URL('./telefona-skati.html',import.meta.url),'utf8');
const page=template.replace(/'(\w+)\.png'/g,(_,name)=>{
 const path=join(dir,name+'.png'),png=readFileSync(path);
 if(png.length<24||png.toString('hex',0,8)!=='89504e470d0a1a0a'||png.readUInt32BE(16)!==844||png.readUInt32BE(20)!==390)
  throw new Error('Vajag 844 × 390 PNG attēlu — '+path);
 return "'data:image/png;base64,"+png.toString('base64')+"'";
});
const file=join(dir,'salidzinajums.html');
writeFileSync(file,page);
console.log(file);

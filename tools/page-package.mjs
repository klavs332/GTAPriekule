import {createHash} from 'node:crypto';
import fs from 'node:fs';

// The release in Git records every module and the checksum of the exact
// standalone build. The server regenerates it from the same commit before
// packing. Keep the offline copy byte-for-byte identical to a normal build.
export function writePage(path,template,parts,{release=false,verify=false}={}){
 const halves=template.split('<!--DATI-->');
 if(halves.length!==2)throw Error('Gaidīta viena datu vieta lapā');
 const tmp=path+'.tmp',hash=createHash('sha256');
 let size=0;
 const fd=release?null:fs.openSync(tmp,'w');
 function emit(text){
  const bytes=Buffer.from(text);
  hash.update(bytes);size+=bytes.length;
  if(fd!==null)fs.writeFileSync(fd,bytes);
 }
 try{
  emit(halves[0]);
  for(const part of parts){
   emit(part.open);emit(part.text);emit('</script>\n');
  }
  emit(halves[1]);
 }finally{if(fd!==null)fs.closeSync(fd)}
 const digest=hash.digest('hex');
 const index=Buffer.from(`<!doctype html>
<html lang="lv"><meta charset="utf-8"><title>NFS Priekule</title>
<h1>NFS Priekule</h1>
<p><a href="https://nfspriekule.lv/">Spēlēt tiešsaistē</a></p>
<p>Lai spēlētu bez interneta, projekta mapē izpildi <code>npm ci</code> un <code>npm run build</code>, tad vēlreiz atver Priekule.html.</p>
<!-- SHA-256 ${digest} bytes ${size} -->
${parts.map(p=>p.open+'</script>').join('\n')}
</html>
`);
 if(release){
  if(index.length>104e6)throw Error('Izlaiduma katalogs pārsniedz 104 MB');
  fs.writeFileSync(tmp,index);
 }else if(verify&&!index.equals(fs.readFileSync(path))){
  fs.unlinkSync(tmp);
  throw Error('Spēles saturs neatbilst izlaiduma kontrolsummai vai katalogam.');
 }
 fs.renameSync(tmp,path);
 return {size,indexSize:index.length};
}

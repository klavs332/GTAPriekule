// BUJ (biežāk uzdotie jautājumi) spēlei: docs/buj.md pārveido par sadaļām, ko rāda src/buj.js. Ieliek tools/build.mjs.
// Saprot tikai to, kas tajā failā ir: ## sadaļa, ### jautājums, rindkopas, sarakstus, tabulu, bildi savā rindā, **treknu** un saites.
import fs from 'node:fs';
const FILE='docs/buj.md',PLACE='bildes/buj/';
const safe=text=>text.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const inline=text=>safe(text).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
function answer(text){
 const pics=[],html=[];
 for(const block of text.trim().split(/\n{2,}/)){
  const lines=block.split('\n'),pic=/^!\[(.*)\]\(\.\.\/(bildes\/buj\/[\w-]+\.webp)\)$/.exec(block);
  if(pic){
   if(!fs.existsSync(pic[2]))throw Error(FILE+': nav bildes '+pic[2]);
   html.push(`<figure data-pic="${pics.length}"></figure>`);pics.push([pic[2],pic[1]]);
  }else if(lines.every(l=>l.startsWith('- ')))html.push('<ul>'+lines.map(l=>`<li>${inline(l.slice(2))}</li>`).join('')+'</ul>');
  else if(lines.every(l=>/^\d+\. /.test(l)))html.push('<ol>'+lines.map(l=>`<li>${inline(l.replace(/^\d+\. /,''))}</li>`).join('')+'</ol>');
  else if(lines.every(l=>l.startsWith('|')))html.push('<table>'+lines.slice(2).map(l=>'<tr>'+l.slice(1,-1).split('|').map(c=>`<td>${inline(c.trim())}</td>`).join('')+'</tr>').join('')+'</table>');
  else if(/^(?:[-|!#]|\d+\. )/.test(block)||lines.some(l=>/^(?:- |\d+\. |\|)/.test(l)))throw Error(FILE+': to spēle neprot parādīt: '+block);
  else html.push(`<p>${inline(lines.join(' '))}</p>`);
 }
 return {html:html.join(''),pics};
}
/** [{title, list: [{q, html, pics: [[file, words]]}]}] */
export function buj(text=fs.readFileSync(FILE,'utf8')){
 const [,...parts]=text.replaceAll('\r','').split(/^## /m);
 return parts.map(part=>{
  const [title,...questions]=part.split(/^### /m);
  return {title:title.trim(),list:questions.map(q=>{const end=q.indexOf('\n');return {q:q.slice(0,end),...answer(q.slice(end))}})};
 });
}
/** The pictures lie in the page one by one: only the one that is looked at gets downloaded. */
export const bujPictures=list=>[...new Set(list.flatMap(s=>s.list.flatMap(q=>q.pics.map(p=>p[0]))))];
export const isPicture=name=>name.startsWith(PLACE);

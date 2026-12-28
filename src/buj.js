// BUJ: the questions players ask, on the start page and in the pause menu. The text is docs/buj.md, see tools/buj.mjs.
// It comes with the page. A picture is asked for only when its question is opened.
const esc=text=>text.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
export const bujHTML=list=>'<div class="buj">'+list.map(({title,list},s)=>`<h3>${esc(title)}</h3>`+
 list.map(({q,html},n)=>`<details data-q="${s}.${n}"><summary>${esc(q)}</summary><div>${html}</div></details>`).join('')).join('')+'</div>';
const known=new Map();
async function picture(name){
 // In a page from the disk the bytes are handed over once, so the address is kept.
 if(!known.has(name))known.set(name,window.dati(name));
 const file=known.get(name);return file?.load?file.load():file;
}
/** Shows the pictures of whatever question is opened inside `root`. */
export function bujPictures(root,list){
 root.addEventListener('toggle',async e=>{
  const at=e.target.dataset?.q;if(!at||!e.target.open)return;
  const [s,n]=at.split('.');
  for(const figure of e.target.querySelectorAll('figure:empty')){
   const [name,words]=list[s].list[n].pics[figure.dataset.pic],img=new Image(),say=document.createElement('figcaption');
   say.textContent=words;img.alt=words;figure.append(img,say);
   try{img.src=await picture(name)}catch{figure.replaceChildren()} // opened again it is asked for again
  }
 },true);
}

/** Writes `text` into the element, for what changes while driving. A new text node (textContent, even with the same words)
 *  makes the browser go through every ":has" of style.css, 0.7 ms on a computer and several on a phone. So the words are
 *  changed in the node that stands there already, and only when they are others. */
export function write(el,text){
 const words=String(text),old=el.firstChild;if(el.textContent===words)return;
 if(words&&old?.nodeType===3&&old===el.lastChild)old.data=words;else el.textContent=words;
}
/** Hides or shows the element, for what is asked in every frame. `hidden` is a style to the browser: written anew, even
 *  the same, it makes the browser work out the styles again, with nothing changed on the screen. */
export function hide(el,off){off=!!off;if(el.hidden!==off)el.hidden=off}

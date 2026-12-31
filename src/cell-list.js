/** Puts one more item into the list of a cell. A push() into an empty list makes room for 17 at once, and most of the
 *  300 thousand cells of the town hold two or three: a short list gets exactly the room it needs. */
export function put(cells,k,item){
 const l=cells.get(k);
 if(!l){cells.set(k,[item]);return}
 // Written out, because concat() would make two lists each time.
 switch(l.length){
  case 1:cells.set(k,[l[0],item]);break;
  case 2:cells.set(k,[l[0],l[1],item]);break;
  case 3:cells.set(k,[l[0],l[1],l[2],item]);break;
  case 4:cells.set(k,[l[0],l[1],l[2],l[3],item]);break;
  case 5:cells.set(k,[l[0],l[1],l[2],l[3],l[4],item]);break;
  default:l.push(item);
 }
}

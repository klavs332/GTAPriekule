/** Puts one more item into the list of a cell. A push() into an empty list makes room for 17 at once, and most of the
 *  300 thousand cells of the town hold two or three: a short list gets exactly the room it needs. */
export function put(cells,k,item){
 const list=cells.get(k);
 if(!list)cells.set(k,[item]);
 else if(list.length<6)cells.set(k,list.concat([item]));
 else list.push(item);
}

/**
 * A picture put together from square tiles. Each is painted on a small canvas of its own, `c`, and put(x,y) lays it into the
 * `sheet`. The gutter round a tile repeats its own edges, and a canvas that is drawn onto itself is first copied as a whole:
 * done on the large sheet, that alone took a phone a second.
 */
export function tileSheet(width,height,size){
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const sheet=make(width,height),c=make(size,size),whole=sheet.getContext('2d',{alpha:false}),g=c.getContext('2d',{alpha:false});
 return {sheet,c,g,put(x,y){whole.drawImage(c,x,y)}};
}

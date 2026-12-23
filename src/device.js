// Phones and tablets get smaller textures, a shorter view and cheaper shadows.
// ?viegls forces that mode on any computer, ?pilns forces full quality.
const query=typeof location==='undefined'?'':location.search;
export const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
export const light=/[?&]viegls\b/.test(query)||touch&&!/[?&]pilns\b/.test(query);

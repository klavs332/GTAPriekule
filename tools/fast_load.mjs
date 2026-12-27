// The tests build the game with esbuild and import it as a data: address of several megabytes. Node decodes such an
// address letter by letter, about two seconds a file. This does the same at once. What follows a # is not part of the code.
//  node --import ./tools/fast_load.mjs ...
import module from 'node:module';
const start='data:text/javascript;base64,';
module.registerHooks?.({load:(url,context,next)=>url.startsWith(start)?{format:'module',shortCircuit:true,source:Buffer.from(url.slice(start.length).split('#')[0],'base64')}:next(url,context)});

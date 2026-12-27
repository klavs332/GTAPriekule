// The numbers three.js hands to the graphics card, a thousand uniforms a frame, without leaving any for the garbage collector.
// It remembers what every uniform was last set to in a small list. All these lists come from one place in its code, and one `true`
// in a single list (receiveShadow) makes the browser keep the numbers of every other as objects: 16 for each matrix. As 1 and 0,
// which is what the card gets anyway, they stay plain numbers. A list that starts out empty is compared with nothing at first, and
// from then on the browser makes an object of every number it compares, so those start with NaN, which equals no number.
// Vectors, colours and lists meet in one function, where each number read is an object too. Their own toArray() knows them by name.
import {sharedCode} from './three-shared.mjs';
const changes=[
 [/(function setValueV1i\( gl, v \) \{\s*)(const cache = this\.cache;)/,'$1v |= 0;$2'],
 [/(function setValueV1f\( gl, v \) \{\s*const cache = this\.cache;)/,'$1if ( cache.length === 0 ) cache.push( NaN );'],
 [/function setValueV3f\( gl, v \) \{[\s\S]*?\n\}\n/,`const vec3array = new Float32Array( 3 );
function setValueV3f( gl, v ) {

	if ( v.isVector3 || v.isColor ) v.toArray( vec3array );
	else if ( v.x !== undefined ) vec3array.set( [ v.x, v.y, v.z ] );
	else if ( v.r !== undefined ) vec3array.set( [ v.r, v.g, v.b ] );
	else vec3array.set( v );

	if ( this.kept === null ) this.kept = new Float32Array( 3 ).fill( NaN );
	if ( ! sameNumbers( this.kept, vec3array ) ) gl.uniform3fv( this.addr, vec3array );

}
`],
 // Matrices and whole lists are kept as the card has them, in 32 bits. three.js itself sends a list again for every material, also an unchanged one.
 [/function setValueM3\( gl, v \) \{[\s\S]*?\n\}\n/,`function sameNumbers( kept, from ) {

	let same = true;
	for ( let i = 0, l = kept.length; i < l; i ++ ) {

		const was = kept[ i ];
		kept[ i ] = from[ i ];
		if ( kept[ i ] !== was ) same = false;

	}
	return same;

}
function sameList( uniform, from ) {

	if ( uniform.kept !== null && uniform.kept.length === from.length ) return sameNumbers( uniform.kept, from );
	uniform.kept = new Float32Array( from );
	return false;

}
function setValueM3( gl, v ) {

	if ( this.kept === null ) this.kept = new Float32Array( 9 ).fill( NaN );
	if ( ! sameNumbers( this.kept, v.elements || v ) ) gl.uniformMatrix3fv( this.addr, false, this.kept );

}
`],
 [/function setValueM4\( gl, v \) \{[\s\S]*?\n\}\n/,`function setValueM4( gl, v ) {

	if ( this.kept === null ) this.kept = new Float32Array( 16 ).fill( NaN );
	if ( ! sameNumbers( this.kept, v.elements || v ) ) gl.uniformMatrix4fv( this.addr, false, this.kept );

}
`],
 ...['1fv','2fv','3fv','4fv'].map(k=>[RegExp('gl\\.uniform'+k+'\\( this\\.addr, '+(k==='1fv'?'v':'data')+' \\);'),`if ( ! sameList( this, ${k==='1fv'?'v':'data'} ) ) $&`]),
 [/gl\.uniformMatrix4fv\( this\.addr, false, data \);/,'if ( ! sameList( this, data ) ) $&'],
 [/(class SingleUniform \{\s*constructor\( id, activeInfo, addr \) \{\s*)/,'$1this.kept = null;'],
 [/(class PureArrayUniform \{\s*constructor\( id, activeInfo, addr \) \{\s*)/,'$1this.kept = null;']
];
/** The text of three.module.js with that changed, for tools/build.mjs and tools/fps.mjs. */
export function plainCaches(text){
 text=text.replaceAll('\r','');
 for(const [from,to] of changes){
  if(text.match(new RegExp(from,'g'))?.length!==1)throw Error('three.js has changed: update tools/three-caches.mjs');
  text=text.replace(from,to);
 }
 return text;
}

// Each change below must find its place exactly once.
const put=(text,from,to)=>{if(text.split(from).length!==2)throw Error('three.js has changed: update tools/three-caches.mjs, '+from.slice(0,60));return text.replace(from,()=>to)};

// Several InstancedMesh of one shape each have their own places. three.js keeps one vertex array for the shape and describes all attributes
// anew whenever the next one is drawn, in every picture. Here each has its own. One that nobody has used for long is taken for the next.
const MANY=48,IDLE=200000; // the most for one shape and shader, and after how many drawings one is free
const instanced=text=>put(put(put(text,'const state = getBindingState( geometry, program, material );','const state = getBindingState( geometry, program, material, object );'),
 'function getBindingState( geometry, program, material ) {','function getBindingState( geometry, program, material, object ) {'),
`		let state = stateMap[ wireframe ];
`,`		turn ++;
		if ( object.isInstancedMesh === true ) {

			const matrix = object.instanceMatrix, color = object.instanceColor;
			// Thrown away and sent again, they lie in another buffer.
			const places = attributes.get( matrix ).buffer, tints = color ? attributes.get( color ).buffer : null;
			let name = NAMES[ 0 ], oldest = turn;
			for ( let i = 0; i < NAMES.length; i ++ ) {

				const one = stateMap[ NAMES[ i ] ];
				if ( one === undefined ) {

					if ( turn - oldest < ${IDLE} ) name = NAMES[ i ];
					break;

				}
				if ( one.matrix === matrix && one.color === color ) {

					if ( one.places !== places || one.tints !== tints ) { name = NAMES[ i ]; break; }
					one.used = turn;
					return one;

				}
				if ( one.used < oldest ) {

					oldest = one.used;
					name = NAMES[ i ];

				}

			}
			let one = stateMap[ name ];
			if ( one === undefined ) one = stateMap[ name ] = createBindingState( createVertexArrayObject() );
			one.matrix = matrix;
			one.color = color;
			one.places = places;
			one.tints = tints;
			one.attributes = {}; // described anew
			one.used = turn;
			return one;

		}

		let state = stateMap[ wireframe ];
`).replace('	const bindingStates = {};\n',()=>`	const bindingStates = {};
	const NAMES = Array.from( { length: ${MANY} }, ( _, i ) => 'many' + i );
	let turn = 0;
`);

// One material threw the shadows of single things and of InstancedMesh. Whenever they took turns three.js looked for its shader again.
const shades=text=>put(put(text,'		_distanceMaterial = new MeshDistanceMaterial(),','		_depthMany = new MeshDepthMaterial( { depthPacking: RGBADepthPacking } ),\n		_distanceMaterial = new MeshDistanceMaterial(),'),
 'result = ( light.isPointLight === true ) ? _distanceMaterial : _depthMaterial;','result = ( light.isPointLight === true ) ? _distanceMaterial : object.isInstancedMesh === true ? _depthMany : _depthMaterial;');

/** One uniform block for what is the same in the whole picture, see three-shared.mjs. */
const shared=text=>[
 ['class WebGLUniforms {',sharedCode+'\nclass WebGLUniforms {'],
 ['	constructor( gl, program ) {\n\n		this.seq = [];','	constructor( gl, program, shared ) {\n\n		this.seq = [];'],
 ['				addr = gl.getUniformLocation( program, info.name );\n','				addr = gl.getUniformLocation( program, info.name );\n\n			if ( gl.frameBlock.owns( info.name ) ) continue;\n'],
 ['			parseUniform( info, addr, this );\n\n		}\n','			parseUniform( info, addr, this );\n\n		}\n\n		for ( const name of shared ) addUniform( this, gl.frameBlock.uniforms[ name ] );\n'],
 ['	const vertexGlsl = versionString + prefixVertex + vertexShader;\n	const fragmentGlsl = versionString + prefixFragment + fragmentShader;\n',
  '	let vertexGlsl = versionString + prefixVertex + vertexShader, fragmentGlsl = versionString + prefixFragment + fragmentShader, shared = [];\n	if ( gl.frameBlock.on && parameters.isRawShaderMaterial !== true ) ( { texts: [ vertexGlsl, fragmentGlsl ], used: shared } = readShared( [ vertexGlsl, fragmentGlsl ] ) );\n'],
 ['cachedUniforms = new WebGLUniforms( gl, program );','cachedUniforms = new WebGLUniforms( gl, program, shared );'],
 ['			utils = new WebGLUtils( _gl, extensions );\n','			// Lost together with the context, and then made anew.\n			if ( ! _gl.frameBlock || _gl.frameBlock.on && ! _gl.isBuffer( _gl.frameBlock.buffer ) ) _gl.frameBlock = sharedBlock( _gl );\n\n			utils = new WebGLUtils( _gl, extensions );\n'],
 ['			return program;\n\n		}\n\n		// If uniforms are marked as clean','			if ( _gl.frameBlock.dirty ) _gl.frameBlock.send();\n\n			return program;\n\n		}\n\n		// If uniforms are marked as clean']
].reduce((t,[from,to])=>put(t,from,to),text);

// three.js builds a shader again for every new name in customProgramCacheKey, also when the text is the same. Then the one that is there will do:
// each costs a graphics card on Windows a third of a second.
export function gameThree(source){
  const miss='if ( program === undefined ) {\n\n\t\t\tprogram = new WebGLProgram( renderer, cacheKey, parameters, bindingStates );',text=shared(shades(instanced(plainCaches(source))));
  if(text.split(miss).length!==2)throw Error('three.js has changed: update acquireProgram in tools/three-caches.mjs');
  return text.replace(miss,()=>`const named=parameters.customProgramCacheKey;parameters.customProgramCacheKey='';
   const text=program?'':[getProgramCacheKey(parameters),parameters.index0AttributeName,parameters.glslVersion,parameters.vertexShader,parameters.fragmentShader].join('\\n');
   parameters.customProgramCacheKey=named;
   if(program===undefined){program=programs.find(p=>p.text===text);if(program)++program.usedTimes}
   ${miss}program.text=text;`);
}

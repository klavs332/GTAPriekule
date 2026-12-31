// The numbers three.js hands to the graphics card, a thousand uniforms a frame, without leaving any for the garbage collector.
// It remembers what every uniform was last set to in a small list. All these lists come from one place in its code, and one `true`
// in a single list (receiveShadow) makes the browser keep the numbers of every other as objects: 16 for each matrix. As 1 and 0,
// which is what the card gets anyway, they stay plain numbers. A list that starts out empty is compared with nothing at first, and
// from then on the browser makes an object of every number it compares, so those start with NaN, which equals no number.
// Vectors, colours and lists meet in one function, where each number read is an object too. Their own toArray() knows them by name.
const changes=[
 [/(function setValueV1i\( gl, v \) \{\s*)(const cache = this\.cache;)/,'$1v |= 0;$2'],
 [/(function setValueV1f\( gl, v \) \{\s*const cache = this\.cache;)/,'$1if ( cache.length === 0 ) cache.push( NaN );'],
 [/function setValueV3f\( gl, v \) \{[\s\S]*?\n\}\n/,`const vec3array = new Float32Array( 3 );
function setValueV3f( gl, v ) {

	const cache = this.cache;
	if ( cache.length === 0 ) cache.push( NaN, NaN, NaN );

	if ( v.isVector3 || v.isColor ) v.toArray( vec3array );
	else if ( v.x !== undefined ) vec3array.set( [ v.x, v.y, v.z ] );
	else if ( v.r !== undefined ) vec3array.set( [ v.r, v.g, v.b ] );
	else vec3array.set( v );

	if ( cache[ 0 ] === vec3array[ 0 ] && cache[ 1 ] === vec3array[ 1 ] && cache[ 2 ] === vec3array[ 2 ] ) return;

	gl.uniform3fv( this.addr, vec3array );
	cache[ 0 ] = vec3array[ 0 ];
	cache[ 1 ] = vec3array[ 1 ];
	cache[ 2 ] = vec3array[ 2 ];

}
`],
 // It remembers a list of numbers no better than nothing: the lamps of the night, the colours of the sky and the lights in the puddles went
 // to the card again with every material, unchanged. The numbers are kept as the card keeps them, so a longer one is not new every time.
 ...[['V1f','uniform1fv( this.addr, v )'],['V3f','uniform3fv( this.addr, data )'],['V4f','uniform4fv( this.addr, data )'],['M4','uniformMatrix4fv( this.addr, false, data )']].map(([kind,send])=>
  [new RegExp('(function setValue'+kind+'Array\\( gl, v \\) \\{[^}]*?)gl\\.'+send.replace(/[(){}.]/g,'\\$&')),`$1if ( sameNumbers( this, ${kind==='V1f'?'v':'data'} ) ) return;\n\n\tgl.${send}`]),
 [/(function setValueV1fArray\( gl, v \))/,`function sameNumbers( uniform, data ) {

	const n = data.length;
	let kept = uniform.kept, same = true;
	if ( kept === undefined || kept.length !== n ) { kept = uniform.kept = new Float32Array( n ); same = false; }
	for ( let i = 0; i < n; i ++ ) {

		const v = Math.fround( data[ i ] );
		if ( kept[ i ] !== v ) { kept[ i ] = v; same = false; }

	}
	return same;

}

$1`],
 // A town block often repeats one material hundreds of times. In a single compile()
 // the lights, fog and camera are fixed. Remember only consecutive uses of the same
 // plain variant per material. A different shape may change its current program.
 [/(\/\/ Only initialize materials in the new scene, not the targetScene\.\s*const materials = new Set\(\);)/,`$1
   const plain = new Set();
   function prepareOnce( material, object ) {
    const { attributes, morphAttributes } = object.geometry;
    if ( object.isMesh && ! object.isInstancedMesh && ! object.isBatchedMesh && ! object.isSkinnedMesh &&
         ! attributes.tangent && attributes.color?.itemSize !== 4 &&
         ! morphAttributes.position && ! morphAttributes.normal && ! morphAttributes.color &&
         ! ( material.transparent && material.side === DoubleSide && ! material.forceSinglePass ) ) {
     if ( plain.has( material ) ) return;
     plain.add( material );
    } else {
     plain.delete( material );
    }
    prepareMaterial( material, targetScene, object );
   }`],
 [/prepareMaterial\( material2, targetScene, object \);/,'prepareOnce( material2, object );'],
 [/prepareMaterial\( material, targetScene, object \);\s*materials.add\( material \);/,'prepareOnce( material, object );\n\t\t\t\t\t\tmaterials.add( material );'],
 // Built-in materials keep their uniform wrappers until the program changes. Pair them once
 // with the setters, still reading needsUpdate and value on every draw. ShaderMaterial can
 // replace a wrapper at any time and keeps the original lookup by name.
 [/(materialProperties\.uniforms = parameters\.uniforms;)/,'$1\n\t\t\t\tmaterialProperties.lookupUniforms = material.isShaderMaterial || material.isRawShaderMaterial;'],
 [/WebGLUniforms\.seqWithValue\( progUniforms\.seq, materialProperties\.uniforms \)/,'WebGLUniforms.seqWithValue( progUniforms.seq, materialProperties.uniforms, materialProperties.lookupUniforms )'],
 [/static seqWithValue\( seq, values \)/,'static seqWithValue( seq, values, lookup )'],
 [/if \( u\.id in values \) r\.push\( u \);/,'if ( u.id in values ) r.push( u, lookup ? null : values[ u.id ] );'],
 [/(static upload\( gl, seq, values, textures \) \{\s*for \( let i = 0, n = seq.length; i !== n; )\+\+ i( \) \{\s*const u = seq\[ i \],\s*v = )values\[ u\.id \];/,'$1i += 2$2seq[ i + 1 ] ?? values[ u.id ];'],
 // Whether a list of points has changed since it was sent was looked up in a WeakMap, for every list of every shape in every picture and again
 // for its shadow. Now the list itself knows its last version, and which card has it: after a lost context there is another one.
 [/(function update\( attribute, bufferType \) \{\s*if \( attribute\.isInterleavedBufferAttribute \) attribute = attribute\.data;)/,'$1\n\n\t\tif ( attribute.sentTo === buffers && attribute.sent === attribute.version ) return;'],
 [/(buffers\.set\( attribute, createBuffer\( attribute, bufferType \) \);)/,'$1\n\t\t\tattribute.sentTo = buffers;\n\t\t\tattribute.sent = attribute.version;'],
 [/(updateBuffer\( data\.buffer, attribute, bufferType \);\s*data\.version = attribute\.version;)/,'$1\n\t\t\tattribute.sentTo = buffers;\n\t\t\tattribute.sent = attribute.version;'],
 [/(gl\.deleteBuffer\( data\.buffer \);\s*buffers\.delete\( attribute \);)/,'$1\n\t\t\tattribute.sentTo = null;'],
 [/if \( updateMap\.get\( buffergeometry \) !== frame \) \{\s*geometries\.update\( buffergeometry \);\s*updateMap\.set\( buffergeometry, frame \);/,'if ( buffergeometry.seenBy !== updateMap || buffergeometry.seenAt !== frame ) {\n\n\t\t\tgeometries.update( buffergeometry );\n\t\t\tbuffergeometry.seenBy = updateMap;\n\t\t\tbuffergeometry.seenAt = frame;'],
 // Every kind of tree or thing on a shelf of its own is an InstancedMesh, and several share one shape. The arrangement of the buffers was kept
 // for the shape alone, so each of them set all of it anew, in every picture. Now each has its own, as in later versions of three.js.
 [/getBindingState\( geometry, program, material \);/,'getBindingState( geometry, program, material, object );'],
 [/function getBindingState\( geometry, program, material \) \{\s*const wireframe = \( material\.wireframe === true \);/,'function getBindingState( geometry, program, material, object ) {\n\n\t\tconst wireframe = object.isInstancedMesh === true ? object.id : ( material.wireframe === true );'],
 // A binding state belongs to one linked program, whose active attribute names never change.
 // Walk those names directly, keeping the previous attribute and interleaved buffer beside each.
 // Check every binding even after the first change. Replacing a geometry, program or context
 // discards this list along with the vertex array, as before.
 [/(object: vao,\s*attributes: )\{\}/,'$1null'],
 [/updateBuffers = needsUpdate\( object, geometry, program, index \);\s*if \( updateBuffers \) saveCache\( object, geometry, program, index \);/,'updateBuffers = needsUpdate( object, geometry, program, index );'],
 [/function needsUpdate\( object, geometry, program, index \) \{[\s\S]*?currentState\.index = index;\s*\}/,`function needsUpdate( object, geometry, program, index ) {

  let list = currentState.attributes;
  let changed = currentState.index !== index;
  if ( list === null ) {
   list = currentState.attributes = [];
   const active = program.getAttributes();
   for ( const name in active ) if ( active[ name ].location >= 0 ) list.push( name, undefined, undefined );
   changed = true;
  }

  const attributes = geometry.attributes;
  for ( let i = 0; i < list.length; i += 3 ) {
   const name = list[ i ];
   let attribute = attributes[ name ];
   if ( attribute === undefined ) {
    if ( name === 'instanceMatrix' && object.instanceMatrix ) attribute = object.instanceMatrix;
    if ( name === 'instanceColor' && object.instanceColor ) attribute = object.instanceColor;
   }
   const data = attribute?.data;
   if ( list[ i + 1 ] !== attribute || list[ i + 2 ] !== data ) {
    list[ i + 1 ] = attribute;
    list[ i + 2 ] = data;
    changed = true;
   }
  }
  currentState.index = index;
  return changed;

 }`],
 // The part of the town that is away or hidden, see `awake` in src/world.js.
 [/(function projectObject\([\s\S]*?)const children = object\.children;/,'$1const children = object.awake === undefined ? object.children : object.awake();'],
 [/(function renderObject\( object, camera, shadowCamera, light, type \)[\s\S]*?)const children = object\.children;/,'$1const children = object.awake === undefined ? object.children : object.awake();']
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

// three.js builds a shader again for every new name in customProgramCacheKey, also when the text is the same. Then the one that is there will do:
// each costs a graphics card on Windows a third of a second.
export function gameThree(source){
  const miss='if ( program === undefined ) {\n\n\t\t\tprogram = new WebGLProgram( renderer, cacheKey, parameters, bindingStates );',text=plainCaches(source);
  if(text.split(miss).length!==2)throw Error('three.js has changed: update acquireProgram in tools/three-caches.mjs');
  return text.replace(miss,()=>`const named=parameters.customProgramCacheKey;parameters.customProgramCacheKey='';
   const text=program?'':[getProgramCacheKey(parameters),parameters.index0AttributeName,parameters.glslVersion,parameters.vertexShader,parameters.fragmentShader].join('\\n');
   parameters.customProgramCacheKey=named;
   if(program===undefined){program=programs.find(p=>p.text===text);if(program)++program.usedTimes}
   ${miss}program.text=text;`);
}

import * as T from 'three';
import catalogue from '../data/stars.bin';
import {rich,heaven} from './heaven.js';

// XHIP, one record per star that can rise in Priekule. The pole is +Y, RA 0 is +Z.
export function makeStars(scene,sky,sunlight){
 const count=catalogue.length/6,data=new DataView(catalogue.buffer,catalogue.byteOffset,catalogue.byteLength);
 const position=new T.BufferAttribute(new Float32Array(count*3),3),light=new T.BufferAttribute(new Float32Array(count*2),2);
 const rad=Math.PI*2/65536;
 for(let i=0;i<count;i++){
  const k=i*6,ra=data.getUint16(k,true)*rad,dec=data.getInt16(k+2,true)*rad;
  position.setXYZ(i,Math.sin(ra)*Math.cos(dec),Math.sin(dec),Math.cos(ra)*Math.cos(dec));
  light.setXY(i,catalogue[k+4]/30-2,catalogue[k+5]/70-.5);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',position);
 geometry.setAttribute('starlight',light);
 const strength={value:0};
 const stars=new T.Points(geometry,new T.ShaderMaterial({
  uniforms:{...sky.material.uniforms,strength},depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec2 starlight;
   varying vec3 ray,colour;
   varying float power;
   void main(){
    ray=mat3(modelMatrix)*position;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
    gl_Position.z=gl_Position.w; // behind every solid object
    float mag=starlight.x,bv=starlight.y;
    power=exp2(-.59*(mag-2.35));
    colour=mix(vec3(.64,.79,1.),vec3(1.,.96,.89),smoothstep(-.25,.65,bv));
    colour=mix(colour,vec3(1.,.62,.36),smoothstep(.65,1.8,bv));
    gl_PointSize=5.+6.*smoothstep(.24,1.7,power);
   }`,
  fragmentShader:(rich?heaven(sunlight):'')+`
   uniform float strength;
   varying vec3 ray,colour;
   varying float power;
   void main(){
    float clear=${rich?'1.-heaven(ray).a':'1.'};
    float moon=distance(ray,normalize(vec3(-.62,.36,-.70)));
    float light=strength*clear*clear*smoothstep(.03,.27,ray.y)*smoothstep(.025,.20,moon);
    vec2 p=gl_PointCoord-.5;
    float r=dot(p,p);
    float profile=exp(-r*34.)+.10*smoothstep(.3,1.,power)*exp(-r*12.);
    gl_FragColor=vec4(colour*profile*min(1.35,power)*light,1.);
   }`
 }));
 stars.frustumCulled=false;stars.renderOrder=1.1;stars.visible=false;stars.userData.later=true;
 scene.add(stars);
 // A late summer sky, sidereal time 20 h at midnight. Grid north points 2° west of true north.
 return (hour,visibility)=>{
  stars.visible=visibility>0;
  if(!stars.visible)return;
  strength.value=visibility;
  stars.rotation.set((56.44-90)*Math.PI/180,-2*Math.PI/180,0,'YXZ');
  stars.rotateY(-(hour+20)*Math.PI/12);
 };
}

/*! Star catalogue from d3-celestial, data/stars.bin
Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
*/

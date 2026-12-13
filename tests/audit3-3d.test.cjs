'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {registerHooks} = require('node:module');
const base = pathToFileURL(path.resolve(__dirname,'../assets/vendor/three')+'/');
if(typeof registerHooks==='function')registerHooks({resolve(s,c,next){if(s==='three')return next(new URL('three.module.min.js',base).href,c);if(s.startsWith('three/addons/'))return next(new URL(s.slice(6),base).href,c);return next(s,c);}});
const models = path.resolve(__dirname,'../assets/baseball/models');
const glb = name => fs.readFileSync(path.join(models,name+'.glb'));
const glbJSON = name => {const b=glb(name);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString('utf8'));};
const asArrayBuffer = b => b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
async function setup(){
 const THREE=await import('three'); const IK=await import('../assets/baseball/bb3d-ik.js');
 return {THREE,IK};
}
test('Actual bundled director module graph resolves all imports (no WebGL required)',async()=>{
 const d=await import('../assets/baseball/bb3d-director.js'); assert.equal(typeof d.createBB3DDirector,'function');
});
test('CCDIK angular limit clamps at the boundary rather than resetting to bind',async()=>{
 const {THREE:T,IK}=await setup(); const root=new T.Group(), joint=new T.Bone(), hand=new T.Bone();root.add(joint);joint.add(hand);hand.position.y=1;root.updateMatrixWorld(true);
 const rig={root,bones:{joint,hand},bindQuats:{joint:joint.quaternion.clone()}};
 IK.solveCCDIK(rig,'hand',[{name:'joint',maxStep:Math.PI,maxFromBind:.3}],new T.Vector3(1,0,0),{iterations:1});
 const angle=joint.quaternion.angleTo(rig.bindQuats.joint);assert.ok(Math.abs(angle-.3)<1e-6,`angle=${angle}`);
 assert.ok(hand.getWorldPosition(new T.Vector3()).x>0.25);
});
test('CCDIK can turn toward an antiparallel target',async()=>{
 const {THREE:T,IK}=await setup(); const root=new T.Group(), joint=new T.Bone(), hand=new T.Bone();root.add(joint);joint.add(hand);hand.position.y=1;root.updateMatrixWorld(true);
 const rig={root,bones:{joint,hand}};
 IK.solveCCDIK(rig,'hand',[{name:'joint',maxStep:.5}],new T.Vector3(0,-1,0),{iterations:10});
 assert.ok(hand.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(0,-1,0))<.005);
});
// Load original GLB joint transforms and original animation tracks; skip meshes/textures only.
async function realRig(T,throwsLeft){
 const j=glbJSON('player'), jointIndices=new Set(j.skins.flatMap(s=>s.joints));
 const nodes=j.nodes.map((n,i)=>{const o=jointIndices.has(i)?new T.Bone():new T.Group();o.name=n.name||'';if(n.matrix)o.matrix.fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}return o;});
 j.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>nodes[i].add(nodes[c])));
 const root=new T.Group(), model=new T.Group();root.add(model);j.scenes[j.scene||0].nodes.forEach(i=>model.add(nodes[i]));root.userData.throwsLeft=throwsLeft;root.userData.batsLeft=throwsLeft;root.updateMatrixWorld(true);
 const bones=Object.fromEntries([...jointIndices].map(i=>[nodes[i].name,nodes[i]]));
 const bindQuats={},bindWorldQuats={},bindWorldQuatInvs={};for(const [n,b] of Object.entries(bones)){bindQuats[n]=b.quaternion.clone();bindWorldQuats[n]=b.getWorldQuaternion(new T.Quaternion());bindWorldQuatInvs[n]=bindWorldQuats[n].clone().invert();}
 bones.hand_l.scale.setScalar(.86);bones.hand_r.scale.setScalar(.86);
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const a=await new Promise((resolve,reject)=>new GLTFLoader().parse(asArrayBuffer(glb('anims')),'',resolve,reject));
 return {root,model,bones,bindQuats,bindWorldQuats,bindWorldQuatInvs,bindPelvisPos:bones.pelvis.position.clone(),clips:Object.fromEntries(a.animations.map(c=>[c.name,c])),mixer:new T.AnimationMixer(model),isCC0:true};
}
function finiteRig(rig){rig.root.updateMatrixWorld(true);for(const [n,b] of Object.entries(rig.bones)){assert.ok(b.matrixWorld.elements.every(Number.isFinite),`${n}: nonfinite matrix`);assert.ok(Math.abs(b.quaternion.length()-1)<1e-4,`${n}: quaternion not normalized`);}}
test('Bundled player GLB skeleton: left/right grounder and first-base stretch across 21 frames',async()=>{
 const {THREE:T}=await setup();const anim=await import('../assets/baseball/bb3d-model-anim.js');
 for(const left of [false,true]){const rig=await realRig(T,left);for(let i=0;i<=20;i++){anim.poseCC0Grounder(rig,i/20,null,{isPivot:true});finiteRig(rig);}for(let i=0;i<=20;i++){anim.poseCC0FirstBaseStretch(rig,i/20,new T.Vector3(.1,1.2,.6));finiteRig(rig);}}
});
test('Telemetry preserves missing metrics, valid zero, and rejects nonfinite values',()=>{
 const V=require('../assets/baseball/bb-v9-modes.js');const l=V.createEventLedger();const id=l.nextPlayId(1,'top');const row=l.recordEvent({playId:id,releaseKmh:145,plateKmh:'',exitKmh:'',launchDeg:0,distanceM:NaN,framingScore:''});assert.equal(row.releaseKmh,145);assert.equal(row.plateKmh,'');assert.equal(row.exitKmh,'');assert.equal(row.launchDeg,0);assert.equal(row.distanceM,'');assert.equal(row.framingScore,'');l.updateEvent(id,{framingScore:Infinity});assert.equal(row.framingScore,'');l.updateEvent(id,{framingScore:0});assert.equal(row.framingScore,0);
});
test('Bundled skeleton: procedural left/right swing and bunt remain finite across 84 poses',async()=>{
 const {THREE:T}=await setup(); const {poseSwingIK}=await import('../assets/baseball/bb3d-pose.js');
 const report=[];
 for(const left of [false,true])for(const bunt of [false,true]){const rig=await realRig(T,left);rig.batMesh=new T.Group();rig.bones[left?'hand_r':'hand_l'].add(rig.batMesh);let maxPalm=0,maxWrist=0;for(let i=0;i<=20;i++){poseSwingIK(rig,i/20,left,bunt);finiteRig(rig);const dir=new T.Vector3(0,1,0).applyQuaternion(rig.batMesh.getWorldQuaternion(new T.Quaternion()));const knob=rig.batMesh.getWorldPosition(new T.Vector3());for(const side of ['l','r']){const hand=rig.bones['hand_'+side],fore=rig.bones['lowerarm_'+side];const palm=rig._palmLocal[side].clone().applyMatrix4(hand.matrixWorld);const offset=side===(left?'r':'l')?.058:(bunt?.34:.128);maxPalm=Math.max(maxPalm,palm.distanceTo(knob.clone().addScaledVector(dir,offset))*1000);const fa=hand.getWorldPosition(new T.Vector3()).sub(fore.getWorldPosition(new T.Vector3())).normalize();const mid=new T.Vector3();for(const f of ['index','middle','ring','pinky'])mid.add(rig.bones[`${f}_01_${side}`].getWorldPosition(new T.Vector3()));mid.multiplyScalar(.25).sub(hand.getWorldPosition(new T.Vector3())).normalize();maxWrist=Math.max(maxWrist,fa.angleTo(mid)*180/Math.PI);}}report.push({left,bunt,maxPalmMm:+maxPalm.toFixed(2),maxWristDeg:+maxWrist.toFixed(2)});}
 console.log('Procedural skeleton only, not full rendered avatar:',JSON.stringify(report));
 assert.ok(report.every(r=>Number.isFinite(r.maxPalmMm)&&Number.isFinite(r.maxWristDeg)));
});

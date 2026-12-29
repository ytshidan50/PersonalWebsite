import {renderSize} from './resolution.js';
import * as THREE from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';

// Use the same hand surface for the visitor. A separate material keeps both skin tones independent.
function visitorHand(model,hand){
  const surfaces=[];
  model.traverse(m=>{if(m.isSkinnedMesh && m.material.name==='Hands')surfaces.push(m)});
  const src=surfaces.find(o=>o.geometry.getAttribute('position').getX(0)<0);
  const wrist=src.skeleton.boneInverses[src.skeleton.bones.indexOf(hand)];
  const geom=src.geometry.clone().applyMatrix4(wrist);
  geom.deleteAttribute('skinIndex');geom.deleteAttribute('skinWeight');
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78});
  const mesh=new THREE.Mesh(geom,material);
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.033,.052,.27,24),new THREE.MeshStandardMaterial({color:0x333a37,roughness:1}));
  cuff.position.y=-.127;mesh.add(cuff);
  mesh.visible=false;
  return mesh;
}
export async function init(canvas,gl,rig){
  const renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  const scene=new THREE.Scene(), camera=new THREE.OrthographicCamera(-1,1,1,-1,.02,10);
  camera.position.z=4;
  const loader=new GLTFLoader();
  const data=rig?await loader.parseAsync(rig,'./assets/'):await loader.loadAsync('./assets/Shidan-Portfolio.glb');
  const model=data.scene;scene.add(model);
  const mixer=new THREE.AnimationMixer(model);
  const actions=Object.fromEntries(data.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
  const head=[],hand=model.getObjectByName('HandR')||model.getObjectByName('Hand.R');
  model.traverse(m=>{
    if(m.isMesh)m.frustumCulled=false;
    if(m.morphTargetDictionary?.Blink!==undefined)head.push(m);
  });
  scene.add(new THREE.HemisphereLight(0xfffdf9,0xa8b2ae,1.75));
  function light(color,intensity,x,y,z){
    const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);return l;
  }
  light(0xfff4eb,2.04,-2,3,4);light(0xf1f4ff,.66,3,.5,3);
  const lime=light(0xc5e478,1.5,2,1,-2),red=light(0xff4444,.54,-2,.5,-2);
  const visitor=visitorHand(model,hand);scene.add(visitor);
  const palm=new THREE.Vector3();
  const neck=model.getObjectByName('Neck'),baseline=new THREE.Quaternion();
  let looking=false,attention=0;
  let action=null,old=null,fade=0,blinkAt=performance.now()+3400;
  function resize(w,h,small){
    const [width,height]=renderSize(w,h,devicePixelRatio);
    if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
    const zoom=small?2.085:Math.max(1.343,1.16*h/w);
    camera.position.y=small?.989:2.0-zoom/2;
    camera.top=zoom*.5;camera.bottom=-zoom*.5;camera.right=zoom*.5*w/h;camera.left=-camera.right;
    camera.updateProjectionMatrix();
  }
  function draw(state){
    const {clip,phase,fear,small,yaw,grip,time,dt,dark}=state;
    const next=actions[clip];
    if(next!==action){
      if(old)old.stop();
      old=action;action=next;fade=old?0:1;
      action.reset().setLoop(THREE.LoopOnce,1).play();action.clampWhenFinished=true;action.paused=true;
    }
    fade=Math.min(1,fade+dt*6.8);
    if(old){old.setEffectiveWeight(1-fade);if(fade>=1){old.stop();old=null}}
    action.setEffectiveWeight(fade);
    action.time=phase*action.getClip().duration;
    if(looking)neck.quaternion.copy(baseline);
    mixer.update(0);
    attention+=((state.resting?1:0)-attention)*Math.min(1,dt*6);
    looking=!!neck&&attention>.01;
    if(looking){
      baseline.copy(neck.quaternion);
      // A gentle, independent glance and head tilt between full-body clips.
      neck.rotateY(attention*(.135*Math.sin(time*.00102)+.052*Math.sin(time*.0028)));
      neck.rotateZ(attention*.065*Math.sin(time*.00154));
      neck.rotateX(attention*.052*Math.sin(time*.00195));
    }
    model.rotation.y=yaw;
    if(time>blinkAt+190)blinkAt=time+3000+Math.random()*2600;
    const blink=Math.max(0,Math.sin(Math.max(0,(time-blinkAt)/190)*Math.PI));
    for(const mesh of head){
      const map=mesh.morphTargetDictionary,weights=mesh.morphTargetInfluences;
      weights[map.Blink]=blink*(1-fear);
      weights[map.Fear]=fear;
      weights[map.Smile]=((clip.includes("Wave")||grip) ? .65 : .15)*(1-fear);
    }
    lime.intensity=(dark?2.2:1.05)+.16*Math.sin(time*.001);
    red.intensity=(dark?.89:.4)+.13*Math.sin(time*.0015);
    if(grip||clip==='OfferHandshake'){
      hand.updateWorldMatrix(true,false);palm.set(0,.074,.008).applyMatrix4(hand.matrixWorld);
      if(grip){
        visitor.material.color.set(grip.tint);visitor.scale.setScalar(grip.size);
        visitor.position.copy(palm).add(new THREE.Vector3(.035,-.072,.094));
        visitor.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-.33,.58,-.81).normalize());
        visitor.rotateY(-1.35);
      }
      palm.project(camera);
    }
    visitor.visible=!!grip;
    renderer.render(scene,camera);
    return [.5+palm.x*.5,.5-palm.y*.5];
  }
  return {draw,resize,kind:'3D',redraw:()=>renderer.render(scene,camera)};
}

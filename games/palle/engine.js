/* Shared shell: menu, HUD, input, sound and 3D building blocks. Each game file calls Mela.add(). */
window.Mela=(function(){
'use strict';
const $=id=>document.getElementById(id);
const games=[];
let choice=null,renderer=null,game=null,def=null,state='menu',toastT=0,ac=null,drag=null;
const held=new Set(),ray=new THREE.Raycaster();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const lam=c=>new THREE.MeshLambertMaterial({color:c});

/* building blocks */
function mesh(parent,geo,color,x,y,z){const m=new THREE.Mesh(geo,lam(color));m.position.set(x||0,y||0,z||0);parent.add(m);return m;}
const box=(p,w,h,d,c,x,y,z)=>mesh(p,new THREE.BoxGeometry(w,h,d),c,x,y,z);
const ball=(p,r,c,x,y,z)=>mesh(p,new THREE.SphereGeometry(r,18,14),c,x,y,z);
const cyl=(p,rt,rb,h,c,x,y,z,seg)=>mesh(p,new THREE.CylinderGeometry(rt,rb,h,seg||14),c,x,y,z);
function person(p,shirt,pant){const g=new THREE.Group();p.add(g);
 box(g,.3,1.1,.3,pant||0x2b2b59,-.22,.55,0);box(g,.3,1.1,.3,pant||0x2b2b59,.22,.55,0);box(g,.9,1.2,.5,shirt,0,1.7,0);
 ball(g,.36,0xb97a56,0,2.65,0);const hair=mesh(g,new THREE.SphereGeometry(.39,14,12,0,Math.PI*2,0,1.6),0x1d1310,0,2.7,.04);hair.rotation.x=.3;
 g.userData.arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.56,2.2,0);box(a,.22,1,.22,shirt,0,-.45,0);g.add(a);return a;});return g;}
function stage(sky,horizon,ground){const scene=new THREE.Scene();scene.fog=new THREE.Fog(horizon,60,170);
 scene.add(new THREE.Mesh(new THREE.SphereGeometry(300,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,fog:false,depthWrite:false,
  uniforms:{a:{value:new THREE.Color(horizon)},b:{value:new THREE.Color(sky)}},
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 a;uniform vec3 b;varying vec3 p;void main(){gl_FragColor=vec4(mix(a,b,smoothstep(0.,.45,normalize(p).y)),1.);}'})));
 scene.add(new THREE.HemisphereLight(0xe8eeff,0x7a5a40,.85));const s=new THREE.DirectionalLight(0xffdca8,.65);s.position.set(-8,16,9);scene.add(s);
 if(ground!==undefined){const g=mesh(scene,new THREE.PlaneGeometry(600,600),ground,0,0,0);g.rotation.x=-Math.PI/2;}
 return scene;}
const WALLS=[0xf2c14e,0xe06c75,0x5fb3b3,0xf4e9d8,0x8e7cc3,0xf08a4b,0x7fb069];
function house(p,x,z,i){const g=new THREE.Group();g.position.set(x,0,z);p.add(g);const w=3.4+(i%3),h=2.4+(i*7%4)*.6;
 box(g,w,h,3.2,WALLS[i%WALLS.length],0,h/2,0);box(g,w+.4,.35,3.6,0xb5553c,0,h+.17,0);box(g,.8,1.3,.1,0x3b2540,-w*.2,.65,1.62);box(g,.7,.7,.1,0xffd98a,w*.22,h*.6,1.62);return g;}
function palm(p,x,z,h){const g=new THREE.Group();g.position.set(x,0,z);p.add(g);cyl(g,.18,.3,h,0x6e4a32,0,h/2,0,7);
 for(let k=0;k<6;k++){const a=new THREE.Group(),l=mesh(a,new THREE.ConeGeometry(.45,2.8,4),0x2f7d55,1.3,0,0);l.scale.z=.2;l.rotation.z=-Math.PI/2;a.position.y=h;a.rotation.y=k*1.05;a.rotation.z=-.3;g.add(a);}return g;}
function label(text,color){const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');
 g.font="800 58px 'Baloo Tammudu 2',sans-serif";g.textAlign='center';g.textBaseline='middle';g.lineWidth=9;g.strokeStyle='#1c1446';g.strokeText(text,128,50);g.fillStyle=color||'#fff7e6';g.fillText(text,128,50);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),fog:false,transparent:true}));s.scale.set(3.2,1.2,1);return s;}
/* keep at least `wide` degrees visible side to side, so tall phones see the whole field */
function fit(cam,fov,wide){const a=innerWidth/innerHeight;cam.aspect=a;cam.fov=Math.max(fov,2*Math.atan(Math.tan(wide*Math.PI/360)/a)*180/Math.PI);cam.updateProjectionMatrix();}
/* where a screen point meets the plane axis=value */
function onPlane(cam,pt,axis,value){cam.updateMatrixWorld();ray.setFromCamera({x:pt.x/innerWidth*2-1,y:1-pt.y/innerHeight*2},cam);
 const n=new THREE.Vector3(axis==='x'?1:0,axis==='y'?1:0,axis==='z'?1:0),out=new THREE.Vector3();return ray.ray.intersectPlane(new THREE.Plane(n,-value),out);}

/* sound */
function tone(f,f2,dur,type,vol){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type||'triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2||f,t+dur);g.gain.setValueAtTime(vol||.15,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dur);}
function audioOn(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();}catch(e){ac=null;}}

/* HUD */
const set=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t;};
const getBest=id=>{try{return+localStorage.getItem('mela-best-'+id)||0;}catch(e){return 0;}};
function buttons(list){$('dockL').innerHTML='';$('dockR').innerHTML='';held.clear();
 (list||[]).forEach(b=>{const e=document.createElement('button');e.type='button';e.className='act';e.id='act-'+b.id;e.textContent=b.label;e.style.background=b.color;
  const off=()=>{held.delete(b.id);e.classList.remove('on');};
  e.addEventListener('pointerdown',ev=>{ev.preventDefault();held.add(b.id);e.classList.add('on');if(state==='play'&&game.press)game.press(b.id);});
  ['pointerup','pointercancel','pointerleave'].forEach(n=>e.addEventListener(n,off));e.addEventListener('contextmenu',ev=>ev.preventDefault());
  e.addEventListener('contextmenu',ev=>ev.preventDefault());
  e.addEventListener('click',ev=>{if(ev.detail===0&&state==='play'&&game.press)game.press(b.id);});
  $(b.side==='l'?'dockL':'dockR').appendChild(e);});}

const api={$,clamp,rand,mesh,box,ball,cyl,person,stage,house,palm,label,fit,onPlane,tone,held,
 score:v=>set('score',String(v)),info:t=>set('info',t),hint:t=>set('hint',t),
 toast:(t,s)=>{set('toast',t);toastT=s||1.2;},
 cheer:()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,f,.16),i*80)),
 end:(title,text,score,next)=>{if(state!=='play')return;state='over';set('again',next||'Malli aadu');const best=Math.max(score,getBest(def.id));try{localStorage.setItem('mela-best-'+def.id,best);}catch(e){}
  set('oTitle',title);set('oText',text+'\nScore: '+score+' · Nee best: '+best);$('over').hidden=false;set('hint','');held.clear();drag=null;}};

/* screens */
function dispose(){if(!game)return;game.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});game=null;}
function clearHud(){document.querySelectorAll('.gameui').forEach(e=>e.remove());set('hint','');set('toast','');toastT=0;buttons([]);drag=null;$('intro').hidden=true;$('over').hidden=true;}
function menu(){dispose();clearHud();state='menu';def=null;$('hud').hidden=true;$('menu').hidden=false;renderMenu();}
function load(d){dispose();clearHud();def=d;$('menu').hidden=true;$('hud').hidden=false;$('score').style.color='';api.score(0);api.info('');game=d.create(api);buttons(game.buttons);resize();}
function open(id){const d=games.find(g=>g.id===id);if(!d)return;load(d);state='intro';set('iName',d.name);set('iHow',d.how);choice=null;$('choices').innerHTML='';$('go').hidden=!!d.choices;
 (d.choices||[]).forEach(c=>{const b=document.createElement('button');b.type='button';b.className='big';b.id='c-'+c.id;b.textContent=c.label;b.onclick=()=>{choice=c.id;game.choose(c.id);play();};$('choices').appendChild(b);});$('intro').hidden=false;}
function play(){audioOn();$('intro').hidden=true;$('over').hidden=true;state='play';if(game.start)game.start();}
function renderMenu(){$('list').innerHTML='';games.forEach(d=>{const b=document.createElement('button');b.type='button';b.className='pick';b.id='pick-'+d.id;b.style.setProperty('--c',d.color);
 const best=getBest(d.id);b.innerHTML='<b></b><span></span><small></small>';b.children[0].textContent=d.name;b.children[1].textContent=d.line;b.children[2].textContent=best?'Best: '+best:'Kotta game';b.onclick=()=>open(d.id);$('list').appendChild(b);});}
function resize(){if(!renderer)return;renderer.setSize(innerWidth,innerHeight,false);if(game)game.resize();}
function step(dt){if(toastT>0&&(toastT-=dt)<=0)set('toast','');if(state==='play'&&game)game.update(dt);}

function boot(){
 try{renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});}
 catch(e){$('list').textContent='3D open avvaledu. Chrome leda Safari lo try chey.';return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderMenu();
 const c=$('gl'),pt=e=>({x:e.clientX,y:e.clientY});
 c.addEventListener('pointerdown',e=>{if(state!=='play'||drag)return;const p=pt(e);drag={id:e.pointerId,sx:p.x,sy:p.y,x:p.x,y:p.y,t:performance.now(),moved:0};try{c.setPointerCapture(e.pointerId);}catch(_){}if(game.down)game.down(p,drag);});
 c.addEventListener('pointermove',e=>{if(state!=='play'||!drag||drag.id!==e.pointerId)return;const p=pt(e),dx=p.x-drag.x,dy=p.y-drag.y;drag.x=p.x;drag.y=p.y;drag.moved+=Math.abs(dx)+Math.abs(dy);if(game.move)game.move(p,drag,dx,dy);});
 const up=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(state==='play'&&game.up)game.up(pt(e),d,performance.now()-d.t);};
 c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 addEventListener('keydown',e=>{if(state!=='play')return;if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();held.add(e.code);if(!e.repeat&&game.key)game.key(e.code);});
 addEventListener('keyup',e=>held.delete(e.code));addEventListener('blur',()=>{held.clear();drag=null;});addEventListener('resize',resize);
 $('back').onclick=menu;$('toMenu').onclick=menu;$('go').onclick=play;$('again').onclick=()=>{load(def);if(choice)game.choose(choice);play();};
 let last=performance.now();
 (function frame(now){const dt=Math.min(.05,Math.max(0,((now||last)-last)/1000));last=now||last;step(dt);if(game)renderer.render(game.scene,game.camera);requestAnimationFrame(frame);})();
 /* stay on the same game if the page is updated while open */
 const hot=window.claude&&window.claude.hot;
 if(hot){hot.snapshot&&hot.snapshot(()=>({game:def&&def.id}));const back=d=>{if(d&&d.game)open(d.game);};hot.ready?hot.ready(back):back(hot.data);}
}
return{add:d=>games.push(d),boot,open,step,get state(){return state;},get game(){return game;}};
})();

Mela.add({id:'bongaram',name:'Bongaralu Battle',color:'#b06bff',line:'Ring lo vere bongaranni bayataki thosey',
how:'Screen meeda finger petti pattuko: nee erra bongaram aa vaipu veltundi.\nDEBBA button tho okkasariga dhee kottu.\nRing bayataki vellina, tiruguḍu aagina bongaram odipothundi.',
create(api){
 const {mesh,cyl,ball,clamp,rand}=api;
 const scene=api.stage(0x2b2466,0xd98a7a,0x7a5136),camera=new THREE.PerspectiveCamera(45,1,.1,500);
 camera.position.set(0,16,12);camera.lookAt(0,0,.6);
 const R=7;
 cyl(scene,R,R+.6,.6,0xd9a86c,0,.3,0,64);
 [R,4.6,2.2].forEach((q,i)=>{const t=mesh(scene,new THREE.TorusGeometry(q,i?.05:.14,8,90),i?0xfff1c9:0xe8245f,0,.62,0);t.rotation.x=-Math.PI/2;});
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const p=api.person(scene,[0xf2c14e,0x5fb3b3,0xe06c75,0x7fb069][i%4]);p.position.set(Math.cos(a)*11.5,0,Math.sin(a)*11.5);p.rotation.y=-a-Math.PI/2;}
 function top(color,band){const g=new THREE.Group(),spin=new THREE.Group();scene.add(g);g.add(spin);
  const body=mesh(spin,new THREE.ConeGeometry(.9,1.3,20),color,0,.85,0);body.rotation.x=Math.PI;cyl(spin,.9,.9,.25,band,0,1.6,0,20);cyl(spin,.5,.9,.3,color,0,1.87,0,20);cyl(spin,.08,.08,.5,0xdddddd,0,2.2,0);cyl(spin,.07,.02,.3,0xcccccc,0,.12,0);
  for(let k=0;k<3;k++){const a=k*2.094;ball(spin,.15,0xffffff,Math.cos(a)*.85,1.6,Math.sin(a)*.85);}
  return{g,spin,x:0,z:0,vx:0,vz:0,hp:100};}
 const me=top(0xe8245f,0xffd23f),foe=top(0x2b59c3,0x3ddc84);
 let round=1,lives=3,score=0,target=null,cool=0,hitCool=0,wait=0,clock=0;
 const hud=()=>{api.score(score);api.info('Round '+round+' · Bongaralu '+'◆'.repeat(lives)+'\nNeeku '+Math.ceil(Math.max(0,me.hp))+' · Vaadiki '+Math.ceil(Math.max(0,foe.hp)));};
 function place(){Object.assign(me,{x:0,z:3.6,vx:0,vz:0,hp:100});Object.assign(foe,{x:rand(-2,2),z:-3.6,vx:0,vz:0,hp:100});me.g.position.set(me.x,.6,me.z);foe.g.position.set(foe.x,.6,foe.z);me.g.rotation.set(0,0,0);foe.g.rotation.set(0,0,0);target=null;wait=0;}
 function debba(){if(cool>0||wait>0)return;const dx=foe.x-me.x,dz=foe.z-me.z,d=Math.hypot(dx,dz)||1;me.vx+=dx/d*9;me.vz+=dz/d*9;me.hp-=3;cool=1.8;api.tone(250,700,.15,'sawtooth');}
 function finish(won){wait=1.8;if(won){score+=100*round;api.toast('Gelichav!');api.cheer();round++;}else{lives--;api.toast('Nee bongaram padindi');api.tone(400,80,.5,'sawtooth');}}
 function aim(p){const g=api.onPlane(camera,p,'y',.6);if(g)target={x:g.x,z:g.z};}
 place();
 return{scene,camera,resize(){api.fit(camera,45,50);},
  start(){hud();api.hint('Finger pattuko, neeli bongaranni dhee kottu');},
  down(p){aim(p);api.hint('');},move:aim,up(){target=null;},
  press(){debba();},key(c){if(c==='Space')debba();},me,foe,
  update(dt){
   clock+=dt;if(cool>0)cool-=dt;if(hitCool>0)hitCool-=dt;
   [me,foe].forEach((t,i)=>{t.spin.rotation.y+=dt*(6+t.hp*.3);const tilt=Math.max(0,45-t.hp)/45*.45;t.g.rotation.x=Math.sin(clock*5+i*2)*tilt;t.g.rotation.z=Math.cos(clock*5+i*2)*tilt;});
   if(wait>0){wait-=dt;[me,foe].forEach(t=>{if(t.fallen){t.x+=t.vx*dt;t.z+=t.vz*dt;t.g.position.set(t.x,Math.max(-.2,t.g.position.y-dt*(Math.hypot(t.x,t.z)>R?3:0)),t.z);t.g.rotation.z=Math.min(1.5,t.g.rotation.z+dt*4);}});
     if(wait<=0){me.fallen=foe.fallen=false;if(lives<=0)api.end('Aata ayipoyindi',(round-1)+' rounds gelichav',score);else{place();hud();}}return;}
   const push=(t,tx,tz,a)=>{const dx=tx-t.x,dz=tz-t.z,d=Math.hypot(dx,dz);if(d>.2){t.vx+=dx/d*a*dt;t.vz+=dz/d*a*dt;}};
   if(target)push(me,target.x,target.z,15);
   let kx=0,kz=0;['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].forEach((k,i)=>{if(api.held.has(k)){kx+=[-1,1,0,0][i];kz+=[0,0,-1,1][i];}});me.vx+=kx*15*dt;me.vz+=kz*15*dt;
   if(Math.hypot(foe.x,foe.z)>4.8)push(foe,0,0,9+round);else push(foe,me.x,me.z,Math.min(15,5.5+round*1.3));
   [me,foe].forEach(t=>{t.vx-=(t.x*.45+t.vx*.9)*dt;t.vz-=(t.z*.45+t.vz*.9)*dt;t.x+=t.vx*dt;t.z+=t.vz*dt;t.hp-=1.3*dt;t.g.position.set(t.x,.6,t.z);});
   const dx=foe.x-me.x,dz=foe.z-me.z,d=Math.hypot(dx,dz);
   if(d<1.8&&d>0){const nx=dx/d,nz=dz/d,a=Math.max(0,me.vx*nx+me.vz*nz),b=Math.max(0,-(foe.vx*nx+foe.vz*nz)),o=(1.8-d)/2;
    me.x-=nx*o;me.z-=nz*o;foe.x+=nx*o;foe.z+=nz*o;
    const toFoe=3+a*.95,toMe=3+b*(.85+round*.06);me.vx=me.vx*.4-nx*toMe;me.vz=me.vz*.4-nz*toMe;foe.vx=foe.vx*.4+nx*toFoe;foe.vz=foe.vz*.4+nz*toFoe;
    if(hitCool<=0){hitCool=.25;foe.hp-=2+a*1.4;me.hp-=2+b*(1+round*.1);api.tone(900,300,.07,'square',.1);}}
   const out=t=>Math.hypot(t.x,t.z)>R||t.hp<=0;
   if(out(foe)){foe.fallen=true;finish(true);}else if(out(me)){me.fallen=true;finish(false);}
   hud();
  },
  buttons:[{id:'debba',label:'DEBBA',color:'#e8245f'}]};
}});

Mela.add({id:'uri',name:'Uri Kottadam',color:'#ff7a3d',line:'Neellu tappinchukuntu kunda pagalagottu',
how:'Finger tho drag chesi abbayini kadupu.\nKOTTU nokki (leda tap chesi) yegiri kunda ni kottu.\nNeellu 3 sarlu thagilithe OUT. Kundalu pagile koddi level perigi kashtam avuthundi.',
create(api){
 const {clamp,rand}=api,K=Kit,V=K.V;
 const scene=api.stage(0x34449e,0xffb27a,0xb07a50),camera=new THREE.PerspectiveCamera(50,1,.1,500);
 camera.position.set(0,5,14);camera.lookAt(0,4,0);K.shadows(scene,-3);
 /* square: posts, garlands, flags, muggu, houses, gopuram, people */
 [-6.4,6.4].forEach(x=>{K.cyl(scene,.24,.3,11.2,0x7a4f30,x,5.6,0);for(let k=0;k<9;k++){const r=K.put(scene,new THREE.TorusGeometry(.3,.07,6,16),k%2?0xffb000:0xe8245f,x,1+k*1.15,0);r.rotation.x=Math.PI/2;}});
 K.rod(scene,V(-6.4,11,0),V(6.4,11,0),.16,0x7a4f30);
 for(let i=0;i<30;i++)K.ball(scene,.17,i%2?0xffb000:0xff6a00,-6.2+i*.43,10.8-Math.sin(i/29*Math.PI)*.55,.05,8);
 for(let i=0;i<22;i++){const f=K.put(scene,new THREE.ConeGeometry(.26,.55,3),[0xe8245f,0x2ec5ff,0x3ddc84,0xffd23f][i%4],-6+i*.57,9.45-Math.sin(i/21*Math.PI)*.35,-.6);f.rotation.x=Math.PI;f.scale.z=.15;}
 [2.6,1.9,1.2,.5].forEach((r,i)=>{const t=K.put(scene,new THREE.TorusGeometry(r,.05,6,48),[0xffffff,0xffd23f,0xe8245f,0x2ee88a][i],0,.04,0);t.rotation.x=Math.PI/2;});
 for(let i=0;i<7;i++){const h=K.house(i+2);h.position.set(-18+i*6,0,-11-(i%2)*1.5);scene.add(h);}
 const temple=K.baked(g=>{for(let i=0;i<6;i++){const w=8-i*1.05;K.rbox(g,w,1.5,w*.5,.1,i%2?0xf4ead8:0xf29a5c,0,i*1.6+.8,0);K.rbox(g,w+.5,.22,w*.5+.5,.05,0x9b3d4a,0,i*1.6+1.62,0);}[-.8,0,.8].forEach(x=>K.put(g,new THREE.ConeGeometry(.28,1.1,10),0xffcf3f,x,10.4,0));});temple.position.set(-9,0,-22);scene.add(temple);
 [-14,13].forEach(x=>{const p=K.palm();p.position.set(x,0,-7);p.scale.setScalar(1.3);scene.add(p);});
 const crowd=[];for(let i=0;i<14;i++){const s=i%2?1:-1,p=K.human({shirt:[0xf2c14e,0x6fc0c0,0xa193d4,0x93c47d,0xe8837c][i%5],pant:i%3?0x2b2b59:0x5a3a2a});p.position.set(s*(7.6+(i%4)*.85),0,-1-Math.floor(i/4)*1.4);p.rotation.y=Math.PI+s*.45;scene.add(p);crowd.push(p);}
 /* two water throwers on platforms, each with a bucket */
 const throwers=[-1,1].map(s=>{const g=new THREE.Group();scene.add(g);K.rbox(g,1.7,1.1,1.5,.1,0x8a5a2b,s*5.2,.55,-.4);const p=K.human({shirt:s<0?0x2b59c3:0x12805a,pant:0x2b2b59});p.position.set(s*5.2,1.1,-.4);p.rotation.y=Math.PI+s*1.1;g.add(p);
  const bucket=K.baked(q=>{K.cyl(q,.34,.26,.5,0xc7ccd6,0,0,0,16);K.cyl(q,.31,.31,.03,0x3aa7ff,0,.25,0,16);const h=K.put(q,new THREE.TorusGeometry(.3,.025,6,18,Math.PI),0x555a66,0,.26,0);h.rotation.y=Math.PI/2;});bucket.position.set(s*4.5,2.4,-.1);g.add(bucket);return{s,p,bucket,wind:0,aim:0};});
 /* rope man who yanks the pot up */
 const puller=K.human({shirt:0xf4ead8,pant:0x8a3a2a});puller.position.set(-7.3,0,.3);puller.rotation.y=Math.PI+.9;scene.add(puller);puller.userData.arms.forEach(a=>a.rotation.x=2.2);
 const pulley=K.put(scene,new THREE.TorusGeometry(.22,.07,8,18),0x555a66,0,10.85,0);
 const pot=new THREE.Group();scene.add(pot);
 pot.add(K.baked(g=>{const pts=[[0,-.72],[.42,-.68],[.7,-.4],[.8,-.02],[.7,.32],[.42,.56],[.36,.74],[.52,.86],[.46,.9]].map(p=>new THREE.Vector2(p[0],p[1]));K.put(g,new THREE.LatheGeometry(pts,24),0xb5532f);
  [[.79,-.1,0xfff1c9],[.74,.22,0xffd23f],[.6,-.5,0x12805a]].forEach(([r,y,c])=>{const t=K.put(g,new THREE.TorusGeometry(r,.035,6,32),c,0,y,0);t.rotation.x=Math.PI/2;});
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2,l=K.ball(g,.17,0x2f8a4f,Math.cos(a)*.42,.94,Math.sin(a)*.42,8);l.scale.set(1.5,.35,.7);l.rotation.y=-a;}K.ball(g,.3,0x8a5a2b,0,1.04,0);for(let i=0;i<9;i++)K.ball(g,.11,i%2?0xffb000:0xff6a00,Math.cos(i*.7)*.5,.75,Math.sin(i*.7)*.5,7);}));
 const crack=K.baked(g=>{[[-.15,.3,.1,.05],[.1,.05,-.08,-.2],[-.08,-.2,.12,-.45],[.1,.05,.35,.1]].forEach(c=>K.rod(g,V(c[0],c[1],.82),V(c[2],c[3],.82),.028,0x2a0f08,false));});crack.visible=false;pot.add(crack);
 const rope=K.cyl(scene,.045,.045,1,0xe8d3a0,0,8,0,6);
 const boy=new THREE.Group();scene.add(boy);const kid=K.human({shirt:0xffd23f,pant:0xf4ead8,shorts:true,noHead:true});kid.scale.setScalar(1.18);boy.add(kid);
 /* head: built facing -z like the body; the whole boy is turned to face us */
 const headG=new THREE.Group();headG.position.set(0,2.55,0);headG.scale.setScalar(1.22);boy.add(headG);
 headG.add(K.baked(q=>{K.ball(q,.47,0xc48a62,0,0,0,24);const h=K.put(q,new THREE.SphereGeometry(.5,24,14,0,Math.PI*2,0,1.7),0x17100e,0,.04,.04);h.rotation.x=.55;
  [-1,1].forEach(s=>{K.ball(q,.1,0xc48a62,s*.46,-.02,0,10);K.ball(q,.07,0xe79a8a,s*.27,-.12,-.37,8).scale.z=.35;});K.ball(q,.07,0xae6f4c,0,-.07,-.47,10);
  const band=K.put(q,new THREE.TorusGeometry(.455,.06,8,30),0xe8245f,0,.2,0);band.rotation.x=Math.PI/2-.1;}));
 const eyes=K.baked(q=>{[-1,1].forEach(s=>{K.ball(q,.11,0xffffff,s*.17,.04,-.4,12);K.ball(q,.062,0x1d1310,s*.165,.04,-.49,10);K.ball(q,.022,0xffffff,s*.145,.07,-.545,6);const b=K.box(q,.18,.04,.04,0x1d1310,s*.17,.18,-.445);b.rotation.z=-s*.12;});});
 const shut=K.baked(q=>{[-1,1].forEach(s=>{const b=K.box(q,.19,.045,.05,0x1d1310,s*.17,.04,-.45);b.rotation.z=s*.35;});});
 const smile=K.baked(q=>{const m=K.put(q,new THREE.TorusGeometry(.15,.032,8,18,Math.PI),0x7a2030,0,-.17,-.43);m.rotation.z=Math.PI;});
 const joy=K.baked(q=>{K.ball(q,.14,0x5a1020,0,-.22,-.39,14).scale.set(1.15,.85,.5);K.box(q,.2,.05,.03,0xffffff,0,-.16,-.46);K.ball(q,.07,0xe0607a,0,-.28,-.43,8).scale.set(1.2,.6,.5);});
 const sad=K.baked(q=>{K.put(q,new THREE.TorusGeometry(.13,.032,8,18,Math.PI),0x7a2030,0,-.28,-.42);});
 headG.add(eyes,shut,smile,joy,sad);
 function mood(m){eyes.visible=m!=='sad';shut.visible=m==='sad';smile.visible=m==='smile';joy.visible=m==='joy';sad.visible=m==='sad';}
 mood('smile');
 const staff=new THREE.Group();staff.position.set(.2,2.05,-.3);boy.add(staff);K.rod(staff,V(0,-.6,0),V(0,2,0),.065,0x8a5a2b);
 boy.rotation.y=Math.PI;
 const drops=[],bits=[];
 let x=0,jy=0,vy=0,lives=3,safe=0,stun=0,score=0,pots=0,level=1,hp=1,clock=0,respawn=0,splash=3,potX=0,potY=6,phase=0,yank=0,yankWait=5,lastHitJump=0,jumps=0,cheer=0,face=0;
 const hud=()=>{api.score(score);api.info('Level '+level+' · '+'♥'.repeat(Math.max(0,lives))+'♡'.repeat(3-Math.max(0,lives))+'\nKundalu '+pots);};
 function jump(){if(jy===0&&stun<=0){vy=8.4;jy=.001;jumps++;api.tone(300,600,.12);}}
 function particle(color,px,py,pz,vx,vyy,vz,size,life){const m=new THREE.Mesh(size>.2?new THREE.BoxGeometry(size,size*.8,.09):new THREE.SphereGeometry(size,7,6),new THREE.MeshPhongMaterial({color}));m.position.set(px,py,pz);scene.add(m);bits.push({m,vx,vy:vyy,vz,t:life});}
 function burst(){for(let i=0;i<20;i++)particle(0xb5532f,potX,potY,0,rand(-6,6),rand(-1,7),rand(-2,3),rand(.22,.45),1.6);
  for(let i=0;i<26;i++)particle(0xfffdf2,potX,potY,0,rand(-3,3),rand(-2,4),rand(-1,2),rand(.07,.16),1.3);
  for(let i=0;i<18;i++)particle(0xffcf3f,potX,potY,0,rand(-4,4),rand(2,8),rand(-1,3),.09,1.8);}
 function pose(){pot.position.set(potX,potY,0);pot.rotation.z=-potX*.03;const top=10.85,len=Math.max(.1,top-potY-1.05);rope.scale.y=len;rope.position.set(potX*.5,top-len/2,0);rope.rotation.z=Math.atan2(potX,len);boy.position.set(x,jy,0);}
 function launch(th){const T=clamp(1.05-level*.06,.62,1),sx=th.s*4.3,sy=2.9,tx=th.aim,ty=1.4;
  const g=new THREE.Group();for(let i=0;i<7;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.34-i*.035,10,8),new THREE.MeshPhongMaterial({color:i%2?0x3aa7ff:0x7fd0ff,transparent:true,opacity:.88,shininess:90}));g.add(d);}scene.add(g);
  drops.push({g,t:0,sx,sy,vx:(tx-sx)/T,vy:(ty-sy+9*T*T)/T,done:false});api.tone(900,250,.3,'sine',.12);}
 const at=(d,t)=>V(d.sx+d.vx*t,d.sy+d.vy*t-9*t*t,.1);
 pose();
 return{scene,camera,resize(){api.fit(camera,50,44);},
  start(){hud();api.hint('Neellu ravadam chusi pakkaku jarugu. Kunda kindaki raagane KOTTU');},
  move(p,d,dx){if(stun<=0){const k=dx*15/innerWidth;x=clamp(x+k,-3.9,3.9);face=clamp(face-k*.5,-.5,.5);}},
  up(p,d,ms){if(d.moved<12&&ms<350)jump();},
  press(){jump();},key(c){if(c==='Space'||c==='ArrowUp')jump();},
  get x(){return x;},set x(v){x=clamp(v,-3.9,3.9);},get pot(){return{x:potX,y:potY,on:pot.visible};},get drops(){return drops;},get level(){return level;},get lives(){return lives;},jump,
  buttons:[{id:'hit',label:'KOTTU',color:'#e8245f'}],
  update(dt){
   clock+=dt;if(clock>7)api.hint('');
   if(stun>0)stun-=dt;else{if(api.held.has('ArrowLeft'))x=clamp(x-7*dt,-3.9,3.9);if(api.held.has('ArrowRight'))x=clamp(x+7*dt,-3.9,3.9);}
   if(safe>0)safe-=dt;if(cheer>0)cheer-=dt;face*=Math.pow(.02,dt);
   if(jy>0){vy-=18*dt;jy=Math.max(0,jy+vy*dt);}
   /* the pot gets faster and wider each level; from level 2 the rope man yanks it up */
   const L=Math.min(level,10);phase+=dt*(.95+L*.17);potX=Math.sin(phase)*Math.min(3.6,1.5+L*.3)+(L>=4?Math.sin(phase*2.3)*.45:0);
   if(L>=2&&(yankWait-=dt)<=0){yank=1.5;yankWait=Math.max(2.4,6.5-L*.55)+rand(0,2);api.toast('Laagutunnaru!',.7);}
   let up=0;if(yank>0){yank-=dt;up=Math.sin(clamp((1.5-yank)/1.5,0,1)*Math.PI)*1.9;}
   potY=6.05+Math.sin(clock*(.9+L*.13))*(.65+Math.min(.45,L*.07))+up;
   puller.userData.arms.forEach(a=>a.rotation.x=2.2+(yank>0?-.9:Math.sin(clock*2)*.1));puller.position.y=yank>0?-.15:0;pulley.rotation.z+=dt*(yank>0?14:1);
   staff.rotation.x=jy>0?-.35-Math.sin(clamp((8.4-vy)/8.4,0,1)*Math.PI)*.5:.15;staff.rotation.z=jy>0?Math.sin(clock*20)*.3:-.15;
   kid.userData.arms.forEach((a,i)=>{a.rotation.x=jy>0?2.6:1.25;a.rotation.z=(i?-1:1)*(jy>0?.15:.35);});
   boy.rotation.y=Math.PI+face;mood(safe>0?'sad':cheer>0||jy>0?'joy':'smile');headG.rotation.x=jy>0?.18:0;boy.rotation.z=stun>0?Math.sin(clock*34)*.14:0;boy.visible=safe<=0||Math.floor(clock*14)%2===0;pose();
   crowd.forEach((c,i)=>{c.position.y=cheer>0?Math.abs(Math.sin(clock*9+i))*.45:0;c.userData.arms.forEach((a,k)=>a.rotation.z=cheer>0?(k?1:-1)*2.6:0);});
   if(respawn>0){respawn-=dt;if(respawn<=0){pot.visible=true;hp=level>=4?2:1;crack.visible=false;}}
   else if(jy>.2&&lastHitJump!==jumps&&Math.abs(x-.2-potX)<1.1&&Math.abs(jy+3.85-potY)<.9){
    lastHitJump=jumps;hp--;
    if(hp>0){crack.visible=true;api.toast('Pagulu padindi! Inkokkati',1);api.tone(500,200,.15,'square',.15);}
    else{pots++;score+=100*level;burst();pot.visible=false;respawn=1.2;cheer=1.4;api.cheer();
     if(pots%3===0){level++;api.toast('Level '+level+'!',1.4);if(level===4)api.hint('Ippudu kunda ki 2 debbalu kavali'),clock=4;}else api.toast('Pagilindi! +'+100*level,1);}}
   /* throwers wind the bucket, then throw where the boy is (and, later, where he is heading) */
   splash-=dt;if(splash<=0){splash=Math.max(.95,2.9-L*.24)+rand(0,.5);const first=Math.random()<.5?0:1;
    const set=(t,delay,off)=>{if(t.wind<=0){t.wind=Math.max(.35,.75-L*.04)+delay;t.aim=clamp(x+off,-4,4);}};
    set(throwers[first],0,0);if(L>=3&&Math.random()<Math.min(.75,.2+(L-3)*.15))set(throwers[1-first],.3,(x>0?-1:1)*rand(1.3,2.2));}
   throwers.forEach(t=>{if(t.wind>0){t.wind-=dt;const k=clamp(1-t.wind/.75,0,1);t.bucket.position.set(t.s*(4.5+k*.5),2.4+Math.sin(clock*25)*.06+k*.3,-.1);t.bucket.rotation.z=t.s*k*-.5;t.p.userData.arms.forEach(a=>a.rotation.x=1.4+k);
      if(t.wind<=0){launch(t);t.bucket.rotation.z=t.s*1.5;}}else{t.bucket.rotation.z*=Math.pow(.03,dt);t.bucket.position.set(t.s*4.5,2.4,-.1);t.p.userData.arms.forEach(a=>a.rotation.x=1.3);}});
   for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;d.g.children.forEach((c,k)=>c.position.copy(at(d,Math.max(0,d.t-k*.035))));const q=at(d,d.t);
    if(!d.done&&safe<=0&&Math.abs(q.x-x)<.68&&q.y>jy+.1&&q.y<jy+2.45){d.done=true;lives--;stun=.45;safe=1.5;api.toast(lives>0?'Neellu! Inka '+lives:'OUT!',1.1);api.tone(600,120,.35,'sine',.25);
     for(let k=0;k<24;k++)particle(0x7fd0ff,q.x,q.y,.2,rand(-3,3),rand(0,5),rand(-1,2),rand(.06,.14),.8);}
    if(d.done||q.y<.15){if(!d.done)for(let k=0;k<8;k++)particle(0x7fd0ff,q.x,.2,.1,rand(-2,2),rand(1,3),rand(-1,1),.09,.5);d.g.children.forEach(c=>{c.geometry.dispose();c.material.dispose();});scene.remove(d.g);drops.splice(i,1);}}
   for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t-=dt;b.vy-=14*dt;b.m.position.x+=b.vx*dt;b.m.position.y=Math.max(.08,b.m.position.y+b.vy*dt);b.m.position.z+=b.vz*dt;if(b.m.position.y>.09){b.m.rotation.x+=dt*7;b.m.rotation.y+=dt*5;}
    if(b.t<=0){scene.remove(b.m);b.m.geometry.dispose();b.m.material.dispose();bits.splice(i,1);}}
   hud();
   if(lives<=0)api.end('Out ayyav!',pots+' kundalu · Level '+level,score);
  }};
}});

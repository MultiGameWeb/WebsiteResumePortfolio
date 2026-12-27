Mela.add({id:'rapido',name:'Rapido Ride',color:'#ffd23f',line:'Bike, auto, car tho passengers ni dimpu',
how:'Screen edama / kudi vaipu tap chesi lane maarchu.\nSPEED tho vegam penchu, BRAKE tho tagginchu. Level perige koddi vegam, vehicles perugutayi.\nPachha ring daggara BRAKE vesi ekkinchu. Vaallu cheppina chota, cheppina lane lo aapi dimpu.\nDROP miss ayithe dimpe varaku score taggutune untundi.\nVehicles, janthuvulaki 3 sarlu guddithe out.\n(Idi sontha game. Rapido company tho sambandham ledu.)',
choices:[{id:'bike',label:'Bike · 1 passenger'},{id:'auto',label:'Auto · 3 passengers'},{id:'car',label:'Car · 4 passengers'}],
create(api){
 const {clamp,rand}=api,K=Kit;
 const scene=api.stage(0x4f8ee6,0xffe3b8,0xc29a6b),camera=new THREE.PerspectiveCamera(55,1,.1,500);
 K.shadows(scene,-8);
 const L=[-2.8,0,2.8];
 K.box(scene,8.8,.06,420,0x45434f,0,.02,-160).castShadow=false;
 [-4.25,4.25].forEach(x=>{K.box(scene,.14,.02,420,0xffd23f,x,.06,-160).castShadow=false;});
 [-5.4,5.4].forEach(x=>{K.box(scene,1.9,.2,420,0xb9aa9a,x,.1,-160).castShadow=false;});
 const dashes=[],curbs=[];
 for(let i=0;i<30;i++)[-1.4,1.4].forEach(x=>{const d=K.box(scene,.14,.02,2.4,0xfff6e0,x,.065,-i*6);d.castShadow=false;dashes.push(d);});
 const curbProto=K.baked(g=>{for(let k=0;k<4;k++)K.box(g,.24,.24,1.5,k%2?0x222026:0xffd23f,0,.12,k*1.5-2.25);});
 for(let i=0;i<22;i++)[-4.5,4.5].forEach(x=>{const c=curbProto.clone();c.position.set(x,0,-i*6);scene.add(c);curbs.push(c);});
 /* houses face the road on both sides, with trees and poles between */
 const houses=[0,1,2,3,4,5,6,7].map(K.house),trees=[K.tree(0),K.tree(1),K.palm()],poleProto=K.pole(),side=[];
 const SPAN=144;
 for(let i=0;i<20;i++)[-1,1].forEach(s=>{const h=houses[(i*3+(s>0?4:0))%8].clone();h.position.set(s*(9.4+(i%3)*.4),0,-i*7.2+(s>0?3:0));h.rotation.y=-s*Math.PI/2;scene.add(h);side.push(h);});
 for(let i=0;i<12;i++){const s=i%2?1:-1,t=trees[i%3].clone();t.position.set(s*5.9,0,-i*12-4);t.scale.setScalar(.85);scene.add(t);side.push(t);}
 for(let i=0;i<8;i++){const p=poleProto.clone();p.position.set(-5.2,0,-i*18-9);scene.add(p);side.push(p);}
 [-5.75,-5.2,-4.65].forEach(x=>{K.box(scene,.02,.02,300,0x333038,x,5.78,-140).castShadow=false;});
 const hills=K.baked(g=>{for(let i=0;i<14;i++)K.ball(g,14+(i%3)*5,i%2?0x7b8fb5:0x8fa3c4,-120+i*19,-6,-160,12).scale.y=.55;});hills.castShadow=false;scene.add(hills);

 /* the three rides */
 const RIDES={bike:{name:'Bike',seats:1,half:.3,len:.7,fare:40},auto:{name:'Auto',seats:3,half:.7,len:.9,fare:90},car:{name:'Car',seats:4,half:.82,len:1.2,fare:140}};
 const SHIRT=[0xf29a5c,0xe8245f,0x3ddc84,0xa193d4],PANT=[0x4a3a66,0x2b2b59,0x5a3a2a,0x23233f];
 let ride='bike',R=RIDES.bike,me=null,riders=[],crowd=null;
 function seated(shirt,pant,scale,x,y,z){const h=K.human({pose:'sit',shirt,pant});h.scale.setScalar(scale);h.position.set(x,y,z);return h;}
 function choose(id){ride=id;R=RIDES[id];if(me)scene.remove(me);if(crowd)scene.remove(crowd);me=new THREE.Group();scene.add(me);
  const v=id==='bike'?K.bike(0xd92d3a):id==='auto'?K.auto():K.jeep(0x2b59c3);me.add(v);me.userData.v=v;
  if(id==='bike'){me.add(K.human({pose:'ride',shirt:0x1f6fc2,pant:0x23233f,helmet:0x12805a}));riders=[K.human({pose:'pillion',shirt:0xf29a5c,pant:0x4a3a66,helmet:0xf4f4f4})];}
  else if(id==='auto'){me.add(seated(0xc8a86a,0x6b5a3a,.82,0,.14,-.3));riders=[-.48,0,.48].map((x,i)=>seated(SHIRT[i],PANT[i],.72,x,.2,.7));}
  else{me.add(seated(0xf4ead8,0x23233f,.82,.45,.3,-.1));riders=[seated(SHIRT[3],PANT[3],.8,-.45,.3,-.1)].concat([-.6,0,.6].map((x,i)=>seated(SHIRT[i],PANT[i],.76,x,.36,.95)));}
  riders.forEach(r=>{r.visible=false;me.add(r);});
  /* the same group of people, standing by the road */
  crowd=new THREE.Group();for(let i=0;i<R.seats;i++){const h=K.human({shirt:SHIRT[i],pant:PANT[i]});h.rotation.y=Math.PI;h.position.set((i%2)*.75,0,-Math.floor(i/2)*.9-(i%2)*.3);h.scale.setScalar(.9);crowd.add(h);}}
 choose('bike');

 /* stop marker: ring on the lane, board overhead with the place name */
 function sign(text,color){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,512,128);g.lineWidth=10;g.strokeStyle='#fff';g.strokeRect(5,5,502,118);
  let f=74;do{g.font="800 "+f+"px 'Baloo Tammudu 2',sans-serif";f-=4;}while(g.measureText(text).width>470&&f>30);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,70);
  return new THREE.Mesh(new THREE.PlaneGeometry(3.2,.8),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),fog:false}));}
 let marker=null;
 function dropMarker(){if(marker){scene.remove(marker);marker.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});marker=null;}}
 function makeMarker(){const pick=goal.kind==='pick',col=pick?0x2ee88a:0xffd23f,g=new THREE.Group();
  const ring=K.put(g,new THREE.TorusGeometry(1.25,.13,8,32),col,0,.17,0);ring.rotation.x=Math.PI/2;ring.material.emissive.set(pick?0x0f7a45:0x8a6a00);
  const pad=K.box(g,2.5,.02,7,col,0,.07,0);pad.material.transparent=true;pad.material.opacity=.4;pad.castShadow=false;
  [-1.35,1.35].forEach(x=>K.cyl(g,.07,.07,3.4,0xfff6e0,x,1.7,0));const s=sign(pick?'PASSENGERS':goal.place,pick?'#12805a':'#c0392b');s.position.set(0,3.6,0);g.add(s);
  g.position.set(L[goal.lane],0,-goal.dist);scene.add(g);marker=g;}

 /* traffic and animals */
 const cars=[0xd92d3a,0xf1f1f1,0x6b3fd6,0x14936a].map(K.car),buses=[K.bus(0xc0392b),K.bus(0x12805a)],lorry=K.lorry(),autoProto=K.auto();
 const ANIMALS={cow:{m:K.bull(0xe9e0d2,0x8a6a4a),s:1,half:.8,v:1.7,cry:'Amba! Aavu!'},buffalo:{m:K.bull(0x3a343c,0xb9aa9a),s:1.1,half:.9,v:1.1,cry:'Barre!'},goat:{m:K.bull(0x9a6a45,0x4a2f1c),s:.55,half:.5,v:2.6,cry:'Meka!'},dog:{m:K.dog(0xb9823f),s:1,half:.4,v:4.4,cry:'Bow bow! Kukka!'}};
 const items=[],FLOW=3;let n=0;
 const PLACES=['BUS STAND','GUDI','MARKET','SCHOOL','HOSPITAL','CINEMA HALL','RAILWAY STATION'],SIDE=['EDAMA','MADHYA','KUDI'];
 let lane=1,x=0,time=0,score=0,lives=3,v=10,cruise=10,shown=1,safe=0,nextRow=20,nextBump=160,goal={kind:'pick',lane:1,dist:75,place:''},stop=0,penalty=false,tick=0,fined=0,trips=0,clock=0,moved=0;
 const level=()=>1+Math.floor(trips/2)+Math.floor(clock/60);
 const top=()=>Math.min(34,18+(level()-1)*3);
 /* lanes taken by vehicles close to this spot */
 const near=(z,except)=>items.filter(o=>o!==except&&o.kind==='vehicle'&&Math.abs(o.g.position.z-z)<Math.max(11,18-level()));
 function add(it){items.push(it);scene.add(it.g);}
 function addVehicle(type,l,z){let g,len=1.8,half=.95,own;n++;
  if(type==='car'){g=K.copy(cars[n%4]);own=FLOW;}
  else if(type==='bus'){g=K.copy(buses[n%2]);len=3.2;half=1.15;own=FLOW;}
  else if(type==='lorry'){g=K.copy(lorry);len=2.8;half=1.15;own=FLOW;}
  else{g=K.copy(autoProto);len=1.4;own=FLOW;const d=seated(0xc8a86a,0x6b5a3a,.85,0,.14,-.3);g.add(d);}
  /* never stack vehicles in a lane or close all three */
  if(items.some(o=>o.kind==='vehicle'&&o.lane===l&&o.g.position.z-z<13))return;
  const by=near(z);if(by.length>=(level()>1?2:1)||new Set([l,...by.map(o=>o.lane)]).size>2)return;
  if(l===goal.lane&&goal.dist<130&&Math.abs(z+(v-own)*goal.dist/Math.max(6,v))<14)return;
  g.position.set(L[l],0,z);add({kind:'vehicle',type,g,lane:l,len,half,own,cry:'Dhamm!',swerve:level()>=3&&Math.random()<Math.min(.4,.08*level())});}
 function addAnimal(type,z){const a=ANIMALS[type],g=new THREE.Group(),b=K.copy(a.m);b.scale.setScalar(a.s);g.add(b);
  const dir=Math.random()<.5?-1:1,vx=a.v*(1+Math.min(.6,level()*.07))*rand(.85,1.2),eta=-z/Math.max(8,v),x0=clamp(rand(-2.8,2.8)-dir*vx*eta,-6.6,6.6);
  g.position.set(x0,0,z);b.rotation.y=-dir*Math.PI/2;add({kind:'animal',type,g,b,len:type==='dog'?.5:.8,half:a.half,own:0,vx:dir*vx,cry:a.cry});}
 function addBump(z){const g=K.baked(q=>{for(let i=0;i<11;i++)K.rbox(q,.8,.2,.7,.09,i%2?0x222026:0xffd23f,-4+i*.8,.08,0);});g.position.z=z;add({kind:'bump',g,len:.4,half:9,own:0});}
 function drop(i){const it=items[i];scene.remove(it.g);items.splice(i,1);}
 const money=()=>(score<0?'-₹':'₹')+Math.abs(Math.round(score));
 function hud(){api.score(money());api.$('score').style.color=penalty||score<0?'#ff6b7a':'';
  const to=stop>0?'Aagandi...':goal.kind==='pick'?'Ekkinchu: '+SIDE[goal.lane]+' lane · '+Math.max(0,Math.round(goal.dist))+' m':goal.place+': '+SIDE[goal.lane]+' lane · '+Math.max(0,Math.round(goal.dist))+' m';
  const clear=stop<=0&&v<top()-1&&goal.dist>40&&!items.some(o=>o.kind!=='bump'&&!o.done&&o.g.position.z>-42&&o.g.position.z<2&&Math.abs(o.g.position.x-x)<1.8);
  api.info('Level '+level()+' · '+'♥'.repeat(Math.max(0,lives))+'\n'+Math.round(v*2.7)+' km/h'+(clear?' · road khali ▲':'')+'\n'+to+(penalty?'\nDROP miss! -₹'+Math.round(fined):''));}
 const turn=d=>{if(stop>0)return;lane=clamp(lane+d,0,2);api.tone(500,650,.05,'sine',.06);};
 function look(){const c=ride==='bike'?[3.9,5.6,1.35]:ride==='auto'?[4.7,7.2,1.25]:[5.6,7.4,1.1];camera.position.set(x*.65,c[0],c[1]);camera.lookAt(x*.5,c[2],-6);}
 function arrive(){ /* stopped inside the marker */
  stop=1.3;cruise=9;api.tone(700,1000,.15);
  if(goal.kind==='pick'){riders.forEach(r=>{r.visible=true;});dropMarker();
   let place=PLACES[Math.floor(Math.random()*PLACES.length)];if(place===goal.place)place='GUDI';const l=Math.random()<.5?0:2,d=rand(150,230)+level()*8;goal={kind:'drop',lane:l,dist:d,place};
   api.toast(place+' ki, '+SIDE[l]+' lane!',1.8);}
  else{riders.forEach(r=>{r.visible=false;});crowd.position.set(goal.lane===0?-5.6:5,0,-goal.dist);scene.add(crowd);dropMarker();trips++;const f=R.fare+level()*10;score+=f;
   api.toast(penalty?'Dimpav. +₹'+f:'+₹'+f+'  ★★★★★',1.4);api.cheer();penalty=false;fined=0;goal={kind:'pick',lane:Math.floor(Math.random()*3),dist:rand(100,140),place:goal.place};}}
 look();
 return{scene,camera,choose,resize(){api.fit(camera,55,50);},
  start(){hud();api.hint('Ring daggara BRAKE vesi aapu. Bayaluderaka SPEED penchu');},
  buttons:[{id:'brake',label:'BRAKE',color:'#e8245f',side:'l'},{id:'gas',label:'SPEED',color:'#14936a',side:'r'}],
  up(p,d){const dx=p.x-d.sx;turn(Math.abs(dx)>30?Math.sign(dx):(p.x<innerWidth/2?-1:1));},
  key(c){if(c==='ArrowLeft')turn(-1);if(c==='ArrowRight')turn(1);},
  items,get lane(){return lane;},set lane(l){if(stop<=0)lane=clamp(l,0,2);},get goal(){return goal;},get speed(){return v;},get score(){return score;},get penalty(){return penalty;},get lives(){return lives;},get level(){return level();},get aboard(){return riders.filter(r=>r.visible).length;},
  update(dt){
   clock+=dt;if(clock>8)api.hint('');if(safe>0)safe-=dt;
   const lv=level(),brake=api.held.has('brake')||api.held.has('ArrowDown'),gas=api.held.has('gas')||api.held.has('ArrowUp');
   /* the speed stays where the player leaves it: SPEED raises it, BRAKE lowers it */
   if(lv>shown){shown=lv;cruise=Math.min(top(),cruise+2);api.toast('Level '+lv+'! Speed, traffic perigayi',1.5);api.tone(500,1000,.3);}
   if(stop<=0){if(brake)cruise=Math.max(3,Math.min(cruise,v)-24*dt);else if(gas)cruise=Math.min(top(),cruise+7*dt);}
   const want=stop>0?0:cruise,rate=stop>0||want<v?32:11;
   v+=clamp(want-v,-rate*dt,rate*dt);const move=v*dt;moved+=move;
   x+=(L[lane]-x)*Math.min(1,dt*10);me.position.x=x;me.rotation.z=(x-L[lane])*(ride==='bike'?.13:.03);me.rotation.y=(x-L[lane])*.07;me.position.y=Math.abs(Math.sin(moved*1.3))*.018;me.visible=safe<=0||Math.floor(clock*12)%2===0;K.spin(me.userData.v,move);
   dashes.forEach(d=>{d.position.z+=move;if(d.position.z>10)d.position.z-=180;});curbs.forEach(c=>{c.position.z+=move;if(c.position.z>12)c.position.z-=132;});side.forEach(s=>{s.position.z+=move;if(s.position.z>18)s.position.z-=SPAN;});
   if(crowd.parent){crowd.position.z+=move;if(crowd.position.z>16)scene.remove(crowd);}
   /* the next pickup or drop */
   goal.dist-=move;
   if(stop>0){stop-=dt;}
   else{
    if(!marker&&goal.dist<=95){makeMarker();if(goal.kind==='pick'){crowd.position.set(goal.lane===2?5:-5.6,0,-goal.dist);scene.add(crowd);}}
    if(marker){marker.position.z=-goal.dist;
     if(Math.abs(goal.dist)<4.5&&lane===goal.lane&&Math.abs(x-L[lane])<.8&&v<=9){if(goal.kind==='pick')scene.remove(crowd);arrive();}
     else if(goal.dist<-6){dropMarker();api.tone(300,120,.3,'sawtooth',.15);
      if(goal.kind==='pick'){api.toast('Aapaledu! Brake vesi aapu',1.3);goal={kind:'pick',lane:Math.floor(Math.random()*3),dist:110,place:goal.place};}
      else{penalty=true;tick=0;api.toast(goal.place+' daatipoyav!',1.4);goal={kind:'drop',lane:goal.lane,dist:120,place:goal.place};}}}}
   /* fine: money keeps going down until they are dropped */
   if(penalty&&stop<=0){tick+=dt;if(tick>=1){tick-=1;const f=4+level()*2;score-=f;fined+=f;api.tone(220,180,.08,'square',.08);}}
   /* road gets busier with each level */
   nextRow-=Math.max(0,v-FLOW)*dt;nextBump-=move;
   const nearStop=Math.abs(goal.dist-95)<16;
   if(nextRow<=0){nextRow=Math.max(12,rand(25,32)-lv*3);const r=Math.random(),animals=Math.min(.42,.07+lv*.055);
    if(r<animals){const q=Math.random();addAnimal(lv<2?(q<.5?'cow':q<.85?'goat':'dog'):(q<.3?'cow':q<.5?'goat':q<.8?'dog':'buffalo'),-85);if(lv>=4&&Math.random()<.35)addAnimal('goat',-91);}
    else if(!nearStop){const q=Math.random(),l=Math.floor(Math.random()*3);addVehicle(q<.4?'car':q<.58?'bus':q<.74?'lorry':'rick',l,-95);}}
   if(lv>=2&&nextBump<=0&&!nearStop){addBump(-90);nextBump=rand(150,230)-Math.min(80,lv*10);}
   for(let i=items.length-1;i>=0;i--){const it=items[i],g=it.g;g.position.z+=(it.kind==='vehicle'&&g.position.z>it.len+R.len?Math.max(3,v-it.own):v-it.own)*dt;K.spin(g,it.own*dt);
    if(it.kind==='animal'){g.position.x+=it.vx*dt;K.walk(it.b,clock*(5+Math.abs(it.vx)*2.4)+i,.45);}
    if(it.swerve&&g.position.z>-48){it.swerve=false;const to=it.lane===1?(Math.random()<.5?0:2):1;const by=near(g.position.z,it);if(!by.some(o=>o.lane===to)&&new Set([to,...by.map(o=>o.lane)]).size<=2){it.lane=to;it.blink=1.6;}}
    if(it.kind==='vehicle'){g.position.x+=clamp(L[it.lane]-g.position.x,-2.6*dt,2.6*dt);if(it.blink>0){it.blink-=dt;g.visible=Math.floor(clock*9)%3!==0;}else g.visible=true;}
    const z=g.position.z;
    if(!it.done&&Math.abs(z)<it.len+R.len&&Math.abs(g.position.x-x)<it.half+R.half){
     if(it.kind==='animal'&&(v<5||stop>0))it.done=true;
     else if(it.kind==='bump'){it.done=true;if(v>11){score-=10;v*=.45;api.toast('Jerk! -₹10',.9);api.tone(120,70,.2,'square',.2);}}
     else if(safe<=0&&stop<=0){it.done=true;lives--;safe=1.7;v=5;api.toast(it.cry,1);api.tone(150,60,.35,'sawtooth',.2);}}
    if(z>14||z<-135||Math.abs(g.position.x)>9)drop(i);}
   look();hud();
   if(lives<=0)api.end('Ride cancel!',trips+' trips chesav ('+R.name+') · Level '+level(),Math.round(score));
  }};
}});

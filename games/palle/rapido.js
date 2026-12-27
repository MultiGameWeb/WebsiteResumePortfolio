Mela.add({id:'rapido',name:'Rapido Ride',color:'#ffd23f',line:'Signals, mati road, double road lo passengers ni dimpu',
how:'Edama / kudi tap chesi lane maarchu. SPEED, BRAKE tho vegam.\nPachha chotu dhaatithe ekkutaru, yellow dhaatithe digutaru.\nDrop miss ayithe score taggutundi. RED signal lo aagu.\n3 sarlu guddithe out.\n(Sontha game. Rapido company tho sambandham ledu.)',
choices:[{id:'bike',label:'Bike · 1 passenger'},{id:'auto',label:'Auto · 3 passengers'},{id:'car',label:'Car · 4 passengers'}],
create(api){
 const {clamp,rand}=api,K=Kit,V=K.V;
 const scene=api.stage(0x4f8ee6,0xffe3b8,0xc29a6b),camera=new THREE.PerspectiveCamera(55,1,.1,500);
 K.shadows(scene,-8);
 const ROADS={main:{name:'MAIN ROAD',lanes:[-2.8,0,2.8]},double:{name:'DOUBLE ROAD',lanes:[-2.8,0,2.8]},
  single:{name:'SINGLE ROAD',lanes:[-1.6,1.6],two:true},mud:{name:'MATI ROAD',lanes:[-1.6,1.6],two:true,slow:.75}};
 const FLOW=3,TL=24,pick=a=>a[Math.floor(Math.random()*a.length)];
 const flat=m=>{m.castShadow=false;return m;};
 /* one 24 m piece of each road, built once and copied */
 function tileFor(type){return flat(K.baked(g=>{const B=(w,h,d,c,x,y,z)=>K.box(g,w,h,d,c,x,y,z);
  if(type==='main'||type==='double'){B(8.8,.06,TL,0x45434f,0,.02,0);[-4.25,4.25].forEach(x=>B(.14,.02,TL,0xffd23f,x,.06,0));for(let k=0;k<4;k++)[-1.4,1.4].forEach(x=>B(.14,.02,2.4,0xfff6e0,x,.065,9-k*6));
   for(let k=0;k<16;k++){const c=k%2?0x222026:0xffd23f,z=-TL/2+.75+k*1.5;B(.24,.24,1.5,c,-4.5,.12,z);if(type==='main')B(.24,.24,1.5,c,4.5,.12,z);}
   B(1.9,.2,TL,0xb9aa9a,-5.4,.1,0);
   if(type==='main')B(1.9,.2,TL,0xb9aa9a,5.4,.1,0);
   else{B(1.1,.45,TL,0xcfc6b8,5,.22,0);for(let k=0;k<6;k++)K.ball(g,.42,k%2?0x3da35d:0x2f8a4f,5,.72,-10+k*4,9);B(6.4,.06,TL,0x45434f,8.8,.02,0);for(let k=0;k<4;k++)B(.14,.02,2.4,0xfff6e0,8.8,.065,9-k*6);B(1.4,.2,TL,0xb9aa9a,12.7,.1,0);}}
  else{const mud=type==='mud';B(6.4,.06,TL,mud?0x9a6540:0x4d4a55,0,.02,0);[-5.8,5.8].forEach(x=>B(5.2,.04,TL,0x6fa24c,x,.01,0));
   if(mud){[-2.2,-1,1,2.2].forEach(x=>B(.32,.02,TL,0x7c4e30,x,.06,0));for(let i=0;i<22;i++)K.ball(g,.06+(i%3)*.03,0x8a7a6a,((i*37)%60)/10-3,.08,-12+((i*53)%240)/10,6);}
   else{[-3.05,3.05].forEach(x=>B(.12,.02,TL,0xfff6e0,x,.06,0));for(let k=0;k<6;k++)B(.14,.02,2,0xffd23f,0,.065,10-k*4);}}}));}
 const tiles={main:tileFor('main'),double:tileFor('double'),single:tileFor('single'),mud:tileFor('mud')};
 const houses=[0,1,2,3,4,5,6,7].map(K.house),trees=[K.tree(0),K.tree(1),K.palm()],poleProto=K.pole();
 const hut=K.baked(g=>{K.cyl(g,1.5,1.6,1.8,0xd9a86c,0,.9,0,14);K.put(g,new THREE.ConeGeometry(2.3,1.7,14),0xb8923f,0,2.65,0);K.put(g,new THREE.ConeGeometry(1.6,1,14),0xc9a44c,0,3.25,0);K.box(g,.7,1.2,.2,0x5a3320,0,.6,1.55);});
 const hay=K.baked(g=>{K.cyl(g,.3,1.2,1.6,0xd9b23f,0,.8,0,10);K.ball(g,.3,0xc9a02f,0,1.6,0,8);});
 const hills=flat(K.baked(g=>{for(let i=0;i<14;i++)K.ball(g,14+(i%3)*5,i%2?0x7b8fb5:0x8fa3c4,-120+i*19,-6,-175,12).scale.y=.55;}));scene.add(hills);
 function sign(text,color){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,512,128);g.lineWidth=10;g.strokeStyle='#fff';g.strokeRect(5,5,502,118);
  let f=74;do{g.font="800 "+f+"px 'Baloo Tammudu 2',sans-serif";f-=4;}while(g.measureText(text).width>470&&f>30);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,70);
  return new THREE.Mesh(new THREE.PlaneGeometry(3.6,.9),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),fog:false}));}

 /* the route: stretches of different roads joined by cross roads */
 const segs=[];let moved=0,made=0;
 function extend(){while(!segs.length||segs[segs.length-1].end<moved+420){const i=made++,prev=segs[i?segs.length-1:0],order=['main','single','mud','double'];
   const type=i<4?order[i]:pick(order.filter(t=>t!==prev.type)),start=i?prev.end:-36,len=12+TL*(i===0?7:8+Math.floor(Math.random()*4));
   segs.push({type,start,end:start+len,g:null,junction:i>0,signal:i===1||(i>1&&Math.random()<.6),phase:'',red:0,fined:false,crossed:false,crossWait:0,lamps:[]});}}
 const typeAt=s=>{for(const q of segs)if(s<q.end)return q.type;return segs[segs.length-1].type;};
 function build(q){const g=new THREE.Group(),len=q.end-q.start,R=ROADS[q.type];q.g=g;scene.add(g);
  const add=(o,x,z,ry)=>{const c=o.clone();c.position.set(x,c.position.y,-z);if(ry)c.rotation.y=ry;g.add(c);return c;};
  for(let z=6;z<len-6;z+=TL)add(tiles[q.type],0,z+TL/2);
  for(let z=10,i=0;z<len-8;z+=7.2,i++){
   [-1,1].forEach(s=>{const k=i+(s>0?3:0);
    if(q.type==='main'||q.type==='double'){const far=q.type==='double'&&s>0?17:9.5;add(houses[(k*3)%8],s*(far+(i%3)*.4),z+(s>0?3:0),-s*Math.PI/2);if(i%3===0&&!(q.type==='double'&&s>0))add(trees[k%3],s*5.9,z+2).scale.setScalar(.85);}
    else if(q.type==='single'){if(k%3===0)add(houses[k%8],s*9,z,-s*Math.PI/2);else add(trees[k%3],s*(5+(k%2)*1.6),z);}
    else{if(k%4===0)add(hut,s*7.2,z,-s*Math.PI/2);else if(k%4===2)add(hay,s*5.4,z);else add(trees[k%2?2:k%3],s*(5.2+(k%3)),z);}});
   if(i%3===1)add(poleProto,q.type==='double'?5:(q.type==='main'?-5.2:-4.2),z);}
  if(q.junction){const half=R.lanes.length===3?4.4:3.2;
   flat(K.box(g,90,.05,11,0x45434f,0,.045,0));flat(K.box(g,half*2,.05,1.2,0x45434f,0,.05,6));flat(K.box(g,half*2,.05,1.2,0x45434f,0,.05,-6));
   for(let x=-half+.5;x<half;x+=1)flat(K.box(g,.5,.02,1.8,0xfff6e0,x,.085,4.6));for(let x=-40;x<40;x+=5)if(Math.abs(x)>6)flat(K.box(g,2.4,.02,.16,0xffd23f,x,.08,0));
   flat(K.box(g,half*2,.02,.45,0xfff6e0,0,.09,7));
   const s=sign(R.name,'#1f6fc2');s.position.set(0,5.2,-9);g.add(s);[-2,2].forEach(x=>K.cyl(g,.09,.09,5.2,0x8a8580,x,2.6,-9.05));
   if(q.signal){[-1,1].forEach(side=>{const x=side*(half+.7);K.cyl(g,.1,.12,4.4,0x3a3840,x,2.2,7);K.rbox(g,.6,1.5,.4,.1,0x1d1b22,x,4.6,7);
      [['red',5.05,0xff2b2b],['amber',4.6,0xffb000],['green',4.15,0x25e06a]].forEach(([n,y,c])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.19,12,8),new THREE.MeshBasicMaterial({color:0x2a2730,fog:false}));m.position.set(x,y,7.24);m.userData={n,c};g.add(m);q.lamps.push(m);});});}}}
 function unbuild(q){scene.remove(q.g);q.g.traverse(o=>{if(o.material&&o.material.map){o.material.map.dispose();o.material.dispose();o.geometry.dispose();}});q.g=null;}
 function lamps(q){const on=q.phase==='red'?(q.red<1.2?'amber':'red'):'green';q.lamps.forEach(m=>m.material.color.set(m.userData.n===on?m.userData.c:0x2a2730));}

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
  crowd=new THREE.Group();for(let i=0;i<R.seats;i++){const h=K.human({shirt:SHIRT[i],pant:PANT[i]});h.rotation.y=Math.PI;h.position.set((i%2)*.75,0,-Math.floor(i/2)*.9-(i%2)*.3);h.scale.setScalar(.9);crowd.add(h);}}
 choose('bike');

 /* traffic and animals */
 const cars=[0xd92d3a,0xf1f1f1,0x6b3fd6,0x14936a].map(K.car),buses=[K.bus(0xc0392b),K.bus(0x12805a)],lorry=K.lorry(),autoProto=K.auto();
 autoProto.add(seated(0xc8a86a,0x6b5a3a,.85,0,.14,-.3));
 const scooters=[0x2b59c3,0x222026].map((c,i)=>{const b=K.bike(c);b.add(K.human({pose:'ride',shirt:[0xf2c14e,0xe06c75][i],pant:0x2b2b59,helmet:[0xf4f4f4,0xffd23f][i]}));return b;});
 const VEH={car:{m:()=>pick(cars),len:1.8,half:.95},bus:{m:()=>pick(buses),len:3.2,half:1.15},lorry:{m:()=>lorry,len:2.8,half:1.15},rick:{m:()=>autoProto,len:1.4,half:.9},scooter:{m:()=>pick(scooters),len:1.2,half:.45}};
 const ANIMALS={cow:{m:K.bull(0xe9e0d2,0x8a6a4a),s:1,half:.8,v:1.7,cry:'Amba! Aavu!'},buffalo:{m:K.bull(0x3a343c,0xb9aa9a),s:1.1,half:.85,v:1.2,cry:'Barre!'},goat:{m:K.bull(0x9a6a45,0x4a2f1c),s:.55,half:.5,v:2.6,cry:'Meka!'},dog:{m:K.dog(0xb9823f),s:1,half:.4,v:4.4,cry:'Bow bow! Kukka!'}};
 const items=[];
 const PLACES=['BUS STAND','GUDI','MARKET','SCHOOL','HOSPITAL','CINEMA HALL','RAILWAY STATION'];
 let lane=0,x=-2.8,score=0,lives=3,v=10,cruise=10,before=10,braking=false,shown=1,safe=0,penalty=false,tick=0,fined=0,trips=0,clock=0,road='main';
 let nextRow=30,nextAnimal=45,nextBump=120,onT=3,decoT=1,goal=null,marker=null;
 const level=()=>1+Math.floor(clock/40)+Math.floor(trips/3);
 const top=()=>Math.min(34,19+(level()-1)*3);
 function add(it){items.push(it);scene.add(it.g);}
 function drop(i){scene.remove(items[i].g);items.splice(i,1);}
 const nearby=(z,w,except)=>items.filter(o=>o!==except&&o.kind==='vehicle'&&o.own>0&&Math.abs(o.g.position.z-z)<w);
 /* same-way vehicle: a lane is always left open */
 function addVehicle(type,l,z){const t=VEH[type],n=ROADS[typeAt(moved-z)].lanes.length,lv=level(),w=Math.max(9,17-lv*1.5);
  if(items.some(o=>o.kind==='vehicle'&&o.own>0&&o.lane===l&&o.g.position.z-z<10))return false;
  const by=nearby(z,w);if(by.length>=(lv>1&&n===3?2:1)||(n===3&&new Set([l,...by.map(o=>o.lane)]).size>2))return false;
  const g=K.copy(t.m());g.position.set(ROADS[typeAt(moved-z)].lanes[l],0,z);
  add({kind:'vehicle',type,g,lane:l,len:t.len,half:t.half,own:FLOW,n,cry:'Dhamm!',swerve:n===3&&lv>=3&&Math.random()<Math.min(.55,.12*lv)});return true;}
 function addOncoming(z){const type=pick(['car','scooter','rick','car','lorry','bus']),t=VEH[type];
  if(items.some(o=>o.own<0&&o.g.position.z-z<16))return;
  const g=K.copy(t.m());g.rotation.y=Math.PI;g.position.set(1.6,0,z);add({kind:'vehicle',type,g,lane:1,len:t.len,half:t.half,own:-(4+Math.min(6,level())),n:2,cry:'Eduruga dhamm!'});}
 function addDeco(z){const t=VEH[pick(['car','bus','lorry','rick'])],g=K.copy(t.m());g.rotation.y=Math.PI;g.position.set(pick([7.4,10.2]),0,z);add({kind:'deco',g,own:-10,len:0,half:0});}
 function addAnimal(type,z){const a=ANIMALS[type],g=new THREE.Group(),b=K.copy(a.m);b.scale.setScalar(a.s);g.add(b);
  const dir=Math.random()<.5?-1:1,vx=a.v*(1+Math.min(.6,level()*.08))*rand(.85,1.2),eta=-z/Math.max(8,v),x0=clamp(rand(-2.6,2.6)-dir*vx*eta,-6.6,6.6);
  g.position.set(x0,0,z);b.rotation.y=-dir*Math.PI/2;add({kind:'animal',type,g,b,len:type==='dog'?.5:.8,half:a.half,own:0,vx:dir*vx,cry:a.cry});}
 function addBump(z){const two=ROADS[typeAt(moved-z)].lanes.length===2,g=K.baked(q=>{const w=two?6.4:8.8;for(let i=0;i<11;i++)K.rbox(q,w/11,.2,.7,.08,i%2?0x222026:0xffd23f,-w/2+w/22+i*w/11,.08,0);});g.position.z=z;add({kind:'bump',g,len:.4,half:9,own:0});}
 function addPothole(z){const g=new THREE.Group(),a=flat(K.cyl(g,.95,.95,.03,0x4a2c1a,0,.075,0,18)),b=flat(K.cyl(g,.55,.55,.03,0x6fb6d9,.15,.09,.1,14));g.position.set(pick(ROADS.mud.lanes),0,z);add({kind:'hole',g,len:.7,half:.8,own:0});}
 function addCross(q,dir,xAt){const type=pick(['car','rick','scooter','bus','lorry']),t=VEH[type],g=K.copy(t.m());g.rotation.y=-dir*Math.PI/2;g.position.set(xAt,0,-(q.start-moved)+dir*2.3);
  add({kind:'cross',type,g,q,off:dir*2.3,vx:dir*10,len:t.half,half:t.len,own:0,cry:'Cross lo dhamm!'});api.tone(880,880,.12,'square',.1);}

 /* pickups and drops: just drive through the coloured patch */
 function setGoal(kind,d,place){extend();let s=moved+d;segs.forEach(q=>{if(q.junction&&Math.abs(s-q.start)<34)s=q.start+38;});
  const two=ROADS[typeAt(s)].two,l=two?0:kind==='drop'?pick([0,2]):pick([0,1,2]);goal={kind,lane:l,dist:s-moved,place:place||''};}
 function dropMarker(){if(marker){scene.remove(marker);marker.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});marker=null;}}
 function makeMarker(){const p=goal.kind==='pick',col=p?0x2ee88a:0xffd23f,g=new THREE.Group();
  const ring=K.put(g,new THREE.TorusGeometry(1.25,.13,8,32),col,0,.19,0);ring.rotation.x=Math.PI/2;ring.material.emissive.set(p?0x0f7a45:0x8a6a00);
  const pad=K.box(g,2.5,.02,8,col,0,.1,0);pad.material.transparent=true;pad.material.opacity=.45;pad.castShadow=false;
  [-1.35,1.35].forEach(a=>K.cyl(g,.07,.07,3.4,0xfff6e0,a,1.7,0));const s=sign(p?'PASSENGERS':goal.place,p?'#12805a':'#c0392b');s.scale.setScalar(.9);s.position.set(0,3.6,0);g.add(s);
  g.position.set(ROADS[typeAt(moved+goal.dist)].lanes[goal.lane],0,-goal.dist);scene.add(g);marker=g;}
 const sideName=()=>ROADS[typeAt(moved+goal.dist)].lanes.length===2?['EDAMA','KUDI'][goal.lane]:['EDAMA','MADHYA','KUDI'][goal.lane];
 function arrive(){api.tone(700,1200,.18);dropMarker();
  if(goal.kind==='pick'){riders.forEach(r=>{r.visible=true;});scene.remove(crowd);let p=pick(PLACES);if(p===goal.place)p='GUDI';setGoal('drop',rand(160,250)+level()*8,p);api.toast(p+' ki vellali!',1.5);}
  else{riders.forEach(r=>{r.visible=false;});crowd.position.set(goal.lane===0?-5.6:5,0,-goal.dist);scene.add(crowd);trips++;const f=R.fare+level()*10;score+=f;
   api.toast('+₹'+f+(penalty?'':'  ★★★★★'),1.4);api.cheer();penalty=false;fined=0;setGoal('pick',rand(90,140),goal.place);}}

 const money=()=>(score<0?'-₹':'₹')+Math.abs(Math.round(score));
 const signalAhead=()=>segs.find(q=>q.signal&&q.phase==='red'&&q.start-moved>4&&q.start-moved<80);
 function hud(){api.score(money());api.$('score').style.color=penalty||score<0?'#ff6b7a':'';const s=signalAhead();
  /* the phone view is narrow, so warn before a cross vehicle can be seen */
  const c=items.find(o=>o.kind==='cross'&&!o.done&&o.g.position.z>-45&&o.g.position.z<-1&&o.g.position.x*o.vx<6);
  /* a warning takes the place of the destination line, so the panel does not grow */
  const where=(goal.kind==='pick'?'Ekkinchu: ':goal.place+': ')+sideName()+' · '+Math.max(0,Math.round(goal.dist))+' m';
  api.info('Level '+level()+' · '+'♥'.repeat(Math.max(0,lives))+'\n'+ROADS[road].name+' · '+Math.round(v*2.7)+' km/h\n'+(s?'● RED SIGNAL '+Math.ceil(s.red)+'s · BRAKE':c?'⚠ CROSS: '+(c.vx>0?'EDAMA':'KUDI')+' nunchi vehicle':where)+(penalty?'\nDROP miss! -₹'+Math.round(fined):''));
  if(s)api.$('score').style.color='#ff6b7a';}
 const turn=d=>{lane=clamp(lane+d,0,ROADS[road].lanes.length-1);api.tone(500,650,.05,'sine',.06);};
 function look(){const c=ride==='bike'?[3.9,5.6,1.35]:ride==='auto'?[4.7,7.2,1.25]:[5.6,7.4,1.1];camera.position.set(x*.65,c[0]+(road==='mud'?Math.sin(moved*1.7)*.05*Math.min(1,v/10):0),c[1]);camera.lookAt(x*.5,c[2],-6);}
 extend();segs.forEach(q=>{if(q.start<moved+210)build(q);});setGoal('pick',60);look();
 return{scene,camera,choose,resize(){api.fit(camera,55,50);},
  start(){hud();api.hint('Pachha chotu unna lane lo nunchi vellu. SPEED tho vegam penchu');},
  buttons:[{id:'brake',label:'BRAKE',color:'#e8245f',side:'l'},{id:'gas',label:'SPEED',color:'#14936a',side:'r'}],
  up(p,d){const dx=p.x-d.sx;turn(Math.abs(dx)>30?Math.sign(dx):(p.x<innerWidth/2?-1:1));},
  key(c){if(c==='ArrowLeft')turn(-1);if(c==='ArrowRight')turn(1);},
  items,segs,typeAt,get lane(){return lane;},set lane(l){lane=clamp(l,0,ROADS[road].lanes.length-1);},get goal(){return goal;},get speed(){return v;},get score(){return score;},get penalty(){return penalty;},get lives(){return lives;},get level(){return level();},get road(){return road;},get moved(){return moved;},get x(){return x;},get aboard(){return riders.filter(r=>r.visible).length;},
  update(dt){
   clock+=dt;if(clock>8)api.hint('');if(safe>0)safe-=dt;
   const lv=level(),brake=api.held.has('brake')||api.held.has('ArrowDown'),gas=api.held.has('gas')||api.held.has('ArrowUp');
   if(lv>shown){shown=lv;cruise=Math.min(top(),cruise+2);api.toast('Level '+lv+'! Traffic perigindi',1.6);api.tone(500,1000,.3);}
   if(brake&&!braking)before=Math.max(10,cruise);braking=brake;
   if(brake)cruise=Math.max(0,Math.min(cruise,v)-24*dt);else if(gas)cruise=Math.min(top(),cruise+8*dt);
   const want=Math.min(cruise,top()*(ROADS[road].slow||1)),rate=want<v?32:11;v+=clamp(want-v,-rate*dt,rate*dt);const move=v*dt;moved+=move;
   /* road stretches come and go */
   extend();segs.forEach(q=>{if(!q.g&&q.start<moved+210&&q.end>moved-30)build(q);if(q.g)q.g.position.z=moved-q.start;});
   while(segs.length&&segs[0].end<moved-30){if(segs[0].g)unbuild(segs[0]);segs.shift();}
   const now=typeAt(moved);if(now!==road){const was=ROADS[road].lanes.length,n=ROADS[now].lanes.length;road=now;if(n!==was)lane=n===2?0:lane;api.toast(ROADS[road].name,1.2);
    if(n===2)for(let i=items.length-1;i>=0;i--){const o=items[i];if(o.kind==='vehicle'&&o.own>0&&o.g.position.z>-12&&o.g.position.z<4)o.lane=0;}}
   const LN=ROADS[road].lanes;lane=Math.min(lane,LN.length-1);
   x+=(LN[lane]-x)*Math.min(1,dt*10);me.position.x=x;me.rotation.z=(x-LN[lane])*(ride==='bike'?.13:.03);me.rotation.y=(x-LN[lane])*.07;me.position.y=Math.abs(Math.sin(moved*1.3))*(road==='mud'?.09:.018);me.visible=safe<=0||Math.floor(clock*12)%2===0;K.spin(me.userData.v,move);
   if(crowd.parent){crowd.position.z+=move;if(crowd.position.z>16)scene.remove(crowd);}
   /* signals and cross roads */
   segs.forEach(q=>{if(!q.junction)return;const d=q.start-moved;
    if(q.signal){if(!q.phase&&d<80){q.phase=q.start===segs[1]?.start||Math.random()<Math.min(.85,.5+lv*.08)?'red':'green';q.red=rand(4.5,6.5);}
     if(q.phase==='red'){q.red-=dt;if(d<60&&d>-4&&q.red>2.5&&(q.crossWait-=dt)<=0){q.crossWait=Math.max(.8,1.5-lv*.12);const dir=Math.random()<.5?-1:1;addCross(q,dir,-dir*22);}
      if(q.red<=0){q.phase='green';if(d<30&&v<9){cruise=Math.max(cruise,before);api.toast('GREEN! Vellu',.9);api.tone(600,900,.2);}}
      else if(d<7&&d>0&&!q.fined&&v>2){q.fined=true;score-=25;api.toast('Red signal! -₹25',1.3);api.tone(200,100,.4,'square',.18);}}
     lamps(q);}
    else if(!q.crossed&&d<42&&d>10){q.crossed=true;const dir=Math.random()<.5?-1:1,eta=d/Math.max(8,v);addCross(q,dir,-dir*clamp(10*eta,8,24));if(lv>=4)addCross(q,-dir,dir*clamp(10*eta+7,12,30));}});
   /* the next pickup or drop */
   goal.dist-=move;
   if(!marker&&goal.dist<=95){makeMarker();if(goal.kind==='pick'){crowd.position.set(goal.lane===2?5:-5.6,0,-goal.dist);scene.add(crowd);}}
   if(marker){marker.position.z=-goal.dist;const gx=ROADS[typeAt(moved+goal.dist)].lanes[goal.lane];
    if(Math.abs(goal.dist)<4.2&&Math.abs(x-gx)<1.3){if(goal.kind==='pick')scene.remove(crowd);arrive();}
    else if(goal.dist<-6){dropMarker();api.tone(300,120,.3,'sawtooth',.15);
     if(goal.kind==='pick'){api.toast('Miss ayyav! Inkokaru unnaru',1.3);scene.remove(crowd);setGoal('pick',100,goal.place);}
     else{penalty=true;tick=0;api.toast(goal.place+' daatipoyav!',1.4);const l=goal.lane,p=goal.place;setGoal('drop',110,p);if(!ROADS[typeAt(moved+goal.dist)].two)goal.lane=l;}}}
   if(penalty){tick+=dt;if(tick>=1){tick-=1;const f=4+level()*2;score-=f;fined+=f;api.tone(220,180,.08,'square',.08);}}
   /* traffic grows with every level */
   const rel=Math.max(0,v-FLOW)*dt,ahead=typeAt(moved+95),two=ROADS[ahead].two,junction=segs.some(q=>q.junction&&q.start-moved>55&&q.start-moved<135),stopNear=Math.abs(goal.dist-95)<14;
   nextRow-=rel;nextAnimal-=move;nextBump-=move;
   if(nextRow<=0){const gap=Math.max(11,31-lv*4);nextRow=gap+rand(0,5);
    if(!junction&&!stopNear){const type=pick(['car','car','rick','scooter','bus','lorry']);
     if(two){addVehicle(type==='bus'?'rick':type,0,-95);nextRow=Math.max(30,nextRow+10);}
     else{const l=Math.floor(Math.random()*3);if(addVehicle(type,l,-95)&&lv>=2&&Math.random()<Math.min(.8,(lv-1)*.22)){addVehicle(pick(['car','rick','scooter','lorry']),(l+1+Math.floor(Math.random()*2))%3,-95-rand(0,3));nextRow=Math.max(16,nextRow);}}}}
   const held=lane===0&&v<10&&items.some(o=>o.kind==='vehicle'&&o.own>0&&o.lane===0&&o.g.position.z<0&&o.g.position.z>-18);
   if(two&&!held&&(onT-=dt)<=0){onT=Math.max(2.4,rand(4.5,6)-lv*.6);if(!junction&&!stopNear)addOncoming(-110);}
   if(ahead==='double'&&(decoT-=dt)<=0){decoT=rand(.8,1.8);addDeco(-120);}
   if(nextAnimal<=0){nextAnimal=Math.max(24,rand(48,70)-lv*5)*(ahead==='mud'?.7:1);
    if(!junction){addAnimal(lv<2?pick(['cow','cow','goat','dog']):pick(['cow','goat','dog','dog','buffalo']),-85);if(lv>=4&&Math.random()<.35)addAnimal('goat',-91);}}
   if(nextBump<=0){nextBump=ahead==='mud'?rand(28,50):rand(170,260)-Math.min(90,lv*12);if(!junction&&!stopNear){if(ahead==='mud')addPothole(-90);else if(lv>=2)addBump(-90);else nextBump=60;}}
   /* move everything and check for knocks */
   for(let i=items.length-1;i>=0;i--){const it=items[i],g=it.g;
    if(it.kind==='cross'){g.position.z=moved-it.q.start+it.off;g.position.x+=it.vx*dt;K.spin(g,Math.abs(it.vx)*dt);}
    else{g.position.z+=(it.kind==='vehicle'&&it.own>0&&g.position.z>it.len+R.len?Math.max(3,v-it.own):v-it.own)*dt;K.spin(g,Math.abs(it.own)*dt);}
    if(it.kind==='animal'){g.position.x+=it.vx*dt;K.walk(it.b,clock*(5+Math.abs(it.vx)*2.4)+i,.45);}
    if(it.kind==='vehicle'&&it.own>0){const n=ROADS[typeAt(moved-g.position.z)].lanes.length;
     if(n!==it.n){if(g.position.z<-25){drop(i);continue;}it.lane=Math.min(it.lane,n-1);if(n===2)it.lane=0;it.n=n;}
     if(it.swerve&&g.position.z>-48){it.swerve=false;const to=it.lane===1?pick([0,2]):1,by=nearby(g.position.z,Math.max(9,17-lv*1.5),it);if(n===3&&!by.some(o=>o.lane===to)&&new Set([to,...by.map(o=>o.lane)]).size<=2){it.lane=to;it.blink=1.6;}}
     const tx=ROADS[typeAt(moved-g.position.z)].lanes[it.lane];g.position.x+=clamp(tx-g.position.x,-2.8*dt,2.8*dt);if(it.blink>0){it.blink-=dt;g.visible=Math.floor(clock*9)%3!==0;}else g.visible=true;}
    const z=g.position.z;
    if(!it.done&&it.kind!=='deco'&&Math.abs(z)<it.len+R.len&&Math.abs(g.position.x-x)<it.half+R.half){
     if(it.kind==='animal'&&v<5)it.done=true;
     else if(it.kind==='bump'||it.kind==='hole'){it.done=true;if(v>12){score-=it.kind==='hole'?5:10;v*=.5;api.toast(it.kind==='hole'?'Gunta! -₹5':'Jerk! -₹10',.9);api.tone(120,70,.2,'square',.2);}}
     else if(safe<=0){it.done=true;lives--;safe=1.7;v=Math.min(v,5);api.toast(it.cry,1);api.tone(150,60,.35,'sawtooth',.2);}}
    if(z>14||z<-150||Math.abs(g.position.x)>(it.kind==='cross'?40:it.kind==='animal'?9:14))drop(i);}
   look();hud();
   if(lives<=0)api.end('Ride cancel!',trips+' trips chesav ('+R.name+') · Level '+level(),Math.round(score));
  }};
}});

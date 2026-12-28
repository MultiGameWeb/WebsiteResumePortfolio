Mela.add({id:'rapido',name:'Rapido Ride',color:'#ffd23f',line:'Map lo route chusi passengers ni time ki dimpu',
how:'Map lo neeli line follow avvu.\nJunction daggara ⬅ ⬆ ➡ nokki tippu.\nEdama / kudi tap chesi lane maarchu. SPEED, BRAKE tho vegam.\nPachha chotu dhaatithe ekkutaru, yellow dhaatithe digutaru.\nTime lopu dimpithe bonus. RED signal lo aagu. 3 sarlu guddithe out.\n(Sontha game. Rapido company tho sambandham ledu.)',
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
 const horizon=flat(K.baked(g=>{for(let i=0;i<30;i++){const a=i/30*Math.PI*2;K.ball(g,15+(i%3)*5,i%2?0x7b8fb5:0x8fa3c4,Math.sin(a)*190,-7,Math.cos(a)*190,10).scale.y=.55;}}));scene.add(horizon);

 /* the town: a grid of roads. Heading 0 north, 1 east, 2 south, 3 west */
 const N=5,L=110,H=7,DIR=[[0,-1],[1,0],[0,1],[-1,0]],RIGHT=h=>DIR[(h+1)%4];
 const inside=(i,j)=>i>=0&&j>=0&&i<N&&j<N;
 const ekey=(i,j,d)=>(d%2?'h':'v')+Math.min(i,i+DIR[d][0])+','+Math.min(j,j+DIR[d][1]);
 const world=new THREE.Group();scene.add(world);
 const bag=[];[['main',16],['single',10],['mud',8],['double',6]].forEach(([t,c])=>{for(let k=0;k<c;k++)bag.push(t);});
 for(let k=bag.length-1;k>0;k--){const r=Math.floor(Math.random()*(k+1));[bag[k],bag[r]]=[bag[r],bag[k]];}
 const edges=new Map(),nodes=new Map();
 function buildEdge(type){const g=new THREE.Group(),add=(o,x,z,ry)=>{const c=o.clone();c.position.set(x,c.position.y,-z);if(ry)c.rotation.y=ry;g.add(c);return c;};
  for(let k=0;k<4;k++)add(tiles[type],0,-36+k*TL);
  for(let z=-40,i=0;z<=40;z+=8,i++){
   [-1,1].forEach(s=>{const k=i+(s>0?3:0)+Math.floor(Math.random()*3);
    if(type==='main'||type==='double'){const far=type==='double'&&s>0?17:9.5;add(houses[(k*3)%8],s*(far+(i%3)*.4),z,-s*Math.PI/2);if(i%3===1&&!(type==='double'&&s>0))add(trees[k%3],s*5.9,z+3).scale.setScalar(.85);}
    else if(type==='single'){if(k%3===0)add(houses[k%8],s*9,z,-s*Math.PI/2);else add(trees[k%3],s*(5+(k%2)*1.6),z);}
    else{if(k%4===0)add(hut,s*7.2,z,-s*Math.PI/2);else if(k%4===2)add(hay,s*5.4,z);else add(trees[k%2?2:k%3],s*(5.2+(k%3)),z);}});
   if(i%3===1)add(poleProto,type==='double'?5:(type==='main'?-5.2:-4.2),z);}
  return g;}
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)[1,2].forEach(d=>{const a=i+DIR[d][0],b=j+DIR[d][1];if(!inside(a,b))return;
  const key=ekey(i,j,d),type=key==='v2,2'?'main':bag.pop(),g=buildEdge(type);g.position.set((i+a)*L/2,0,(j+b)*L/2);g.rotation.y=-d*Math.PI/2;world.add(g);edges.set(key,{type,g});});
 const edgeOf=(i,j,d)=>edges.get(ekey(i,j,d));
 /* junctions, with zebra lines, signals, and houses that close the sides with no road */
 const square=flat(K.baked(g=>{K.box(g,14.2,.05,14.2,0x45434f,0,.046,0);}));
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){const g=new THREE.Group();g.position.set(i*L,0,j*L);world.add(g);g.add(square.clone());
  const ways=[0,1,2,3].filter(h=>inside(i+DIR[h][0],j+DIR[h][1])),node={g,ways,lamps:[],signal:ways.length>2&&((i*3+j*5)%7<3||(i===2&&j===2)),off:Math.random()*15,x:i*L,z:j*L};nodes.set(i+','+j,node);
  g.add(flat(K.baked(q=>{ways.forEach(h=>{const half=['main','double'].includes(edgeOf(i,j,h).type)?4.4:3.2;
    for(let x=-half+.5;x<half;x+=1){const a=DIR[h],r=RIGHT(h);K.box(q,h%2?1.8:.5,.02,h%2?.5:1.8,0xfff6e0,a[0]*5.7+r[0]*x,.085,a[1]*5.7+r[1]*x);}});})));
  [0,1,2,3].filter(h=>!ways.includes(h)).forEach(h=>{const a=DIR[h],r=RIGHT(h);[-5,5].forEach((o,k)=>{const c=houses[(i+j+h+k*3)%8].clone();c.position.set(a[0]*13+r[0]*o,c.position.y,a[1]*13+r[1]*o);c.rotation.y=-h*Math.PI/2;g.add(c);});});
  if(node.signal)ways.forEach(from=>{const h=(from+2)%4,a=DIR[h],r=RIGHT(h);[-1,1].forEach(side=>{const post=new THREE.Group();post.position.set(-a[0]*6.8+r[0]*side*5.3,0,-a[1]*6.8+r[1]*side*5.3);post.rotation.y=-h*Math.PI/2;g.add(post);
     K.cyl(post,.1,.12,4.4,0x3a3840,0,2.2,0);K.rbox(post,.6,1.5,.4,.1,0x1d1b22,0,4.6,0);
     [['red',5.05,0xff2b2b],['amber',4.6,0xffb000],['green',4.15,0x25e06a]].forEach(([n,y,c])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.19,12,8),new THREE.MeshBasicMaterial({color:0x2a2730,fog:false}));m.position.set(0,y,.24);m.userData={n,c,axis:h%2};post.add(m);node.lamps.push(m);});});});}
 function sign(text,color){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,512,128);g.lineWidth=10;g.strokeStyle='#fff';g.strokeRect(5,5,502,118);
  let f=74;do{g.font="800 "+f+"px 'Baloo Tammudu 2',sans-serif";f-=4;}while(g.measureText(text).width>470&&f>30);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,70);
  return new THREE.Mesh(new THREE.PlaneGeometry(3.6,.9),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),fog:false}));}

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
 /* where the rider is: on the road that leaves node (i,j) towards d, s metres along it */
 let i=2,j=3,d=0,s=20,arc=null,choice=0,committed=false,turns=[];
 const nextNode=()=>nodes.get((i+DIR[d][0])+','+(j+DIR[d][1]));
 const rem=()=>L-s;
 const options=()=>{const a=i+DIR[d][0],b=j+DIR[d][1];return[3,0,1].filter(r=>{const h=(d+r)%4;return inside(a+DIR[h][0],b+DIR[h][1]);});};
 const fallback=()=>{const o=options();return o.includes(0)?0:o.includes(3)?3:o[0];};
 const straightOn=()=>options().includes(0);
 /* the road type that many metres ahead, going straight; null where the straight road ends */
 function typeAt(ahead){if(ahead<=rem()+H)return edgeOf(i,j,d).type;return straightOn()?edgeOf(i+DIR[d][0],j+DIR[d][1],d).type:null;}
 function pose(){if(arc){const a0=arc.d0*Math.PI/2,f=Math.min(Math.PI/2,arc.u/H),a=a0+arc.sign*f,cx=arc.ex+arc.sign*H*Math.cos(a0),cz=arc.ez+arc.sign*H*Math.sin(a0);
    return{x:cx-arc.sign*H*Math.cos(a),z:cz-arc.sign*H*Math.sin(a),a};}
  return{x:i*L+DIR[d][0]*s,z:j*L+DIR[d][1]*s,a:d*Math.PI/2};}
 /* turn the whole town so the rider is always at the centre, facing forward */
 function placeWorld(){const p=pose(),c=Math.cos(p.a),n=Math.sin(p.a);world.rotation.y=p.a;world.position.set(-(p.x*c+p.z*n),0,p.x*n-p.z*c);horizon.rotation.y=p.a;
  edges.forEach(e=>{e.g.visible=Math.hypot(e.g.position.x-p.x,e.g.position.z-p.z)<240;});nodes.forEach(q=>{q.g.visible=Math.hypot(q.x-p.x,q.z-p.z)<200;});}
 /* the double road has its other side on the right, so lay it along the way we will travel */
 function orient(a,b,h){const e=inside(a+DIR[h][0],b+DIR[h][1])&&edgeOf(a,b,h);if(e&&e.type==='double')e.g.rotation.y=-h*Math.PI/2;}
 function newRoad(){choice=fallback();committed=false;const a=i+DIR[d][0],b=j+DIR[d][1];options().forEach(r=>orient(a,b,(d+r)%4));}

 /* shortest way over the grid with no U turns: the list of headings to take at each junction */
 function findRoute(key){if(ekey(i,j,d)===key&&tOn(i,j,d)>s-4)return{turns:[],end:[i,j,d]};
  const seen=new Set([i+','+j+','+d]);let line=[{i,j,d,path:[]}];
  while(line.length){const after=[];for(const q of line){const a=q.i+DIR[q.d][0],b=q.j+DIR[q.d][1];
     for(let h=0;h<4;h++){if(h===(q.d+2)%4||!inside(a+DIR[h][0],b+DIR[h][1]))continue;const path=[...q.path,h];
      if(ekey(a,b,h)===key)return{turns:path,end:[a,b,h]};const k=a+','+b+','+h;if(!seen.has(k)){seen.add(k);after.push({i:a,j:b,d:h,path});}}}line=after;}
  return{turns:[],end:[i,j,d]};}
 /* goal.t is measured from the west or north end of its road */
 function tOn(a,b,h){return!goal?0:(h===1||h===2)?goal.t:L-goal.t;}
 let end=[2,3,0];
 function reroute(){const r=findRoute(goal.key);turns=r.turns;end=r.end;}
 const cur=()=>committed?{i:i+DIR[d][0],j:j+DIR[d][1],d:(d+choice)%4,s:s-L}:{i,j,d,s};
 const routeDist=()=>{const c=cur();return turns.length?L-c.s+(turns.length-1)*L+tOn(...end):tOn(c.i,c.j,c.d)-c.s;};
 const goalAhead=()=>{const c=cur();if(ekey(c.i,c.j,c.d)===goal.key)return tOn(c.i,c.j,c.d)-c.s;return turns.length===1&&turns[0]===c.d?L-c.s+tOn(...end):null;};
 const items=[],ghosts=[];
 const PLACES=['BUS STAND','GUDI','MARKET','SCHOOL','HOSPITAL','CINEMA HALL','RAILWAY STATION'];
 let lane=0,x=-2.8,score=0,lives=3,v=10,cruise=10,before=10,braking=false,shown=1,safe=0,penalty=false,tick=0,fined=0,trips=0,clock=0,road='main',moved=0;
 let nextRow=30,nextAnimal=45,nextBump=120,onT=3,decoT=1,goal=null,marker=null,timeLeft=null,crossWait=0,crossed=false,wasRed=false,flash=null;
 const level=()=>1+Math.floor(clock/40)+Math.floor(trips/3);
 const top=()=>Math.min(34,19+(level()-1)*3);
 const lanesOf=t=>ROADS[t].lanes;
 function add(it){items.push(it);scene.add(it.g);}
 function drop(k){scene.remove(items[k].g);items.splice(k,1);}
 const nearby=(z,w,except)=>items.filter(o=>o!==except&&o.kind==='vehicle'&&o.own>0&&Math.abs(o.g.position.z-z)<w);
 /* same-way vehicle: a lane is always left open */
 function addVehicle(type,l,z,road){const t=VEH[type],n=lanesOf(road).length,lv=level(),w=Math.max(9,17-lv*1.5);
  if(items.some(o=>o.kind==='vehicle'&&o.own>0&&o.lane===l&&o.g.position.z-z<10&&o.g.position.z-z>-10))return false;
  const by=nearby(z,w);if(by.length>=(lv>1&&n===3?2:1)||(n===3&&new Set([l,...by.map(o=>o.lane)]).size>2))return false;
  const g=K.copy(t.m());g.position.set(lanesOf(road)[l],0,z);
  add({kind:'vehicle',type,g,lane:l,len:t.len,half:t.half,own:FLOW,n,cry:'Dhamm!',swerve:n===3&&lv>=3&&Math.random()<Math.min(.55,.12*lv)});return true;}
 function addOncoming(z){const type=pick(['car','scooter','rick','car','lorry','bus']),t=VEH[type];
  if(items.some(o=>o.own<0&&o.g.position.z-z<16&&o.kind==='vehicle'))return;
  const g=K.copy(t.m());g.rotation.y=Math.PI;g.position.set(1.6,0,z);add({kind:'vehicle',type,g,lane:1,len:t.len,half:t.half,own:-(4+Math.min(6,level())),n:2,cry:'Eduruga dhamm!'});}
 function addDeco(z){const t=VEH[pick(['car','bus','lorry','rick'])],g=K.copy(t.m());g.rotation.y=Math.PI;g.position.set(pick([7.4,10.2]),0,z);add({kind:'deco',g,own:-10,len:0,half:0});}
 function addAnimal(type,z){const a=ANIMALS[type],g=new THREE.Group(),b=K.copy(a.m);b.scale.setScalar(a.s);g.add(b);
  const dir=Math.random()<.5?-1:1,vx=a.v*(1+Math.min(.6,level()*.08))*rand(.85,1.2),eta=-z/Math.max(8,v),x0=clamp(rand(-2.6,2.6)-dir*vx*eta,-6.6,6.6);
  g.position.set(x0,0,z);b.rotation.y=-dir*Math.PI/2;add({kind:'animal',type,g,b,len:type==='dog'?.5:.8,half:a.half,own:0,vx:dir*vx,cry:a.cry});}
 function addBump(z,road){const two=lanesOf(road).length===2,g=K.baked(q=>{const w=two?6.4:8.8;for(let k=0;k<11;k++)K.rbox(q,w/11,.2,.7,.08,k%2?0x222026:0xffd23f,-w/2+w/22+k*w/11,.08,0);});g.position.z=z;add({kind:'bump',g,len:.4,half:9,own:0});}
 function addPothole(z){const g=new THREE.Group();flat(K.cyl(g,.95,.95,.03,0x4a2c1a,0,.075,0,18));flat(K.cyl(g,.55,.55,.03,0x6fb6d9,.15,.09,.1,14));g.position.set(pick(ROADS.mud.lanes),0,z);add({kind:'hole',g,len:.7,half:.8,own:0});}
 function addCross(dir){const type=pick(['car','rick','scooter','bus','lorry']),t=VEH[type],g=K.copy(t.m());g.rotation.y=-dir*Math.PI/2;g.position.set(-dir*22,0,-rem()+dir*2.3);
  add({kind:'cross',type,g,at:moved+rem(),off:dir*2.3,vx:dir*10,len:t.half,half:t.len,own:0,cry:'Cross lo dhamm!'});api.tone(880,880,.12,'square',.1);}
 /* things on the road we are leaving stay where they are in the town for a moment */
 function ghost(obj,time){scene.updateMatrixWorld(true);world.attach(obj);ghosts.push({g:obj,t:time});}
 /* fill the road we are turning into, placed for where we will be after the turn */
 function stock(){const h=(d+choice)%4,a=i+DIR[d][0],b=j+DIR[d][1],type=edgeOf(a,b,h).type,lv=level(),two=lanesOf(type).length===2;
  for(let k=0,z=-rand(30,38);k<1+Math.min(2,lv>>1);k++,z-=rand(20,28))addVehicle(pick(two?['car','rick','scooter']:['car','car','rick','scooter','bus','lorry']),two?0:Math.floor(Math.random()*3),z,type);
  if(two)addOncoming(-rand(72,92));if(Math.random()<.3+lv*.05)addAnimal(pick(['cow','goat','dog']),-rand(60,80));
  items.forEach(it=>{const lx=it.g.position.x,along=H-it.g.position.z,r=it.g.rotation.y;it.ry=r;
   world.add(it.g);it.g.position.set(a*L+DIR[h][0]*along+RIGHT(h)[0]*lx,0,b*L+DIR[h][1]*along+RIGHT(h)[1]*lx);it.g.rotation.y=r-h*Math.PI/2;});}
 function unstock(){placeWorld();scene.updateMatrixWorld(true);items.forEach(it=>{scene.attach(it.g);it.g.rotation.set(0,it.ry,0);it.g.position.y=0;});}

 const phase=q=>{const t=(clock+q.off)%15;return{red:q.signal&&t<6,left:6-t};};
 function lamps(){nodes.forEach(q=>{if(!q.signal||!q.g.visible)return;const p=phase(q);q.lamps.forEach(m=>{const mine=m.userData.axis===d%2,red=mine?p.red:!p.red,left=mine?p.left:(p.red?p.left:15-((clock+q.off)%15));
   const on=red?(left<1.2?'amber':'red'):'green';m.material.color.set(m.userData.n===on?m.userData.c:0x2a2730);});});}

 /* screen pieces: the map, the direction banner and the three turn buttons */
 function el(tag,id){const e=document.createElement(tag);e.className='gameui';e.id=id;document.body.appendChild(e);return e;}
 el('style','r-style').textContent=`
  #r-map{position:fixed;left:10px;top:calc(56px + env(safe-area-inset-top));width:128px;height:128px;border-radius:14px;border:3px solid #fff7e6;box-shadow:0 4px 12px rgba(0,0,0,.4);z-index:1;pointer-events:none}
  #r-nav{position:fixed;left:50%;transform:translateX(-50%);top:calc(196px + env(safe-area-inset-top));max-width:94vw;width:max-content;text-align:center;font:800 17px/1.3 'Baloo Tammudu 2',system-ui,sans-serif;color:#fff;background:#14623f;border-radius:12px;padding:5px 14px;z-index:1;pointer-events:none}
  #r-turns{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(26px + env(safe-area-inset-bottom));display:flex;gap:6px;z-index:1}
  #r-turns button{width:clamp(44px,calc((100vw - 244px)/3),66px);height:62px;border-radius:14px;border:3px solid #fff7e6;background:rgba(28,20,70,.92);color:#fff7e6;font-size:24px;font-weight:800;padding:0;touch-action:none}
  #r-turns button.on{background:#ffb000;color:#1c1446}
  @media (max-height:520px){#r-map{width:96px;height:96px}#r-nav{top:calc(8px + env(safe-area-inset-top));font-size:14px}#r-turns button{height:48px}}
  .screen:not([hidden]) ~ .gameui{visibility:hidden}`;
 const map=el('canvas','r-map'),nav=el('div','r-nav'),pad=el('div','r-turns');map.width=map.height=256;const mg=map.getContext('2d');
 const BTN=[[3,'⬅','Edama tippu'],[0,'⬆','Sidha'],[1,'➡','Kudi tippu']].map(([r,t,name])=>{const b=document.createElement('button');b.type='button';b.id='r-turn'+r;b.textContent=t;b.setAttribute('aria-label',name);
  b.addEventListener('pointerdown',e=>{e.preventDefault();if(options().includes(r)&&!committed){choice=r;api.tone(600,800,.07,'sine',.08);showPad();}});pad.appendChild(b);return{r,b};});
 const showUi=on=>[map,nav,pad].forEach(e=>{e.style.display=on?'':'none';});showUi(false);
 function showPad(){const o=options(),on=!arc&&!committed&&o.length>1&&rem()<=72;pad.style.visibility=on?'':'hidden';BTN.forEach(q=>{q.b.style.visibility=!on||!o.includes(q.r)?'hidden':'';q.b.classList.toggle('on',q.r===choice);});}
 function say(text,color,t){flash={text,color,t};}
 function banner(){const q=nextNode();let text='',color='#14623f';
  const c=items.find(o=>o.kind==='cross'&&!o.done&&o.g.position.z>-45&&o.g.position.z<-1&&o.g.position.x*o.vx<6),p=phase(q),ah=goalAhead();
  if(c){text='⚠ CROSS: '+(c.vx>0?'EDAMA':'KUDI')+' nunchi vehicle';color='#b3261e';}
  else if(p.red&&!arc&&rem()>H&&rem()<80){text='● RED SIGNAL '+Math.ceil(p.left)+'s · BRAKE';color='#b3261e';}
  else if(flash){text=flash.text;color=flash.color;}
  else if(ah!==null&&ah<85&&ah>-2){const names=lanesOf(typeAt(Math.max(0,ah))||'main').length===2?['EDAMA','KUDI']:['EDAMA','MADHYA','KUDI'];text=(goal.kind==='pick'?'Ekkinchu':goal.place)+': '+names[goal.lane]+' lane · '+Math.max(0,Math.round(ah))+' m';color=goal.kind==='pick'?'#14623f':'#9a6b00';}
  else{const at=cur(),k=turns.findIndex((h,n)=>h!==(n?turns[n-1]:at.d));
   if(k<0)text='⬆ SIDHA vellu · '+Math.max(0,Math.round(routeDist()))+' m';
   else{const r=(turns[k]-(k?turns[k-1]:at.d)+4)%4,m=Math.round(Math.max(0,L-at.s+k*L)),way=r===3?'⬅ EDAMA':'➡ KUDI';text=k?'⬆ SIDHA · '+m+' m lo '+way:way+' tippu · '+m+' m';}}
  if(nav.textContent!==text)nav.textContent=text;nav.style.background=color;}
 function drawMap(){const p=pose(),k=256/330,cx=128,cy=176,G=(N-1)*L;
  mg.fillStyle='#d8e6c8';mg.fillRect(0,0,256,256);mg.save();mg.translate(cx,cy);mg.rotate(-p.a);mg.scale(k,k);mg.translate(-p.x,-p.z);mg.lineCap='round';mg.lineJoin='round';
  edges.forEach((e,key)=>{const[a,b]=key.slice(1).split(',').map(Number),h=key[0]==='h';mg.strokeStyle=e.type==='mud'?'#b98a5e':e.type==='single'?'#8b8894':'#5d5a68';mg.lineWidth=e.type==='main'?15:e.type==='double'?19:11;mg.beginPath();mg.moveTo(a*L,b*L);mg.lineTo((a+(h?1:0))*L,(b+(h?0:1))*L);mg.stroke();});
  mg.fillStyle='#e0362c';nodes.forEach(q=>{if(q.signal){mg.beginPath();mg.arc(q.x,q.z,7,0,7);mg.fill();}});
  /* the route */
  const from=cur(),pts=[[p.x,p.z]];let a=from.i,b=from.j,h=from.d;if(committed)pts.push([a*L,b*L]);for(const t of turns){a+=DIR[h][0];b+=DIR[h][1];pts.push([a*L,b*L]);h=t;}
  const t=tOn(a,b,h),gx=a*L+DIR[h][0]*t,gz=b*L+DIR[h][1]*t;pts.push([gx,gz]);
  mg.strokeStyle='#1668e3';mg.lineWidth=10;mg.beginPath();pts.forEach((q,n)=>n?mg.lineTo(q[0],q[1]):mg.moveTo(q[0],q[1]));mg.stroke();mg.restore();
  /* the destination, pinned to the edge of the map when it is far away */
  const dx=gx-p.x,dz=gz-p.z,c=Math.cos(p.a),n=Math.sin(p.a),px=clamp(cx+(dx*c+dz*n)*k,16,240),py=clamp(cy+(-dx*n+dz*c)*k,16,240);
  mg.fillStyle=goal.kind==='pick'?'#12a060':'#ffb000';mg.strokeStyle='#1c1446';mg.lineWidth=5;mg.beginPath();mg.arc(px,py,13,0,7);mg.fill();mg.stroke();
  mg.fillStyle='#e8245f';mg.strokeStyle='#fff';mg.lineWidth=4;mg.beginPath();mg.moveTo(cx,cy-17);mg.lineTo(cx+12,cy+12);mg.lineTo(cx,cy+5);mg.lineTo(cx-12,cy+12);mg.closePath();mg.fill();mg.stroke();}

 /* pickups and drops: drive through the coloured patch */
 function clearMarker(){if(marker){world.remove(marker);marker.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});marker=null;}}
 function makeMarker(){const p=goal.kind==='pick',col=p?0x2ee88a:0xffd23f,g=new THREE.Group();
  const ring=K.put(g,new THREE.TorusGeometry(1.25,.13,8,32),col,0,.19,0);ring.rotation.x=Math.PI/2;ring.material.emissive.set(p?0x0f7a45:0x8a6a00);
  const patch=K.box(g,2.5,.02,8,col,0,.1,0);patch.material.transparent=true;patch.material.opacity=.45;patch.castShadow=false;
  [-1.35,1.35].forEach(a=>K.cyl(g,.07,.07,3.4,0xfff6e0,a,1.7,0));const sg=sign(p?'PASSENGERS':goal.place,p?'#12805a':'#c0392b');sg.scale.setScalar(.9);sg.position.set(0,3.6,0);g.add(sg);
  world.add(g);marker=g;}
 /* stand the marker and the waiting people facing the way we will arrive */
 function seat(){const[a,b,h]=ekey(i,j,d)===goal.key?[i,j,d]:end,t=tOn(a,b,h),lx=lanesOf(goal.type)[goal.lane],r=RIGHT(h),at=(o,off,back)=>{o.position.set(a*L+DIR[h][0]*(t-back)+r[0]*off,0,b*L+DIR[h][1]*(t-back)+r[1]*off);o.rotation.y=-h*Math.PI/2;};
  at(marker,lx,0);if(goal.kind==='pick'){const two=lanesOf(goal.type).length===2,off=two?-4.4:goal.lane===2?5:-5.6;at(crowd,off,0);}}
 function setGoal(kind,place){clearMarker();world.remove(crowd);const lv=level(),lo=kind==='drop'?2:1,hi=kind==='drop'?Math.min(6,3+(lv>>1)):3;
  const keys=[...edges.keys()].filter(k=>k!==ekey(i,j,d)).sort(()=>Math.random()-.5);
  for(const key of keys){goal={kind,key,t:rand(34,76),type:edges.get(key).type,lane:0,place:place||''};const r=findRoute(key);if(r.turns.length>=lo&&r.turns.length<=hi&&r.turns.some((h,n)=>h!==(n?r.turns[n-1]:d)))break;}
  goal.lane=lanesOf(goal.type).length===2?0:pick(kind==='drop'?[0,2]:[0,1,2]);goal.prev=null;reroute();makeMarker();if(kind==='pick')world.add(crowd);seat();
  timeLeft=kind==='drop'?Math.round(routeDist()/12+8+turns.length*1.5):null;}
 function arrive(){api.tone(700,1200,.18);
  if(goal.kind==='pick'){riders.forEach(r=>{r.visible=true;});let p=pick(PLACES);if(p===goal.place)p='GUDI';setGoal('drop',p);api.toast(p+' ki vellali!',1.5);}
  else{riders.forEach(r=>{r.visible=false;});trips++;const base=R.fare+level()*10,late=timeLeft<0,f=late?Math.max(10,base-Math.round(-timeLeft)*5):base+Math.round(timeLeft)*2;score+=f;
   const bye=K.copy(crowd);world.add(bye);const two=lanesOf(goal.type).length===2,r=RIGHT(d),off=two?-4.4:goal.lane===2?5:-5.6,t=tOn(i,j,d);bye.position.set(i*L+DIR[d][0]*t+r[0]*off,0,j*L+DIR[d][1]*t+r[1]*off);bye.rotation.y=-d*Math.PI/2;bye.visible=true;bye.children.forEach(c=>{c.visible=true;});ghosts.push({g:bye,t:5});
   api.toast('+₹'+f+(late?'  ★★★':'  ★★★★★'),1.4);say(late?'Late ayyindi! Fare taggindi':'Time ki dimpav!',late?'#b3261e':'#14623f',2.2);api.cheer();penalty=false;fined=0;setGoal('pick',goal.place);}}

 const money=()=>(score<0?'-₹':'₹')+Math.abs(Math.round(score));
 function hud(){api.score(money());api.$('score').style.color=penalty||score<0?'#ff6b7a':'';
  api.info('Level '+level()+' · '+'♥'.repeat(Math.max(0,lives))+'\n'+ROADS[road].name+' · '+Math.round(v*2.7)+' km/h\n📍 '+Math.max(0,Math.round(routeDist()))+' m'+(timeLeft===null?'':timeLeft>=0?' · ⏱ '+Math.ceil(timeLeft)+'s':' · LATE '+Math.ceil(-timeLeft)+'s')+(penalty?'\nDROP miss! -₹'+Math.round(fined):''));
  banner();showPad();drawMap();}
 const turn=dir=>{lane=clamp(lane+dir,0,lanesOf(road).length-1);api.tone(500,650,.05,'sine',.06);};
 function look(){const c=ride==='bike'?[3.9,5.6,1.35]:ride==='auto'?[4.7,7.2,1.25]:[5.6,7.4,1.1];camera.position.set(x*.65,c[0]+(road==='mud'?Math.sin(moved*1.7)*.05*Math.min(1,v/10):0),c[1]);camera.lookAt(x*.5,c[2],-6);}
 /* the first passengers wait straight ahead */
 newRoad();goal={kind:'pick',key:ekey(i,j,d),t:30,type:'main',lane:0,place:'',prev:null};makeMarker();world.add(crowd);seat();placeWorld();look();

 return{scene,camera,choose(id){world.remove(crowd);choose(id);world.add(crowd);seat();look();},resize(){api.fit(camera,55,50);},
  start(){showUi(true);hud();api.toast('Map chudu!',1.4);},
  buttons:[{id:'brake',label:'BRAKE',color:'#e8245f',side:'l'},{id:'gas',label:'SPEED',color:'#14936a',side:'r'}],
  up(p,dr){const dx=p.x-dr.sx;turn(Math.abs(dx)>30?Math.sign(dx):(p.x<innerWidth/2?-1:1));},
  key(c){if(c==='ArrowLeft')turn(-1);if(c==='ArrowRight')turn(1);const r={KeyA:3,KeyW:0,KeyD:1}[c];if(r!==undefined&&!committed&&options().includes(r))choice=r;},
  items,nodes,phase,get lane(){return lane;},set lane(l){lane=clamp(l,0,lanesOf(road).length-1);},
  get goal(){return{kind:goal.kind,lane:goal.lane,dist:routeDist(),ahead:goalAhead(),place:goal.place};},
  get nav(){return{i,j,d,s,rem:rem(),arc:!!arc,committed,choice,options:options(),turns:turns.slice(),next:nextNode()};},
  steer(r){if(!committed&&options().includes(r))choice=r;},typeAt,
  get speed(){return v;},get score(){return score;},get penalty(){return penalty;},get lives(){return lives;},get level(){return level();},get road(){return road;},get moved(){return moved;},get x(){return x;},get timeLeft(){return timeLeft;},get trips(){return trips;},get aboard(){return riders.filter(r=>r.visible).length;},
  update(dt){
   clock+=dt;if(safe>0)safe-=dt;if(flash&&(flash.t-=dt)<=0)flash=null;if(timeLeft!==null)timeLeft-=dt;
   const lv=level(),brake=api.held.has('brake')||api.held.has('ArrowDown'),gas=api.held.has('gas')||api.held.has('ArrowUp');
   if(lv>shown){shown=lv;cruise=Math.min(top(),cruise+2);api.toast('Level '+lv+'! Traffic perigindi',1.6);api.tone(500,1000,.3);}
   if(brake&&!braking)before=Math.max(10,cruise);braking=brake;
   if(brake)cruise=Math.max(0,Math.min(cruise,v)-24*dt);else if(gas)cruise=Math.min(top(),cruise+8*dt);
   const want=Math.min(cruise,top()*(ROADS[road].slow||1),arc?13:99),rate=want<v?32:11;v+=clamp(want-v,-rate*dt,rate*dt);const move=v*dt;moved+=move;
   for(let k=ghosts.length-1;k>=0;k--)if((ghosts[k].t-=dt)<=0){world.remove(ghosts[k].g);ghosts.splice(k,1);}
   /* drive along the road, through or around the junction */
   if(arc){arc.u+=move;if(arc.u>=H*Math.PI/2){const over=arc.u-H*Math.PI/2;i=arc.i;j=arc.j;d=arc.d;s=H+over;arc=null;unstock();newRoad();}}
   else{s+=move;
    if(!committed&&s>=L-H){committed=true;const q=nextNode(),p=phase(q),o=options();
     if(p.red&&p.left>.3&&v>2){score-=25;api.toast('Red signal! -₹25',1.3);api.tone(200,100,.4,'square',.18);}
     const h=(d+choice)%4;
     if(turns.length){if(h===turns[0]){turns.shift();if(o.length>1){say('✔ Good! Map direction lo vellutunnav','#14623f',1.8);api.tone(700,1000,.15);}}
       else{const a=i+DIR[d][0],b=j+DIR[d][1],keep=[i,j,d,s];i=a;j=b;d=h;s=0;reroute();[i,j,d,s]=keep;say('✖ Wrong route! Time ekkuva padutundi','#b3261e',2.6);api.tone(220,140,.35,'square',.15);}}
     if(choice){const a=i+DIR[d][0],b=j+DIR[d][1];arc={d0:d,d:h,i:a,j:b,sign:choice===1?1:-1,u:s-(L-H),ex:i*L+DIR[d][0]*(L-H),ez:j*L+DIR[d][1]*(L-H)};
      if(lanesOf(edgeOf(a,b,h).type).length===2)lane=0;
      items.forEach(it=>ghost(it.g,2.2));items.length=0;stock();}}
    if(!arc&&s>=L){i+=DIR[d][0];j+=DIR[d][1];s-=L;newRoad();crossed=false;}}
   if(arc)crossed=false;
   placeWorld();
   const now=edgeOf(i,j,d).type;if(now!==road){const n=lanesOf(now).length;if(n!==lanesOf(road).length)lane=n===2?0:lane;road=now;api.toast(ROADS[road].name,1);}
   const LN=lanesOf(road);lane=Math.min(lane,LN.length-1);
   x+=(LN[lane]-x)*Math.min(1,dt*10);me.position.x=x;me.rotation.z=(x-LN[lane])*(ride==='bike'?.13:.03)-(arc&&ride==='bike'?arc.sign*.22:0);me.rotation.y=(x-LN[lane])*.07;me.position.y=Math.abs(Math.sin(moved*1.3))*(road==='mud'?.09:.018);me.visible=safe<=0||Math.floor(clock*12)%2===0;K.spin(me.userData.v,move);
   /* the next pickup or drop */
   if(!arc){const here=ekey(i,j,d)===goal.key,ah=here?tOn(i,j,d)-s:null;
    if(here&&Math.abs(ah)<4.2&&Math.abs(x-lanesOf(goal.type)[goal.lane])<1.3)arrive();
    else if(here&&ah<-6&&goal.prev!==null&&goal.prev>=-6){api.tone(300,120,.3,'sawtooth',.15);goal.prev=ah;
     if(goal.kind==='drop'){if(!penalty){penalty=true;tick=0;}api.toast(goal.place+' daatipoyav!',1.4);}else api.toast('Daatipoyav! Round vesi ra',1.4);
     reroute();seat();}
    else goal.prev=ah;}
   seat();
   if(penalty){tick+=dt;if(tick>=1){tick-=1;const f=4+level()*2;score-=f;fined+=f;api.tone(220,180,.08,'square',.08);}}
   lamps();
   if(!arc){
    /* red light: cross traffic; no light: sometimes someone crosses anyway */
    const q=nextNode(),p=phase(q),sides=[3,1].filter(r=>options().includes(r)).map(r=>r===3?1:-1),to=rem();
    if(q.signal){if(p.red&&p.left>2.5&&to<60&&to>12&&sides.length&&(crossWait-=dt)<=0){crossWait=Math.max(.8,1.6-lv*.12);addCross(pick(sides));}
     if(wasRed&&!p.red&&to<30&&v<9){cruise=Math.max(cruise,before);say('GREEN! Vellu','#14623f',1.2);api.tone(600,900,.2);}wasRed=p.red;}
    else{wasRed=false;if(!crossed&&to<=10*Math.max(8,v)/10+14&&to>12&&sides.length){crossed=true;if(Math.random()<Math.min(.7,.25+lv*.08))addCross(pick(sides));}}
    /* traffic grows with every level */
    const rel=Math.max(0,v-FLOW)*dt,ahead=typeAt(95),two=ahead&&ROADS[ahead].two,atJunction=Math.abs(95-rem())<14,ga=goalAhead(),stopNear=ga!==null&&Math.abs(ga-95)<14,redNear=p.red&&to<60;
    nextRow-=rel;nextAnimal-=move;nextBump-=move;
    if(nextRow<=0){const gap=Math.max(11,31-lv*4);nextRow=gap+rand(0,5);
     if(ahead&&!atJunction&&!stopNear){const type=pick(['car','car','rick','scooter','bus','lorry']);
      if(two){addVehicle(type==='bus'?'rick':type,0,-95,ahead);nextRow=Math.max(30,nextRow+10);}
      else{const l=Math.floor(Math.random()*3);if(addVehicle(type,l,-95,ahead)&&lv>=2&&Math.random()<Math.min(.8,(lv-1)*.22)){addVehicle(pick(['car','rick','scooter','lorry']),(l+1+Math.floor(Math.random()*2))%3,-95-rand(0,3),ahead);nextRow=Math.max(16,nextRow);}}}}
    const held=lane===0&&v<10&&items.some(o=>o.kind==='vehicle'&&o.own>0&&o.lane===0&&o.g.position.z<0&&o.g.position.z>-18);
    if(two&&ROADS[road].two&&!held&&!redNear&&(onT-=dt)<=0){onT=Math.max(2.4,rand(4.5,6)-lv*.6);if(!atJunction&&!stopNear)addOncoming(-105);}
    if(ahead==='double'&&(decoT-=dt)<=0){decoT=rand(.8,1.8);addDeco(-100);}
    if(nextAnimal<=0){nextAnimal=Math.max(24,rand(48,70)-lv*5)*(ahead==='mud'?.7:1);
     if(ahead&&!atJunction){addAnimal(lv<2?pick(['cow','cow','goat','dog']):pick(['cow','goat','dog','dog','buffalo']),-85);if(lv>=4&&Math.random()<.35)addAnimal('goat',-91);}}
    if(nextBump<=0){nextBump=ahead==='mud'?rand(28,50):rand(170,260)-Math.min(90,lv*12);if(ahead&&!atJunction&&!stopNear){if(ahead==='mud')addPothole(-90);else if(lv>=2)addBump(-90,ahead);else nextBump=60;}}
    /* slower traffic waits at a red light, and behind those already waiting */
    const stop=to-H;items.filter(o=>o.kind==='vehicle'&&o.own>0).sort((a,b)=>a.g.position.z-b.g.position.z).forEach(o=>{const at=-o.g.position.z;o.wait=p.red&&Math.abs(at-stop+o.len)<1.5;});
    items.forEach(o=>{if(o.kind==='vehicle'&&o.own>0&&!o.wait)o.wait=items.some(f=>f.wait&&f.lane===o.lane&&o.g.position.z-f.g.position.z>0&&o.g.position.z-f.g.position.z<o.len+f.len+2.5);});
    /* move everything and check for knocks */
    for(let k=items.length-1;k>=0;k--){const it=items[k],g=it.g,own=it.wait?0:it.own;
     if(it.kind==='cross'){g.position.z=moved-it.at+it.off;g.position.x+=it.vx*dt;K.spin(g,Math.abs(it.vx)*dt);}
     else{g.position.z+=(it.kind==='vehicle'&&it.own>0&&g.position.z>it.len+R.len?Math.max(3,v-own):v-own)*dt;K.spin(g,Math.abs(own)*dt);}
     if(it.kind==='animal'){g.position.x+=it.vx*dt;K.walk(it.b,clock*(5+Math.abs(it.vx)*2.4)+k,.45);}
     if(it.kind!=='cross'&&it.kind!=='deco'&&-g.position.z>rem()+H&&!straightOn()){drop(k);continue;}
     if(it.kind==='vehicle'&&it.own>0){const type=typeAt(Math.max(0,-g.position.z))||road,n=lanesOf(type).length;
      if(n!==it.n){if(g.position.z<-25){drop(k);continue;}it.lane=n===2?0:Math.min(it.lane,n-1);it.n=n;}
      if(it.swerve&&g.position.z>-48){it.swerve=false;const to2=it.lane===1?pick([0,2]):1,by=nearby(g.position.z,Math.max(9,17-lv*1.5),it);if(n===3&&!by.some(o=>o.lane===to2)&&new Set([to2,...by.map(o=>o.lane)]).size<=2){it.lane=to2;it.blink=1.6;}}
      g.position.x+=clamp(lanesOf(type)[it.lane]-g.position.x,-2.8*dt,2.8*dt);if(it.blink>0){it.blink-=dt;g.visible=Math.floor(clock*9)%3!==0;}else g.visible=true;}
     const z=g.position.z;
     if(!it.done&&it.kind!=='deco'&&Math.abs(z)<it.len+R.len&&Math.abs(g.position.x-x)<it.half+R.half){
      if(it.kind==='animal'&&v<5)it.done=true;
      else if(it.kind==='bump'||it.kind==='hole'){it.done=true;if(v>12){score-=it.kind==='hole'?5:10;v*=.5;api.toast(it.kind==='hole'?'Gunta! -₹5':'Jerk! -₹10',.9);api.tone(120,70,.2,'square',.2);}}
      else if(safe<=0){it.done=true;lives--;safe=1.7;v=Math.min(v,5);api.toast(it.cry,1);api.tone(150,60,.35,'sawtooth',.2);}}
     if(z>14||z<-150||Math.abs(g.position.x)>(it.kind==='cross'?40:it.kind==='animal'?9:14))drop(k);}}
   look();hud();
   if(lives<=0){showUi(false);api.end('Ride cancel!',trips+' trips chesav ('+R.name+') · Level '+level(),Math.round(score));}
  }};
}});

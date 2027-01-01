Mela.add({id:'rapido',name:'Rapido Ride',color:'#ffd23f',line:'Pedda roads, signals, traffic police, X Y junctions',
how:'Junction daggara ◀ leda ▶ okka sari nokku: bandi turn teesukuntundi.\nMadhyalo ◀ ▶ tho lane maarchu.\nSPEED, BRAKE. VENAKKI tho reverse, U TURN tho venakki thippu.\nMap lo neeli line follow avvu. RED signal, police aapithe aagu.\nPachha chotu dhaatithe ekkutaru, yellow dhaatithe digutaru.\n3 sarlu guddithe out.\n(Sontha game. Rapido company tho sambandham ledu.)',
choices:[{id:'bike',label:'Bike · 1 passenger'},{id:'auto',label:'Auto · 3 passengers'},{id:'car',label:'Car · 4 passengers'}],
create(api){
 const {clamp,rand}=api,K=Kit,V=K.V,pick=a=>a[Math.floor(Math.random()*a.length)];
 const scene=api.stage(0x4f8ee6,0xffe3b8,0x93a866),camera=new THREE.PerspectiveCamera(55,1,.1,500);
 K.shadows(scene,-8);
 const horizon=K.baked(g=>{for(let i=0;i<30;i++){const a=i/30*Math.PI*2;K.ball(g,15+(i%3)*5,i%2?0x7b8fb5:0x8fa3c4,Math.sin(a)*195,-7,Math.cos(a)*195,10).scale.y=.55;}});horizon.castShadow=false;scene.add(horizon);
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
 const world=new THREE.Group();scene.add(world);
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 /* headings are clockwise from north (-z) */
 const dirOf=h=>({x:Math.sin(h),z:-Math.cos(h)}),rightOf=h=>({x:Math.cos(h),z:Math.sin(h)});

 /* lanes: distances from the middle for traffic (it keeps left). use: where the rider may drive; home: the usual one */
 const TYPES={
  main:{name:'MAIN ROAD',half:8.6,lanes:[2.1,6.2],use:[-6.2,-2.1,2.1,6.2],home:1},
  double:{name:'DOUBLE ROAD',half:10,lanes:[3.2,7.2],use:[-7.2,-3.2],home:1},
  single:{name:'SINGLE ROAD',half:4.6,lanes:[2.2],use:[-2.2,2.2],home:0},
  mud:{name:'MATI ROAD',half:4.4,lanes:[2.1],use:[-2.1,2.1],home:0,slow:.75}};
 const AT={A:[0,0],B:[150,0],C:[310,0],D:[460,0],Y1:[150,130],G:[310,150],H:[460,150],I:[0,300],J:[150,300],K:[310,290],L:[460,300],M:[0,450],N:[150,450],Y2:[310,360],S:[240,450],T:[380,450],P:[460,450]};
 const ROADS=[['A','B','main'],['B','C','main'],['C','D','main'],['A','I','single'],['I','M','single'],['B','Y1','double'],['Y1','I','single'],['Y1','G','single'],['C','G','single'],['G','H','main'],['G','K','single'],
  ['D','H','double'],['H','L','double'],['L','P','double'],['I','J','main'],['J','K','main'],['K','L','main'],['J','N','mud'],['K','Y2','single'],['Y2','S','mud'],['Y2','T','mud'],['M','N','double'],['N','S','mud'],['S','T','single'],['T','P','single']];
 const nodes={},edges=[];
 for(const id in AT)nodes[id]={id,x:AT[id][0],z:AT[id][1],out:[]};
 ROADS.forEach(([a,b,type])=>{const A=nodes[a],B=nodes[b],len=Math.hypot(B.x-A.x,B.z-A.z),h=Math.atan2(B.x-A.x,A.z-B.z),e={type,T:TYPES[type],len};
  const f={e,from:A,to:B,h,len},r={e,from:B,to:A,h:wrap(h+Math.PI),len};f.rev=r;r.rev=f;e.f=f;A.out.push(f);B.out.push(r);edges.push(e);});
 /* how far each road stops short of its junction: sharper angles need more room */
 Object.values(nodes).forEach(n=>n.out.forEach(o=>{let t=9;n.out.forEach(p=>{const a=Math.abs(wrap(p.h-o.h));if(p!==o&&a<2.9)t=Math.max(t,(p.e.T.half+o.e.T.half*Math.cos(a))/Math.sin(a)+3);});o.trim=Math.min(t,34);}));
 const pos=(d,s,o)=>{const a=dirOf(d.h),r=rightOf(d.h);return{x:d.from.x+a.x*s+r.x*o,z:d.from.z+a.z*s+r.z*o};};

 /* the road surfaces */
 edges.forEach(e=>{const d=e.f,T=e.T,L=d.len-d.trim-d.rev.trim,w=T.half,type=e.type;
  const m=K.baked(g=>{const B=(bw,bh,bd,c,x,y,z)=>K.box(g,bw,bh,bd,c,x,y,z);
   const dashes=(x,c,step,dl)=>{for(let z=-L/2+5;z<L/2-6;z+=step)B(.18,.02,dl,c,x,.075,z);};
   if(type==='mud'){B(w*2,.08,L,0x9a6540,0,.02,0);[-3,-1.2,1.2,3].forEach(x=>B(.35,.02,L,0x7c4e30,x,.065,0));for(let i=0;i<L/3;i++)K.ball(g,.07+(i%3)*.03,0x8a7a6a,((i*37)%80)/10-4,.08,-L/2+((i*53)%Math.floor(L*10))/10,6);}
   else{B(w*2,.08,L,0x43414d,0,.02,0);[-w+.35,w-.35].forEach(x=>B(.18,.02,L,0xfff6e0,x,.07,0));
    if(type==='single')dashes(0,0xffd23f,6,3);
    if(type==='main'){[-.24,.24].forEach(x=>B(.16,.02,L-9,0xffd23f,x,.07,0));[-4.15,4.15].forEach(x=>dashes(x,0xfff6e0,7,3));}
    if(type==='double'){B(2,.44,L-10,0xcfc6b8,0,.23,0);[-1,1].forEach(s=>B(.2,.46,L-10,0xffd23f,s,.23,0));for(let z=-L/2+8;z<L/2-7;z+=5)K.ball(g,.65,Math.floor(z)%2?0x3da35d:0x2f8a4f,0,.9,z,9);[-5.2,5.2].forEach(x=>dashes(x,0xfff6e0,7,3));}
    [-1,1].forEach(s=>{B(2.6,.22,L,0xc4b6a6,s*(w+1.3),.09,0);for(let z=-L/2+1;z<L/2;z+=2.4)B(.24,.25,1.2,0x2b2830,s*(w+.12),.1,z);});
    /* zebra crossings, and a stop line on the side that arrives */
    [-1,1].forEach(end=>{const z=end*(L/2-2);for(let x=-w+1;x<w-.6;x+=1.4)B(.7,.02,2.6,0xfff6e0,x,.085,z);const from=type==='double'?1.3:.1;B(w-from-.3,.02,.45,0xfff6e0,end*(from+w)/2,.085,end*(L/2-4.4));});}});
  const p=pos(d,d.trim+L/2,0);m.position.set(p.x,0,p.z);m.rotation.y=-d.h;m.castShadow=false;world.add(m);});
 /* junctions of any shape */
 Object.values(nodes).forEach(n=>{const o=[...n.out].sort((a,b)=>a.h-b.h),pts=[],mud=o.every(d=>d.e.type==='mud');
  o.forEach((d,i)=>{const w=d.e.T.half,c=dirOf(d.h),r=rightOf(d.h),cx=n.x+c.x*(d.trim+.4),cz=n.z+c.z*(d.trim+.4),next=o[(i+1)%o.length];pts.push([cx-r.x*w,cz-r.z*w],[cx+r.x*w,cz+r.z*w]);
   let gap=next.h-d.h;if(gap<=0)gap+=Math.PI*2;if(gap>2.6){const v=dirOf(d.h+gap/2),k=Math.max(w,next.e.T.half)*(gap>4?1.4:1);pts.push([n.x+v.x*k,n.z+v.z*k]);}});
  const shape=new THREE.Shape();pts.forEach((p,i)=>i?shape.lineTo(p[0],-p[1]):shape.moveTo(p[0],-p[1]));const geo=new THREE.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);
  K.put(world,geo,mud?0x9a6540:0x43414d,0,.05,0).castShadow=false;});

 /* buildings, trees and poles along every road, never on another road */
 const houses=[0,1,2,3,4,5,6,7].map(K.house),trees=[K.tree(0),K.tree(1),K.palm()],poleProto=K.pole();
 const hut=K.baked(g=>{K.cyl(g,1.5,1.6,1.8,0xd9a86c,0,.9,0,14);K.put(g,new THREE.ConeGeometry(2.3,1.7,14),0xb8923f,0,2.65,0);K.put(g,new THREE.ConeGeometry(1.6,1,14),0xc9a44c,0,3.25,0);K.box(g,.7,1.2,.2,0x5a3320,0,.6,1.55);});
 const hay=K.baked(g=>{K.cyl(g,.3,1.2,1.6,0xd9b23f,0,.8,0,10);K.ball(g,.3,0xc9a02f,0,1.6,0,8);});
 const clearOf=(x,z,margin,skip)=>edges.every(e=>{if(e===skip)return true;const a=e.f.from,b=e.f.to,dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)>e.T.half+margin;});
 const chunks=new Map(),taken=[];
 function place(proto,x,z,ry,scale,room){if(taken.some(q=>Math.hypot(q[0]-x,q[1]-z)<room+q[2]))return;taken.push([x,z,room]);
  const key=Math.floor(x/60)+','+Math.floor(z/60);let c=chunks.get(key);if(!c){c={g:new THREE.Group(),x:(Math.floor(x/60)+.5)*60,z:(Math.floor(z/60)+.5)*60};world.add(c.g);chunks.set(key,c);}
  const o=proto.clone();o.position.set(x,0,z);o.rotation.y=ry;o.scale.setScalar(scale);c.g.add(o);}
 edges.forEach((e,n)=>{const d=e.f,w=e.T.half,type=e.type,town=type==='main'||type==='double';
  for(let s=4,i=n;s<d.len-3;s+=10,i++)[-1,1].forEach(side=>{const k=i+(side>0?3:0),ry=Math.atan2(-side*Math.cos(d.h),-side*Math.sin(d.h));
   const at=(off,margin)=>{const p=pos(d,s,side*off);return clearOf(p.x,p.z,margin)?p:null;};let p;
   if(town||(type==='single'&&k%3!==1)){if((p=at(w+6,4.4)))place(houses[(k*3)%8],p.x,p.z,ry,type==='single'?1.05:1.3,2.3);if(town&&k%4===0&&(p=at(w+3,2.4)))place(trees[k%3],p.x,p.z,0,.8,.6);}
   else if(type==='mud'&&k%4===0){if((p=at(w+6,4)))place(hut,p.x,p.z,ry,1.3,2.6);}
   else if(type==='mud'&&k%4===2){if((p=at(w+3,2)))place(hay,p.x,p.z,0,1,1.2);}
   else if((p=at(w+3.4+(k%3),2.4)))place(trees[k%2?2:k%3],p.x,p.z,k,1.1,.9);
   if(!town&&k%3===0&&(p=at(w+11,5)))place(trees[(k+1)%3],p.x,p.z,k,1,1);});
  if(type!=='mud')for(let s=d.trim+6;s<d.len-d.rev.trim-4;s+=34){const p=pos(d,s,-(w+2.2));if(clearOf(p.x,p.z,1.5,e))place(poleProto,p.x,p.z,-d.h,1,.3);}});

 /* signals and traffic police */
 let clock=0;
 const SIGNAL=['G','K','I','H','C'],POLICE=['J','B','Y1','L'],lampGeo=new THREE.SphereGeometry(.34,14,10);
 Object.values(nodes).forEach((n,k)=>{n.signal=SIGNAL.includes(n.id);n.police=POLICE.includes(n.id);n.off=(k*5.3)%17;n.lamps=[];
  n.groups=[];n.out.forEach(d=>{const g=n.groups.find(q=>q.length===1&&Math.abs(wrap(q[0].h-d.h))>2.7);if(g)g.push(d);else n.groups.push([d]);});
  if(n.signal)n.out.forEach(d=>{const w=d.e.T.half,p=pos(d,d.trim+4,w+1.2),arm=w*(d.e.type==='main'||d.e.type==='double'?.75:1),post=new THREE.Group();post.position.set(p.x,0,p.z);post.rotation.y=Math.PI-d.h;world.add(post);
   K.cyl(post,.14,.18,6.6,0x3a3840,0,3.3,0,9);K.box(post,arm,.16,.16,0x3a3840,arm/2,6.4,0);
   [[arm,6.2,1],[0,3.4,.7]].forEach(([x,y,size])=>{const h=new THREE.Group();h.position.set(x,y,0);h.scale.setScalar(size);post.add(h);K.rbox(h,.9,2.4,.5,.15,0x1d1b22,0,0,0);
    [['red',.75,0xff2b2b],['amber',0,0xffb000],['green',-.75,0x25e06a]].forEach(([name,dy,c])=>{const m=new THREE.Mesh(lampGeo,new THREE.MeshBasicMaterial({color:0x2a2730,fog:false}));m.position.set(0,dy,.3);h.add(m);n.lamps.push({m,name,c,out:d});});});});
  if(n.police){const p=new THREE.Group();p.position.set(n.x,0,n.z);world.add(p);K.cyl(p,.8,.95,.5,0xfff6e0,0,.3,0,18);[.18,.42].forEach(y=>K.cyl(p,.97,.97,.1,0xe02a2a,0,y,0,18));
   K.cyl(p,.07,.07,5.6,0x8a8580,.62,2.8,.3,8);for(let q=0;q<8;q++)K.put(p,new THREE.ConeGeometry(1.7,.75,4,1,true,q*Math.PI/4,Math.PI/4),q%2?0xffffff:0xe02a2a,.62,5.75,.3).material.side=THREE.DoubleSide;
   const man=K.human({shirt:0xffffff,pant:0x8a7440});man.scale.setScalar(1.65);man.position.y=.55;p.add(man);const paddle=K.put(man.userData.arms[1],new THREE.CylinderGeometry(.3,.3,.06,16),0xe02a2a,.2,-.86,-.04);paddle.rotation.x=Math.PI/2;K.cyl(man,.25,.29,.16,0xffffff,0,2.32,0,14);K.cyl(man,.3,.3,.04,0x1d1922,0,2.25,-.04,14);K.box(man,.5,.09,.34,0xe8245f,0,1.16,0);n.cop=man;}});
 /* what a road arriving at this junction is shown: out is that road's direction leaving the junction */
 function light(n,out){if(!n.signal&&!n.police)return null;const G=n.groups.length,slot=n.police?6.5:6,green=n.police?5.5:4.6,t=(clock+n.off)%(G*slot),idx=Math.floor(t/slot),tin=t-idx*slot,g=n.groups.findIndex(q=>q.includes(out));
  if(g===idx&&tin<green)return{s:'green',left:green-tin};if(g===idx&&!n.police)return{s:'amber',left:slot-tin};return{s:'red',left:((g-idx+G)%G||G)*slot-tin};}

 /* pot holes and speed breakers */
 const traps=[];
 edges.forEach((e,n)=>{const d=e.f,lo=d.trim+10,hi=d.len-d.rev.trim-10;if(hi-lo<14)return;
  if(e.type==='mud')for(let k=0;k<3;k++){const s=rand(lo,hi),o=pick([-2.1,2.1]),p=pos(d,s,o),g=new THREE.Group();K.cyl(g,1,1,.03,0x4a2c1a,0,.09,0,18).castShadow=false;K.cyl(g,.6,.6,.03,0x6fb6d9,.15,.105,.1,14).castShadow=false;g.position.set(p.x,0,p.z);world.add(g);traps.push({x:p.x,z:p.z,h:d.h,len:.8,half:.9,hole:true,used:0});}
  else if(e.type==='single'&&n%2){const s=rand(lo,hi),p=pos(d,s,0),g=K.baked(q=>{for(let k=0;k<12;k++)K.rbox(q,e.T.half/6,.22,.8,.08,k%2?0x222026:0xffd23f,-e.T.half+e.T.half/12+k*e.T.half/6,.08,0);});g.position.set(p.x,0,p.z);g.rotation.y=-d.h;world.add(g);traps.push({x:p.x,z:p.z,h:d.h,len:.5,half:e.T.half,used:0});}});

 /* a path through a junction: a smooth curve from one road into the next */
 function makePath(a,sa,oa,b,sb,ob){const p0=pos(a,sa,oa),p3=pos(b,sb,ob),k=Math.hypot(p3.x-p0.x,p3.z-p0.z)*.42,u=dirOf(a.h),v=dirOf(b.h),p1={x:p0.x+u.x*k,z:p0.z+u.z*k},p2={x:p3.x-v.x*k,z:p3.z-v.z*k},pts=[],cum=[0];
  for(let i=0;i<=24;i++){const t=i/24,q=1-t;pts.push({x:q*q*q*p0.x+3*q*q*t*p1.x+3*q*t*t*p2.x+t*t*t*p3.x,z:q*q*q*p0.z+3*q*q*t*p1.z+3*q*t*t*p2.z+t*t*t*p3.z});if(i)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));}
  return{pts,cum,len:cum[24],out:b,endS:sb,endOff:ob,rel:wrap(b.h-a.h),node:a.to};}
 function along(path,u){const c=path.cum;let i=1;while(i<c.length-1&&c[i]<u)i++;const a=path.pts[i-1],b=path.pts[i],f=clamp((u-c[i-1])/(c[i]-c[i-1]||1),0,1);
  return{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,h:Math.atan2(b.x-a.x,a.z-b.z)};}

 /* where the rider is: anywhere on the roads, steered by hand */
 const start=nodes.I.out.find(o=>o.to===nodes.J);
 let px,pz,h=start.h,v=0,cruise=0,camYaw=start.h;
 {const p=pos(start,start.trim+6,-2.1);px=p.x;pz=p.z;}
 const riderPose=()=>({x:px,z:pz,h});
 /* reach: where a junction begins on its roads. open: the paved area in its middle */
 Object.values(nodes).forEach(n=>{n.reach=Math.min(18,Math.max(...n.out.map(o=>o.trim)));n.open=Math.max(...n.out.map(o=>o.e.T.half))+6;});
 function project(e,x,z){const a=e.f.from,b=e.f.to,dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(e.len*e.len),0,1),qx=a.x+dx*t,qz=a.z+dz*t;
  return{e,s:t*e.len,x:qx,z:qz,d:Math.hypot(x-qx,z-qz),o:(x-a.x)*Math.cos(e.f.h)+(z-a.z)*Math.sin(e.f.h)};}
 const junctionAt=()=>Object.values(nodes).find(n=>Math.hypot(px-n.x,pz-n.z)<n.reach);
 /* the road we are on, facing the way we face: s along it, o to its right */
 const on={q:start,s:start.trim+6,o:-2.1};
 function locate(){if(!junctionAt()){let best=null,score=1e9;edges.forEach(e=>{const p=project(e,px,pz);if(p.d>e.T.half+4)return;const k=Math.max(0,p.d-e.T.half)*3+p.d*.2+Math.abs(Math.sin(h-e.f.h))*8-(e===on.q.e?1:0);if(k<score){score=k;best=p;}});
    if(best){const face=Math.cos(h-best.e.f.h);if(best.e!==on.q.e)on.q=face>=0?best.e.f:best.e.f.rev;else if(Math.cos(h-on.q.h)<-.35)on.q=on.q.rev;}}
  else if(Math.cos(h-on.q.h)<-.8)on.q=on.q.rev;
  const p=project(on.q.e,px,pz),fwd=on.q===on.q.e.f;on.s=fwd?p.s:on.q.len-p.s;on.o=fwd?p.o:-p.o;}

 /* steering */
 let jn=null,laneFree=false,turnBack=null,bumped=0,queued=null,path=null,pressed=0,waiting=false;
 function uTurn(){if(turnBack||state.over)return;queued=path=null;const r=clamp(on.o<0?-on.o:3,2.4,7.5);turnBack={h0:h,cx:px+Math.cos(h)*r,cz:pz+Math.sin(h)*r,r,f:0};api.tone(500,800,.2);}
 /* turning at junctions: one press picks the road, the ride drives the curve by itself */
 const ahead=()=>{const n=on.q.to;return{n,along:(n.x-px)*Math.sin(on.q.h)-(n.z-pz)*Math.cos(on.q.h)};};
 const exits=n=>n.out.filter(o=>o!==on.q.rev).map(o=>({o,a:wrap(o.h-on.q.h)}));
 function roadOn(n,side){const list=exits(n).filter(q=>q.a*side>.35),next=route&&route.list[1];if(!list.length)return null;
  return(list.find(q=>q.o===next)||list.sort((a,b)=>Math.abs(Math.abs(a.a)-1.57)-Math.abs(Math.abs(b.a)-1.57))[0]).o;}
 function press(side){if(turnBack||path)return;const{n,along}=ahead();if(along<-5||along>n.reach+28)return;
  /* the pickup or drop is still ahead on this road: the button is for the lane */
  if(goal&&on.q.e===goal.e&&tOn(on.q)-on.s>-3)return;
  const o=roadOn(n,side);if(o){queued={n,o,side};api.tone(600,800,.08);}
  else if(queued&&queued.side!==side)queued=null;else api.toast('Ikkada '+(side<0?'EDAMA':'KUDI')+' road ledu',1);}
 function curve(n,o){const T=o.e.T,p1=pos(o,n.reach+3,T.use[T.home]),d=Math.hypot(p1.x-px,p1.z-pz),k=d*.45,a=dirOf(h),b=dirOf(o.h);
  const c={x:[px,px+a.x*k,p1.x-b.x*k,p1.x],z:[pz,pz+a.z*k,p1.z-b.z*k,p1.z],u:0};let len=0,last=[px,pz];
  for(let i=1;i<=16;i++){const q=bez(c,i/16);len+=Math.hypot(q[0]-last[0],q[1]-last[1]);last=q;}c.len=Math.max(4,len);return c;}
 function bez(c,u){const m=1-u,w=[m*m*m,3*m*m*u,3*m*u*u,u*u*u];return[w[0]*c.x[0]+w[1]*c.x[1]+w[2]*c.x[2]+w[3]*c.x[3],w[0]*c.z[0]+w[1]*c.z[1]+w[2]*c.z[2]+w[3]*c.z[3]];}
 function move(dt){
  const down=(a,b)=>api.held.has(a)||api.held.has(b),left=down('left','ArrowLeft'),right=down('right','ArrowRight'),gas=down('gas','ArrowUp'),brake=down('brake','ArrowDown'),back=down('rev','KeyR'),turn=(right?1:0)-(left?1:0);
  if(turnBack){const t=turnBack;t.f=Math.min(Math.PI,t.f+7*dt/t.r);h=wrap(t.h0+t.f);px=t.cx-Math.cos(h)*t.r;pz=t.cz-Math.sin(h)*t.r;v=7;
    if(t.f>=Math.PI){turnBack=null;laneFree=false;v=cruise=Math.min(before,7);}return;}
  if(turn&&turn!==pressed)press(turn);pressed=turn;
  if(brake&&!braking)before=Math.max(10,cruise);braking=brake;
  waiting=false;
  if(back){queued=path=null;cruise=0;v=v>.3?Math.max(0,v-26*dt):Math.max(-6,v-6*dt);}
  else if(v<-.01)v=Math.min(0,v+18*dt);
  else{if(brake)cruise=Math.max(0,Math.min(cruise,v)-24*dt);else if(gas)cruise=Math.min(top(),cruise+9*dt);
   let limit=top()*(TYPES[road].slow||1);if(queued||path)limit=Math.min(limit,11);else if(turn)limit=Math.min(limit,15);
   /* where the road ends we wait for a choice */
   const{n,along}=ahead();if(!queued&&!path&&n.out.length>2&&along<45&&along>-6&&!exits(n).some(q=>Math.abs(q.a)<.9)){limit=Math.min(limit,Math.max(0,(along-2)*.9));waiting=true;}
   const want=Math.min(cruise,limit),rate=want<v?26:11;v+=clamp(want-v,-rate*dt,rate*dt);}
  const near=junctionAt();if(!near){if(jn)laneFree=false;jn=null;}else if(near!==jn)jn=near;
  if(!path){
   if(queued&&jn===queued.n&&v>.5){path=curve(jn,queued.o);queued=null;}
   else if(queued&&!jn&&on.q.to!==queued.n)queued=null;
   /* a plain bend is followed without pressing anything */
   else if(!queued&&jn&&jn===on.q.to&&jn.out.length===2&&v>.5){const q=exits(jn)[0];if(q&&Math.abs(q.a)>=.35&&ahead().along>-5)path=curve(jn,q.o);}}
  if(path){if(v>0){path.u=Math.min(1,path.u+v*dt/path.len);const q=bez(path,path.u),dx=q[0]-px,dz=q[1]-pz;if(Math.hypot(dx,dz)>.001)h=Math.atan2(dx,-dz);px=q[0];pz=q[1];moved+=v*dt;
     if(path.u>=1){path=null;laneFree=false;}}return;}
  if(turn&&!queued){const rate=clamp(1.8-Math.max(0,Math.abs(v)-8)*.04,1.1,1.8)*clamp(Math.abs(v)/3.5,0,1),was=wrap(h-on.q.h);let now=was+turn*rate*dt*Math.sign(v);
   /* between junctions the buttons steer across the lanes, never into the houses */
   if(Math.abs(now)>.55&&Math.abs(now)>Math.abs(was))now=Math.sign(now)*Math.max(.55,Math.abs(was));h=wrap(on.q.h+now);laneFree=true;}
  else if(Math.abs(v)>.8){
   if(jn){let best=null;jn.out.forEach(o=>{const a=wrap(o.h-h);if(best===null||Math.abs(a)<Math.abs(best))best=a;});if(Math.abs(best)<.9)h=wrap(h+best*Math.min(1,3*dt));}
   else{const a=wrap(on.q.h-h);if(Math.abs(a)<.8){h=wrap(h+a*Math.min(1,2.8*dt));const use=on.q.e.T.use,to=laneFree?use.reduce((m,x)=>Math.abs(x-on.o)<Math.abs(m-on.o)?x:m,use[0]):use[on.q.e.T.home];
     const by=clamp(to-on.o,-2*dt,2*dt)*Math.min(1,Math.abs(v)/6);px+=Math.cos(on.q.h)*by;pz+=Math.sin(on.q.h)*by;}}}
  const was=project(on.q.e,px,pz).o;px+=Math.sin(h)*v*dt;pz-=Math.cos(h)*v*dt;moved+=Math.abs(v)*dt;
  /* the divider of a double road */
  const e=on.q.e;if(e.type==='double'){const p=project(e,px,pz);if(p.s>e.f.trim+1&&p.s<e.len-e.f.rev.trim-1&&Math.abs(p.o)<1.6&&Math.abs(was)>=1.6){const by=Math.sign(was)*1.6-p.o;px+=Math.cos(e.f.h)*by;pz+=Math.sin(e.f.h)*by;}}
  /* houses stay out of reach: we stop at the edge of the footpath */
  if(!Object.values(nodes).some(n=>Math.hypot(px-n.x,pz-n.z)<n.open)){let best=null,over=1e9;edges.forEach(q=>{const p=project(q,px,pz),k=p.d-(q.T.half+2);if(k<over){over=k;best=p;}});
   if(over>0){px+=(best.x-px)/best.d*over;pz+=(best.z-pz)/best.d*over;if(Math.abs(Math.sin(h-best.e.f.h))>.5){v*=Math.max(0,1-5*dt);cruise=Math.min(cruise,5);if(bumped<clock){bumped=clock+2.5;api.toast('Footpath! Tippu, leda VENAKKI',1.2);api.tone(120,80,.15,'square',.12);}}}}}

 /* traffic: everyone drives the same roads */
 const traffic=[];
 function nearRoads(within){const me=riderPose();return edges.filter(e=>{const a=e.f.from,b=e.f.to,dx=b.x-a.x,dz=b.z-a.z,t=clamp(((me.x-a.x)*dx+(me.z-a.z)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(me.x-a.x-dx*t,me.z-a.z-dz*t)<within;});}
 const nextOf=q=>pick(q.to.out.filter(o=>o!==q.rev));
 function spawnVehicle(anywhere){for(let tries=0;tries<14;tries++){const e=pick(nearRoads(130)),q=Math.random()<.5?e.f:e.f.rev,type=pick(e.type==='mud'?['scooter','rick','scooter','car']:['car','car','rick','rick','scooter','scooter','bus','lorry']),t=VEH[type];
   const lo=q.trim+t.len+2,hi=q.len-q.rev.trim-t.len-7;if(hi<=lo)continue;const vs=rand(lo,hi),li=Math.floor(Math.random()*e.T.lanes.length),o=-e.T.lanes[li],p=pos(q,vs,o),me=riderPose(),dist=Math.hypot(p.x-me.x,p.z-me.z),front=(p.x-me.x)*Math.sin(camYaw)-(p.z-me.z)*Math.cos(camYaw);
   if(dist>150||dist<(anywhere?24:front>0?92:40))continue;if(traffic.some(c=>c.d===q&&c.lane===li&&Math.abs(c.s-vs)<14))continue;
   const mesh=K.copy(t.m());mesh.position.set(p.x,0,p.z);mesh.rotation.y=-q.h;world.add(mesh);
   traffic.push({type,mesh,d:q,s:vs,lane:li,off:o,v:6,max:rand(7,10)*(type==='bus'||type==='lorry'?.85:1),len:t.len,half:t.half,next:nextOf(q),path:null,u:0,x:p.x,z:p.z,h:q.h,still:0,free:0});return;}}

 /* people on the footpaths, who also cross at the zebra lines */
 function walkerProto(shirt,pant){const g=new THREE.Group();g.add(K.baked(q=>{K.rod(q,V(0,.95,0),V(0,1.58,0),.2,shirt,true,.27);K.ball(q,.25,0xb97a56,0,2.02,0,12);const h=K.put(q,new THREE.SphereGeometry(.27,12,8,0,Math.PI*2,0,1.75),0x17100e,0,2.04,.02);h.rotation.x=.4;[-1,1].forEach(a=>K.rod(q,V(a*.33,1.52,0),V(a*.42,.95,0),.08,shirt,true,.06));}));
  [-1,1].forEach(a=>{const leg=K.baked(q=>{K.rod(q,V(0,0,0),V(0,-.88,0),.12,pant,true,.09);K.rbox(q,.18,.12,.3,.05,0x1d1922,0,-.92,-.07);});leg.position.set(a*.16,.98,0);g.add(leg);});return g;}
 const folk=[[0xf29a5c,0x4a3a66],[0xe8245f,0x2b2b59],[0x3ddc84,0x5a3a2a],[0xf4ead8,0x23233f],[0x2b59c3,0x222026],[0xffd23f,0x6b3f2a]].map(c=>walkerProto(...c));
 const walkers=[];
 function moveWalker(w,anywhere){for(let tries=0;tries<20;tries++){const e=pick(nearRoads(60)),q=e.f,ws=rand(q.trim,q.len-q.rev.trim),side=pick([-1,1]),p=pos(q,ws,side*(e.T.half+1.4)),me=riderPose(),dist=Math.hypot(p.x-me.x,p.z-me.z);
   if(dist>95||dist<(anywhere?12:55))continue;Object.assign(w,{d:q,s:ws,side,dir:pick([-1,1]),cross:false,k:0,x:p.x,z:p.z,wait:0});return true;}return false;}
 for(let i=0;i<22;i++){const g=folk[i%folk.length].clone();g.scale.setScalar(rand(.95,1.1));world.add(g);const w={g,d:start,s:30,side:1,dir:1,cross:false,k:0,x:0,z:0,phase:rand(0,6),wait:0};walkers.push(w);moveWalker(w,true);}

 /* animals that wander across */
 const beasts=[];
 function spawnBeast(){for(let tries=0;tries<20;tries++){const around=nearRoads(90),village=around.filter(x=>x.type==='mud'),e=village.length&&Math.random()<.6?pick(village):pick(around),q=e.f,bs=rand(q.trim+6,Math.max(q.trim+7,q.len-q.rev.trim-6)),p=pos(q,bs,0),me=riderPose(),dist=Math.hypot(p.x-me.x,p.z-me.z),front=(p.x-me.x)*Math.sin(camYaw)-(p.z-me.z)*Math.cos(camYaw);
   if(dist>120||dist<45||front<0)continue;const type=pick(level()<2?['cow','cow','goat','dog']:['cow','goat','dog','dog','buffalo']),a=ANIMALS[type],dir=pick([-1,1]),g=new THREE.Group(),b=K.copy(a.m);b.scale.setScalar(a.s*1.15);b.rotation.y=-dir*Math.PI/2;g.add(b);g.rotation.y=-q.h;world.add(g);
   beasts.push({type,g,b,d:q,s:bs,off:-dir*(e.T.half+2),dir,v:a.v*rand(.7,1.1),len:a.half,half:type==='dog'?.5:.85,cry:a.cry,x:p.x,z:p.z,done:false});return;}}

 /* how one thing lies from another: forward and to the right */
 const rel=(from,h,to)=>{const dx=to.x-from.x,dz=to.z-from.z;return{f:dx*Math.sin(h)-dz*Math.cos(h),r:dx*Math.cos(h)+dz*Math.sin(h)};};

 /* the trip */
 const PLACES=['BUS STAND','GUDI','MARKET','SCHOOL','HOSPITAL','CINEMA HALL','RAILWAY STATION'];
 const state={over:false};
 let score=0,lives=3,before=10,braking=false,shown=1,safe=0,penalty=false,tick=0,fined=0,trips=0,road='main',moved=0,goal=null,route=null,routeAge=0,expect=null,marker=null,timeLeft=null,flash=null,wasStopped=false,lastGap=null,lastRoad=on.q;
 const level=()=>1+Math.floor(clock/45)+Math.floor(trips/3);
 const top=()=>Math.min(30,19+(level()-1)*2.5);
 function say(text,color,t){flash={text,color,t};}
 const tOn=q=>q===goal.e.f?goal.t:goal.e.len-goal.t;
 const isTurn=rel=>Math.abs(rel)>.45;
 const arrow=rel=>Math.abs(rel)<1.15?(rel<0?'↖':'↗'):(rel<0?'⬅':'➡');
 function junctionName(n){const k=n.out.length;if(k>3)return'X junction';if(k<3)return'malupu';return n.out.some(a=>n.out.some(b=>a!==b&&Math.abs(wrap(a.h-b.h))>2.9))?'T junction':'Y junction';}
 /* shortest way from where we are; turning round costs a little extra. list starts with the road to drive now */
 function findRoute(){const q=on.q,L=q.len,open=[],best=new Map();let found=null;
  const reachable=(r,from,extra,list)=>{if(r.e===goal.e){const d=from+tOn(r)+extra;if(!found||d<found.dist)found={dist:d,list};}};
  [[q,on.s,0],[q.rev,L-on.s,35]].forEach(([r,gone,extra])=>{if(r.e===goal.e&&tOn(r)-gone>-6)reachable(r,-gone,extra,[r]);open.push({r,end:L-gone+extra,list:[r]});});
  while(open.length){open.sort((a,b)=>a.end-b.end);const c=open.shift();if(found&&c.end>=found.dist)break;
   c.r.to.out.forEach(o=>{if(o===c.r.rev)return;const list=[...c.list,o];reachable(o,c.end,0,list);const end=c.end+o.len;if(!(best.get(o)<=end)){best.set(o,end);open.push({r:o,end,list});}});}
  found=found||{dist:0,list:[q]};found.back=found.list[0]===q.rev;return found;}
 const replan=()=>{route=findRoute();routeAge=0;};
 const goalAhead=()=>{if(on.q.e===goal.e)return tOn(on.q)-on.s;return route.list.length===2&&!route.back?on.q.len-on.s+tOn(route.list[1]):null;};

 function clearMarker(){if(marker){world.remove(marker);marker.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});marker=null;}}
 function makeMarker(){const p=goal.kind==='pick',col=p?0x2ee88a:0xffd23f,g=new THREE.Group();
  const ring=K.put(g,new THREE.TorusGeometry(1.7,.16,8,36),col,0,.22,0);ring.rotation.x=Math.PI/2;ring.material.emissive.set(p?0x0f7a45:0x8a6a00);
  const patch=K.box(g,3.4,.02,10,col,0,.11,0);patch.material.transparent=true;patch.material.opacity=.45;patch.castShadow=false;
  [-1.9,1.9].forEach(a=>K.cyl(g,.09,.09,4.6,0xfff6e0,a,2.3,0));const sg=sign(p?'PASSENGERS':goal.place,p?'#12805a':'#c0392b');sg.scale.setScalar(1.2);sg.position.set(0,4.9,0);g.add(sg);world.add(g);marker=g;}
 /* the patch and the waiting people face the way we will arrive */
 let bye=null,byeTime=0;
 function seat(){const q=on.q.e===goal.e?on.q:route.list[route.list.length-1].e===goal.e?route.list[route.list.length-1]:goal.e.f,t=tOn(q),at=(o,offset)=>{const p=pos(q,t,offset);o.position.set(p.x,0,p.z);o.rotation.y=-q.h;};
  at(marker,-goal.e.T.lanes[goal.lane]);if(goal.kind==='pick')at(crowd,-(goal.e.T.half+1.1));}
 function setGoal(kind,place){clearMarker();world.remove(crowd);const lv=level(),lo=kind==='drop'?2:1,hi=kind==='drop'?Math.min(4,2+(lv>>1)):2;
  const list=edges.filter(e=>e!==on.q.e&&e.len-e.f.trim-e.f.rev.trim>30).sort(()=>Math.random()-.5);
  for(const e of list){goal={kind,e,t:rand(e.f.trim+14,e.len-e.f.rev.trim-14),lane:0,place:place||''};replan();const r=route.list,n=r.length-1;
   if(!route.back&&n>=lo&&n<=hi&&r.some((q,i)=>i&&isTurn(wrap(q.h-r[i-1].h))))break;}
  goal.lane=Math.floor(Math.random()*goal.e.T.lanes.length);goal.prev=null;expect=null;makeMarker();if(kind==='pick')world.add(crowd);seat();
  timeLeft=kind==='drop'?Math.round(route.dist/10+12+route.list.length*4):null;}
 function arrive(){api.tone(700,1200,.18);
  if(goal.kind==='pick'){riders.forEach(r=>{r.visible=true;});let p=pick(PLACES);if(p===goal.place)p='GUDI';setGoal('drop',p);api.toast(p+' ki vellali!',1.5);}
  else{riders.forEach(r=>{r.visible=false;});trips++;const base=R.fare+level()*10,late=timeLeft<0,f=late?Math.max(10,base-Math.round(-timeLeft)*4):base+Math.round(timeLeft)*2;score+=f;
   if(bye)world.remove(bye);bye=K.copy(crowd);const p=pos(on.q,tOn(on.q),-(goal.e.T.half+1.1));bye.position.set(p.x,0,p.z);bye.rotation.y=-on.q.h;bye.children.forEach(k=>{k.visible=true;});world.add(bye);byeTime=5;
   api.toast('+₹'+f+(late?'  ★★★':'  ★★★★★'),1.4);say(late?'Late ayyindi! Fare taggindi':'Time ki dimpav!',late?'#b3261e':'#14623f',2.2);api.cheer();penalty=false;fined=0;setGoal('pick',goal.place);}}

 /* screen pieces: the map, the direction banner, U turn and reverse */
 function el(tag,id){const e=document.createElement(tag);e.className='gameui';e.id=id;document.body.appendChild(e);return e;}
 el('style','r-style').textContent=`
  .act{width:clamp(68px,20.5vw,90px);height:clamp(68px,20.5vw,90px);font-size:17px}
  .dock{gap:6px}#dockL{left:8px}#dockR{right:8px}
  #act-left,#act-right{font-size:34px}
  #r-map{position:fixed;left:10px;top:calc(56px + env(safe-area-inset-top));width:128px;height:128px;border-radius:14px;border:3px solid #fff7e6;box-shadow:0 4px 12px rgba(0,0,0,.4);z-index:1;pointer-events:none}
  #r-nav{position:fixed;left:50%;transform:translateX(-50%);top:calc(196px + env(safe-area-inset-top));max-width:94vw;width:max-content;text-align:center;font:800 17px/1.3 'Baloo Tammudu 2',system-ui,sans-serif;color:#fff;background:#14623f;border-radius:12px;padding:5px 14px;z-index:1;pointer-events:none}
  #r-extra{position:fixed;right:8px;bottom:calc(16px + clamp(68px,20.5vw,90px) + 10px + env(safe-area-inset-bottom));display:flex;gap:6px;z-index:1}
  #r-extra button{width:clamp(68px,20.5vw,90px);height:54px;border-radius:16px;border:3px solid #fff7e6;background:rgba(28,20,70,.92);color:#fff7e6;font:800 14px/1.1 'Baloo Tammudu 2',system-ui,sans-serif;white-space:nowrap;padding:0;touch-action:none}
  #r-extra button.on{background:#ffb000;color:#1c1446}
  @media (max-height:520px){#r-map{width:96px;height:96px}#r-nav{top:calc(8px + env(safe-area-inset-top));font-size:14px}.act{width:64px;height:64px}#r-extra{bottom:calc(88px + env(safe-area-inset-bottom))}#r-extra button{height:44px}}
  .screen:not([hidden]) ~ .gameui{visibility:hidden}`;
 const map=el('canvas','r-map'),nav=el('div','r-nav'),extra=el('div','r-extra');map.width=map.height=256;const mg=map.getContext('2d');
 const button=(id,text)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=text;extra.appendChild(b);b.addEventListener('contextmenu',e=>e.preventDefault());return b;};
 button('r-uturn','↩ U TURN').addEventListener('pointerdown',e=>{e.preventDefault();uTurn();});
 const revB=button('r-rev','⬇ VENAKKI'),revOff=()=>{api.held.delete('rev');revB.classList.remove('on');};
 revB.addEventListener('pointerdown',e=>{e.preventDefault();api.held.add('rev');revB.classList.add('on');});['pointerup','pointercancel','pointerleave'].forEach(n=>revB.addEventListener(n,revOff));
 const showUi=on2=>[map,nav,extra].forEach(e=>{e.style.display=on2?'':'none';});showUi(false);
 function banner(){let text='',color='#14623f';const q=on.q,L=light(q.to,q.rev),rem=q.len-q.rev.trim-on.s,ah=goalAhead();
  if(L&&L.s!=='green'&&rem<60&&rem>-1){text=q.to.police?'👮 Constable: AAGU · '+Math.ceil(L.left)+'s':(L.s==='amber'?'● AMBER · neemmadi':'● RED SIGNAL '+Math.ceil(L.left)+'s · BRAKE');color=L.s==='amber'?'#9a6b00':'#b3261e';}
  else if(queued||path){const side=queued?queued.side:0;text=side?arrow(wrap(queued.o.h-q.h))+' '+(side<0?'EDAMA':'KUDI')+' turn ready':'Tirugutunnav...';color='#3a2f86';}
  else if(waiting){const e=exits(q.to);text='Road aipoyindi: '+[e.some(x=>x.a<-.35)?'◀ EDAMA':'',e.some(x=>x.a>.35)?'KUDI ▶':''].filter(Boolean).join(' / ')+' nokku';color='#9a6b00';}
  else if(flash){text=flash.text;color=flash.color;}
  else if(route.back){text='↩ Venaka undi: U TURN nokku';color='#9a6b00';}
  else if(ah!==null&&ah<80&&ah>-2){const side=goal.e.T.lanes.length>1?(goal.lane?'EDAMA CHIVARA':'MADHYA DAGGARA'):'EDAMA';text=(goal.kind==='pick'?'Ekkinchu':goal.place)+': '+side+' lane · '+Math.max(0,Math.round(ah))+' m';color=goal.kind==='pick'?'#14623f':'#9a6b00';}
  else{let from=route.list[0],m=rem,hit=null;for(const r of route.list.slice(1)){const a=wrap(r.h-from.h);if(isTurn(a)){hit={a,m,n:from.to};break;}m+=r.len;from=r;}
   if(hit){const way=arrow(hit.a)+' '+(hit.a<0?'EDAMA':'KUDI');text=hit.m<28&&hit.n===q.to?(hit.a<0?'◀ nokku! ':'▶ nokku! ')+way:way+' · '+Math.round(hit.m)+' m · '+junctionName(hit.n);}
   else text='⬆ SIDHA vellu · '+Math.max(0,Math.round(route.dist))+' m';}
  if(nav.textContent!==text)nav.textContent=text;nav.style.background=color;}
 function drawMap(){const p=riderPose(),k=256/250,cx=128,cy=172;
  mg.fillStyle='#d8e6c8';mg.fillRect(0,0,256,256);mg.save();mg.translate(cx,cy);mg.rotate(-camYaw);mg.scale(k,k);mg.translate(-p.x,-p.z);mg.lineCap='round';mg.lineJoin='round';
  edges.forEach(e=>{mg.strokeStyle=e.type==='mud'?'#b98a5e':e.type==='single'?'#8b8894':'#5d5a68';mg.lineWidth=e.T.half*1.3;mg.beginPath();mg.moveTo(e.f.from.x,e.f.from.z);mg.lineTo(e.f.to.x,e.f.to.z);mg.stroke();});
  Object.values(nodes).forEach(n=>{if(n.signal||n.police){mg.fillStyle=n.police?'#1c4fd6':'#e0362c';mg.beginPath();mg.arc(n.x,n.z,6,0,7);mg.fill();}});
  const pts=[[p.x,p.z]];route.list.slice(0,-1).forEach(r=>pts.push([r.to.x,r.to.z]));const last=route.list[route.list.length-1],g=pos(last,tOn(last),0);pts.push([g.x,g.z]);
  mg.strokeStyle='#1668e3';mg.lineWidth=8;mg.beginPath();pts.forEach((q,i)=>i?mg.lineTo(q[0],q[1]):mg.moveTo(q[0],q[1]));mg.stroke();mg.restore();
  const at=rel(p,camYaw,g),mx=clamp(cx+at.r*k,16,240),my=clamp(cy-at.f*k,16,240);
  mg.fillStyle=goal.kind==='pick'?'#12a060':'#ffb000';mg.strokeStyle='#1c1446';mg.lineWidth=5;mg.beginPath();mg.arc(mx,my,13,0,7);mg.fill();mg.stroke();
  mg.save();mg.translate(cx,cy);mg.rotate(wrap(h-camYaw));mg.fillStyle='#e8245f';mg.strokeStyle='#fff';mg.lineWidth=4;mg.beginPath();mg.moveTo(0,-17);mg.lineTo(12,12);mg.lineTo(0,5);mg.lineTo(-12,12);mg.closePath();mg.fill();mg.stroke();mg.restore();}
 const money=()=>(score<0?'-₹':'₹')+Math.abs(Math.round(score));
 function hud(){api.score(money());api.$('score').style.color=penalty||score<0?'#ff6b7a':'';
  api.info('Level '+level()+' · '+'♥'.repeat(Math.max(0,lives))+'\n'+TYPES[road].name+' · '+(v<-.2?'R ':'')+Math.round(Math.abs(v)*2.7)+' km/h\n📍 '+Math.max(0,Math.round(route.dist))+' m'+(timeLeft===null?'':timeLeft>=0?' · ⏱ '+Math.ceil(timeLeft)+'s':' · LATE '+Math.ceil(-timeLeft)+'s')+(penalty?'\nDROP miss! -₹'+Math.round(fined):''));
  banner();drawMap();}

 /* orange indicators on the back of our ride */
 const blinkMat=new THREE.MeshBasicMaterial({color:0xff9a00}),blinkGeo=new THREE.SphereGeometry(.13,10,8);let blinkers=[];
 function fitBlinkers(){blinkers=[-1,1].map(a=>{const m=new THREE.Mesh(blinkGeo,blinkMat);m.position.set(a*(R.half+.06),ride==='bike'?1:1.15,R.len+.2);m.visible=false;me.add(m);return m;});}

 let lean=0,pull=0;
 function frame(dt){const p=riderPose(),c=Math.cos(camYaw),n=Math.sin(camYaw);world.rotation.y=camYaw;world.position.set(-(p.x*c+p.z*n),0,p.x*n-p.z*c);horizon.rotation.y=camYaw;
  chunks.forEach(q=>{q.g.visible=(q.x-p.x)*Math.sin(camYaw)-(q.z-p.z)*Math.cos(camYaw)>-55&&Math.hypot(q.x-p.x,q.z-p.z)<180;});
  /* reversing: the camera rises and draws back so the road behind shows */
  pull+=((v<-.3||api.held.has('rev')?1:0)-pull)*Math.min(1,(dt||0)*4);
  const k=ride==='bike'?[5.4,9.4]:ride==='auto'?[6.3,11]:[6.6,11.4];camera.position.set(0,k[0]+pull*4+(road==='mud'?Math.sin(moved*1.7)*.05*Math.min(1,Math.abs(v)/10):0),k[1]+pull*5);camera.lookAt(0,1,-8+pull*6);
  me.position.set(0,Math.abs(Math.sin(moved*1.3))*(road==='mud'?.09:.015),0);me.rotation.y=-wrap(p.h-camYaw);me.rotation.z=ride==='bike'?-lean*.25:lean*.03;}
 function lampsAndPolice(){const p=riderPose();Object.values(nodes).forEach(n=>{if(Math.hypot(n.x-p.x,n.z-p.z)>190)return;
   n.lamps.forEach(q=>{const L=light(n,q.out);q.m.material.color.set(q.name===L.s?q.c:0x2a2730);});
   if(n.cop){const G=n.groups.length,idx=Math.floor((clock+n.off)%(G*6.5)/6.5),mine=on.q.to===n?on.q.rev:null,L=mine&&light(n,mine),[a,b]=n.cop.userData.arms;
    if(L&&L.s!=='green'){n.cop.rotation.y=-mine.h;a.rotation.set(0,0,0);b.rotation.set(Math.PI*.62,0,0);}
    else{const way=(mine||n.groups[idx][0]).h;n.cop.rotation.y=-(way+Math.PI/2);a.rotation.set(0,0,-Math.PI/2);b.rotation.set(0,0,Math.PI/2+Math.sin(clock*7)*.45);}}});}

 /* follow what the rider does: stop lines, junction turns, and whether the route is being kept */
 function watch(){const q=on.q;
  if(q!==lastRoad){if(expect){const ok=q.e===lastRoad.e?expect.back:q===expect.next;
     if(ok){say('✔ Good! Map direction lo vellutunnav','#14623f',1.8);api.tone(700,1000,.15);}else if(q.e===lastRoad.e||expect.next){say('✖ Wrong route! Time ekkuva padutundi','#b3261e',2.6);api.tone(220,140,.35,'square',.15);}}
   lastRoad=q;lastGap=null;goal.prev=null;replan();expect=null;}
  const inside=junctionAt();
  if(!inside){const n=route.list.length;expect={back:route.back,next:!route.back&&n>1?route.list[1]:null};}
  const L=light(q.to,q.rev),gap=q.len-q.rev.trim-3.8-R.len-on.s;
  if(L&&lastGap!==null&&lastGap>0&&gap<=0&&L.s==='red'&&L.left>.4&&v>2){const cop=q.to.police;score-=cop?50:25;api.toast(cop?'Constable: Aagandi! -₹50':'Red signal! -₹25',1.5);api.tone(cop?1400:200,cop?1400:100,.45,'square',.14);}
  lastGap=gap;
  const stopped=L&&L.s!=='green'&&gap<14&&gap>-3;if(wasStopped&&!stopped&&L&&Math.abs(v)<9&&cruise<6){cruise=before;say(q.to.police?'👮 Constable: VELLU':'GREEN! Vellu','#14623f',1.2);api.tone(600,900,.2);}wasStopped=!!stopped;}

 /* start: passengers wait just ahead */
 fitBlinkers();goal={kind:'pick',e:start.e,t:start===start.e.f?on.s+40:start.len-on.s-40,lane:0,place:'',prev:null};replan();makeMarker();world.add(crowd);seat();frame();
 for(let i=0;i<18;i++)spawnVehicle(true);

 function moveTraffic(dt){const me0=riderPose(),want=Math.min(34,16+(level()-1)*3);
  const busy=new Map();traffic.forEach(c=>{if(c.path)busy.set(c.path.node,c.d);});
  if(traffic.length<want)spawnVehicle(false);
  for(let i=traffic.length-1;i>=0;i--){const c=traffic[i];let target=c.max+Math.min(4,level()*.5);
   if(!c.path){const stopAt=c.d.len-c.d.rev.trim-4.8-c.len,gap=stopAt-c.s,L=light(c.d.to,c.d.rev);
    if(L&&L.s!=='green'&&gap>-.8&&!(L.s==='amber'&&gap<4))target=Math.min(target,Math.max(0,gap*1.3));
    else if(!L&&gap<3&&gap>-1&&busy.has(c.d.to)&&busy.get(c.d.to)!==c.d&&c.still<2.5)target=0;}
   /* brake for whatever is ahead: traffic, us, people and animals */
   const look=(o,len,half)=>{const q=rel(c,c.h,o);if(q.f>0&&q.f<c.len+len+3+c.v*.7&&Math.abs(q.r)<c.half+half)target=Math.min(target,Math.max(0,(q.f-c.len-len-1.8)*1.4));};
   if(c.free<=0)traffic.forEach(o=>{if(o!==c)look(o,o.len,o.half*.7);});else c.free-=dt;
   look(me0,R.len,R.half);walkers.forEach(w=>{if(w.cross)look(w,.4,.6);});beasts.forEach(a=>look(a,a.len,a.half));
   c.v+=clamp(target-c.v,-28*dt,7*dt);c.still=c.v<.4?c.still+dt:0;if(c.still>5){c.free=2;}
   if(c.path){c.u+=c.v*dt;if(c.u>=c.path.len){const q=c.path;c.d=q.out;c.s=q.endS+(c.u-q.len);c.off=q.endOff;c.path=null;c.next=nextOf(c.d);}}
   else{c.s+=c.v*dt;if(c.s>=c.d.len-c.d.rev.trim-1){const n=c.next,li=Math.floor(Math.random()*n.e.T.lanes.length);c.lane=li;c.path=makePath(c.d,c.s,c.off,n,n.trim+1,-n.e.T.lanes[li]);c.u=0;}}
   const p=c.path?along(c.path,c.u):{...pos(c.d,c.s,c.off),h:c.d.h};c.x=p.x;c.z=p.z;c.h=p.h;c.mesh.position.set(p.x,0,p.z);c.mesh.rotation.y=-p.h;K.spin(c.mesh,c.v*dt);
   const far=Math.hypot(p.x-me0.x,p.z-me0.z);c.mesh.visible=far<125;if(far>170||(c.still>14&&far>30)){world.remove(c.mesh);traffic.splice(i,1);}}}

 function moveWalkers(dt){const me0=riderPose();walkers.forEach(w=>{const q=w.d,T=q.e.T,edge=T.half+1.4;let h,moving=true;
   if(w.cross){w.k+=dt*2.2/(edge*2);const p=pos(q,w.s,w.side*edge*(1-2*w.k));w.x=p.x;w.z=p.z;h=q.h+(w.side>0?-1:1)*Math.PI/2;if(w.k>=1){w.cross=false;w.side=-w.side;w.k=0;w.wait=8;}}
   else{const zebra=[q.trim+2,q.len-q.rev.trim-2];w.wait-=dt;const before=w.s;w.s+=w.dir*1.4*dt;if(w.s>zebra[1]){w.s=zebra[1];w.dir=-1;}if(w.s<zebra[0]){w.s=zebra[0];w.dir=1;}
    const at=zebra.findIndex(z=>Math.abs(w.s-z)<.2&&Math.abs(before-z)>=.0);
    if(at>=0&&w.wait<=0){const n=at?q.to:q.from,out=at?q.rev:q,L=light(n,out),p0=pos(q,w.s,0);
     if(L?L.s==='red'&&L.left>3:Math.random()<.5&&!traffic.some(c=>c.v>2&&Math.hypot(c.x-p0.x,c.z-p0.z)<18))w.cross=true;else w.wait=2;}
    const p=pos(q,w.s,w.side*edge);w.x=p.x;w.z=p.z;h=q.h+(w.dir<0?Math.PI:0);}
   w.phase+=dt*7;w.g.position.set(w.x,Math.abs(Math.sin(w.phase))*.05,w.z);w.g.rotation.y=-h;const sw=moving?Math.sin(w.phase)*.5:0;w.g.children[1].rotation.x=sw;w.g.children[2].rotation.x=-sw;
   const near=rel(me0,me0.h,w);
   if(w.cross&&Math.abs(v)>2&&near.f*Math.sign(v)>-.5&&near.f*Math.sign(v)<R.len+1.2&&Math.abs(near.r)<R.half+.6&&safe<=0){score-=20;v=0;cruise=0;safe=1;api.toast('Jagratha! Janalu dhaatutunnaru -₹20',1.4);api.tone(900,900,.25,'square',.12);w.k=w.k<.5?0:.999;}
   const dist=Math.hypot(w.x-me0.x,w.z-me0.z);w.g.visible=dist<95;if(dist>120&&!w.cross)moveWalker(w,false);});}

 function moveBeasts(dt){const me0=riderPose();if(beasts.length<Math.min(5,2+(level()>>1))&&Math.random()<dt*.8)spawnBeast();
  for(let i=beasts.length-1;i>=0;i--){const a=beasts[i],T=a.d.e.T;
   const n=rel(me0,me0.h,a),ahead=n.f*(v<0?-1:1)>0&&n.f*(v<0?-1:1)<R.len+a.len+1&&Math.abs(n.r)<R.half+a.half+.3;
   if(!(ahead&&Math.abs(v)<5))a.off+=a.dir*a.v*dt;const p=pos(a.d,a.s,a.off);a.x=p.x;a.z=p.z;a.g.position.set(p.x,0,p.z);K.walk(a.b,clock*(5+a.v*2.4)+i,.45);
   if(!a.done&&Math.abs(v)>=5&&Math.abs(n.f)<R.len+a.len&&Math.abs(n.r)<R.half+a.half-.1&&safe<=0){a.done=true;lives--;safe=1.8;v=0;cruise=0;api.toast(a.cry,1);api.tone(150,60,.35,'sawtooth',.2);}
   if(a.off*a.dir>T.half+2.5||Math.hypot(a.x-me0.x,a.z-me0.z)>160){world.remove(a.g);beasts.splice(i,1);}}}

 function knocks(){const me0=riderPose();
  if(safe<=0)for(const c of traffic){const n=rel(me0,me0.h,c),across=Math.abs(Math.sin(c.h-me0.h))>.7,f=across?c.half:c.len,w=across?c.len:c.half;
   if(Math.abs(n.f)<f+R.len-.15&&Math.abs(n.r)<w+R.half-.15){lives--;safe=2.2;v=0;cruise=0;turnBack=null;world.remove(c.mesh);traffic.splice(traffic.indexOf(c),1);api.toast('Dhamm!',1);api.tone(150,60,.35,'sawtooth',.2);break;}}
  traps.forEach(t=>{const n=rel(me0,me0.h,t);if(t.used<clock&&Math.abs(v)>12&&Math.abs(n.f)<t.len+R.len*.5&&Math.abs(n.r)<t.half){t.used=clock+3;score-=t.hole?5:10;v*=.5;cruise=Math.min(cruise,Math.abs(v)+2);api.toast(t.hole?'Gunta! -₹5':'Jerk! -₹10',.9);api.tone(120,70,.2,'square',.2);}});}

 return{scene,camera,
  choose(id){world.remove(crowd);choose(id);fitBlinkers();world.add(crowd);seat();frame();},
  resize(){api.fit(camera,55,50);},
  start(){showUi(true);hud();api.toast('SPEED nokki bayaluderu!',1.8);},
  buttons:[{id:'left',label:'◀',color:'#3a2f86',side:'l'},{id:'right',label:'▶',color:'#3a2f86',side:'l'},{id:'brake',label:'BRAKE',color:'#e8245f',side:'r'},{id:'gas',label:'SPEED',color:'#14936a',side:'r'}],
  key(c){if(c==='KeyU')uTurn();},
  nodes,edges,traffic,walkers,beasts,light,pose:riderPose,rel,uTurn,teleport(q,at){const p=pos(q,at,q.e.T.use[q.e.T.home]);px=p.x;pz=p.z;h=camYaw=q.h;on.q=q;on.s=at;lastRoad=q;v=cruise=0;queued=path=turnBack=null;jn=null;replan();locate();},
  get on(){return{q:on.q,s:on.s,o:on.o};},get route(){return route;},get inJunction(){return junctionAt()||null;},get turningBack(){return!!turnBack;},get queued(){return queued&&queued.o;},get turning(){return!!path;},press,
  get goal(){return{kind:goal.kind,e:goal.e,t:goal.t,off:-goal.e.T.lanes[goal.lane],ahead:goalAhead(),same:on.q.e===goal.e,dist:route.dist,place:goal.place};},
  get speed(){return v;},get score(){return score;},get penalty(){return penalty;},get lives(){return lives;},get level(){return level();},get road(){return road;},get trips(){return trips;},get timeLeft(){return timeLeft;},get aboard(){return riders.filter(r=>r.visible).length;},
  update(dt){
   clock+=dt;if(safe>0)safe-=dt;if(flash&&(flash.t-=dt)<=0)flash=null;if(timeLeft!==null)timeLeft-=dt;
   if(bye&&(byeTime-=dt)<=0){world.remove(bye);bye=null;}
   const lv=level();if(lv>shown){shown=lv;api.toast('Level '+lv+'! Traffic perigindi',1.6);api.tone(500,1000,.3);}
   move(dt);locate();if((routeAge+=dt)>.25)replan();watch();
   const now=on.q.e.type;if(now!==road){road=now;api.toast(TYPES[road].name,1);}
   /* the camera swings round a little after the ride does, so a turn is seen as a turn */
   camYaw=wrap(camYaw+wrap(h-camYaw)*Math.min(1,dt*(turnBack?4:3)));
   moveTraffic(dt);moveWalkers(dt);moveBeasts(dt);knocks();
   me.visible=safe<=0||Math.floor(clock*12)%2===0;K.spin(me.userData.v,v*dt);
   const steer=turnBack?1:queued?queued.side:(api.held.has('right')||api.held.has('ArrowRight')?1:0)-(api.held.has('left')||api.held.has('ArrowLeft')?1:0);
   lean+=(steer*Math.min(1,Math.abs(v)/10)-lean)*Math.min(1,dt*6);
   blinkers.forEach((m,i)=>{m.visible=steer===(i?1:-1)&&Math.floor(clock*5)%2===0;});
   /* the next pickup or drop */
   if(on.q.e===goal.e){const ah=tOn(on.q)-on.s;
    if(Math.abs(ah)<5.2&&Math.abs(on.o+goal.e.T.lanes[goal.lane])<2.7)arrive();
    else if(ah<-7&&goal.prev!==null&&goal.prev>=-7){api.tone(300,120,.3,'sawtooth',.15);goal.prev=ah;
     if(goal.kind==='drop'){if(!penalty){penalty=true;tick=0;}api.toast(goal.place+' daatipoyav!',1.4);}else api.toast('Daatipoyav! U TURN nokku',1.4);replan();}
    else goal.prev=ah;}
   else goal.prev=null;
   seat();
   if(penalty){tick+=dt;if(tick>=1){tick-=1;const f=2+level();score-=f;fined+=f;api.tone(220,180,.08,'square',.08);}}
   lampsAndPolice();frame(dt);hud();
   if(lives<=0){state.over=true;showUi(false);api.end('Ride cancel!',trips+' trips chesav ('+R.name+') · Level '+level(),Math.round(score));}
  }};
}});

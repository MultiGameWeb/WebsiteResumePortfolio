(function(){
/* the championship carries on while the page is open: each win opens a harder race */
let champ=1;
Mela.add({id:'bandi',name:'Edla Bandi Pandem',color:'#3ddc84',line:'Bandlu guddukuntayi. Gelichi next level ki vellu',
how:'Finger tho drag chesi bandi ni edama / kudiki thippu.\nADHILINCHU nokki pattuko: edlu vegamga parigedathayi, kani alasipothayi.\nRaallu, bandlu guddithe damage: bandi speed taggutundi. 100% damage ayithe out.\nModata vasthe next level, inka kashtam.',
create(api){
 const {cyl,label,clamp,rand}=api,K=Kit;
 const scene=api.stage(0x4a86d8,0xffe6b8,0x6f9a4a),camera=new THREE.PerspectiveCamera(52,1,.1,500);
 const level=champ,GOAL=420+Math.min(level,8)*45,WIDE=2.65,LONG=5.1,EDGE=4.8;
 K.box(scene,12.4,.05,400,0xc08a55,0,.02,-150).castShadow=false;
 [-6.5,6.5].forEach(x=>{K.box(scene,.5,.12,400,0x8d6a45,x,.06,-150).castShadow=false;});
 const side=[],houses=[0,1,2,3,4,5,6,7].map(K.house),greens=[K.palm(),K.tree(0),K.tree(1)];K.shadows(scene,-8);
 for(let i=0;i<18;i++)[-1,1].forEach(s=>{const isHouse=(i+(s>0?1:0))%3===0,o=(isHouse?houses[(i+(s>0?3:0))%8]:greens[(i+(s>0?1:0))%3]).clone();o.position.set(s*(isHouse?11.2:8.4+(i%2)),0,-i*7.8);o.userData={z0:-i*7.8};if(isHouse)o.rotation.y=-s*Math.PI/2;scene.add(o);side.push(o);});
 function cart(color){const g=new THREE.Group();scene.add(g);
  g.add(K.baked(q=>{for(let k=0;k<6;k++)K.rbox(q,.3,.14,2.3,.03,k%2?0x9c6a34:0x8a5a2b,-.8+k*.32,1.12,.6);[-1,1].forEach(s=>{K.rod(q,K.V(s*.98,1.72,-.45),K.V(s*.98,1.72,1.7),.06,0xa06a35);for(let k=0;k<5;k++)K.rod(q,K.V(s*.98,1.16,-.4+k*.52),K.V(s*.98,1.72,-.4+k*.52),.045,0xa06a35,false);K.rod(q,K.V(s*.35,1.1,-.4),K.V(s*.12,1.42,-2.6),.065,0x6e4a32);});
   K.rod(q,K.V(-1.15,1.9,-2.55),K.V(1.15,1.9,-2.55),.08,0x6e4a32);K.rod(q,K.V(-1.15,.9,.75),K.V(1.15,.9,.75),.08,0x4a2f1c);K.rbox(q,.9,.45,.6,.18,0xd9b23f,0,1.42,1.35);}));
  [-1,1].forEach(s=>K.wheel(g,s*1.2,.92,.75,.92,.09,6));
  const man=K.human({pose:'sit',shirt:color,pant:0xf4ead8});man.scale.setScalar(.85);man.position.set(0,.55,.35);g.add(man);
  K.put(man,new THREE.TorusGeometry(.25,.09,8,20),color,0,2.2,.02).rotation.x=Math.PI/2;
  g.userData.bulls=[-.66,.66].map(x=>{const b=K.bull(0xf1ead8,color);b.position.set(x,0,-1.95);g.add(b);return b;});
  return g;}
 const racer=(color,x,base,name)=>({g:cart(color),x,d:0,v:0,hp:100,shake:0,stun:0,base,name,home:x,aim:x,think:rand(1,3)});
 const me=racer(0xe8245f,0,12.6,'Nuvvu');
 const rivals=[racer(0x2b59c3,-3.7,12.3+Math.min(level,8)*.55,'Neeli'),racer(0xffb000,3.7,12.9+Math.min(level,8)*.55,'Pasupu')];
 const all=[me,...rivals];
 const finish=new THREE.Group();scene.add(finish);[-6.4,6.4].forEach(x=>cyl(finish,.2,.2,6,0xfff1c9,x,3,0));api.box(finish,13,.9,.2,0xe8245f,0,6,0);const fl=label('FINISH');fl.position.set(0,7.2,0);finish.add(fl);
 /* one obstacle at a time, so there is always a way past */
 const items=[];
 for(let d=40,i=0;d<GOAL-20;d+=rand(Math.max(11,22-level*2),Math.max(17,32-level*2)),i++){const g=new THREE.Group(),hay=i%3===2,x=rand(-4.4,4.4);scene.add(g);
  if(!hay){api.ball(g,.75,0x7d7a80,0,.35,0).scale.y=.7;api.ball(g,.4,0x928f96,.6,.25,.3);}else cyl(g,.4,1.1,1.4,0xd9b23f,0,.7,0,10);
  items.push({g,x,d,hay,hit:new Set()});}
 const dust=[],dustGeo=new THREE.SphereGeometry(.16,6,5),dustMat=new THREE.MeshLambertMaterial({color:0xe6c79a});
 function puff(x,z,n){for(let i=0;i<n;i++){const m=new THREE.Mesh(dustGeo,dustMat);m.position.set(x+rand(-.6,.6),rand(.4,1.4),z+rand(-.6,.6));scene.add(m);dust.push({m,vx:rand(-4,4),vy:rand(1,5),vz:rand(-3,3),t:.7});}}
 let stamina=100,tired=false,time=0,clock=0,go=3,done=false,stride=0,bumpCool=0;
 const dist=()=>me.d,zOf=r=>-(r.d-me.d);
 const rank=()=>1+rivals.filter(r=>r.d>me.d).length;
 function hurt(r,amount,stun){r.hp=Math.max(0,r.hp-amount);r.shake=.5;r.stun=Math.max(r.stun,stun);}
 function place(){
  side.forEach(o=>{o.position.z=((o.userData.z0+me.d+120)%140)-120;});
  all.forEach(r=>{const s=r.shake>0?Math.sin(r.shake*60)*.12*r.shake*2:0;r.g.position.set(r.x+s,0,zOf(r));r.g.rotation.z=s*.4+(r.hp<40?Math.sin(clock*9)*.035:0);});
  items.forEach(i=>{i.g.position.set(i.x,0,-(i.d-me.d)-2);i.g.visible=i.d-me.d<135&&i.d-me.d>-14;});
  finish.position.z=-(GOAL-me.d)-3;camera.position.set(me.x*.55+1.6,6.4,9.4);camera.lookAt(me.x*.55,1.1,-6);}
 /* carts are solid: push overlapping ones apart, the way that needs the smaller move */
 function collide(){
  for(let pass=0;pass<3;pass++)for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
   const a=all[i],b=all[j],dx=b.x-a.x,dd=b.d-a.d,ox=WIDE-Math.abs(dx),od=LONG-Math.abs(dd);if(ox<=.001||od<=.001)continue;
   const sx=dx>=0?1:-1,front=dd>=0?b:a,back=front===a?b:a,speed=Math.abs(a.v-b.v);let sideways=ox/WIDE<od/LONG;
   if(sideways){a.x=clamp(a.x-sx*ox/2,-EDGE,EDGE);b.x=clamp(b.x+sx*ox/2,-EDGE,EDGE);
    const left=WIDE-Math.abs(b.x-a.x);if(left>.001){if(Math.abs(a.x)>=EDGE-.01)b.x=clamp(b.x+sx*left,-EDGE,EDGE);else a.x=clamp(a.x-sx*left,-EDGE,EDGE);}
    if(WIDE-Math.abs(b.x-a.x)>.01)sideways=false;}
   if(!sideways){back.d=front.d-LONG;const v=Math.min(back.v,front.v*.92);back.v=v;}
   if(a.bump!==b&&bumpCool<=0&&go<=0){const hard=sideways?7:6+speed;hurt(a,hard,.3);hurt(b,hard,.3);bumpCool=.9;puff((a.x+b.x)/2,(zOf(a)+zOf(b))/2,14);api.tone(140,60,.3,'sawtooth',.2);
    if(a===me||b===me)api.toast('Dhee!',.6);}}
 }
 function anim(r,dt){r.g.userData.bulls.forEach((b,i)=>{b.position.y=Math.abs(Math.sin(stride+i*1.6))*.09;K.walk(b,stride+i*1.3,Math.min(.55,r.v*.035));});K.spin(r.g,r.v*dt);}
 place();
 return{scene,camera,resize(){api.fit(camera,52,52);},
  start(){api.hint('Level '+level+'. Raallu, bandlu thagalakunda nadupu');api.info('Ready...');},
  move(p,d,dx){me.x=clamp(me.x+dx*15/innerWidth,-EDGE,EDGE);},
  items,all,me,rivals,GOAL,level,get x(){return me.x;},set x(v){me.x=clamp(v,-EDGE,EDGE);},get dist(){return dist();},get stamina(){return stamina;},
  buttons:[{id:'urge',label:'ADHI­LINCHU',color:'#e8245f'}],
  update(dt){
   clock+=dt;if(clock>7)api.hint('');
   if(go>0){const a=Math.ceil(go);go-=dt;api.toast(go>0?String(Math.ceil(go)):'Pada!',.6);if(Math.ceil(go)!==a)api.tone(go>0?440:880,go>0?440:880,.2);return;}
   time+=dt;if(bumpCool>0)bumpCool-=dt;
   if(api.held.has('ArrowLeft'))me.x=clamp(me.x-8*dt,-EDGE,EDGE);if(api.held.has('ArrowRight'))me.x=clamp(me.x+8*dt,-EDGE,EDGE);
   const urge=(api.held.has('urge')||api.held.has('Space'))&&!tired;
   stamina=clamp(stamina+(urge?-24:13)*dt,0,100);if(stamina<=0){tired=true;api.toast('Edlu alasipoyayi',1);}if(stamina>30)tired=false;
   all.forEach(r=>{if(r.stun>0)r.stun-=dt;if(r.shake>0)r.shake-=dt;});
   /* damage lowers top speed */
   const fit=r=>.68+.32*r.hp/100;
   const want=(urge?19.5:tired?9.5:me.base)*fit(me)*(me.stun>0?.5:1);me.v+=(want-me.v)*Math.min(1,dt*2.2);me.d+=me.v*dt;
   rivals.forEach((r,i)=>{const gap=me.d-r.d;
    const pace=(r.base+Math.sin(time*.7+i*3)*1.5+(gap>25?1.4:gap<-30?-1.6:0))*fit(r)*(r.stun>0?.5:1);r.v+=(pace-r.v)*Math.min(1,dt*1.8);r.d+=r.v*dt;
    if((r.think-=dt)<=0){r.think=rand(1.6,3.2);const ram=Math.abs(gap)<6&&Math.random()<Math.min(.65,.2+level*.09);r.aim=ram?me.x:r.home+rand(-.8,.8);}
    let to=r.aim;const rock=items.find(it=>!it.hit.has(r)&&it.d-r.d>1&&it.d-r.d<12&&Math.abs(it.x-to)<2);
    if(rock){if(rock.dodge===undefined)rock.dodge=Math.random()<Math.min(.9,.55+level*.05);if(rock.dodge)to=clamp(rock.x+(rock.x>0?-2.4:2.4),-EDGE,EDGE);}
    r.x+=clamp(to-r.x,-(2.8+level*.2)*dt,(2.8+level*.2)*dt);});
   collide();
   items.forEach(it=>all.forEach(r=>{if(!it.hit.has(r)&&Math.abs(it.d-r.d+.2)<1.3&&Math.abs(it.x-r.x)<1.65){it.hit.add(r);const bad=it.hay?5:9;hurt(r,bad,.55);r.v*=.6;puff(it.x,zOf(r)-2.4,10);
     if(r===me){api.toast((it.hay?'Gaddi!':'Raayi!')+' -'+bad+'%',.8);api.tone(160,60,.3,'sawtooth',.2);}}}));
   stride+=dt*me.v*.8;all.forEach(r=>anim(r,dt));
   for(let i=dust.length-1;i>=0;i--){const p=dust[i];p.t-=dt;p.vy-=12*dt;p.m.position.x+=p.vx*dt;p.m.position.y=Math.max(.1,p.m.position.y+p.vy*dt);p.m.position.z+=(p.vz+me.v)*dt;if(p.t<=0){scene.remove(p.m);dust.splice(i,1);}}
   place();
   const place_=rank();api.score(place_+(['st','nd','rd'][place_-1]));api.info('Level '+level+' · '+Math.max(0,Math.ceil(GOAL-me.d))+' m\nEdla balam '+Math.ceil(stamina)+'%\nBandi damage '+Math.round(100-me.hp)+'%');
   if(done)return;
   if(me.hp<=0){done=true;api.end('Bandi virigipoyindi!','Level '+level+' lo aagipoyav',Math.round(me.d),'Level '+level+' malli aadu');}
   else if(me.d>=GOAL){done=true;const p=rank(),s=level*1000+Math.round(me.hp*5)+[500,250,100][p-1];
    if(p===1){champ=level+1;api.cheer();api.end('Nuvve gelichav!','Level '+level+' · Time '+time.toFixed(1)+'s\nNext: rivals vegamga, raallu ekkuva',s,'Level '+champ+' ki vellu');}
    else api.end(p===2?'Rendava sthanam':'Moodava sthanam','Level '+level+' gelavalante modata raavali',s,'Level '+level+' malli aadu');}
  }};
}});
})();

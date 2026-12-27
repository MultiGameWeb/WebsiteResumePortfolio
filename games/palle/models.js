/* Detailed 3D models (people, houses, vehicles, animals). Each static model is merged into one mesh so phones stay fast. */
window.Kit=(function(){
'use strict';
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),UP=V(0,1,0);
const SKIN=0xb97a56,DARK=0x1d1922,TYRE=0x17151b,STEEL=0xb9bec9,GLASS=0x2b4a6b,WOOD=0x8a5a2b;
const mat=c=>new T.MeshPhongMaterial({color:c,shininess:18,specular:0x222222});
function put(p,geo,c,x,y,z){const m=new T.Mesh(geo,mat(c));m.position.set(x||0,y||0,z||0);m.castShadow=m.receiveShadow=true;p.add(m);return m;}
const box=(p,w,h,d,c,x,y,z)=>put(p,new T.BoxGeometry(w,h,d),c,x,y,z);
const ball=(p,r,c,x,y,z,n)=>put(p,new T.SphereGeometry(r,n||14,n?Math.max(6,n-4):10),c,x,y,z);
const cyl=(p,a,b,h,c,x,y,z,n)=>put(p,new T.CylinderGeometry(a,b,h,n||12),c,x,y,z);
/* box with rounded edges */
function rbox(p,w,h,d,r,c,x,y,z){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const s=new T.Shape(),a=w/2-r,b=h/2-r;
 s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.lineTo(-a,-b);
 const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,curveSegments:4});g.translate(0,0,-(d-2*r)/2);return put(p,g,c,x,y,z);}
/* a rounded rod between two points */
function rod(p,a,b,r,c,ends,r2){const d=b.clone().sub(a),m=put(p,new T.CylinderGeometry(r2===undefined?r:r2,r,d.length(),10),c);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UP,d.normalize());
 if(ends!==false){ball(p,r,c,a.x,a.y,a.z,9);ball(p,r2===undefined?r:r2,c,b.x,b.y,b.z,9);}return m;}
function merge(group){group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert(),pos=[],nor=[],col=[],m4=new T.Matrix4();
 group.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(m4.multiplyMatrices(inv,o.matrixWorld));
  const p=g.attributes.position.array,n=g.attributes.normal.array,c=o.material.color;for(let i=0;i<p.length;i+=3){pos.push(p[i],p[i+1],p[i+2]);nor.push(n[i],n[i+1],n[i+2]);col.push(c.r,c.g,c.b);}g.dispose();o.geometry.dispose();o.material.dispose();});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
 const m=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:18,specular:0x222222}));m.castShadow=m.receiveShadow=true;return m;}
function baked(build){const g=new T.Group();build(g);return merge(g);}

/* people: joints are given for the left side and mirrored; they face -z */
const POSES={
 stand:{hip:[.17,.98,0],knee:[.19,.52,-.02],foot:[.2,.08,0],neck:[0,1.72,0],sh:[.37,1.62,0],el:[.5,1.27,0],hand:[.54,.93,-.04],head:[0,2.05,0]},
 ride:{hip:[.17,1.1,.2],knee:[.34,1.05,-.34],foot:[.34,.5,-.3],neck:[0,1.8,-.12],sh:[.35,1.68,-.08],el:[.44,1.4,-.4],hand:[.36,1.34,-.74],head:[0,2.11,-.18]},
 pillion:{hip:[.17,1.14,.78],knee:[.38,1.1,.34],foot:[.4,.55,.5],neck:[0,1.84,.62],sh:[.35,1.72,.64],el:[.42,1.42,.42],hand:[.24,1.36,.2],head:[0,2.15,.58]},
 sit:{hip:[.17,1,0],knee:[.2,1.02,-.48],foot:[.21,.55,-.55],neck:[0,1.7,.04],sh:[.36,1.6,.04],el:[.46,1.28,-.12],hand:[.28,1.18,-.45],head:[0,2.02,.02]}};
function head(g,o,at){const x=at[0],y=at[1],z=at[2];ball(g,.26,o.skin||SKIN,x,y,z,18);
 [-1,1].forEach(s=>{ball(g,.036,0xffffff,x+s*.09,y+.04,z-.232,8);ball(g,.022,DARK,x+s*.09,y+.04,z-.262,8);box(g,.1,.022,.02,DARK,x+s*.09,y+.105,z-.245);ball(g,.055,o.skin||SKIN,x+s*.255,y,z,8);});
 ball(g,.042,0xa8684a,x,y-.025,z-.262,8);box(g,.12,.028,.02,0x7a2f2f,x,y-.11,z-.236);
 if(o.helmet){const h=put(g,new T.SphereGeometry(.34,20,14,0,Math.PI*2,0,1.75),o.helmet,x,y+.03,z+.02);h.rotation.x=.32;rbox(g,.44,.07,.1,.03,DARK,x,y+.17,z-.27);box(g,.05,.02,.5,0xffffff,x,y+.375,z+.02);}
 else{const h=put(g,new T.SphereGeometry(.282,18,12,0,Math.PI*2,0,1.75),o.hair||0x17100e,x,y+.015,z+.015);h.rotation.x=.42;}}
function human(o){const P=POSES[o.pose||'stand'],g=new T.Group(),body=new T.Group(),shirt=o.shirt,pant=o.pant||0x2b2b59,skin=o.skin||SKIN;
 const hipC=V(0,P.hip[1],P.hip[2]),neck=V(...P.neck);
 const torso=rod(body,hipC,neck,.22,shirt,false,.31);torso.scale.z=.68;ball(body,.22,pant,hipC.x,hipC.y,hipC.z).scale.z=.75;
 const chest=ball(body,.31,shirt,neck.x,neck.y-.05,neck.z);chest.scale.set(1.08,.62,.7);rod(body,neck,V(P.head[0],P.head[1]-.18,P.head[2]),.09,skin,false);
 [-1,1].forEach(s=>{const m=a=>V(a[0]*s,a[1],a[2]);rod(body,m(P.hip),m(P.knee),.13,pant,true,.11);rod(body,m(P.knee),m(P.foot),.105,o.shorts?skin:pant,true,.085);rbox(body,.19,.12,.34,.05,DARK,P.foot[0]*s,P.foot[1]-.02,P.foot[2]-.08);});
 if(!o.noHead)head(body,o,P.head);g.add(merge(body));
 g.userData.arms=[-1,1].map(s=>{const a=new T.Group(),sh=V(P.sh[0]*s,P.sh[1],P.sh[2]),el=V(P.el[0]*s,P.el[1],P.el[2]).sub(sh),hand=V(P.hand[0]*s,P.hand[1],P.hand[2]).sub(sh);
  const m=baked(q=>{rod(q,V(0,0,0),el,.11,shirt,true,.09);rod(q,el,hand,.085,skin,true,.062);ball(q,.082,skin,hand.x,hand.y,hand.z,10);});a.add(m);a.position.copy(sh);g.add(a);return a;});
 return g;}

/* buildings and street things; fronts face +z */
const WALL=[0xf2c14e,0xe8837c,0x6fc0c0,0xf4ead8,0xa193d4,0xf29a5c,0x93c47d,0xd98bb0];
function window_(g,x,y,z,frame){box(g,.95,1,.12,frame,x,y,z);box(g,.72,.78,.14,GLASS,x,y,z+.01);box(g,.05,.8,.16,frame,x,y,z+.01);box(g,.74,.05,.16,frame,x,y,z+.01);box(g,1.1,.1,.3,0xd9cbb0,x,y-.56,z+.08);box(g,1.15,.08,.34,0xb5553c,x,y+.6,z+.1);}
function house(i){return baked(g=>{const w=4+(i%3)*.7,d=3.4,floors=1+(i%2),fh=2.3,h=floors*fh,c=WALL[i%WALL.length],trim=i%2?0xfff6e4:0x9b3d4a,f=d/2;
 rbox(g,w+.2,.3,d+.2,.06,0x8d8580,0,.15,0);box(g,w,h,d,c,0,.3+h/2,0);
 box(g,1.15,1.75,.1,trim,-w*.22,1.18,f);box(g,.9,1.6,.14,0x5a3320,-w*.22,1.1,f);ball(g,.06,0xffd23f,-w*.22+.28,1.1,f+.1,8);box(g,1.4,.16,.5,0xa49b94,-w*.22,.22,f+.35);
 window_(g,w*.22,1.5,f,trim);
 if(floors===2){box(g,w+.16,.16,d+.16,trim,0,.3+fh,0);window_(g,-w*.22,fh+1.45,f,trim);window_(g,w*.22,fh+1.45,f,trim);
  box(g,w*.9,.14,.9,0xd9cbb0,0,fh+.36,f+.45);box(g,w*.9,.08,.08,DARK,0,fh+1.05,f+.86);for(let k=0;k<=8;k++)box(g,.05,.68,.05,DARK,-w*.45+k*w*.9/8,fh+.72,f+.86);}
 else{const a=rbox(g,w*.92,.1,1.15,.03,i%4<2?0xe8245f:0x14936a,0,2.28,f+.55);a.rotation.x=.3;[-1,1].forEach(s=>cyl(g,.06,.06,1.9,0xd9cbb0,s*w*.44,1.2,f+1.05,8));}
 const top=.3+h;
 if(i%3===0){const s=new T.Shape();s.moveTo(-w/2-.35,0);s.lineTo(w/2+.35,0);s.lineTo(0,1.35);s.lineTo(-w/2-.35,0);const r=new T.ExtrudeGeometry(s,{depth:d+.5,bevelEnabled:false});r.translate(0,0,-(d+.5)/2);put(g,r,0xb5472f,0,top,0);
  const L=Math.hypot(w/2+.35,1.35),an=Math.atan2(1.35,w/2+.35);[-1,1].forEach(q=>{for(let k=1;k<5;k++){const t=k/5,b=box(g,.07,.07,d+.56,0x8e3423,q*(w/2+.35)*(1-t),top+1.35*t+.03,0);b.rotation.z=-q*an;}});box(g,.18,.14,d+.6,0x8e3423,0,top+1.36,0);}
 else{[[0,f],[0,-f]].forEach(p=>box(g,w+.1,.45,.16,trim,0,top+.22,p[1]));[-1,1].forEach(s=>box(g,.16,.45,d,trim,s*w/2,top+.22,0));
  cyl(g,.55,.55,.85,0x2f62b0,w*.24,top+.95,-.5,16);cyl(g,.2,.55,.2,0x2f62b0,w*.24,top+1.46,-.5,16);[-.3,.3].forEach(q=>box(g,.08,.55,.08,0x55504c,w*.24+q,top+.27,-.5));
  if(i%2)rbox(g,1.5,1.2,1.4,.08,WALL[(i+3)%WALL.length],-w*.2,top+.6,-.6);}
 });}
function tree(i){return baked(g=>{rod(g,V(0,0,0),V(.1,2.3,0),.22,0x6e4a32,false,.14);rod(g,V(.05,1.6,0),V(-.6,2.6,.2),.09,0x6e4a32,false);
 const C=[0x2f8a4f,0x3da35d,0x276f43];[[0,3.2,0,1.15],[-.85,2.85,.25,.8],[.85,2.9,-.2,.85],[.25,3.9,.2,.75],[-.2,2.8,-.75,.7]].forEach((b,k)=>ball(g,b[3],C[(k+i)%3],b[0],b[1],b[2],10));});}
function palm(){return baked(g=>{let a=V(0,0,0);for(let k=1;k<=6;k++){const b=V(Math.pow(k/6,2)*.7,k*.9,0);rod(g,a,b,.24-k*.018,k%2?0x6e4a32:0x7d5739,false,.23-k*.02);a=b;}
 for(let k=0;k<8;k++){const q=k*Math.PI/4,d=V(Math.cos(q),0,Math.sin(q));let p=a.clone();for(let s=1;s<=4;s++){const n=a.clone().addScaledVector(d,s*.75);n.y+=[.5,.65,.4,-.15][s-1];const leaf=rod(g,p,n,.02,s%2?0x2f8a4f:0x3da35d,false,.02);leaf.scale.set(13-s*2.4,1,1.5);p=n;}}
 [-.25,.25].forEach(q=>ball(g,.22,0x8a6a2a,a.x+q,a.y-.3,q,9));});}
function pole(){return baked(g=>{cyl(g,.11,.14,6,0x8a8580,0,3,0,9);box(g,1.3,.1,.1,0x5b5651,0,5.7,0);[-.55,0,.55].forEach(x=>ball(g,.08,0xdfe8ff,x,5.83,0,7));rod(g,V(0,4.7,0),V(.8,4.95,0),.05,0x8a8580,false);ball(g,.17,0xffe9a8,.88,4.9,0,9);});}

/* vehicles; wheels are separate so they can turn */
function wheel(p,x,y,z,r,wide,spokes){const t=wide||r*.28,m=baked(g=>{const tyre=put(g,new T.TorusGeometry(r-t,t,10,22),TYRE);tyre.rotation.y=Math.PI/2;
 const hub=cyl(g,r*.2,r*.2,t*2.4,STEEL,0,0,0,12);hub.rotation.z=Math.PI/2;const rim=put(g,new T.TorusGeometry(r-t*1.9,t*.3,8,22),spokes?WOOD:STEEL);rim.rotation.y=Math.PI/2;
 for(let k=0;k<(spokes||3);k++){const s=box(g,.05,2*(r-t*1.7),.06,spokes?WOOD:STEEL);s.rotation.x=k*Math.PI/(spokes||3);}});
 m.position.set(x,y,z);p.add(m);(p.userData.wheels=p.userData.wheels||[]).push({m,r});return m;}
function spin(v,dist){(v.userData.wheels||[]).forEach(w=>{w.m.rotation.x-=dist/w.r;});}
/* copy of a model that can be placed many times; keeps its wheel list */
function copy(o){const kept=[];o.traverse(q=>{kept.push([q,q.userData]);q.userData={};});const c=o.clone(true);kept.forEach(([q,d])=>{q.userData=d;});const ws=o.userData.wheels,ls=o.userData.legs,at=m=>c.children[o.children.indexOf(m)];if(ws)c.userData.wheels=ws.map(w=>({r:w.r,m:at(w.m)}));if(ls)c.userData.legs=ls.map(at);return c;}
function bike(color){const v=new T.Group();v.add(baked(g=>{
 rbox(g,.46,.36,.72,.16,color,0,.95,-.28);rbox(g,.36,.14,1.05,.06,DARK,0,1.02,.45);rbox(g,.38,.28,.5,.1,color,0,.86,.86);
 rbox(g,.36,.34,.55,.06,0x565b66,0,.56,-.1);for(let k=0;k<4;k++)box(g,.42,.035,.42,STEEL,0,.46+k*.08,-.1);
 rod(g,V(.24,.48,.05),V(.26,.55,1.15),.075,STEEL);[-1,1].forEach(s=>{rod(g,V(s*.14,.42,-1),V(s*.1,1.28,-.68),.045,STEEL);rod(g,V(s*.12,.5,.1),V(s*.14,.42,.95),.05,DARK);ball(g,.07,0xffa31a,s*.26,.98,1.08,8);rod(g,V(s*.3,1.34,-.72),V(s*.5,1.55,-.7),.018,DARK,false);ball(g,.085,STEEL,s*.52,1.57,-.7,9).scale.z=.35;});
 rod(g,V(-.46,1.31,-.72),V(.46,1.31,-.72),.035,DARK);ball(g,.2,color,0,1.16,-.84);ball(g,.13,0xfff3b0,0,1.16,-.98);rbox(g,.24,.1,.08,.03,0xe02a2a,0,.93,1.14);box(g,.34,.2,.03,0xffffff,0,.68,1.14);
 [[-1,.6],[.95,.6]].forEach(([z])=>{const f=put(g,new T.TorusGeometry(.5,.07,8,18,Math.PI*.62),color,0,.43,z);f.rotation.set(0,Math.PI/2,0);f.rotateZ(Math.PI*.19);});}));
 wheel(v,0,.43,-1,.43,.1);wheel(v,0,.43,.95,.43,.12);return v;}
function auto(){const v=new T.Group(),Y=0xffc61a,G=0x12805a;v.add(baked(g=>{
 rbox(g,1.66,.24,2.5,.1,DARK,0,.56,0);rbox(g,1.68,.2,1.3,.08,G,0,.74,.6);rbox(g,1.64,.55,.22,.1,Y,0,1.02,1.17);rbox(g,1.64,.42,.2,.09,Y,0,1.98,1.17);[-.72,.72].forEach(x=>rbox(g,.2,.75,.2,.08,Y,x,1.55,1.17));
 [-1,1].forEach(s=>{rbox(g,.14,.5,1.05,.06,Y,s*.77,1.02,.68);rod(g,V(s*.76,1.25,.2),V(s*.72,2.2,.2),.045,DARK);rod(g,V(s*.6,1.35,-.98),V(s*.7,2.2,-.78),.045,DARK);ball(g,.1,0xe02a2a,s*.66,.98,1.3,9);ball(g,.07,0xffa31a,s*.66,1.16,1.29,8);});
 rbox(g,1.02,.85,.55,.24,Y,0,1.02,-1.04);rbox(g,1.34,.1,.16,.04,DARK,0,1.4,-.98);ball(g,.16,0xfff3b0,0,1.02,-1.33);box(g,.5,.16,.04,0xffffff,0,.92,1.3);
 rbox(g,1.74,.2,2.15,.1,DARK,0,2.28,.18);rbox(g,1.5,.14,1.85,.07,Y,0,2.41,.2);rbox(g,1.34,.26,.55,.1,0x7a2233,0,.97,.82);rbox(g,1.34,.34,.16,.07,0x7a2233,0,1.2,1.03);rbox(g,.6,.22,.45,.08,0x333040,0,.9,-.28);rod(g,V(-.34,1.3,-.8),V(.34,1.3,-.8),.035,DARK);}));
 wheel(v,-.82,.38,.78,.38,.12);wheel(v,.82,.38,.78,.38,.12);wheel(v,0,.34,-1.16,.34,.1);return v;}
function car(color){const v=new T.Group();v.add(baked(g=>{
 rbox(g,1.86,.58,3.5,.22,color,0,.74,0);rbox(g,1.66,.66,1.9,.28,color,0,1.3,.15);
 [-1,1].forEach(s=>{box(g,.04,.34,.68,GLASS,s*.835,1.37,-.22);box(g,.04,.34,.68,GLASS,s*.835,1.37,.55);ball(g,.11,0xfff3b0,s*.6,.8,-1.75,10);rbox(g,.34,.14,.06,.03,0xd92323,s*.62,.86,1.76);rbox(g,.2,.12,.24,.05,color,s*.98,1.12,-.72);});
 box(g,1.34,.38,.04,GLASS,0,1.37,-.815);box(g,1.34,.34,.04,GLASS,0,1.37,1.115);rbox(g,1.9,.2,.2,.08,DARK,0,.55,1.7);rbox(g,1.9,.2,.2,.08,DARK,0,.55,-1.7);box(g,.6,.18,.05,0xffffff,0,.62,1.81);}));
 [-.88,.88].forEach(x=>[-1.15,1.15].forEach(z=>wheel(v,x,.4,z,.4,.13)));return v;}
function bus(color){const v=new T.Group();v.add(baked(g=>{
 rbox(g,2.3,2.25,6.2,.3,color,0,1.85,0);rbox(g,2.34,.28,6.15,.1,0xffe7b0,0,1.3,0);rbox(g,2,.22,5.4,.1,0xf4f4f4,0,3.08,0);
 [-1,1].forEach(s=>{for(let k=0;k<5;k++)rbox(g,.05,.72,.85,.02,GLASS,s*1.15,2.3,-2.2+k*1.05);ball(g,.14,0xfff3b0,s*.75,1.15,-3.1,10);rbox(g,.3,.2,.06,.03,0xd92323,s*.78,1.15,3.11);});
 rbox(g,1.9,.85,.06,.02,GLASS,0,2.3,3.11);rbox(g,1.9,.9,.06,.02,GLASS,0,2.3,-3.11);box(g,1.4,.3,.05,DARK,0,2.92,3.11);box(g,.7,.2,.05,0xffd23f,0,.95,3.12);}));
 [-1.08,1.08].forEach(x=>[-2,2].forEach(z=>wheel(v,x,.55,z,.55,.18)));return v;}
function lorry(){const v=new T.Group();v.add(baked(g=>{
 rbox(g,2.2,1.7,1.6,.28,0x1f6fc2,0,1.75,-1.9);rbox(g,1.9,.6,.05,.02,GLASS,0,2.1,-2.71);box(g,2.3,.22,5.2,DARK,0,.85,0);rbox(g,2.3,1.6,3.3,.1,0xe0662b,0,1.78,.85);
 for(let k=0;k<5;k++)box(g,2.36,1.5,.07,0x9c3f1d,0,1.78,-.55+k*.7);rbox(g,1.9,1.1,.06,.02,0xffd23f,0,1.8,2.52);box(g,1.5,.14,.08,0x12805a,0,1.95,2.56);box(g,1.1,.14,.08,0xe8245f,0,1.65,2.56);[-.85,.85].forEach(x=>rbox(g,.3,.18,.08,.03,0xd92323,x,.98,2.55));}));
 [-1.05,1.05].forEach(x=>[-1.85,1.6].forEach(z=>wheel(v,x,.55,z,.55,.19)));return v;}

/* cattle, facing -z, with four legs that swing */
function bull(color,horn){const v=new T.Group();v.add(baked(g=>{
 rbox(g,.78,.82,1.6,.34,color,0,1.18,0);ball(g,.33,color,0,1.62,-.45);rod(g,V(0,1.38,-.7),V(0,1.68,-1.08),.24,color,true,.19);
 rbox(g,.42,.44,.55,.17,color,0,1.68,-1.24);rbox(g,.34,.24,.22,.09,0xd9a595,0,1.56,-1.52);[-1,1].forEach(s=>{ball(g,.045,DARK,s*.19,1.76,-1.4,8);const e=ball(g,.12,color,s*.3,1.74,-1.08,9);e.scale.set(1.3,.55,.6);
  rod(g,V(s*.14,1.9,-1.2),V(s*.34,2.2,-1.22),.055,horn,false,.04);rod(g,V(s*.34,2.2,-1.22),V(s*.3,2.48,-1.3),.04,horn,false,.008);ball(g,.04,0xffd23f,s*.3,2.48,-1.3,8);});
 rod(g,V(0,1.42,.78),V(0,.75,1.02),.045,color,false,.03);ball(g,.09,DARK,0,.68,1.04,8);const n=put(g,new T.TorusGeometry(.25,.035,6,18),0xe8245f,0,1.52,-.86);n.rotation.x=.9;ball(g,.09,0xffd23f,0,1.27,-.98,9);}));
 v.userData.legs=[];[-.25,.25].forEach(x=>[-.55,.55].forEach(z=>{const l=baked(g=>{rod(g,V(0,0,0),V(0,-.45,.03),.13,color,false,.095);rod(g,V(0,-.45,.03),V(0,-.8,0),.085,color,true,.07);rbox(g,.17,.12,.2,.04,DARK,0,-.83,-.02);});l.position.set(x,.9,z);v.add(l);v.userData.legs.push(l);}));return v;}
function walk(b,t,amp){b.userData.legs.forEach((l,i)=>{l.rotation.x=Math.sin(t+(i%3?Math.PI:0))*amp;});}

/* open-top car, so everyone inside can be seen */
function jeep(color){const v=new T.Group();v.add(baked(g=>{
 rbox(g,2.16,.5,3.5,.2,color,0,.72,0);[-1,1].forEach(s=>{rbox(g,.16,.5,2.25,.07,color,s*1,1.14,.55);rbox(g,.3,.2,.95,.09,DARK,s*1.02,.86,-1.15);rbox(g,.3,.2,.95,.09,DARK,s*1.02,.86,1.15);ball(g,.12,0xfff3b0,s*.7,.84,-1.76,10);rbox(g,.3,.16,.06,.03,0xd92323,s*.76,.9,1.77);
  rod(g,V(s*.98,1,-.62),V(s*.9,1.82,-.48),.05,DARK);rod(g,V(s*.98,1.3,1.55),V(s*.92,2.05,1.5),.055,DARK);});
 rod(g,V(-.9,1.82,-.48),V(.9,1.82,-.48),.045,DARK);rod(g,V(-.92,2.05,1.5),V(.92,2.05,1.5),.055,DARK);rbox(g,2.1,.55,.18,.07,color,0,1.16,1.67);rbox(g,2,.42,.85,.18,color,0,1.04,-1.3);
 rbox(g,1.85,.42,.14,.06,0x333040,0,1.14,1.45);const sp=put(g,new T.TorusGeometry(.34,.13,10,20),TYRE,0,1.1,1.85);ball(g,.14,STEEL,0,1.1,1.9);box(g,.6,.18,.05,0xffffff,0,.62,1.79);rod(g,V(.45,1.35,-.75),V(.45,1.5,-.62),.04,DARK);const sw=put(g,new T.TorusGeometry(.2,.03,8,18),DARK,.45,1.5,-.6);sw.rotation.x=-.4;}));
 [-1.02,1.02].forEach(x=>[-1.15,1.15].forEach(z=>wheel(v,x,.45,z,.45,.15)));return v;}
function dog(color){const v=new T.Group();v.add(baked(g=>{rbox(g,.34,.34,.8,.15,color,0,.62,0);ball(g,.22,color,0,.9,-.5);rbox(g,.16,.14,.24,.06,color,0,.85,-.72);ball(g,.045,DARK,0,.87,-.85,8);
  [-1,1].forEach(s=>{ball(g,.03,DARK,s*.1,.96,-.68,8);const e=put(g,new T.ConeGeometry(.08,.2,8),DARK,s*.13,1.1,-.45);e.rotation.z=-s*.3;});rod(g,V(0,.72,.4),V(0,1.05,.62),.05,color,true,.025);}));
 v.userData.legs=[];[-.13,.13].forEach(x=>[-.28,.28].forEach(z=>{const l=baked(g=>{rod(g,V(0,0,0),V(0,-.44,0),.065,color,true,.045);});l.position.set(x,.5,z);v.add(l);v.userData.legs.push(l);}));return v;}

/* sun that throws shadows around the play area */
function shadows(scene,z){const s=scene.children.find(o=>o.isDirectionalLight);s.castShadow=true;s.position.set(-12,22,z+12);s.target.position.set(0,0,z);scene.add(s.target);
 s.shadow.mapSize.set(1024,1024);const c=s.shadow.camera;c.left=-22;c.right=22;c.top=24;c.bottom=-24;c.near=1;c.far=70;s.shadow.bias=-.0006;s.shadow.normalBias=.03;
 scene.children.forEach(o=>{if(o.isMesh&&o.geometry.type==='PlaneGeometry')o.receiveShadow=true;});}
return{V,put,box,ball,cyl,rbox,rod,merge,baked,human,house,tree,palm,pole,wheel,spin,copy,bike,auto,car,bus,lorry,bull,jeep,dog,walk,shadows};
})();

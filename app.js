const $=s=>document.querySelector(s), canvas=$('#sim'), ctx=canvas.getContext('2d'), W=800,H=480;
const demoIds=['hexapod','arm','balance','slam','lift','acoustic','hand','pcb'];
const names=['Hexapod','Robot arm','Balance','RGB-D SLAM','Lift mechanism','Acoustic chambers','Robotic hand','Mouse PCB'];
const demoIndexForProject=i=>demoIds.indexOf(projects[i].id);
const projectIndexForDemo=i=>projects.findIndex(p=>p.id===demoIds[i]);
const teal='#69e5cd',blue='#7faeff',ink='#e5f1f1',muted='#83a0ad',orange='#ffc276';
let active=1,state={},t=0,last=performance.now(),filter='All',running=true;
const detail=$('#detail'),lightbox=$('#lightbox');
let videoObserver;
function previewMedia(p){
 const still=p.preview || (p.photo ? './media/'+p.photo : '');
 if(p.video){
   const base=p.video.replace(/\.mp4$/i,'');
   return `<div class="video-frame"><img class="card-still" src="${still}" alt="${p.title}"><video class="card-video" muted loop playsinline controls preload="metadata" poster="${still}" aria-label="${p.title} project demonstration"><source src="./media/${base}.webm" type="video/webm"><source src="./media/${p.video}" type="video/mp4"></video><button type="button" class="play-fallback" aria-label="Play ${p.title} demonstration">▶ Play video</button><span class="media-error" role="status" hidden>Video unavailable · showing photo</span></div>`;
 }
 if(still)return `<img src="${still}" alt="${p.title}">`;
 if(p.id==='hand')return '<div class="hand-card-placeholder"><strong>Robotic hand</strong><span>Prototype in development</span></div>';
 return '<div class="slam-preview"><canvas id="slamThumb" width="500" height="280" aria-label="Illustrative depth mapping point cloud"></canvas></div>';
}
function setupVideos(){
 if(videoObserver)videoObserver.disconnect();
 const videos=[...document.querySelectorAll('.card-video')];
 function play(v){
   if(v.dataset.failed==='true'||v.dataset.userPaused==='true')return;
   v.muted=true;
   v.play().catch(()=>{v.closest('.video-frame').querySelector('.play-fallback').hidden=false});
 }
 videos.forEach(v=>{
   const frame=v.closest('.video-frame'),btn=frame.querySelector('.play-fallback'),error=frame.querySelector('.media-error');
   v.addEventListener('playing',()=>{frame.classList.add('is-playing');btn.hidden=true;error.hidden=true});
   v.addEventListener('pause',()=>{frame.classList.remove('is-playing');btn.hidden=false});
   v.addEventListener('error',()=>{v.dataset.failed='true';frame.classList.remove('is-playing');btn.hidden=true;error.hidden=false});
   v.addEventListener('pointerdown',()=>{v.dataset.userPaused='true'});
   btn.onclick=()=>{v.dataset.userPaused='false';play(v)};
 });
 if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
   videoObserver=new IntersectionObserver(entries=>entries.forEach(e=>{
     const v=e.target;
     if(e.isIntersecting){play(v)}else if(!v.paused){v.pause()}
   }),{threshold:.3});
   videos.forEach(v=>videoObserver.observe(v));
 }
}
function renderCards(){
  $('#cards').innerHTML=projects.map((p,i)=>`<article class="project-card" data-id="${p.id}" ${filter!=='All'&&p.status!==filter?'hidden':''}><div class="project-photo">${previewMedia(p)}</div><div class="card-body"><span class="status">${p.status}</span><h3>${p.title}</h3><p>${p.description}</p><div class="tags">${p.tags.map(x=>`<span class="tag">${x}</span>`).join('')}</div><div class="card-actions"><button class="text-btn" data-details="${i}">Project details</button><button class="outline" data-demo="${i}">Try demo</button></div></div></article>`).join('');
  setupVideos();
  document.querySelectorAll('[data-details]').forEach(b=>b.onclick=()=>openDetail(+b.dataset.details));
  document.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>{select(demoIndexForProject(+b.dataset.demo));$('#lab').scrollIntoView({behavior:'smooth'})});
  const c=$('#slamThumb');if(c){let g=c.getContext('2d');g.fillStyle='#101c26';g.fillRect(0,0,500,280);for(let x=20;x<480;x+=9)for(let y=20;y<260;y+=9){const xx=x+Math.sin(x*.4+y)*3,yy=y+Math.cos(x+y*.5)*3;if(x<85||y<55||x>410||y>215||(x>180&&x<255&&y>80&&y<155)){g.fillStyle=(x+y)%4?'#407d80':'#75e5ce';g.fillRect(xx,yy,2.1,2.1)}}g.strokeStyle=teal;g.lineWidth=2;g.beginPath();g.moveTo(130,210);g.lineTo(130,90);g.lineTo(360,90);g.lineTo(360,210);g.lineTo(130,210);g.stroke();g.fillStyle=teal;g.beginPath();g.arc(130,210,5,0,7);g.fill();g.fillStyle=muted;g.font='13px monospace';g.fillText('ILLUSTRATIVE RGB-D MAP',18,20)}
}
function renderFilters(){const values=['All','Lab research','Completed','Early development','In development'];$('#filters').innerHTML=values.map(v=>`<button class="filter ${v===filter?'active':''}" aria-pressed="${v===filter}" data-filter="${v}">${v}</button>`).join('');document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;renderFilters();renderCards()})}
function openDetail(i){
  let p=projects[i], gallery=p.gallery||[];
  const media=gallery.length||p.detailVideo?`<section class="detail-gallery"><h3>Project gallery</h3>${p.galleryLabel?`<p>${p.galleryLabel}</p>`:''}<div class="gallery-grid">${gallery.map(im=>`<figure><img src="${im.src}" alt="${im.alt}" loading="eager"><figcaption>${im.alt}</figcaption></figure>`).join('')}${p.detailVideo?`<figure><video controls playsinline preload="metadata" src="media/${p.detailVideo}"></video><figcaption>Additional project demonstration</figcaption></figure>`:''}</div></section>`:'';
  $('#detailContent').innerHTML=`<h2 class="detail-title">${p.title}</h2><p>${p.description}</p><div class="tags">${p.tags.map(x=>`<span class="tag">${x}</span>`).join('')}</div><div class="actions"><button class="primary" id="detailDemo">Try the concept demo</button>${p.video?`<button class="outline" id="watchDetail">Watch demonstration</button>`:''}</div>${p.video?`<div id="detailVideoWrap" hidden><video controls playsinline preload="metadata" src="media/${p.video}" aria-label="${p.title} project demonstration"></video></div>`:''}<div class="detail-content">${p.detail}</div>${media}`;
  $('#detailDemo').onclick=()=>{detail.close();select(demoIndexForProject(i));$('#lab').scrollIntoView({behavior:'smooth'})};
  if(p.video)$('#watchDetail').onclick=()=>{let wrap=$('#detailVideoWrap');wrap.hidden=!wrap.hidden;let v=wrap.querySelector('video');if(!wrap.hidden)v.play().catch(()=>{});else v.pause()};
  $('#detailContent').querySelectorAll('img').forEach(im=>{im.tabIndex=0;im.setAttribute('role','button');im.onclick=()=>{ $('#largePhoto').src=im.src;$('#largePhoto').alt=im.alt;lightbox.showModal()};im.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();im.click()}}});detail.showModal()
}
detail.addEventListener('close',()=>detail.querySelectorAll('video').forEach(v=>v.pause()));
$('#closeDetail').onclick=()=>detail.close();$('#closeLightbox').onclick=()=>lightbox.close();[detail,lightbox].forEach(d=>d.onclick=e=>{if(e.target===d)d.close()});
renderFilters();renderCards();
const meta=[
 {title:'Alternating tripod gait',desc:'Change the gait timing and the fraction of each cycle that a foot stays on the ground.',help:'Teal feet = ground contact · blue feet = swing phase.'},
 {title:'Inverse kinematics',desc:'Move the target to see how a two-link arm calculates joint angles. This is a planar illustration of the arm’s reach.',help:'Click or drag the target inside the reachable workspace.'},
 {title:'PD feedback control',desc:'Perturb a simplified balancing model, then adjust proportional and derivative gains to see the response.',help:'Use the push buttons to disturb the robot.'},
 {title:'RGB-D mapping & loop closure',desc:'A handheld RGB-D camera records color and distance together. SLAM estimates camera position and orientation, transforms depth into 3D points and combines the observations into a map. Returning to the starting area lets loop closure reduce accumulated pose drift.',help:'Play the scan to see the live RGB and depth views build a 3D point cloud. Apply loop closure after returning to the start.'},
 {title:'Lift subsystem concept',desc:'Explore vertical lift travel and a conceptual raised platform. This is a mechanism illustration, not the competition design.',help:'Adjust the platform height relative to the maximum travel.'},
 {title:'Acoustic chamber comparison',desc:'Compare illustrative sound decay in three chambers with different absorption levels.',help:'Choose a chamber and strike its virtual bell. Visual response only.'},
 {title:'Tendon-driven finger motion',desc:'Tendons pull the hinged finger segments so they flex toward the palm, out of the screen toward you. The thumb, central fingers and pinky can be adjusted separately in this actuation concept.',help:'Palm-facing view. The side view shows flexion toward the viewer; gold lines indicate tendons.'},
 {title:'Four-layer PCB layout',desc:'Explore the actual routed traces from the saved KiCad board. Select a copper layer to isolate its routing, or display all layers together. The board outline, pad centers and vias come from the original design.',help:'Route and pad visualization from the saved KiCad design. Copper pours, full pad shapes and 3D component geometry are not included.'}
];
function defaults(i){return [{phase:50,duty:60,speed:1},{x:532,y:180,l1:155,l2:140},{kp:14,kd:4,angle:0,velocity:0,history:[]},{step:0,auto:false,closure:false},{height:25},{material:0,hit:-10},{thumb:15,group:25,pinky:25},{layer:-1,references:true}][i]}
function slider(id,label,min,max,step,unit=''){return `<div class="control"><label for="${id}">${label}<output id="out-${id}">${state[id]}${unit}</output></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${state[id]}" data-unit="${unit}"></div>`}
function button(id,label){return `<button class="outline" id="${id}">${label}</button>`}
function select(i){active=i;state=defaults(i);t=0;$('#labTabs').innerHTML=projects.map(p=>{let j=demoIds.indexOf(p.id);return `<button role="tab" aria-selected="${i===j}" class="lab-tab ${i===j?'active':''}" data-tab="${j}">${names[j]}</button>`}).join('');document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>select(+b.dataset.tab));$('#labTitle').textContent=meta[i].title;$('#labDesc').textContent=meta[i].desc;$('#canvasHelp').textContent=meta[i].help;$('#openLabProject').onclick=()=>openDetail(projectIndexForDemo(i));
let html=[
()=>slider('phase','Tripod phase offset',0,100,5,'%')+slider('duty','Ground contact / duty cycle',20,90,5,'%')+slider('speed','Gait playback speed',.25,2,.25,'×'),
()=>slider('x','Target X',120,690,1)+slider('y','Target Y',65,420,1)+slider('l1','Proximal link length',100,210,5,' units')+slider('l2','Distal link length',90,190,5,' units'),
()=>slider('kp','Proportional gain',0,30,1)+slider('kd','Derivative gain',0,10,.5)+`<div class="control-buttons">${button('leftPush','Push left')}${button('rightPush','Push right')}</div>`,
()=>slider('step','Camera scan progress',0,100,1,'%')+`<div class="control-buttons">${button('scan','Play scan')}${button('closure','Apply loop closure')}</div>`,
()=>slider('height','Platform travel',0,100,1,'%'),
()=>`<div class="control-buttons">${[0,1,2].map((n)=>button('mat'+n,['Low absorption','Medium absorption','High absorption'][n])).join('')}</div><div class="control-buttons" style="margin-top:19px">${button('strike','Strike bell')}</div>`,
()=>slider('thumb','Thumb closure',0,100,1,'%')+slider('group','Index / middle / ring',0,100,1,'%')+slider('pinky','Pinky closure',0,100,1,'%')+`<div class="control-buttons">${button('openHand','Open hand')}${button('powerHand','Power grasp')}</div>`,
()=>`<div class="control"><label>Copper layers</label><div class="control-buttons pcb-layer-buttons">${[-1,0,1,2,3].map((n,j)=>button('pcbLayer'+(n+1),['All layers','Front','Inner 1','Inner 2','Back'][j])).join('')}</div></div><div class="control"><label for="pcbRefs"><span>Show component references</span><input id="pcbRefs" type="checkbox" checked></label></div>`
][i]();$('#controls').innerHTML=html;$('#controls').querySelectorAll('input[type=range]').forEach(el=>el.oninput=()=>{state[el.id]=+el.value;$('#out-'+el.id).textContent=el.value+el.dataset.unit;if(el.id==='step'){state.closure=false;$('#closure').textContent='Apply loop closure'};});
if(i===2){$('#leftPush').onclick=()=>{state.velocity-=1.25};$('#rightPush').onclick=()=>{state.velocity+=1.25}}
if(i===3){$('#scan').onclick=()=>{state.auto=!state.auto;if(state.step===100&&state.auto){state.step=0;state.closure=false;$('#closure').textContent='Apply loop closure'}$('#scan').textContent=state.auto?'Pause scan':'Play scan'};$('#closure').onclick=()=>{state.closure=state.step>=99;if(!state.closure){$('#closure').textContent='Finish scan first';setTimeout(()=>{if(active===3&&$('#closure'))$('#closure').textContent='Apply loop closure'},1500)}else{state.auto=false;$('#scan').textContent='Play scan';$('#closure').textContent='Loop closure applied'}}}
if(i===6){const pose=v=>{['thumb','group','pinky'].forEach(k=>{state[k]=v;$('#'+k).value=v;$('#out-'+k).textContent=v+'%'})};$('#openHand').onclick=()=>pose(0);$('#powerHand').onclick=()=>pose(100)}
if(i===7){const choose=n=>{state.layer=n;document.querySelectorAll('.pcb-layer-buttons button').forEach((b,j)=>{b.classList.toggle('chosen',j===n+1);b.setAttribute('aria-pressed',String(j===n+1))})};[-1,0,1,2,3].forEach(n=>$('#pcbLayer'+(n+1)).onclick=()=>choose(n));$('#pcbRefs').onchange=e=>state.references=e.target.checked;choose(-1)}
if(i===5){[0,1,2].forEach(n=>$('#mat'+n).onclick=()=>{state.material=n;state.hit=-10;document.querySelectorAll('[id^=mat]').forEach((b,j)=>b.style.borderColor=j===n?teal:'')});$('#mat0').style.borderColor=teal;$('#strike').onclick=()=>state.hit=t}
}
$('#reset').onclick=()=>select(active);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function line(x,y,x2,y2,col=muted,width=2){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
function circle(x,y,r,col,stroke){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function rect(x,y,w,h,fill,stroke){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.strokeRect(x,y,w,h)}}
function txt(s,x,y,color=muted,size=15,align='left'){ctx.fillStyle=color;ctx.font=`${size}px ui-monospace,monospace`;ctx.textAlign=align;ctx.fillText(s,x,y)}
function poly(points,col,width=2){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
function bg(){ctx.fillStyle='#0b171f';ctx.fillRect(0,0,W,H);for(let x=0;x<W;x+=32)line(x,0,x,H,'#182a34',1);for(let y=0;y<H;y+=32)line(0,y,W,y,'#182a34',1)}
function read(s){$('#readout').textContent=s}
function gait(){let ground=0;rect(320,125,160,216,'#253d48',blue);rect(341,147,118,171,'#13262e',teal);txt('HEXAPOD',400,240,ink,17,'center');for(let i=0;i<6;i++){let side=i<3?-1:1,ind=i%3,y=160+ind*72,x=400+side*80;let group=(ind+(side===1?1:0))%2;let phase=(t*state.speed*.65+(group?state.phase/100:0))%1,stance=phase<state.duty/100;let footX=x+side*(125+(stance?0:20*Math.sin(phase*6.28))), footY=y+34*Math.sin(phase*6.28);let col=stance?teal:blue;if(stance)ground++;poly([[x,y],[x+side*66,y-8],[footX,footY]],col,8);circle(x,y,9,'#527384',ink);circle(x+side*66,y-8,7,'#527384',col);circle(footX,footY,10,col);txt('L'+(i+1),footX,footY-18,col,13,'center');}
txt('TRIPOD TIMING',30,405,ink,14);for(let row=0;row<2;row++){let y=420+row*20;txt(row?'B':'A',30,y+9);rect(55,y,680,12,'#21303a');let offset=row?state.phase/100:0;for(let j=0;j<100;j++)if((j/100+offset)%1<state.duty/100)rect(55+j*6.8,y,6.5,12,teal);let xx=55+(t*state.speed*.65%1)*680;line(xx,y-3,xx,y+14,orange,2)}read('Feet in contact: '+ground+' / 6\nDuty cycle: '+state.duty+'%')}
function arm(){let bx=395,by=370,dx=state.x-bx,dy=by-state.y,r=Math.hypot(dx,dy),a=state.l1,b=state.l2,max=a+b,min=Math.abs(a-b),reachable=r<=max&&r>=min,rr=clamp(r,min+.01,max-.01),ang=Math.atan2(dy,dx),q2=-Math.acos(clamp((rr*rr-a*a-b*b)/(2*a*b),-1,1)),q1=ang-Math.atan2(b*Math.sin(q2),a+b*Math.cos(q2));let ex=bx+a*Math.cos(q1),ey=by-a*Math.sin(q1),tx=ex+b*Math.cos(q1+q2),ty=ey-b*Math.sin(q1+q2);
ctx.strokeStyle='#29454a';ctx.setLineDash([7,7]);ctx.beginPath();ctx.arc(bx,by,max,0,7);ctx.stroke();ctx.setLineDash([]);line(55,390,745,390,'#54656d',2);rect(bx-46,by,92,20,'#34515f',blue);line(bx,by,ex,ey,'#345664',23);line(ex,ey,tx,ty,'#73bfbd',15);[ [bx,by],[ex,ey]].forEach(([x,y])=>circle(x,y,12,'#162d3b',teal));circle(tx,ty,7,ink);circle(state.x,state.y,9,reachable?teal:orange);line(state.x-19,state.y,state.x+19,state.y,reachable?teal:orange,1);line(state.x,state.y-19,state.x,state.y+19,reachable?teal:orange,1);txt('TARGET',state.x+15,state.y-14,reachable?teal:orange,13);txt('BASE',bx,423,muted,14,'center');txt('2-LINK PLANAR MODEL',25,35,muted,14);read((reachable?'TARGET REACHABLE':'TARGET OUTSIDE WORKSPACE')+'\nJoint 1: '+(q1*180/Math.PI).toFixed(1)+'°  ·  Joint 2: '+(q2*180/Math.PI).toFixed(1)+'°')}
function balance(dt){let s=state;let acc=(7-s.kp)*s.angle-s.kd*s.velocity;s.velocity+=acc*dt;s.angle+=s.velocity*dt;if(Math.abs(s.angle)>1.2){s.angle=Math.sign(s.angle)*1.2;s.velocity=0}let x=400,y=320;line(60,366,740,366,'#60737b',2);ctx.save();ctx.translate(x,y);ctx.rotate(s.angle);rect(-42,-172,84,158,'#42606d',teal);rect(-25,-144,50,47,'#18313b',blue);circle(0,-103,8,teal);rect(-25,-74,50,32,'#293b46',muted);ctx.restore();circle(x,y,42,'#16232b',blue);circle(x,y,16,'#344f5c',teal);line(x,125,x,320,'#49666d',1);txt('UPRIGHT REFERENCE',414,120,muted,12);s.history.push(s.angle);if(s.history.length>160)s.history.shift();rect(40,382,720,70,'#101f29','#28404c');line(45,417,755,417,'#39505b',1);poly(s.history.map((v,i)=>[46+i/159*708,417-v*26]),teal,2);read('Tilt: '+(s.angle*180/Math.PI).toFixed(1)+'°\nController response: '+(Math.abs(s.angle)<.04?'near upright':'correcting / moving'))}
const roomPath=[[1.55,3.9],[1.55,1.15],[3.1,.85],[5.9,1.25],[6.25,3.4],[4.8,4.12],[1.55,3.9]];
const segments=[
 [0,0,7,0,'#8090a0'],[7,0,7,5,'#6d8995'],[7,5,0,5,'#938c7c'],[0,5,0,0,'#5c8185'],
 [3,2,4.25,2,'#a47f5b'],[4.25,2,4.25,3.15,'#967958'],[4.25,3.15,3,3.15,'#806d57'],[3,3.15,3,2,'#9b856b']
];
function cameraAt(f){
 let j=Math.min(roomPath.length-2,Math.floor(f*(roomPath.length-1))),u=f*(roomPath.length-1)-j,a=roomPath[j],b=roomPath[j+1];
 let x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;
 // Face toward the room interior while walking, revealing walls and furniture.
 return {x,y,yaw:Math.atan2(2.5-y,3.5-x)+.55*Math.sin(f*Math.PI*4)}
}
function cast(cam,ang){
 let dx=Math.cos(ang),dy=Math.sin(ang),best=null;
 segments.forEach((s,id)=>{let sx=s[2]-s[0],sy=s[3]-s[1],det=dx*sy-dy*sx;if(Math.abs(det)<.000001)return;let qx=s[0]-cam.x,qy=s[1]-cam.y,t=(qx*sy-qy*sx)/det,u=(qx*dy-qy*dx)/det;if(t>.01&&u>=0&&u<=1&&(!best||t<best.d))best={x:cam.x+dx*t,y:cam.y+dy*t,d:t,h:id>3?1.1:2.5,color:s[4],id}});
 return best
}
function cameraFrame(cam,x,y,w,h,depth){
 rect(x,y,w,h,depth?'#27303a':'#283e49','#49616a');rect(x,y+h*.53,w,h*.47,depth?'#101a22':'#645746');
 for(let i=0;i<Math.floor(w/3);i++){let offset=(i/(w/3)-.5)*1.2,hit=cast(cam,cam.yaw+offset);if(!hit)continue;let d=hit.d*Math.cos(offset),height=Math.min(h*1.25, h*hit.h/(d*1.85));let bottom=y+h*.53+h*1.2/(d*1.85),top=bottom-height;
 let value=Math.max(25,Math.min(235,Math.round(245-d*35))),col=depth?`rgb(${value},${Math.round(value*.82)},${Math.round(265-value*.72)})`:hit.color;
 let y1=Math.max(y,top),y2=Math.min(y+h,bottom);if(y2>y1)rect(x+i*3,y1,3,y2-y1,col);
 if(!depth&&i%12===0&&y2>y1)line(x+i*3,y1,x+i*3,y2,'#00000016',1)
 }
}
function slam(dt){
 if(state.auto){if(state.step===0)state.closure=false;state.step=Math.min(100,state.step+dt*9);$('#step').value=state.step;$('#out-step').textContent=Math.round(state.step)+'%';if(state.step>=100){state.auto=false;$('#scan').textContent='Play scan'}}
 const f=state.step/100,cam=cameraAt(f);
 txt('RGB IMAGE',24,31,ink,14);cameraFrame(cam,24,45,250,149,false);
 txt('DEPTH IMAGE',24,222,ink,14);cameraFrame(cam,24,237,250,149,true);
 txt('NEAR',24,407,orange,11);txt('FAR',274,407,blue,11,'right');
 for(let i=0;i<100;i++){let v=235-i*2;rect(78+i*1.42,397,1.6,8,`rgb(${v},${Math.round(v*.82)},${Math.round(265-v*.72)})`)}
 // Fixed isometric projection, with the same true geometry as the two camera panels.
 const pr=(x,y,z)=>[505+(x-y)*34,162+(x+y)*18-z*44];
 function edge(a,b,col='#2b4650',w=1){let A=pr(...a),B=pr(...b);line(A[0],A[1],B[0],B[1],col,w)}
 txt('3D MAP + ESTIMATED CAMERA PATH',300,31,ink,14);
 for(let i=0;i<=7;i++)edge([i,0,0],[i,5,0]);for(let i=0;i<=5;i++)edge([0,i,0],[7,i,0]);
 [[0,0],[7,0],[7,5],[0,5]].forEach(([x,y])=>edge([x,y,0],[x,y,2.5],'#1d3a45',1));
 let samples=new Map(),traj=[];
 const steps=Math.floor(f*72);
 for(let k=0;k<=steps;k++){
  let u=k/72,c=cameraAt(u),drift=state.closure?0:u*.66;
  traj.push(pr(c.x+drift,c.y-drift*.4,0.16));
  for(let j=0;j<35;j++){let a=c.yaw+(j/34-.5)*1.24,h=cast(c,a);if(h){for(let z=.10;z<h.h;z+=.32){let x=h.x+drift,y=h.y-drift*.4,key=[Math.round(x*10),Math.round(y*10),Math.round(z*10)].join(':');samples.set(key,{x,y,z,color:h.color})}}}
 }
 const obs=[...samples.values()].sort((a,b)=>(a.x+a.y)-(b.x+b.y));
 obs.forEach(o=>{let a=pr(o.x,o.y,o.z);rect(a[0],a[1],2.6,2.6,o.color)});
 if(traj.length>1)poly(traj,blue,3);
 let marker=traj.at(-1),origin=pr(roomPath[0][0],roomPath[0][1],.16);
 circle(origin[0],origin[1],5,ink);
 if(marker){circle(marker[0],marker[1],7,orange,ink);let a=pr(cam.x+(state.closure?0:f*.66),cam.y-(state.closure?0:f*.264),1.25);line(marker[0],marker[1],a[0],a[1],orange,2);circle(a[0],a[1],6,orange)}
 txt('START',origin[0]-10,origin[1]+20,ink,11,'right');txt('Camera path',312,419,blue,12);txt('Mapped depth points',476,419,teal,12);
 txt('Capture RGB + depth  →  estimate pose  →  fuse observations',400,462,muted,12,'center');
 read('Camera scan: '+Math.round(state.step)+'% · '+obs.length+' illustrative depth points\n'+(state.closure?'Loop closure applied: aligned return to the start.':state.step>=99?'Camera returned to start. Apply loop closure to correct drift.':'Estimating camera pose and accumulating depth points.'))
}
function lift(){let x=400,y=340-state.height*2.3;line(90,403,710,403,'#60737b',2);rect(248,385,310,18,'#40525f',blue);rect(280,95,18,290,'#3a525e',muted);rect(502,95,18,290,'#3a525e',muted);line(289,95,511,95,blue,8);rect(280,y,240,18,'#4c787a',teal);rect(324,y-60,152,60,'#283c48',blue);txt('LOAD',400,y-25,ink,15,'center');line(565,110,565,385,muted,2);for(let i=0;i<=10;i++)line(559,110+i*27.5,574,110+i*27.5,muted,1);line(520,y,590,y,teal,2);txt(Math.round(state.height)+'%',598,y+5,teal,16);txt('VERTICAL LIFT CONCEPT',25,35,muted,14);read('Relative lift travel: '+state.height+'%\nIllustrative platform position')}
function acoustic(){let names=['LOW','MEDIUM','HIGH'],decay=[.9,1.8,3.4],elapsed=Math.max(0,t-state.hit);for(let i=0;i<3;i++){let x=45+i*252;rect(x,90,205,175,'#142a33',i===state.material?teal:'#324b57');for(let j=0;j<10;j++){line(x+5,99+j*16,x+15+(i*3),99+j*16,'#516574',2);line(x+191-i*3,99+j*16,x+200,99+j*16,'#516574',2)}circle(x+103,172,25,'#ac8254',orange);rect(x+88,188,30,5,orange);if(i===state.material&&elapsed<4){for(let j=0;j<3;j++){let r=28+(elapsed*70+j*25)%70;ctx.globalAlpha=Math.exp(-elapsed*decay[i])*.8;ctx.strokeStyle=teal;ctx.beginPath();ctx.arc(x+103,172,r,0,7);ctx.stroke();ctx.globalAlpha=1}}txt(names[i]+' ABSORPTION',x+103,288,i===state.material?teal:muted,12,'center');}rect(45,321,710,119,'#0e1d25','#31434d');for(let i=0;i<3;i++){let col=[orange,blue,teal][i];poly(Array.from({length:150},(_,j)=>[55+j*4.6,430-100*Math.exp(-j/149*4*decay[i])]),col,i===state.material?3:1);txt(names[i],70+i*150,342,col,12)}read('Selected chamber: '+names[state.material]+' absorption\nDecay curves are qualitative, not measured.')}
function hand(){
 const baseY=277;
 // Camera faces the palm. Positive z is toward the viewer; y increases downwards.
 const project=([x,y,z])=>[x+(x-323)*z*.00045,y+z*.38];
 const digits=[{x:238,len:47,c:state.pinky,label:'Pinky'},{x:289,len:63,c:state.group,label:'Ring'},{x:342,len:72,c:state.group,label:'Middle'},{x:395,len:62,c:state.group,label:'Index'}];
 function segment(a,b,w){
  let A=project(a),B=project(b),scale=1+(a[2]+b[2])*.0011;
  ctx.lineCap='round';line(A[0],A[1],B[0],B[1],'#203b49',w*scale+6);line(A[0],A[1],B[0],B[1],'#85aab8',w*scale);line(A[0],A[1],B[0],B[1],orange,2.5);ctx.lineCap='butt';
 }
 function digitPoints(x,y,len,c){
  const points=[[x,y,0]];let phi=0;
  [1,.72,.53].forEach((ratio,j)=>{phi+=c/100*[.83,1.07,.83][j];let prev=points.at(-1);points.push([x,prev[1]-Math.cos(phi)*len*ratio,prev[2]+Math.sin(phi)*len*ratio])});return points;
 }
 // Palm remains fixed; phalanges move in a plane perpendicular to it.
 ctx.fillStyle='#2f4a58';ctx.strokeStyle=blue;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(213,baseY,210,145,25);ctx.fill();ctx.stroke();rect(268,420,108,37,'#20333e','#526c79');
 // Shaded forearm and tendons routed over the palm.
 digits.forEach((f)=>line(f.x,baseY+76,f.x,baseY,orange,2));
 digits.forEach(f=>{
   const chain=digitPoints(f.x,baseY,f.len,f.c);
   for(let j=0;j<chain.length-1;j++)segment(chain[j],chain[j+1],31-j*4);
   chain.forEach((p,j)=>{const xy=project(p);circle(xy[0],xy[1],j===0?9:7+p[2]*.012,'#263e4b',teal)});
   txt(f.label,f.x,64,muted,12,'center');
 });
 // Thumb sweeps naturally across the palm while flexing toward the observer.
 let thumb=[[423,352,0]],ang=.82+state.thumb/100*1.3;
 [58,44].forEach((l,j)=>{let prev=thumb.at(-1);thumb.push([prev[0]+Math.cos(ang+j*.35)*l,prev[1]-Math.sin(ang+j*.35)*l*.75,prev[2]+state.thumb/100*l*.85])});
 for(let j=0;j<thumb.length-1;j++)segment(thumb[j],thumb[j+1],32-j*5);
 thumb.forEach(p=>{let xy=project(p);circle(xy[0],xy[1],8,'#263e4b',teal)});
 txt('PALM-FACING VIEW',25,34,ink,14);
 txt('PALM',323,396,ink,14,'center');
 // Profile clarifies forward flexion and why front-view fingers foreshorten.
 rect(531,86,245,325,'#101f27','#344b56');txt('SIDE VIEW',548,110,ink,13);
 txt('Toward viewer →',548,134,orange,12);
 let pts=digitPoints(0,0,66,state.group).map(([x,y,z])=>[586+z*1.02,308+y]);
 line(586,308,586,386,'#597a87',32);
 for(let j=0;j<pts.length-1;j++){ctx.lineCap='round';line(...pts[j],...pts[j+1],'#85aab8',22-j*3);line(...pts[j],...pts[j+1],orange,2);ctx.lineCap='butt'}
 pts.forEach(p=>circle(...p,6,'#203441',teal));
 txt('Finger bends toward palm',548,397,muted,11);
 read('Thumb: '+state.thumb+'% · Central fingers: '+state.group+'%\nPinky: '+state.pinky+'% · Conceptual flexion toward the viewer')
}
function pcb(){
 const colors=['#f18a68','#6ab59d','#bb91e3','#7daaff'],labels=['Front copper','Inner copper 1','Inner copper 2','Back copper'];
 const b=pcbLayout.bounds,scale=Math.min(405/(b[3]-b[1]),378/(b[2]-b[0])),boardW=(b[2]-b[0])*scale,boardH=(b[3]-b[1])*scale;
 const at=(x,y)=>[260-boardW/2+(x-b[0])*scale,42+(y-b[1])*scale];
 ctx.beginPath();
 for(const contour of pcbLayout.outline){contour.forEach((p,i)=>{let xy=at(...p);i?ctx.lineTo(...xy):ctx.moveTo(...xy)});ctx.closePath()}
 ctx.fillStyle='#153e35';ctx.fill('evenodd');ctx.strokeStyle='#75bba6';ctx.lineWidth=1.6;ctx.stroke();
 let count=0;
 for(const tr of pcbLayout.tracks){const [layer,x1,y1,x2,y2,w]=tr;if(state.layer!==-1&&layer!==state.layer)continue;const a=at(x1,y1),z=at(x2,y2);line(...a,...z,colors[layer],Math.max(.8,w*scale));count++}
 for(const p of pcbLayout.pads){const [x,y,size,mask,ref,through]=p;if(state.layer!==-1&&!(mask&(1<<state.layer)))continue;const xy=at(x,y);circle(...xy,Math.max(1.7,Math.min(6,size*scale*.34)),'#e9c981');if(through)circle(...xy,1.6,'#21353c')}
 for(const v of pcbLayout.vias){const xy=at(v[0],v[1]);circle(...xy,1.8,'#e3ba74');circle(...xy,.75,'#1c3136')}
 if(state.references){for(const ref of pcbLayout.refs){if(!['U1','U2','U3','ENC1','SW2','SW3','J1','J2','J3'].includes(ref[0]))continue;const xy=at(ref[2],ref[3]);ctx.font='bold 11px ui-monospace,monospace';ctx.textAlign='center';ctx.strokeStyle='#091819';ctx.lineWidth=4;ctx.strokeText(ref[0],xy[0],xy[1]-5);txt(ref[0],xy[0],xy[1]-5,ink,11,'center')}}
 txt('REV A · SAVED KICAD LAYOUT',28,24,ink,14);
 txt('COPPER LAYERS',484,74,ink,15);
 labels.forEach((name,i)=>{let y=103+i*34;rect(483,y-12,13,13,colors[i]);txt(name,506,y,i===state.layer||state.layer===-1?ink:muted,13)});
 circle(489,251,4,'#e9c981');txt('Pad centers / vias',507,255,muted,12);
 txt('U1  BLE module',484,303,ink,13);txt('U2  Optical sensor',484,324,ink,13);txt('U3  AA boost converter',484,345,ink,13);txt('ENC1  Wheel encoder',484,366,ink,13);
 txt('View through PCB · not a fabrication drawing',400,468,muted,12,'center');
 read((state.layer<0?'All four copper layers':labels[state.layer])+'\n'+count+' routed segments shown · saved design')
}
function loop(now){let dt=Math.min(.04,(now-last)/1000);last=now;t+=dt;bg();[gait,arm,()=>balance(dt),()=>slam(dt),lift,acoustic,hand,pcb][active]();requestAnimationFrame(loop)}
let drag=false;function pointer(e){if(active!==1)return;let r=canvas.getBoundingClientRect();state.x=clamp((e.clientX-r.left)/r.width*W,120,690);state.y=clamp((e.clientY-r.top)/r.height*H,65,420);['x','y'].forEach(k=>{$('#'+k).value=state[k];$('#out-'+k).textContent=Math.round(state[k])})}
canvas.addEventListener('pointerdown',e=>{if(active===1){drag=true;canvas.setPointerCapture(e.pointerId);pointer(e)}});canvas.addEventListener('pointermove',e=>{if(drag)pointer(e)});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
select(1);requestAnimationFrame(loop);

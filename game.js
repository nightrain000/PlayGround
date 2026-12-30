const cv=document.getElementById('game'),ctx=cv.getContext('2d');
let W,H,shake=0,last=0,t=0;
function resize(){W=cv.width=innerWidth;H=cv.height=innerHeight}addEventListener('resize',resize);resize();
const keys={},touch={x:0};
addEventListener('keydown',e=>{keys[e.key.toLower?e.key.toLowerCase():e.key]=true;if(e.key==='j')attack();if(e.key==='k')guard=true;if(e.key==='l')dodge()});
addEventListener('keyup',e=>{keys[e.key.toLower?e.key.toLowerCase():e.key]=false;if(e.key==='k')guard=false});
let guard=false,combo=0,comboT=0;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const player={x:W*.34,y:0,vx:0,dir:1,hp:100,stam:100,dead:false,atk:0,atkT:0,guard:false,inv:0,leg:false};
const enemies=[];const blood=[];const embers=[];for(let i=0;i<100;i++)embers.push({x:rand(0,2000),y:rand(120,800),s:rand(.3,1.4),p:rand(0,6)});
function spawn(n){enemies.length=0;for(let i=0;i<n;i++)enemies.push({x:W*.55+i*110+rand(-30,70),y:0,hp:55+i*8,stam:100,dir:-1,atk:0,cd:rand(.5,2),hit:0,dead:false,leg:false,head:false,arm:false,scale:rand(.92,1.1)})}spawn(3);
function attack(){if(player.dead||player.stam<12||player.atkT>0)return;player.stam-=12;player.atk=1;player.atkT=.38;combo=(comboT>0?combo+1:1)%3;comboT=.7;setTimeout(()=>{player.atk=0},380)}
function dodge(){if(player.dead||player.stam<22||player.inv>0)return;player.stam-=22;player.inv=.45;player.vx=player.dir*650;setTimeout(()=>player.inv=Math.max(0,player.inv),450)}
function guardOn(){guard=true}function guardOff(){guard=false}
document.getElementById('bAtk').addEventListener('pointerdown',attack);document.getElementById('bDodge').addEventListener('pointerdown',dodge);let bg=document.getElementById('bGuard');bg.addEventListener('pointerdown',()=>guard=true);bg.addEventListener('pointerup',()=>guard=false);
const stick=document.getElementById('stick'),dot=document.getElementById('stickdot');let stickId=null;
stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e)});stick.addEventListener('pointerup',()=>{stickId=null;touch.x=0;dot.style.transform='';});
function moveStick(e){let r=stick.getBoundingRect(),x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2),d=Math.min(38,Math.hypot(x,y)),a=Math.atan2(y,x);touch.x=(d>8?x/Math.max(38,Math.hypot(x,y)):0);dot.style.transform=`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px)`}
function splat(x,y,n=8,big=false){for(let i=0;i<n;i++)blood.push({x,y,vx:rand(-230,230),vy:rand(-300,-40),life:rand(.5,1.8),s:rand(2,big?8:5),r:rand(0,6)});document.getElementById('flash').className='flash on';setTimeout(()=>document.getElementById('flash').className='flash',180)}
function drawBg(){let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#18191a');g.addColorStop(.55,'#3a2c21');g.addColorStop(.56,'#241812');g.addColorStop(1,'#100d0b');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // sky haze
 ctx.fillStyle='rgba(197,151,98,.07)';ctx.beginPath();ctx.arc(W*.5,H*.38,Math.min(W,H)*.35,0,Math.PI*2);ctx.fill();
 // distant crowd
 ctx.fillStyle='#111';for(let i=0;i<Math.ceil(W/18);i++){let x=i*18,hh=20+((i*37)%30);ctx.fillRect(x,H*.28-hh,12,hh+100)}
 ctx.fillStyle='#2b2018';ctx.fillRect(0,H*.43,W,H*.57);
 // arches
 ctx.fillStyle='#171210';for(let i=-1;i<W;i+=W/5){ctx.fillRect(i+35,H*.14,18,H*.29);ctx.fillRect(i+130,H*.14,18,H*.29);ctx.beginPath();ctx.arc(i+91,H*.14,38,Math.PI,0);ctx.fill()}
 ctx.fillStyle='#503729';ctx.fillRect(0,H*.58,W,16);ctx.fillStyle='#19120f';ctx.fillRect(0,H*.62,W,H*.38);
 ctx.strokeStyle='#46382c';ctx.lineWidth=2;for(let x=0;x<W;x+=70){ctx.beginPath();ctx.moveTo(x,H*.62);ctx.lineTo(x-30,H);ctx.stroke()}
 // sand
 ctx.fillStyle='#5b4633';ctx.fillRect(0,H*.62,W,H*.38);ctx.fillStyle='#76583b';for(let i=0;i<260;i++){let x=(i*83)%W,y=H*.64+(i*47)%Math.max(80,H*.34);ctx.fillRect(x,y,rand(2,5),1)}
 embers.forEach(p=>{p.y-=p.s;p.x+=Math.sin(t+p.p)*.15;if(p.y<H*.58)p.y=H*.65+rand(0,H*.28);ctx.fillStyle='rgba(190,92,45,.35)';ctx.fillRect(p.x,p.y,1.5,1.5)})}
function drawHuman(e,p=false){if(e.dead&&!e.hit)return;let x=e.x,y=H*.63-e.y,sc=e.scale||1,dir=e.dir||1;ctx.save();ctx.translate(x,y);ctx.scale(dir*sc,sc);
 // shadow
 ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(0,5,32,8,0,0,Math.PI*2);ctx.fill();if(p&&e.inv>0)ctx.globalAlpha=.65;
 ctx.fillStyle=p?'#6b2923':'#4b4037';ctx.fillRect(-17,-60,34,42); // torso
 ctx.fillStyle=p?'#8a1e1a':'#7a5b41';ctx.fillRect(-15,-55,30,12);
 ctx.fillStyle='#a77a57';ctx.fillRect(-10,-92,20,30); // head
 ctx.fillStyle=p?'#241a16':'#34251c';ctx.fillRect(-12,-96,24,8); // hair/helmet
 if(p){ctx.fillStyle='#ad8a46';ctx.fillRect(-13,-86,26,5);ctx.fillRect(-23,-78,46,6)}
 ctx.fillStyle=p?'#3a3a38':'#4a3a30'; // limbs
 let step=Math.sin(t*8)*5;if(!e.dead){ctx.fillRect(-12,-24,9,26+(e.leg?0:step));ctx.fillRect(4,-24,9,26+(e.leg?0:-step))}
 ctx.fillRect(-24,-54,9,38);ctx.fillRect(15,-54,9,38);
 if(p&&e.atk>0){ctx.save();ctx.translate(19,-50);ctx.rotate(-.9+(1-e.atk)*2.3);ctx.fillStyle='#bfc1bd';ctx.fillRect(0,-3,55,6);ctx.fillStyle='#b98a38';ctx.fillRect(48,-7,12,14);ctx.restore()}else{ctx.fillStyle='#77756d';ctx.fillRect(p?20:-18,-52,6,38)}
 if(e.dead){ctx.rotate(.8);ctx.fillStyle='#5b201b';ctx.fillRect(-20,-20,40,12)}
 ctx.restore()}
function update(dt){t+=dt;comboT-=dt;if(player.hp<=0)return;let move=(keys['a']?-1:0)+(keys['d']?1:0)+touch.x;if(Math.abs(move)>0){player.dir=Math.sign(move);if(!player.inv)player.vx=move*190}else player.vx*=.82;if(player.inv>0){}player.x=clamp(player.x+player.vx*dt,60,W-60);player.inv-=dt;player.stam=clamp(player.stam+(guard?10:18)*dt,0,100);guard=guard&&(player.stam>0);player.guard=guard;
 // player sword hit
 if(player.atk>0){for(const e of enemies){if(e.dead)continue;let dx=e.x-player.x;if(Math.abs(dx)<70&&Math.sign(dx||1)==player.dir){e.hp-=42*dt;e.hit=.12;if(Math.random()<.25)splat(e.x,H*.58,2);if(e.hp<=18&&!e.leg){e.leg=true;splat(e.x,H*.66,12,true)}if(e.hp<=0){e.dead=true;e.hit=1;splat(e.x,H*.58,25,true);shake=12;document.getElementById('gold').textContent=+document.getElementById('gold').textContent+12;document.getElementById('fame').textContent=+document.getElementById('fame').textContent+15}}}}
 for(const e of enemies){if(e.dead){e.hit-=dt;continue}e.dir=e.x>player.x?-1:1;if(Math.abs(e.x-player.x)>48){e.x+=e.dir*(-180)*dt}else{e.cd-=dt;if(e.cd<=0){e.atk=.28;e.cd=rand(.8,1.8);setTimeout(()=>{if(Math.abs(e.x-player.x)<65&&!e.dead){if(player.inv>0){e.stam-=30}else if(player.guard&&player.stam>8){player.stam-=14;e.dir=e.dir*-1;splat(player.x,H*.57,3)}else{player.hp-=8+srand();splat(player.x,H*.58,10,true);shake=7}}},180)}}}
 if(enemies.every(e=>e.dead)){setTimeout(()=>{if(enemies.every(e=>e.dead)){spawn(3+Math.floor(Math.random()*2));document.getElementById('waveName').textContent=['ARENA DOS ESCRAVOS','ARENA DE MADEIRA','COLISEU DE ROMA'][Math.min(2,Math.floor((+document.getElementById('fame').textContent)/80))];document.getElementById('notice').className='notice show'}},0)}
 player.hp=clamp(player.hp,0,100);document.getElementById('hp').style.width=player.hp+'%';document.getElementById('stam').style.width=player.stam+'%';
 for(const b of blood){b.vy+=700*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.y>H*.82){b.y=H*.82;b.vx*=.2;b.vy*=-.15;b.life-=dt*2}}while(blood.length&&blood[0].life<0)blood.shift();shake*=.85;
}
let srand=()=>rand(-3,5);
function render(){ctx.save();if(shake>1)ctx.translate(rand(-shake,shake),rand(-shake,shake));drawBg();for(const b of blood){ctx.fillStyle=b.life>0?'#9d1712':'#5c100d';ctx.beginPath();ctx.arc(b.x,b.y,b.s,0,6.28);ctx.fill()}drawHuman(player,true);for(const e of enemies)drawHuman(e,false);ctx.restore();}
function loop(now){let dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);

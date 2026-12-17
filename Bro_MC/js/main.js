function sprite(rows,x,y,s,type=-1,pose=null,paintPixel=rect){
 const colors=type>=0?{'#':'#17202a',k:'#16161a',...mobs[type].colors}:steveColors
 const halfShadow=type<0?4:5
 paintPixel(x-halfShadow*s,y+rows.length*s/2-s,2*halfShadow*s,2*s,'#14233266')
 rows.forEach((row,j)=>[...row].forEach((v,i)=>{
  if(!colors[v])return
  let px=x+(i-row.length/2)*s,py=y+(j-rows.length/2)*s
  if(pose){
   const side=i<row.length/2?-1:1
   if(type<0&&j>=10&&j<=14&&(i<3||i>6)){
    px+=side*Math.round(Math.abs(pose.stride)*2)
    py+=Math.round(side*pose.stride*3)
   }
   if(type<=2&&j>=rows.length-3){
    py-=Math.max(0,Math.round(side*pose.stride*3))
    px+=Math.round(side*pose.stride*2)
   }
   if(type===0&&j>=9&&j<=12&&(i<4||i>=10)){
    py-=Math.round(5*pose.lift+side*pose.stride*2)
    px+=side*Math.round(pose.lift*2)
   }
   if(type===1&&i>=11&&j>=7&&j<=12&&pose.draw) return
  }
  paintPixel(px,py,s,s,colors[v])}))
}
const emeraldIcon=new Image()
emeraldIcon.src='texture/items/drops/绿宝石.png'
function gem(x,y){
 if(emeraldIcon.naturalWidth)g.drawImage(emeraldIcon,Math.round(x)-9,Math.round(y)-9,18,18)
 else rect(x-4,y-6,8,12,'#39ed73')
}
function label(str,x,y,size=15,color='#fff6da'){g.font='bold '+size+'px system-ui';g.fillStyle=color;g.fillText(str,x,y)}
let mode,p,enemies,loot,wave,fire,hit,kills,stick,keys={},last=0
const settleBtn=document.querySelector('#settle')
const harvestBtn=document.querySelector('#harvest')
let syncBag=null
function liveBag(){return mode==='prep'&&!p.testing}
settleBtn.onclick=()=>{if(mode==='play'&&p.testing)completeWave()}
function menu(state,html){
 syncBag=null
 harvestBtn.hidden=true
 const exploring=state==='play'&&!p.testing
 document.querySelector('#backpack').hidden=!exploring
 pauseBtn.className=exploring?'exploring':''
 settleBtn.hidden=state!=='play'||!p.testing
 mode=state;stick=null;keys={};panel.className=state;panel.hidden=state==='play';pauseBtn.hidden=!panel.hidden;panel.innerHTML=html;refreshWeapons()
}
const brick=new Image()
brick.src='texture/Hall/深板岩砖.png'
const roster=[
 {name:'Steve',art:steve,hp:10,speed:130,rate:.45,power:2,count:1}
]
let selected=0,preview=0
function home(){
 preview=selected
 menu('home',`<header><h1><img src="texture/GUI/minebro.svg" alt="MINEBRO"></h1></header>
 <footer><p>${roster[selected].name}</p><div class="launch"><button onclick="start()">开始探矿　▶</button><button class="base" onclick="shelter()">庇护所</button></div>
 <div><button onclick="choose(selected)">选择角色</button><button onclick="guide()">玩法说明</button><button class="confirm" onclick="start(true)">测试关卡</button></div>
 <small>第 01 层　·　矿洞　 /　 随机探索</small></footer>`)
}
function guide(){
 menu('guide',`<h2>玩法说明</h2><article>拖动屏幕或用 WASD、方向键移动，角色自动攻击。初始宝箱提供弓和 12 支箭。在背包换装后按 1 / 2 或点右下角切换武器。<br><br>沿铁轨穿门探索。普通房清场有 ${potionChance}% 概率掉落再生药水。紫色挑战房连战四波后必出药水和宝箱。药水回复 ${potionHeal} 点生命，满血可留在原地。<br><br>青色是当前位置，金色是宝物房，绿色是商店。守卫会二连冲，半血后三连冲。只有最后一冲撞碎方块才会眩晕，趁机用镐破甲。击败后开箱下井。</article>
 <p>空栏自动装备先拾取的武器或工具，后续同类装备放入背包。按 3 选工具，按 E 采集。<br>出生宝箱另有木斧和木镐。木斧砍原木，木镐挖石头和沙砾。蛛网减速，岩浆灼伤。</p>
 <form onsubmit="event.preventDefault();start(false,this.elements.mapSeed.valueAsNumber)"><input name="mapSeed" type="number" required min="1" max="2147483646" placeholder="输入地图种子"><button>按种子开局</button></form>
 <button onclick="home()">返回大厅</button>`)
}
function choose(i){
 preview=i
 const hero=roster[i]
 menu('choose',`<header><small>◆　探矿队　◆</small><h2>选择角色</h2></header>
 <footer><nav>${roster.map((r,j)=>`<button aria-pressed="${i===j}" onclick="choose(${j})">${i===j?'◆ ':''}${r.name}</button>`).join('')}</nav>
 <article>生命 ${hero.hp}　 攻击 ${hero.power}　 移速 ${hero.speed}</article>
 <div><button onclick="home()">返回</button><button class="confirm" onclick="selected=preview;home()">确认选择</button></div></footer>`)
}
const testPositions=[[120,152],[648,152],[384,360],[122,315],[646,315]]
let respawnTimers=[]
function refillTestMobs(dt){
 mobs.forEach((_,type)=>{
  if(enemies.some(e=>e.type===type&&!e.small))return
  respawnTimers[type]-=dt
  if(respawnTimers[type]>0)return
  const spot=testPositions[type]||gates[type%gates.length]
  const [x,y]=Math.hypot(spot[0]-p.x,spot[1]-p.y)<100
   ?gates.find(([u,v])=>Math.hypot(u-p.x,v-p.y)>150):spot
  spawnMob(x,y,type)
  respawnTimers[type]=1.5
 })
}
function start(testing=false,mapSeed){
 caveSeed=mapSeed??(1+Math.floor(Math.random()*2147483645));if(testing)generateCave();const hero=roster[selected]
 p={...hero,relics:new Set(),reserved:new Set(),clock:0,skullKills:0,fx:[],skullFire:0,shots:[],arcs:[],echoes:[],testing,active:1,bag:startingBag(testing),x:384,y:258,max:hero.hp,cash:0}
 wave=kills=0;resetArena()
 if(!testing)buildMine()
 if(testing){respawnTimers=mobs.map(()=>0);refillTestMobs(0)}
}
function glow(x,y,r,color){
 const light=g.createRadialGradient(x,y,0,x,y,r)
 light.addColorStop(0,color);light.addColorStop(1,'transparent')
 rect(x-r,y-r,2*r,2*r,light)
}
function drawLobby(now,bob,base){
 g.imageSmoothingEnabled=false
 if(base)return drawShelter(now)
 // A flooded cavern behind the landing.
 rect(0,0,768,432,'#091524')
 glow(384,157,327,'#237e89bc')
 for(let layer=0;layer<3;layer++){
  const color=['#193b50','#102b3e','#0b1c2c'][layer]
  for(let i=0;i<48;i++){
   const distance=Math.abs(i-23.5)
   const y=8*Math.floor(26+layer*6-distance*.62+3*Math.sin(i*.54+layer*2)+Math.sin(i*3))
   rect(i*16,y,16,330-y,color)
  }
 }
 for(let i=0;i<48;i++){
  const h=8*Math.floor(1+Math.abs(i-23.5)*.22+3*Math.sin(i*.51)**2+(i*17%7))
  rect(i*16,0,16,h,'#0a1727')
  rect(i*16,0,16,h*.58,'#060f1d')
 }
 rect(0,274,768,158,'#0c263a')
 for(const side of [0,1]){
  g.save()
  if(side){g.translate(768,0);g.scale(-1,1)}
  for(let i=0;i<6;i++){
   const x=179+i*6,y=104+i%3*6
   rect(x,y,6,278-y,i%2?'#205372':'#246584')
   for(let k=0;k<4;k++)rect(x,y+(now*.055+k*36+i*19)%143,3,16,'#77dfed44')
  }
  glow(195,274,70,'#40d5e955')
  for(let i=0;i<48;i++)rect(90+i*79%190,275+i*37%115,8+6*Math.sin(now/430+i),2,'#66d9ed4a')
  for(let i=0;i<6;i++){
   const x=i*24,h=310-i*40
   for(let y=0;y<h;y+=48){
    if(brick.naturalWidth)g.drawImage(brick,x,y,24,48)
    rect(x,y,24,48,'#07122799')
   }
  }
  const lampY=129+bob
  for(let y=0;y<lampY;y+=10){rect(119,y,6,9,'#0a101a');rect(121,y,2,6,'#957965')}
  glow(122,lampY+14,104+bob,'#ff983295')
  rect(108,lampY,28,34,'#35212a');rect(112,lampY+4,20,24,'#fc8632')
  rect(116,lampY+6,12,19,'#fff39c');rect(105,lampY+30,34,4,'#a55c32')
  for(let i=0;i<10;i++){
   const y=268+Math.floor(i/2)*24
   rect(i*24,y,24,432-y,'#091320')
   rect(i*24,y,24,6,'#284158')
  }
  for(const [x,y,h] of [[28,273,50],[53,295,86],[77,295,40],[117,318,29],[159,344,48],[180,344,27]]){
   glow(x,y-h/2,52,'#1ddec355')
   rect(x,y-h,14,h,'#086072');rect(x+3,y-h,7,h-5,'#26bdb7')
   rect(x+3,y-h,3,h*.56,'#9bffed');rect(x+4,y-h-4,7,6,'#cafef7')
  }
  g.restore()
 }
 for(let i=0;i<70;i++)rect((i*173)%768,318-(i*41+now*.015)%245,2,2,i%3?'#6dfbea88':'#ffe3a0')
 for(let i=0;i<4;i++){
  const x=308-i*20,y=213+i*13
  rect(x,y,768-2*x,14,'#0b1927')
  rect(x+2,y,764-2*x,9,'#374960')
  rect(x+2,y,764-2*x,3,i?'#61728a':'#79f9da')
 }
 sprite(roster[preview].art,384,164+bob,5)
}
function resetArena(){arrows=[];kick=shotDelay=0;wave++;fire=hit=0;bolts=[];bursts=[];enemies=[];swing=null;fallen=[];loot=[];p.walk=p.stride=p.death=0;p.x=384;p.y=258;menu('play','')}
function suspend(){if(mode==='play'||liveBag())menu('paused','<h2>已暂停</h2>'+(p.testing?'':'<p>地图种子　'+p.floorSeed+'</p>')+'<button onclick="resume()">继续探矿</button><button onclick="home()">结束本局并返回大厅</button>')}
function resume(){menu('play','')}
pauseBtn.onclick=suspend
document.onvisibilitychange=()=>{if(document.hidden)suspend()}
window.onblur=suspend
window.onkeydown=e=>{
 if(['1','2','3'].includes(e.key))selectWeapon(Number(e.key))
 keys[e.key.toLowerCase()]=1
 if(e.key==='Escape'&&!e.repeat)mode==='paused'||mode==='merchant'||liveBag()?resume():suspend()
 if(e.code==='KeyE'&&!e.repeat){
  if(!p?.testing&&room?.type==='shop')openMerchant()
  else harvest()
 }
}
window.onkeyup=e=>delete keys[e.key.toLowerCase()]
function point(e){let r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]}
c.onpointerdown=e=>{
 if(mode!=='play'||stick)return
 const [x,y]=point(e)
 if(!p.testing&&room.type==='shop'&&dist(p,merchantSpot)<=88&&dist({x,y},merchantSpot)<65)return openMerchant()
 stick={x,y,id:e.pointerId,dx:0,dy:0}
 c.setPointerCapture(e.pointerId)
}
c.onpointermove=e=>{if(stick?.id===e.pointerId){let [x,y]=point(e),dx=x-stick.x,dy=y-stick.y,d=Math.max(32,Math.hypot(dx,dy));stick.dx=dx/d;stick.dy=dy/d}}
c.onlostpointercapture=c.onpointercancel=c.onpointerup=e=>{if(stick?.id===e.pointerId)stick=null}
const goods=[['钻石镐','伤害 +1',6,()=>p.power++],['红石','挥剑间隔 −20%',5,()=>p.rate*=.8],['金苹果','生命上限 +4，回满',5,()=>p.hp=p.max+=4],['附魔书','剑距 +8',10,()=>p.count++],['皮靴','移速 +20',3,()=>p.speed+=20]]
let offered
function shop(){
 menu('shop','<small>第 '+wave+' 波完成　/　绿宝石 '+p.cash+'</small><h2>矿洞补给站</h2>'+offered.map(i=>{let [name,desc,cost]=goods[i];return '<button class="item" onclick="buy('+i+')" '+(p.cash<cost?'disabled':'')+'><b><img class="currency" src="texture/items/drops/绿宝石.png" alt="绿宝石"> '+cost+'</b>'+name+'　'+desc+'</button>'}).join('')+'<button onclick="prepare()">进入备战　▶</button>')
}
function buy(i){let item=goods[i];if(!offered.includes(i)||p.cash<item[2])return;p.cash-=item[2];item[3]();offered=offered.filter(j=>i!==j);prepare()}
function finish(win){
 if(!p.testing&&!p.recorded){
  p.recorded=true
  changeProfile(x=>{
   x.emeralds+=p.cash
   x.progress.runs++
   x.progress.kills+=kills;bankMaterials(x.shelter.warehouse,win)
   p.summary+='　绿宝石 +'+p.cash+'（余额 '+x.emeralds+'）'
   if(win)x.progress.wins++
  })
 }
 menu('end','<h2>'+(win?'探矿成功！':'探矿结束')+'</h2><p>探索 '+rooms.filter(r=>r.visited).length+'/'+rooms.length+' 间　·　击败 '+kills+' 只怪物</p><p>'+(p.summary||'')+'</p><button onclick="start()">再来一局</button><button onclick="home()">返回大厅</button>')}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function completeWave(){
 for(const l of loot)if(!collect(l))p.full=true
 loot=[];p.cash+=p.testing?10:3
 offered=[0,1,2,3,4].filter(i=>i!==wave%5)
 shop()
}
function tick(dt){
 if(p.descent){
  p.descent=Math.min(1,p.descent+dt)
  p.x+=(exitSpot.x-p.x)*dt*12
  p.y+=(exitSpot.y-p.y)*dt*12
  p.stride=Math.sin(p.descent*22)
  if(p.descent===1)finish(true)
  return
 }
 if(p.testing)refillTestMobs(dt)
 hit-=dt;fire-=dt

 let dx=stick?.dx??(+!!(keys.d||keys.arrowright)-!!(keys.a||keys.arrowleft)),dy=stick?.dy??(+!!(keys.s||keys.arrowdown)-!!(keys.w||keys.arrowup)),speed=p.speed*dt/Math.max(1,Math.hypot(dx,dy))
 const oldX=p.x,oldY=p.y
 speed*=webSpeed(p)
 moveMiner(dx*speed,dy*speed)
 updateTerrain(dt)
 if(!p.hp){beginDeath();return}
 const travel=Math.hypot(p.x-oldX,p.y-oldY)
 p.walk+=travel*.15
 p.stride=travel>.01?Math.sin(p.walk):0
 updateWeapons(dt)
 updateRelics(dt)
 updateMobs(dt)
 if(mode==="dying")return
 updateLoot(dt)
 if(!p.testing)explore(dt)
}
function beginDeath(){
 if(liveBag()){syncBag=null;panel.hidden=true;panel.innerHTML=''}
 harvestBtn.hidden=true
 document.querySelector('#backpack').hidden=true
 mode='dying';switcher.hidden=true;pauseBtn.hidden=true;stick=null;keys={};swing=null
 p.death=0;p.stride=0
}
function drawHero(){
 if(p.descent){
  g.save()
  g.beginPath()
  g.rect(0,48,c.width,exitSpot.y+24-48)
  g.clip()
  g.globalAlpha=1-p.descent**2
  sprite(p.art,p.x,p.y+48*p.descent**2,2,-1,p)
  g.restore()
  return
 }
 const dead=mode==='dying'||p.hp===0
 const t=dead?p.death:0
 const fall=Math.min(1,t/.46)
 const fade=Math.max(0,Math.min(1,(t-.52)/.52))
 const impact=Math.max(0,(hit-.60)/.20)
 const hop=Math.abs(p.stride)*2
 g.save()
 g.translate(p.x,p.y)
 if(dead){
  g.translate(0,7*fall-6*Math.sin(fall*Math.PI))
  g.rotate((p.x>384?-1:1)*fall*fall*Math.PI/2)
  g.globalAlpha=1-fade
 }else{
  g.translate(Math.sin(hit*83)*impact*4,-hop-impact*3)
  g.rotate(p.stride*.045-impact*.13)
  if(hit>0&&Math.floor(hit*12)%2)g.globalAlpha=.55
 }
 sprite(p.art,0,0,2,-1,p)
 if(impact>0){
  g.globalAlpha*=impact*.72
  p.art.forEach((row,j)=>[...row].forEach((v,i)=>{
   if(v!=='.')rect((i-row.length/2)*2,(j-p.art.length/2)*2,2,2,'#ff382d')
  }))
 }
 g.restore()
 if(!dead){drawWeapons();return}
 if(fade>0){
  g.save();g.globalAlpha=1-fade
  for(let i=0;i<20;i++){
   const a=i*2.4,r=6+fade*(16+i)
   rect(p.x+Math.cos(a)*r,p.y+6+Math.sin(a)*r*.5-fade*26,4,4,['#a5ffef','#fff5df','#67c5d8'][i%3])
  }
  g.restore()
 }
}
function frame(now){
 let dt=Math.min(.04,(now-last)/1000);last=now
 if(mode==='play'||liveBag())tick(dt)
 else if(mode==='dying'){
  p.death+=dt;hit-=dt
  if(p.death>=1.1)finish(false)
 }

 if(mode==='prep'){syncBag?.();drawPortrait(now)}
 let bob=Math.round(3*Math.sin(now/280))
 if(['shelter','facility','saves'].includes(mode))drawLobby(now,bob,true)
 else if(mode==='home'||mode==='choose'||mode==='guide'){drawLobby(now,bob,false)
 }else{
 drawCave(now);if(!p.testing){drawMine(caveScene,now);drawTerrain(now)}for(const l of loot)if(!weaponImages.has(l.id))drawLoot(l);drawRelicGround();drawMobs(now)
 drawFallen()
 drawRelics()
 drawHero()
 for(const l of loot)if(weaponImages.has(l.id))drawWeaponDrop(l)
 rect(0,0,768,48,'#10202c')
 rect(0,45,768,3,'#35535c')
 label(p.testing?'♥ 无限生命':'♥ '+p.hp+' / '+p.max,16,22,16,'#ff9692')
 for(let i=0;i<10;i++){
  rect(16+12*i,29,10,7,'#492c39')
  rect(16+12*i,29,10*Math.max(0,Math.min(1,p.hp*10/p.max-i)),7,'#ff6964')
 }
 label(p.testing?'测试关卡':roomNames[room.type],155,30,16,'#8ff3dc')
 if(p.testing){label('击败 '+kills,270,30,16)}
 else{mineHud();drawMineEffects()}
 if(stick)for(let [x,y,r] of [[stick.x,stick.y,39],[stick.x+stick.dx*32,stick.y+stick.dy*32,16]]){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle='#ffffff55';g.fill()}
 }
 requestAnimationFrame(frame)
}
preloadWeapons()
Object.keys(relics).forEach(relicIcon)
menu('loading','<p>正在读取存档…</p>')
openProfile().finally(()=>{home();requestAnimationFrame(frame)})

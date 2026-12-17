const passages=[
 {dx:0,dy:-1,x:384,y:88},
 {dx:0,dy:1,x:384,y:392},
 {dx:-1,dy:0,x:38,y:240},
 {dx:1,dy:0,x:730,y:240}
]
let rooms,room
const roomNames={start:'出生房',combat:'战斗房',treasure:'宝物房',challenge:'挑战房',shop:'商店',boss:'Boss 房'}
const roomColors={treasure:'#ffcf54',challenge:'#cc83ff',shop:'#82e579',boss:'#ff6868'}
const potionChance=30
function generateFloor(floorSeed){
 let state=floorSeed
 function roll(n){state=state*16807%2147483647;return Math.floor(state*n/2147483647)}
 const pick=list=>list[roll(list.length)]
 const size=10+roll(4)
 function connect(a,i,b){
  a.doors.set(i,b)
  b.doors.set(i^1,a)
 }
 // Retry layouts without enough side branches. The last layout uses a known connected spine.
 for(let attempt=0;attempt<=64;attempt++){
  const rooms=[]
  function add(x,y){
   const r={x,y,type:'combat',seed:1+roll(2147483645),doors:new Map(),loot:[]}
   rooms.push(r)
   return r
  }
  const start=add(0,0)
  start.type='start'
  if(attempt===64){
   for(const [parent,i] of [[0,0],[0,1],[0,2],[0,3],[1,0],[2,1],[3,2],[4,3],[5,3],[6,3],[7,0],[8,1]].slice(0,size-1)){
    const a=rooms[parent],d=passages[i]
    connect(a,i,add(a.x+d.dx,a.y+d.dy))
   }
  }
  while(rooms.length<size){
   const options=[]
   for(const r of rooms)passages.forEach(({dx,dy},i)=>{
    const x=r.x+dx,y=r.y+dy
    if(Math.max(Math.abs(x),Math.abs(y))<=2&&!rooms.some(a=>a.x===x&&a.y===y))
     options.push({r,i,x,y})
   })
   const {r,i,x,y}=pick(options)
   connect(r,i,add(x,y))
  }
  if(attempt<64&&roll(2)){
   const links=[]
   for(const r of rooms)for(const i of [1,3]){
    const d=passages[i]
    const b=rooms.find(t=>t.x===r.x+d.dx&&t.y===r.y+d.dy)
    if(b&&!r.doors.has(i))links.push([r,i,b])
   }
   if(links.length)connect(...pick(links))
  }
  // Measure shortest paths after adding the optional loop.
  start.depth=0
  const queue=[start]
  for(const r of queue)for(const next of r.doors.values()){
   if(next.depth!==undefined)continue
   next.depth=r.depth+1
   queue.push(next)
  }
  const ends=rooms.filter(r=>r!==start&&r.doors.size===1)
  const boss=pick(ends.filter(r=>r.depth===queue.at(-1).depth))
  const treasure=pick(ends.filter(r=>r!==boss&&r.depth<=3))
  if(!boss||!treasure||ends.length<4)continue
  boss.type='boss'
  boss.exit=true
  treasure.type='treasure'
  const challenge=pick(ends.filter(r=>r.type==='combat'))
  challenge.type='challenge'
  const store=pick(ends.filter(r=>r.type==='combat'))
  store.type='shop'
  for(const r of rooms){
   r.clear=!['combat','challenge','boss'].includes(r.type)
   r.chest=r===start||r===treasure
  }
  const pool=relicPool.slice()
  const draw=()=>pool.splice(roll(pool.length),1)[0]
  treasure.rewards=roll(2)?[draw(),draw()]:[draw()]
  challenge.rewards=[draw()]
  store.stock=[draw(),draw()]
  store.sold=new Set()
  for(const r of rooms)if(r.type==='combat')r.potion=roll(100)<potionChance
  boss.rewards=[draw()]
  return rooms
 }
}
function buildMine(){
 p.floorSeed=caveSeed
 rooms=generateFloor(p.floorSeed)
 enterRoom(rooms[0])
}
function enterRoom(next,door){
 p.fx=[];p.shots=[];p.arcs=[];p.echoes=[];p.decoy=null
 room=next
 p.mining=null
 if(!room.clear&&!room.terrain)room.terrain=room.exit?guardianArena():makeTerrain(room)
 p.entry=0
 if(room.clear)room.clearAge=1
 room.visited=true
 caveSeed=room.seed
 generateCave(false)
 loot=room.loot
 enemies=[];bolts=[];bursts=[];arrows=[];fallen=[];swing=null
 if(door){
  p.x=door.x-42*door.dx
  p.y=door.y-42*door.dy
 }
 p.guard=!room.clear&&hasRelic('盾牌')
 if(room.clear)return
 if(room.exit)return spawnGuardian()
 room.round=0
 spawnRound()
}
function spawnRound(){
 room.round++
 const challenge=room.type==='challenge'
 wave=challenge?room.round+1:Math.min(5,room.depth)
 seed=(room.seed+room.round-1)%2147483646+1
 const spots=[]
 for(const x of (challenge?[96,210,326,384,442,558,672]:[96,210,326,442,558,672]))for(const y of [145,240,335])
  if(Math.hypot(x-p.x,y-p.y)>145&&!blocked({x,y})&&!surface({x,y}))spots.push([x,y])
 const count=challenge?room.round+3:4+rand(3)
 for(let i=0;i<count;i++){
  const [x,y]=spots.splice(rand(spots.length),1)[0]
  spawnMob(x,y,rollMob())
 }
}
const chestSpot={x:384,y:183},exitSpot={x:384,y:240}
function explore(dt){
 p.noticeTime=(p.noticeTime||0)-dt
 p.entry+=dt
 if(p.pickup&&(p.pickup.age+=dt)>=.5)p.pickup=null
 if(room.opened)room.openAge=Math.min(1,room.openAge+dt)
 if(room.type==='shop'){
  if(dist(p,merchantSpot)>88)room.greeted=false
  if(!room.greeted&&dist(p,merchantSpot)<65)return openMerchant()
 }
 if(enemies.length)return
 if(room.clear)room.clearAge=Math.min(1,room.clearAge+dt)
 if(!room.clear){
  bolts=[]
  if(room.type==='challenge'){
   if(room.round<4){
    room.delay=(room.delay??1)-dt
    if(room.delay<=0){room.delay=null;spawnRound()}
    return
   }
   room.chest=true
  }
  room.clear=true
  room.clearAge=0
  if(room.type==='challenge'||room.potion)loot.push({x:384,y:288,id:'血瓶',age:0})
  if(room.exit)guardianReward()
 }
 if(room.clearAge<.32||liveBag())return
 if(room.chest&&dist(p,chestSpot)<36){
  room.chest=false
  room.opened=true
  room.openAge=0
  if(room.rewards?.length===2){
   menu('treasure','<small>宝物房 · 只能带走一件</small><h2>选择宝物</h2><div>'+
    room.rewards.map((id,i)=>`<button onclick="chooseTreasure(${i})"><img src="${weaponImages.get(id).src}"><b>${id}</b><span>${relics[id]}</span></button>`).join('')+'</div>')
   return
  }
  const id=room.rewards?.[0]??chestReward()
  if(room.rewards)p.reserved.add(id)
  if(room.type==='start'){
   for(const [item,offset] of [[id,0],['木斧',-38],['木镐',38]])
    loot.push({x:chestSpot.x+offset,y:chestSpot.y,id:item,age:0,starter:true})
  }else loot.push({...chestSpot,id,age:0})
 }
 if(room.exit&&!room.chest&&dist(p,exitSpot)>=30)room.exitReady=true
 if(room.exit&&room.exitReady&&dist(p,exitSpot)<30){
  for(const l of loot)collect(l)
  loot=[]
  p.descent=.001
  stick=null
  swing=null
  return
 }
 for(const [i,next] of room.doors){
  const door=passages[i]
  if(dist(p,door)<28){
   room.loot=loot
   return enterRoom(next,passages[i^1])
  }
 }
}
function chooseTreasure(i){
 if(mode!=='treasure'||!room.rewards[i])return
 const id=room.rewards[i]
 p.reserved.add(id)
 collect({...chestSpot,id})
 resume()
}
function drawMine(scene,now){
 for(const [i,next] of room.doors)scene.door(passages[i],room.clear?Math.min(1,room.clearAge/.32):0,next,now)
 if(room.type==='shop')drawMerchant(now)
 if(room.clear&&room.exit&&!room.chest)scene.exit(exitSpot,now)
 if(room.clear&&(room.chest||room.opened))drawChest(now)
}
function mineHud(){
 label('探索 '+rooms.filter(r=>r.visited).length+'/'+rooms.length,245,30,16)
 const battle=room.type==='challenge'?room.round+'/4 波 · '+(enemies.length?'剩 '+enemies.length:'准备'):'剩余 '+enemies.length+' 只'
 label(!room.clear?(room.exit?'矿脉守卫':battle):room.chest?'靠近宝箱':room.exit?'沿梯下井':room.type==='shop'?'靠近商人交易':'进入矿道',351,30,15,'#ffdc87')
 if(room.exit&&!room.clear&&enemies[0])guardianHud(enemies[0])
 for(const r of rooms){
  if(!r.visited&&![...r.doors.values()].some(n=>n.visited))continue
  const x=528+r.x*9,y=22+r.y*9
  if(r.visited)for(const i of r.doors.keys()){
   const d=passages[i]
   rect(x+d.dx*5-1,y+d.dy*5-1,3,3,'#889ead')
  }
  rect(x-3,y-3,7,7,r===room?'#58ffda':roomColors[r.type]||(r.visited?'#ffffff':'#687886'))
  if(r!==room&&r.visited&&roomColors[r.type])rect(x-1,y-1,3,3,'#fff')
 }
 gem(580,22);label(p.cash,594,30,16)
 if(p.noticeTime>0){
  rect(281,91,206,30,'#101923ed')
  label(p.notice,298,112,15,'#ffe89b')
 }
}

// Room-local animation clocks advance only during gameplay.
function drawChest(now){
 const {x,y}=chestSpot
 const age=room.openAge||0
 const lift=Math.min(1,Math.max(0,(age-.1)/.22))
 const flash=Math.max(0,1-Math.abs(age-.32)/.32)
 g.save()
 g.translate(x,y)
 g.scale(1,Math.min(1,room.clearAge*5))
 rect(-24,12,48,6,'#10112180')
 if(room.chest)glow(0,0,44+5*Math.sin(now/240),'#ffc641aa')
 if(age&&age<.13)g.translate(Math.sin(age*95)*2,2)
 const top=-16-Math.round(12*lift)
 rect(-22,top,44,17,'#21151a')
 rect(-19,top+3,38,11,'#965322')
 rect(-18,top+3,36,3,'#ffca59')
 rect(-22,-4,44,20,'#241914')
 rect(-19,-1,38,14,'#b36121')
 for(const i of [-16,-8,6,14])rect(i,0,2,12,'#85401a')
 for(const i of [-20,15]){
  rect(i,top+1,5,14,'#514048')
  rect(i,0,5,14,'#514048')
  rect(i+1,9,3,3,'#edb560')
 }
 if(lift){
  rect(-19,top+15,38,-top-15,'#24151c')
  glow(0,-9,12+flash*54,'#ffb424aa')
  rect(-17,-6,34,3,'#ffda71')
 }else{
  rect(-5,-7,10,12,'#573428')
  rect(-3,-6,6,9,'#ffeb8c')
  rect(-1,-3,2,4,'#562f22')
 }
 if(flash>0)glow(0,-10,flash*38,'#fff8baee')
 g.restore()
}
function drawMineEffects(){
 if(p.pickup){
  const {id,x,y,age}=p.pickup
  const u=Math.min(1,age/.5),v=u*u
  const size=30-18*v
  const a=x+(671-x)*v,b=y+(23-y)*v-55*Math.sin(u*Math.PI)
  const icon=weaponImages.get(id)
  glow(a,b,22,'#ffe280ad')
  if(icon?.naturalWidth)g.drawImage(icon,a-size/2,b-size/2,size,size)
 }
 if(p.entry<.2||p.descent){
  g.save()
  g.globalAlpha=p.descent?Math.max(0,(p.descent-.55)/.45):.65*(1-p.entry/.2)
  rect(0,48,768,384,'#070916')
  g.restore()
 }
}

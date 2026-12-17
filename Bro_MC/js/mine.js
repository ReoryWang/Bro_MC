const passages=[
 {dx:0,dy:-1,x:384,y:88},
 {dx:0,dy:1,x:384,y:392},
 {dx:-1,dy:0,x:38,y:240},
 {dx:1,dy:0,x:730,y:240}
]
let rooms,room
function buildMine(){
 seed=caveSeed
 rooms=[]
 function add(x,y,parent){
  const r={x,y,depth:parent?parent.depth+1:0,seed:1+rand(2147483645),doors:new Map(),loot:[],clear:!parent}
  rooms.push(r)
  return r
 }
 add(0,0)
 while(rooms.length<9){
  const options=[]
  for(const r of rooms)passages.forEach(({dx,dy},i)=>{
   const x=r.x+dx,y=r.y+dy
   if(Math.max(Math.abs(x),Math.abs(y))<=2&&!rooms.some(a=>a.x===x&&a.y===y))
    options.push({r,i,x,y})
  })
  const {r,i,x,y}=options[rand(options.length)]
  const next=add(x,y,r)
  r.doors.set(i,next)
  next.doors.set(i^1,r)
 }
 const exit=rooms.reduce((a,b)=>a.depth>b.depth?a:b)
 exit.exit=true
 for(const r of rooms)r.chest=!r.exit&&(!r.depth||r.doors.size===1||rand(3)===0)
 if(!rooms.some(r=>r.depth&&r.chest))rooms.find(r=>r.depth&&!r.exit).chest=true
 enterRoom(rooms[0])
}
function enterRoom(next,door){
 p.fx=[];p.shots=[];p.arcs=[];p.echoes=[];p.decoy=null
 room=next
 p.entry=0
 if(room.clear)room.clearAge=1
 room.visited=true
 caveSeed=room.seed
 generateCave(false)
 wave=room.exit?5:Math.min(5,room.depth)
 loot=room.loot
 enemies=[];bolts=[];bursts=[];arrows=[];fallen=[];swing=null
 if(door){
  p.x=door.x-42*door.dx
  p.y=door.y-42*door.dy
 }
 if(room.clear)return
 const spots=[]
 for(const x of [96,210,326,442,558,672])for(const y of [145,240,335])
  if(Math.hypot(x-p.x,y-p.y)>145)spots.push([x,y])
 const count=room.exit?6:2+Math.floor(wave/2)+rand(2)
 for(let i=0;i<count;i++){
  const [x,y]=spots.splice(rand(spots.length),1)[0]
  spawnMob(x,y,room.exit&&!i?4:rollMob())
 }
}
const chestSpot={x:384,y:183},exitSpot={x:384,y:240}
function explore(dt){
 p.noticeTime=(p.noticeTime||0)-dt
 p.entry+=dt
 if(p.pickup&&(p.pickup.age+=dt)>=.5)p.pickup=null
 if(room.opened)room.openAge=Math.min(1,room.openAge+dt)
 if(enemies.length)return
 if(room.clear)room.clearAge=Math.min(1,room.clearAge+dt)
 if(!room.clear){
  room.clear=true
  room.clearAge=0
  room.heal=Math.min(2,p.max-p.hp)
  if(room.exit)room.exitReady=dist(p,exitSpot)>=30
  p.hp=Math.min(p.max,p.hp+2)
  bolts=[]
 }
 if(room.clearAge<.32)return
 if(room.chest&&dist(p,chestSpot)<36){
  room.chest=false
  room.opened=true
  room.openAge=0
  loot.push({...chestSpot,id:chestReward(),age:0})
 }
 if(room.exit&&dist(p,exitSpot)>=30)room.exitReady=true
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
function drawMine(scene,now){
 for(const [i,next] of room.doors)scene.door(passages[i],room.clear?Math.min(1,room.clearAge/.32):0,next,now)
 if(room.clear&&room.exit)scene.exit(exitSpot,now)
 if(room.clear&&(room.chest||room.opened))drawChest(now)
}
function mineHud(){
 label('探索 '+rooms.filter(r=>r.visited).length+'/'+rooms.length,245,30,16)
 label(!room.clear?'剩余 '+enemies.length+' 只':room.exit?(room.exitReady?'沿梯下井':'移开再下井'):room.chest?'靠近宝箱':'进入矿道',359,30,16,'#ffdc87')
 for(const r of rooms){
  const x=528+r.x*9,y=23+r.y*9
  for(const i of r.doors.keys()){
   const d=passages[i]
   rect(x+d.dx*5-1,y+d.dy*5-1,3,3,'#889ead')
  }
  rect(x-3,y-3,7,7,r===room?'#58ffda':r.exit?'#ffd462':r.visited?'#c4d7e5':'#526474')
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
 const t=room.clearAge
 if(t<.85&&room.heal){
  g.save()
  g.globalAlpha=Math.min(1,(.85-t)*4)
  label('+'+room.heal,p.x-10,p.y-25-26*t,16,'#98ffc2')
  g.restore()
 }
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

function guardianIcon(id){
 return loadTexture((id==='红石粉'?'items/drops/':'relics/')+id)
}
for(const id of ['铁锭','红石粉'])icons.set(id,guardianIcon(id))

function guardianArena(){
 const blocks=[]
 for(const sx of [-1,1])for(const sy of [-1,1]){
  for(const [dx,dy] of [[196,108],[160,108],[196,72]])
   blocks.push({x:384+sx*dx,y:240+sy*dy,kind:'石头'})
 }
 return {blocks,hazards:[]}
}
function spawnGuardian(){
 seed=room.seed
 wave=5
 const max=300
 const boss={boss:true,x:384,y:240,hp:max,max,age:0,broken:0,cycle:0,phase:1}
 enemies.push(boss)
 guardianAction(boss,'walk',1.6)
}
function guardianReward(){
 room.chest=true
 room.exitReady=false
 room.terrain.blocks=room.terrain.blocks.filter(t=>dist(t,chestSpot)>62&&dist(t,exitSpot)>62)
 p.mining=null
 const gems=10+rand(6)
 p.cash+=gems
 p.notice='守卫倒下 · 绿宝石 +'+gems
 p.noticeTime=2
 loot.push({id:'血瓶',x:384,y:310,age:0})
 for(const x of [320,448])loot.push({id:rand(2)?'铁锭':'红石粉',x,y:240,age:0})
}
function canMineGuardian(){
 const b=enemies[0]
 return b?.boss&&b.action==='stun'&&b.broken<2&&dist(p,b)<=84
}
function guardianAction(b,action,duration){
 b.action=action
 b.left=b.duration=duration
}
function guardianVolley(b,angle){
 for(let i=0;i<8;i++){
  const a=angle+i*Math.PI/4
  bolts.push({x:b.x,y:b.y,dx:Math.cos(a),dy:Math.sin(a),shard:true,red:b.phase===2})
 }
}
function guardianAim(b){
 const a=Math.atan2(p.y-b.y,p.x-b.x)
 b.dx=Math.cos(a);b.dy=Math.sin(a)
 guardianAction(b,'aim',1)
}
function guardianRocks(b){
 b.rocks=[{x:p.x,y:p.y},{x:p.x+(p.x<384?54:-54),y:p.y}]
 while(b.rocks.length<(b.phase===2?8:5))b.rocks.push({x:105+rand(558),y:128+rand(224)})
 guardianAction(b,'fall',1.5)
}
function landRocks(b){
 const field=terrain()
 for(const t of b.rocks){
  if(dist(t,p)<34)hurt(2)
  flare(t,'重锤',32)
  if(field.blocks.length>=18||dist(p,t)<48||dist(b,t)<68||
     Math.abs(t.x-384)<62||Math.abs(t.y-240)<46||
     t.x<116||t.x>652||t.y<124||t.y>356||blocked(t,68))continue
  field.blocks.push({...t,kind:'石头'})
 }
 field.route=field.corners=null
 b.rocks=[]
}
const guardianSlamRadius=110
function updateGuardian(b,dt){
 if(b.freeze>0)return
 b.age+=dt
 if(b.hp<=b.max/2&&b.phase===1){
  b.phase=2;b.cycle=0;b.rocks=[]
  bolts=[];flare(b,'红石块',75)
  guardianAction(b,'overload',1.25)
 }
 const hot=b.phase===2
 if(!['dash','stun','weak'].includes(b.action)&&dist(p,b)<35)hurt(2)
 const rest=()=>guardianAction(b,'walk',hot?1.44:1.8)
 b.left-=dt
 switch(b.action){
  case 'walk': {
   const goal=pursue(b,p.decoy||p)
   const step=Math.min(1,dt*58.5*(hot?1.25:1)*(b.slow>0?.65:1)/(dist(b,goal)||1))
   if(dist(b,p)>45)slideTo(b,b.x+(goal.x-b.x)*step,b.y+(goal.y-b.y)*step)
   if(b.left>0)return
   const skill=b.cycle++%(hot?4:3)
   if(skill===0)guardianAction(b,'slam',1.2)
   if(skill===1){b.charges=hot?3:2;guardianAim(b)}
   if(skill===2)guardianRocks(b)
   if(skill===3)guardianAction(b,'charge',1)
   return
  }
  case 'dash': {
   const x=b.x+b.dx*440*dt,y=b.y+b.dy*440*dt
   b.x=Math.max(78,Math.min(690,x));b.y=Math.max(114,Math.min(360,y))
   const field=terrain()
   let smashed=false
   for(let i=field.blocks.length-1;i>=0;i--){
    const t=field.blocks[i]
    if(!insideTile(t,b,48))continue
    smashed=true
    field.blocks.splice(i,1);field.route=field.corners=null
    flare(t,'重锤',30)
   }
   if(dist(p,b)<39)hurt(4)
   if(smashed&&b.charges===1){
    b.charges=0
    flare(b,'重锤',52)
    guardianAction(b,'stun',2)
   }else if(x!==b.x||y!==b.y||b.left<=0){
    if(--b.charges>0)guardianAim(b)
    else rest()
   }
   return
  }
  case 'pulse':
   if(b.rounds<8&&4-b.left>=b.rounds*.5)guardianVolley(b,b.rounds++*Math.PI/16)
   if(b.left<=0)guardianAction(b,'weak',2)
   return
 }
 if(b.left>0)return
 switch(b.action){
  case 'aim':guardianAction(b,'dash',2);break
  case 'slam':
   if(dist(b,p)<guardianSlamRadius)hurt(3)
   guardianVolley(b,0)
   flare(b,'重锤',guardianSlamRadius)
   if(hot)guardianAction(b,'echo',.36)
   else rest()
   break
  case 'echo':guardianVolley(b,Math.PI/8);rest();break
  case 'fall':landRocks(b);rest();break
  case 'charge':b.rounds=0;guardianAction(b,'pulse',4);break
  default:rest()
 }
}

const guardianMoves={walk:'追击',slam:'重拳震地',echo:'余震',aim:'钻头冲锋',dash:'冲锋',stun:'眩晕 · 可用镐破甲',fall:'矿洞坍塌',overload:'红石过载',charge:'脉冲蓄力',pulse:'红石脉冲',weak:'核心暴露'}
function guardianHud(b){
 const hp=Math.ceil(b.hp)
 rect(181,51,406,34,'#131423eb')
 label('矿脉守卫 '+(b.phase===1?'Ⅰ':'Ⅱ'),191,68,14,'#ffe2a6')
 label(b.action==='stun'&&b.broken===2?'护甲已破':guardianMoves[b.action],302,68,13,'#ffb390')
 label(hp+' / '+b.max,498,68,13)
 rect(189,73,390,7,'#4d2934')
 rect(189,73,390*b.hp/b.max,7,b.phase===1?'#c83a41':'#ff3829')
 rect(189,73,390*b.hp/b.max,2,'#ff9476')
 for(let i=0;i<2;i++)rect(467+i*11,59,8,8,i<b.broken?'#593b39':'#e8c68c')
}
function drawGuardian(b){
 const t=b.age,u=1-b.left/b.duration,hot=b.phase===2
 const stunned=b.action==='stun',smash=b.action==='slam',rush=b.action==='dash'
 const weak=stunned||b.action==='weak'
 if(smash||b.action==='fall')for(const o of smash?[b]:b.rocks){
  const r=smash?guardianSlamRadius:34
  ring(o,r,'#ff694d')
  fxArc(o.x,o.y,r*(1-u),'#ffce76',2)
  if(!smash){
   rect(o.x-8,o.y-1,16,2,'#ff8865');rect(o.x-1,o.y-8,2,16,'#ff8865')
   if(u>.6)rect(o.x-8,o.y-8-180*(1-u),16,16,'#73616a')
  }
 }
 if(b.action==='aim'){
  g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.dy,b.dx))
  rect(0,-39,820,78,'#ff302838')
  for(const y of [-39,38])rect(0,y,820,2,'#ff7157')
  for(let x=52+u*38;x<800;x+=38)for(let j=0;j<6;j++)
   rect(x-2*j,-2*j,3,4*j+2,j?'#ffb06a55':'#ffdda0')
  g.restore()
 }
 const stride=b.action==='walk'?Math.sin(t*9):0
 const pulse=b.action==='charge'||b.action==='pulse'||b.action==='overload'
 g.save()
 g.translate(Math.round(b.x),Math.round(b.y))
 rect(-37,31,74,11,'#10101e8c')
 if(b.flash>0)g.filter='brightness(1.65)'
 if(pulse)glow(0,0,78+9*Math.sin(16*t),'#ff291cba')
 const edge='#161726',dark='#303043',stone='#52576a',light='#82879a'
 const seam=hot?'#ff5429':'#93422d'
 function slab(x,y,w,h){
  rect(x-2,y-2,w+4,h+4,edge);rect(x,y,w,h,dark)
  rect(x,y,w-4,h-4,stone);rect(x,y,w-4,3,light)
  rect(x,y,3,h-4,'#717586');rect(x+w-8,y+5,4,4,dark)
 }
 for(const s of [-1,1]){
  const x=s*13-9,y=16+Math.min(0,s*stride)*6
  slab(x,y,18,21);slab(x-2,y+12,22,10)
  rect(x+2,y+6,13,3,seam)
 }
 g.translate(0,weak?7:Math.abs(stride)*2)
 // Crystals behind the pauldrons.
 for(const s of [-1,1]){
  g.save();g.scale(s,1)
  for(let i=0;i<3;i++){
   const x=16+i*6,y=-41+i*6
   rect(x,y,6,26,'#781f37');rect(x,y,3,17,'#ff4334');rect(x,y,4,4,'#ffb760')
  }
  g.restore()
 }
 slab(-22,-18,44,37)
 for(const s of [-1,1]){
  const x=s*18
  rect(x-3,-8,6,23,edge)
  for(let i=0;i<3;i++)rect(x-2,i*6-6,4,3,seam)
  const intact=s<0?b.broken===0:b.broken<2
  if(intact){
   slab(x-6,-19,12,13)
   rect(x-4,-16,5,4,'#efbd84');rect(x,-12,4,4,'#bc835f')
   if(stunned)star(x,-13,5+2*Math.sin(t*14),'#72f5ff')
  }
 }
 // Exposed redstone heart.
 g.save();g.rotate(Math.PI/4)
 const size=weak?11:hot?9:7
 rect(-size-3,-size-3,size*2+6,size*2+6,edge)
 rect(-size,-size,2*size,2*size,'#9d1730')
 rect(2-size,2-size,2*size-5,2*size-5,'#ff4733')
 rect(-4,-4,7,7,weak?'#fffbd0':'#ffbb57')
 glow(0,0,20+5*Math.sin(t*9),hot||pulse?'#ff491cdd':'#ff302777')
 g.restore()
 // Brow, eyes and jaw.
 g.save();g.translate(0,weak?5:0)
 slab(-15,-41,30,22)
 rect(-15,-33,30,9,edge)
 for(const x of [-12,4]){
  rect(x,-32,8,6,'#e22723');rect(x+1,-31,6,2,'#ffcd85')
 }
 rect(-3,-37,6,13,dark)
 for(let x=-8;x<=8;x+=4)rect(x,-23,2,5,edge)
 g.restore()
 // Raised left fist and rotating right drill.
 g.save();g.translate(-34,smash?-Math.round(24*u):weak?9:stride*3)
 slab(-9,-17,18,24);slab(-12,-2,24,23)
 for(let i=0;i<3;i++){rect(-10+i*7,5,5,13,dark);rect(-10+i*7,4,5,5,'#aa836b')}
 g.restore()
 g.save();g.translate(33,-6)
 if(rush||b.action==='aim')g.rotate(Math.atan2(b.dy,b.dx)-Math.PI/2)
 slab(-10,-10,20,22);rect(-10,6,20,4,seam)
 for(let i=0;i<5;i++){
  const w=11-2*i
  rect(-w,12+i*5,w*2,6,edge);rect(-w+1,12+i*5,w*2-2,4,'#918b82')
  rect(-w+1+Math.floor((t*(rush?36:9)+i*3)%(2*w-3)),12+i*5,2,4,'#ffe7ba')
 }
 g.restore()
 if(stunned)for(let i=0;i<3;i++)star(22*Math.cos(t*5+2*i),-51+4*Math.sin(t*5+2*i),4,'#ffe588')
 if(p.mining?.block===b){
  rect(-25,-60,50,6,edge);rect(-24,-59,48*p.mining.time/.65,4,'#87f5fd')
 }
 g.restore()
}

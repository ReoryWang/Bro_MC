const creeperColors={'#':'#102219',a:'#69c849',l:'#a6e878',m:'#449e3b',d:'#286333',s:'#c6e5ad',k:'#0a100e',v:'#193f26'}
const creeperArt=[
 '.############.',
 '#llaslaaalamd#',
 '#aamlaamlaamd#',
 '#lkkkamlakkka#',
 '#akkklaamkkkd#',
 '#mkkkmaalkkkm#',
 '#alaaakklammd#',
 '#lamkkkkkkamd#',
 '#aalkkkkkkald#',
 '#mamkkkkkkamd#',
 '#daakkaakkmmd#',
 '.############.',
 '...#malamd#...',
 '...#aldaam#...',
 '.###mamaad###.',
 '#alm#daad#alm#',
 '#mad#vvvv#mad#',
 '#vkv######vkv#',
 '.###......###.'
]
const mobs=[
 {name:'僵尸',speed:34,bonus:0,colors:{a:'#63904a',l:'#8aaa64',d:'#36572f',t:'#00b6b3',u:'#047786',p:'#55429e'},art:[
 '..##########..','.#lllaaaadad#.','.#laaalaaaad#.','.#aaadaaaadd#.','.#akkkaakkkd#.','.#daaaaaaaad#.','.#aaaddddaad#.','.#ddaadaaadd#.','..##########..','##tttaaaattt##','#laa#tttt#aal#','#add#tttt#dda#','####utttu####.','...#pppppp#...','...#pp##pp#...','...#dd##dd#...','...###..###...']},
 {name:'骷髅',speed:30,bonus:-1,colors:{a:'#d5d5cf',l:'#faf9ef',d:'#969798',b:'#976331',y:'#dfab56'},art:[
 '..##########...','.#lllaaaladd#..','.#laaaalaaad#..','.#aaaadaaaad#..','.#akkk aakkkd#..'.replace(' ',''),'.#dkkkaakkkd#..','.#aaaakk aaad#..'.replace(' ',''),'..#dkkkkkkd#b..','..#aaadaaa#byb.','...###dd###a#yb','..#a#aaaaa#a#yb','..#d##ad###a#yb','..#a#aaaaa#ab b.'.replace(' ',''),'...##ddddd#b...','....#a#.#a#....','....#d#.#d#....','....###.###....']},
 {name:'苦力怕',speed:54,bonus:1,colors:creeperColors,art:creeperArt},
 {name:'史莱姆',speed:42,bonus:-1,colors:{'#':'#265532',l:'#c3f497',a:'#82d363',d:'#59ac48',v:'#387632'},art:[
 '.############.','#lllaaaaaaaad#','#llalaaaaaaad#','#laadddddddad#','#aaddddddddad#','#aavvvddvvvad#','#aavvvddvvvad#','#aavvvddvvvad#','#aaddddddddad#','#aadadvvdddad#','#aadadvvdddad#','#aaaaaaaaaaad#','#dddddddddddd#','.############.']},
 {name:'烈焰人',speed:36,bonus:1,colors:{'#':'#542315',l:'#fff7ad',a:'#ffda36',d:'#ef8e11',v:'#ad4509'},art:[
 '..##########..','.#lllalaaaad#.','.#laaaaaaadd#.','.#aadaaaadad#.','.#kkkkaakkkk#.','.#kllkddkllk#.','.#ddaaddaadd#.','.#addvddvddv#.','..#vvvddvv#...','...#######....','.....#dd#.....','.....#av#.....','.....#dv#.....','......##......']}
]
const pools=[[],[0],[0,0,1],[0,0,0,1,2],[0,0,1,2,3,3],[0,0,1,2,3,4]]
function rollMob(){const pool=pools[wave];return pool[rand(pool.length)]}
let bolts=[],bursts=[]
function spawnMob(x,y,type){
 const m=mobs[type]
 const mob={x,y,type,hp:1+wave+(wave===1?1:2)+m.bonus,speed:m.speed+wave*4,age:0,walk:0,strike:0,jump:0,cool:1,fuse:0,aim:null}
 placeInCave(mob,x,y)
 enemies.push(mob)
}
function hurt(amount){
 if(hit<=0&&p.guard){p.guard=false;hit=.8;flare(p,'盾牌',40);return}
 if(hit<=0){hit=.8;if(!p.testing)p.hp=Math.max(0,p.hp-amount);teleport()}
}
function updateMobs(dt){
 bursts=bursts.filter(b=>(b.life-=dt)>0)
 for(const e of enemies){
  if(e.hp<=0)continue
  if(e.boss){updateGuardian(e,dt);continue}
  lavaTick(e,dt)
  if(e.hp<=0)continue
  const target=p.decoy||p
  const d=dist(e,target)||.01
  if(e.freeze>0)continue
  e.age+=dt
  e.strike=Math.max(0,e.strike-dt)
  const goal=pursue(e,target)
  let step=dt*e.speed/(dist(e,goal)||.01)*(e.slow>0?.65:1)*webSpeed(e)
  if(e.type===1||e.type===4){
   if(d<164&&!obstructed(e,target)){
    step=0
    e.cool-=dt
    if(e.cool<=.55&&!e.aim)e.aim={x:target.x,y:target.y}
    if(e.cool<=0){
     const angle=Math.atan2(e.aim.y-e.y,e.aim.x-e.x)
     e.strike=.2;e.angle=angle
     const flame=e.type===4
     for(const offset of flame?[-.23,0,.23]:[0]){
      bolts.push({x:e.x,y:e.y,flame,dx:Math.cos(angle+offset),dy:Math.sin(angle+offset)})
     }
     e.cool=flame?3.3:2.5;e.aim=null
    }
   }else{e.aim=null;e.cool=Math.max(.8,e.cool)}
  }else if(e.type===2){
   if(d<38||e.fuse){
    step=0
    if(d>72)e.fuse=0
    else if((e.fuse+=dt)>=.95){
     if(dist(p,e)<=52)hurt(4)
     bursts.push({x:e.x,y:e.y,life:.3})
     e.hp=0
    }
   }
  }else if(e.type===3){
   e.jump=(e.jump+dt*(e.small?1.7:1.25))%1
   step*=e.jump<.58?1.8:0
   if(dist(p,e)<20){if(hit<=0)e.strike=.2;hurt(e.small?1:2)}
  }else if(dist(p,e)<21){
   if(!e.strike&&hit<=0)e.strike=.24
   hurt(2)
  }
  step=Math.min(1,step)
  e.moving=step>0&&d>3
  if(e.moving)e.walk+=dt*e.speed*.23
  slideTo(e,e.x+(goal.x-e.x)*step,e.y+(goal.y-e.y)*step)
 }
 enemies=enemies.filter(e=>e.hp>0)
 bolts=bolts.filter(b=>{
  const from={x:b.x,y:b.y}
  b.x+=b.dx*138*dt;b.y+=b.dy*138*dt
  if(obstructed(from,b))return false
  if(dist(b,p)<(b.flame?17:13)){hurt(b.flame?2:1);return false}
  return b.x>0&&b.x<c.width&&b.y>48&&b.y<c.height
 })
 if(!p.hp)beginDeath()
}
function ring(e,r,color){
 g.beginPath();g.arc(e.x,e.y,r,0,Math.PI*2)
 g.fillStyle='#ff40232e';g.fill();g.strokeStyle=color;g.lineWidth=2;g.stroke()
}
function drawMobs(now){
 for(const e of enemies){
  if(e.fuse)ring(e,52,'#ff754b')
  if(e.aim){
   g.beginPath();g.moveTo(e.x,e.y);g.lineTo(e.aim.x,e.aim.y)
   g.strokeStyle='#ffa173';g.lineWidth=2;g.setLineDash([4,4]);g.stroke();g.setLineDash([])
  }
 }
 for(const e of enemies){
  if(e.boss){drawGuardian(e);continue}
  const stride=e.moving?Math.sin(e.walk):0
  const bob=e.type===4?Math.sin(e.age*4)*3:-Math.abs(stride)*2
  const draw=e.aim?Math.max(.01,1-e.cool/.55):0
  const recoil=Math.min(1,e.strike/.2)
  const lift=e.type===0?Math.max(recoil,Math.max(0,Math.min(1,(43-dist(e,p))/22))):0
  const angle=e.aim?Math.atan2(e.aim.y-e.y,e.aim.x-e.x):recoil&&e.angle!=null?e.angle:Math.atan2(p.y-e.y,p.x-e.x)
  const thrust=e.type===0?recoil*6:e.type===3?recoil*4:-recoil*4
  g.save()
  g.translate(e.x+Math.cos(angle)*thrust,e.y+bob+Math.sin(angle)*thrust)
  if(e.type<=2)g.rotate(stride*.06)
  if(e.type===1&&Math.cos(angle)<0)g.scale(-1,1)
  if(e.small)g.scale(.6,.6)
  if(e.type===3){
   const jump=Math.sin(Math.PI*Math.min(1,e.jump/.58))
   g.translate(0,-jump*9)
   const squash=recoil*.22+Math.max(0,1-Math.abs(e.jump-.6)*9)*.13
   g.scale(1.05-jump*.15+squash,.95+jump*.2-squash)
  }
  if(e.type===4){
   glow(0,0,28+draw*18,'#ff821a99')
   for(let i=0;i<6;i++){
    const a=e.age*3+draw*3+i*Math.PI/3,x=Math.cos(a)*(16+draw*5+recoil*7),y=Math.sin(a)*7+4
    rect(x-3,y-6,6,14,'#97370c');rect(x-2,y-6,4,11,'#ffb619');rect(x-2,y-6,4,3,'#fff687')
   }
  }
  if(e.flash>0){g.rotate(-e.flash*1.7);g.scale(1.12,.88)}
  if(e.fuse){
   g.translate(Math.sin(e.age*60)*e.fuse*2,0)
   const swell=1+e.fuse*.19
   g.scale(swell,swell)
   if(Math.floor(e.fuse*9+e.fuse*e.fuse*9)%2)g.filter='brightness(2.3) saturate(.35)'
  }
  sprite(mobs[e.type].art,0,0,2,e.type,{stride,lift,draw:draw||recoil})
  if(e.type===1&&(draw||recoil)){
   if(Math.cos(angle)<0)g.scale(-1,1)
   g.save();g.rotate(angle)
   const pull=10-9*draw
   g.strokeStyle='#fff3cf';g.lineWidth=1
   g.beginPath();g.moveTo(11,-11);g.lineTo(pull,0);g.lineTo(11,11);g.stroke()
   for(let i=-5;i<=5;i++)rect(16-Math.floor(i*i/5),i*2,3,3,'#d99342')
   if(draw){rect(pull,0,20,2,'#ffc063');rect(pull+18,-1,4,4,'#fffddd')}
   g.restore()
  }
  if(e.type===4&&draw){
   const x=Math.cos(angle)*13,y=Math.sin(angle)*13,r=2+draw*5
   glow(x,y,18,'#ff5800');rect(x-r,y-r,2*r,2*r,'#ff9d19');rect(x-r/2,y-r/2,r,r,'#fff7b1')
  }
  if((e.type===0||e.type===3)&&recoil){
   g.save();g.rotate(angle);g.strokeStyle='#ffdea1';g.lineWidth=2
   g.beginPath();g.arc(0,0,14+6*(1-recoil),-.7,.7);g.stroke();g.restore()
  }
  if(e.flash>0){glow(0,0,20,'#ff5444ed');rect(-10,-2,20,3,'#fff5da')}
  g.restore()
  if(e.fuse){

   rect(e.x-13,e.y-27,26,3,'#29121f');rect(e.x-13,e.y-27,26*e.fuse/.95,3,'#ff754b')
  }
 }
 for(const b of bolts){
  if(b.shard){
   rect(b.x-5,b.y-5,10,10,'#381e2b');rect(b.x-4,b.y-4,8,8,b.red?'#fa383c':'#ac8d76')
   rect(b.x-3,b.y-3,5,3,'#ffe1a6');continue
  }
  if(b.flame){
   glow(b.x,b.y,17,'#ff5a00da');rect(b.x-5,b.y-5,10,10,'#ff6700');rect(b.x-3,b.y-3,6,6,'#fff279');continue
  }
  g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.dy,b.dx))
  rect(-9,-2,16,4,'#4c1823');rect(-8,-1,14,2,'#ff754b');rect(4,-3,4,6,'#ffe587');rect(8,-1,3,2,'white');g.restore()
 }
 for(const b of bursts){
  g.globalAlpha=b.life/.3;ring(b,52,'#ffda68');glow(b.x,b.y,56,'#fff7ac');g.globalAlpha=1
 }
}

let swing=null,fallen=[]
function hitMonster(e,damage,touched,direct=true){
  if(e.hp<=0)return
  if(direct&&p.relics)onRelicHit(e,damage)
  if(e.boss)damage*=(1+.15*e.broken)*(['stun','weak'].includes(e.action)?1.5:1)
  e.hp-=damage
  e.flash=.15
  if(e.boss){
   if(e.hp<=0){kills++;bolts=[];flare(e,'红石块',96)}
   return
  }
  if(e.hp<=0){
   fallen.push({...e,age:0})
   if(e.type===3&&!e.small){
    for(const side of [-1,1]){
     spawnMob(e.x+side*12,e.y,3)
     const baby=enemies.at(-1)
     Object.assign(baby,{small:true,hp:2,speed:68})
     touched?.add(baby)
    }
   }
   dropMaterials(e)
   if(kills++%3===0&&!p.testing)loot.push({x:e.x,y:e.y})
   if(p.relics)onRelicKill(e)
  }else if(direct){
   const d=dist(e,p)||1
   placeInCave(e,e.x+8*(e.x-p.x)/d,e.y+8*(e.y-p.y)/d)
  }
}
function updateSword(dt){
 const reach=56+8*(p.count-1)
 if(!swing&&fire<=0){
  let target=null,best=reach
  for(const e of enemies){
   const d=dist(e,p)
   if(d-(e.boss?24:0)<=best&&!obstructed(p,e)){target=e;best=d}
  }
  if(target){
   swing={angle:Math.atan2(target.y-p.y,target.x-p.x),age:0,touched:new Set()}
   if(p.relics)attackExtras(swing.angle,swordDamage(),true)
   fire=p.rate/(p.relics?.has('红石块')?1.25:1)
  }
 }
 if(!swing)return
 const s=swing
 s.age+=dt
 const arc=Math.min(1,s.age/.17)*2.6-1.3
 for(const e of enemies){
  if(s.touched.has(e)||dist(e,p)>reach+(e.boss?24:0)||obstructed(p,e))continue
  const a=Math.atan2(e.y-p.y,e.x-p.x)-s.angle
  const offset=Math.atan2(Math.sin(a),Math.cos(a))
  if(offset< -1.3||offset>arc+.1)continue
  s.touched.add(e)
  hitMonster(e,swordDamage(),s.touched)
  if(p.relics?.has('重锤')){
   flare(e,'重锤',48)
   for(const other of [...enemies])if(other!==e&&dist(e,other)<48)hitMonster(other,swordDamage()*.5,s.touched,false)
  }
 }
 enemies=enemies.filter(e=>e.hp>0)
 if(s.age>=.22)swing=null
}
function drawSword(){
 const {edge,blade,light,guard}=equippedSword()
 const length=44+8*(p.count-1)
 g.save();g.translate(p.x,p.y)
 if(swing){
  const end=Math.min(1,swing.age/.17)*2.6-1.3
  g.rotate(swing.angle)
  for(let i=0;i<3;i++){
   g.beginPath();g.arc(0,0,length-i*5,Math.max(-1.3,end-1.25),end)
   g.strokeStyle=[light,guard+'88',blade+'44'][i];g.lineWidth=4;g.stroke()
  }
  g.rotate(end)
 }else{
  g.translate(9,7);g.rotate(-1.04);g.scale(.72,.72)
 }
 rect(4,-3,14,6,'#321e1d');rect(6,-1,10,2,'#c98a47')
 rect(15,-5,length-17,10,edge);rect(length-2,-3,4,6,edge)
 rect(17,-3,length-20,6,blade);rect(17,-3,length-18,3,light)
 rect(12,-10,6,20,'#412220');rect(13,-8,3,16,guard)
 g.restore()
}
function drawFallen(){
 for(const e of fallen){
  const t=e.age/.36
  g.save();g.translate(e.x,e.y+7*t);g.rotate(t*1.5);g.globalAlpha=1-t
  if(e.small)g.scale(.6,.6);g.scale(1-t*.45,1-t*.45);sprite(mobs[e.type].art,0,0,2,e.type);g.restore()
  g.globalAlpha=1-t*t
  for(let i=0;i<9;i++){
   const a=i*2.4,r=6+t*(15+i)
   rect(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r-12*t,4,4,i%2?'#ffe5be':'#c4ceea')
  }
  g.globalAlpha=1
 }
}




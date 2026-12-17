const relics={
 火焰附加:'点燃目标，每秒造成 1 点伤害，持续 3 秒',
 霜冻附加:'减速 35% 持续 2 秒，连续四击冻结 0.5 秒',
 毒性附加:'每秒造成 1 点毒伤，持续 4 秒，最多 5 层',
 散射:'额外发出两道攻击，各造成 70% 伤害',
 黏液块:'箭矢反弹两次，挥剑发射弹跳黏液球',
 苦力怕之怒:'击杀引爆附近敌人，造成 120% 武器伤害',
 传送图腾:'受伤传送并留下 3 秒诱饵，冷却 8 秒',
 深渊意识徽章:'0.35 秒后重复攻击，造成 60% 伤害',
 玻璃:'命中迸出四枚碎片，各造成 30% 伤害，冷却 0.8 秒',
 凋灵骷髅头颅:'获得后每击杀 5 只召唤一颗环绕头颅，最多 3 颗',
 红石块:'近战和远程攻击速度提高 25%',
 重锤:'近战命中时震击目标周围的其他敌人，造成 50% 伤害',
 发射器:'每第 5 次攻击向八个方向发射碎石',
 盾牌:'进入未清理的战斗房时抵挡第一次伤害'
}
const relicPool=Object.keys(relics)
const books=new Set(['火焰附加','霜冻附加','毒性附加','散射'])
const hasRelic=id=>p.relics?.has(id)
function relicIcon(id){
 if(['红石块','重锤','发射器','盾牌'].includes(id)){
  weaponImages.set(id,guardianIcon(id))
  return
 }
 const icon=new Image()
 if(id==='传送图腾')icon.onerror=()=>{icon.onerror=null;icon.src='texture/relics/totem.svg'}
 icon.src='texture/relics/'+(books.has(id)?'附魔书.webp':(id==='深渊意识徽章'?'深渊意志徽章':id)+'.png')
 weaponImages.set(id,icon)
}
function chestReward(){
 if(!room.depth)return '弓'
 const pool=relicPool.filter(id=>!p.reserved.has(id)&&!hasRelic(id))
 if(!pool.length)return null
 const id=pool[rand(pool.length)]
 p.reserved.add(id)
 return id
}
function relicBar(){
 if(!p.relics.size)return ''
 return '<div class="relics">'+[...p.relics].map(id=>'<button class="'+(books.has(id)?'book':'')+'" title="'+id+'" data-relic="'+id+'"><img src="'+weaponImages.get(id).src+'"></button>').join('')+'</div>'
}
function teleport(){
 if(!hasRelic('传送图腾')||p.warp>0||!p.hp)return
 let best=0,spot
 for(const x of [108,246,384,522,660])for(const y of [140,240,340]){
  if(blocked({x,y})||surface({x,y}))continue
  const score=Math.min(...[p,...enemies,...bolts].map(o=>dist(o,{x,y})))
  if(score>best){best=score;spot={x,y}}
 }
 p.decoy={x:p.x,y:p.y,life:3}
 flare(p,"传送图腾",44);flare(spot,"传送图腾",44)
 Object.assign(p,spot,{warp:8})
}
function relicShot(o,a,damage,color,bounces=0){
 p.shots.push({x:o.x,y:o.y,a,damage,color,bounces,life:3})
}
function attackExtras(angle,damage,melee){
 if(hasRelic('发射器')&&(p.volley=(p.volley||0)+1)%5===0){
  for(let i=0;i<8;i++)relicShot(p,i*Math.PI/4,damage*.5,'#e3c7a0')
 }
 const spread=hasRelic('散射'),echo=hasRelic('深渊意识徽章')
 for(const i of spread?[-1,0,1]:[0]){
  const a=angle+i*Math.PI*25/180,d=damage*(i ? .7 : 1)
  if(i)p.echoes.push({a,d,melee,echo:false,delay:0})
  if(echo)p.echoes.push({a,d:d*.6,melee,echo:true,delay:.35})
 }
 if(melee&&hasRelic('黏液块'))relicShot(p,angle,damage,'#8aff69',2)
}
function onRelicHit(e,damage){
 if(hasRelic('火焰附加')){e.burn=3;e.fireTick??=1}
 if(hasRelic('毒性附加')){
  e.poison=Math.min(5,(e.poison||0)+1);e.poisonTime=4;e.poisonTick??=1
 }
 if(hasRelic('霜冻附加')){
  e.cold=e.slow>0?e.cold+1:1;e.slow=2
  if(e.cold===4){flare(e,"霜冻附加",32);e.freeze=.5;e.cold=0}
 }
 if(hasRelic('玻璃')&&!(p.glass>0)){
  flare(e,"玻璃",42)
  p.glass=.8
  for(let i=0;i<4;i++){
   relicShot(e,.785+i*Math.PI/2,damage*.3,'#bbfaff',hasRelic('黏液块')?2:0)
   p.shots.at(-1).ignore=e
  }
 }
}
function onRelicKill(e){
 if(hasRelic('凋灵骷髅头颅')&&++p.skullKills<=15&&p.skullKills%5===0)flare(p,'凋灵骷髅头颅',45)
 if(!hasRelic('苦力怕之怒'))return
 flare(e,'苦力怕之怒',52)
 const damage=p.active===2?p.power+ranged.get(p.bag[rangedSlot].id).bonus:swordDamage()
 for(const other of [...enemies])if(other.hp>0&&dist(e,other)<52)hitMonster(other,damage*1.2,null,false)
}
function bounce(a){
 if(!a.bounces)return
 const before=a.bounces
 if(a.x<24||a.x>744){a.a=Math.PI-a.a;a.x=Math.max(24,Math.min(744,a.x));a.bounces--}
 if(a.bounces&&(a.y<72||a.y>408)){a.a=-a.a;a.y=Math.max(72,Math.min(408,a.y));a.bounces--}
 if(before!==a.bounces)flare(a,'黏液块',20)
}
function skull(i){
 const a=p.clock*2+i*2*Math.PI/Math.min(3,Math.floor(p.skullKills/5))
 return {x:p.x+33*Math.cos(a),y:p.y+33*Math.sin(a)}
}
function updateRelics(dt){
 p.clock+=dt
 p.fx=p.fx.filter(f=>(f.age+=dt)<f.duration)
 if(p.warp>0)p.warp-=dt
 if(p.decoy&&(p.decoy.life-=dt)<=0){flare(p.decoy,'传送图腾',26);p.decoy=null}
 if(p.glass>0)p.glass-=dt
 for(const e of enemies){
  if(e.hp<=0)continue
  if(e.freeze>0&&e.freeze<=dt)flare(e,'霜冻附加',23)
  for(const key of ['slow','freeze'])if(e[key]>0)e[key]-=dt
  for(const [duration,timer] of [['burn','fireTick'],['poisonTime','poisonTick']]){
   if(!(e[duration]>0))continue
   e[duration]-=dt
   if((e[timer]-=dt)<=1e-8){
    flare(e,duration==='burn'?'火焰附加':'毒性附加',18)
    hitMonster(e,duration==='burn'?1:e.poison,null,false)
    e[timer]+=1
   }
   if(e[duration]<=1e-8){e[duration]=0;e[timer]=null;if(duration==='poisonTime')e.poison=0}
  }
 }
 p.echoes=p.echoes.filter(o=>{
  if((o.delay-=dt)>0)return true
  if(!o.melee)arrows.push({x:p.x,y:p.y,echo:o.echo,split:true,a:o.a,speed:365,damage:o.d,bounces:hasRelic('黏液块')?2:0})
  else{
   p.arcs.push({a:o.a,echo:o.echo,life:.26})
   for(const e of [...enemies])if(dist(e,p)<=56+8*(p.count-1)&&Math.cos(Math.atan2(e.y-p.y,e.x-p.x)-o.a)>=Math.cos(1.3))hitMonster(e,o.d)
  }
  return false
 })
 if((p.skullFire-=dt)<=0&&enemies.length&&p.skullKills>=5){
  p.skullFire=1.2
  for(let i=0;i<Math.min(3,Math.floor(p.skullKills/5));i++){
   const o=skull(i),e=enemies.reduce((a,b)=>dist(o,a)<dist(o,b)?a:b)
   relicShot(o,Math.atan2(e.y-o.y,e.x-o.x),2,'#d79aff')
  }
 }
 p.arcs=p.arcs.filter(o=>(o.life-=dt)>0)
 const shots=p.shots
 p.shots=[]
 for(const a of shots){
  const from={x:a.x,y:a.y}
  a.x+=Math.cos(a.a)*245*dt;a.y+=Math.sin(a.a)*245*dt
  if(obstructed(from,a))continue
  bounce(a)
  const e=enemies.find(e=>e!==a.ignore&&e.hp>0&&dist(e,a)<(e.boss?32:15))
  if(e)hitMonster(e,a.damage)
  else if((a.life-=dt)>0&&a.x>0&&a.x<768&&a.y>48&&a.y<432)p.shots.push(a)
 }
 enemies=enemies.filter(e=>e.hp>0)
}

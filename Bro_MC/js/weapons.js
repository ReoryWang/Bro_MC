const weaponSlot=31
// 0–26 backpack, 27–30 crafting, 31 sword, 32 ranged, 33 tool.
const toolSlot=33
const toolsById=new Map([
 ['木斧',{kind:'斧头',icon:loadTexture('tools/木斧')}],
 ['木镐',{kind:'镐',icon:loadTexture('tools/木稿')}]
])
function activeTool(){return p.active===3?toolsById.get(p.bag[toolSlot]?.id):undefined}
const swords=new Map([
 ['木剑',0,'#402323','#ad632e','#ffda8d','#de944c'],
 ['石剑',1,'#2c303c','#808592','#d6dae1','#9da2ac'],
 ['铜剑',2,'#572f26','#c56742','#ffbb89','#dc8051'],
 ['铁剑',3,'#444859','#c7d0da','#ffffff','#e0e7ef'],
 ['金剑',2,'#794214','#f7b916','#fff8a5','#ffcf36'],
 ['钻石剑',4,'#084251','#0bc9ba','#a1fff5','#42e7da'],
 ['下界合金剑',5,'#1b1324','#574358','#cbaacb','#8a718a']
].map(([id,bonus,edge,blade,light,guard])=>[id,{bonus,edge,blade,light,guard,src:'texture/weapon/'+id+'.png'}]))

function startingBag(testing){
 const bag=Array(34).fill(null)
 bag[0]={id:'绿宝石'}
 bag[weaponSlot]={id:'木剑'}
 if(testing){
  bag[rangedSlot]={id:'弓'};bag[7]={id:'弩'};bag[8]={id:'箭矢',qty:64}
  let i=1
  for(const id of swords.keys())if(id!=='木剑')bag[i++]={id}
 }
 return bag
}
function equippedSword(){return swords.get(p.bag[weaponSlot].id)}
function swordDamage(){return p.power+equippedSword().bonus}
const rangedSlot=32
const ranged=new Map([
 ['弓',{bonus:6,delay:.72,speed:365}],
 ['弩',{bonus:14,delay:1.15,speed:460}]
])
for(const [id,w] of ranged){
 w.src='texture/weapon/'+id+'.png'
 w.icon=new Image()
 w.icon.src=w.src
}
const weapons=new Map([...swords,...ranged])
const switcher=document.querySelector('#weapons')
let arrows=[],aimAngle=0,kick=0,shotDelay=0
function ammo(){
 let count=0
 for(let i=0;i<27;i++)if(p.bag[i]?.id==='箭矢')count+=p.bag[i].qty
 return count
}
function spendArrow(){
 for(let i=0;i<27;i++)if(p.bag[i]?.id==='箭矢'&&p.bag[i].qty>0){
  if(--p.bag[i].qty===0)p.bag[i]=null
  return true
 }
 return false
}
function selectWeapon(n){
 if(mode!=='play'||!p.bag[30+n]||p.active===n)return
 p.active=n
 p.mining=null
 swing=null
 refreshWeapons()
}
function refreshWeapons(){
 switcher.hidden=mode!=='play'||(!p.bag[rangedSlot]&&!p.bag[toolSlot])
 if(switcher.hidden)return
 const count=ammo()
 const state=[p.active,p.bag[31]?.id,p.bag[32]?.id,p.bag[33]?.id,count].join(':')
 if(switcher.dataset.state===state)return
 switcher.dataset.state=state
 for(let n=1;n<=3;n++){
  const btn=switcher.children[n-1],id=p.bag[30+n]?.id
  btn.disabled=!id
  btn.setAttribute('aria-pressed',p.active===n)
  const prefix=n===3?'':n+' '
  if(!id){btn.textContent=prefix+'空';continue}
  const src=toolsById.get(id)?.icon.src||weapons.get(id).src
  btn.innerHTML='<img src="'+src+'" alt="">'+prefix+id+(n===2?(count?' · '+count:' · 缺箭'):'')
 }
}
function updateWeapons(dt){
 fallen=fallen.filter(e=>(e.age+=dt)<.36)
 for(const e of enemies)e.flash=Math.max(0,(e.flash||0)-dt)
 shotDelay-=dt
 kick=Math.max(0,kick-dt)
 if(p.active===1)updateSword(dt)
 else if(p.active===2){
  const w=ranged.get(p.bag[rangedSlot].id)
  let target=null,nearest=Infinity
  for(const e of enemies){
   const d=dist(p,e)
   if(d<nearest&&!obstructed(p,e)){nearest=d;target=e}
  }
  if(target&&kick===0){
   aimAngle=Math.atan2(target.y-p.y,target.x-p.x)
   if(shotDelay<=0&&spendArrow()){
    arrows.push({x:p.x,y:p.y,a:aimAngle,speed:w.speed,damage:p.power+w.bonus,bounces:hasRelic('黏液块')?2:0})
    attackExtras(aimAngle,p.power+w.bonus,false)
    shotDelay=w.delay/(hasRelic('红石块')?1.25:1);kick=.16
   }
  }
 }
 arrows=arrows.filter(a=>{
  const steps=Math.ceil(dt*a.speed/6)
  for(let i=0;i<steps;i++){
   const from={x:a.x,y:a.y}
   a.x+=Math.cos(a.a)*a.speed*dt/steps
   a.y+=Math.sin(a.a)*a.speed*dt/steps
   if(obstructed(from,a))return false
   bounce(a)
   const target=enemies.find(e=>e.hp>0&&dist(e,a)<(e.boss?32:e.small?9:14))
   if(target){hitMonster(target,a.damage);return false}
  }
  return a.x>=0&&a.x<=c.width&&a.y>=48&&a.y<=c.height
 })
 enemies=enemies.filter(e=>e.hp>0)
 refreshWeapons()
}
function drawWeapons(){
 for(const a of arrows){
  g.save();g.translate(a.x,a.y);g.rotate(a.a)
  rect(-11,-2,17,4,'#312127');rect(-10,-1,16,2,'#f9ca88')
  rect(-12,-3,5,6,'#63e9e3');rect(4,-3,5,6,'#eefcff');rect(9,-1,3,2,'#eefcff')
  g.restore()
 }
 if(p.active===1)return drawSword()
 if(p.active===3){
  const img=activeTool()?.icon
  if(img?.naturalWidth&&!p.mining)g.drawImage(img,p.x+4,p.y-14,26,26)
  return
 }
 const id=p.bag[rangedSlot].id,w=ranged.get(id)
 if(!w.icon.naturalWidth)return
 g.save();g.translate(p.x,p.y);g.rotate(aimAngle)
 // Both sprites face upper left. Align their local forward axis with the projectile.
 g.translate((id==='弓'?14:17)-kick*24,0)
 g.rotate(3*Math.PI/4)
 g.imageSmoothingEnabled=false;g.drawImage(w.icon,-14,-14,28,28);g.restore()
}

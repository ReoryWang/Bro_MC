const dropTable=[
 [['腐肉',.65]],
 [['箭矢',.50],['骨头',.45]],
 [['火药',.50]],
 [['粘液球',.40]],
 [['烈焰棒',.50]]
]
const icons=new Map()
for(const [name] of dropTable.flat()){
 const img=new Image()
 const files=name==='粘液球'?['drops/粘液球','drops/黏液球','fallback/粘液球']:['drops/'+(name==='箭矢'?'箭':name),'fallback/'+name]
 function load(){if(files.length)img.src='texture/items/'+files.shift()+'.png'}
 img.onerror=load
 load()
 icons.set(name,img)
}
function dropMaterials(e,roll=Math.random){
 const drops=dropTable[e.type].filter(([,chance])=>roll()<chance)
 drops.forEach(([id],i)=>loot.push({id,x:e.x+(i-(drops.length-1)/2)*16,y:e.y,age:0}))
}
function addStack(slots,id,count=1){
 for(const stack of slots){
  if(stack?.id!==id||stack.qty>=64)continue
  const n=Math.min(count,64-stack.qty)
  stack.qty+=n;count-=n
  if(!count)return 0
 }
 while(count){
  const i=slots.indexOf(null)
  if(i<0)return count
  const qty=Math.min(64,count)
  slots[i]={id,qty};count-=qty
 }
 return 0
}
const weaponImages=new Map()
function collect(l){
 if(Object.hasOwn(relics,l.id)){
  p.relics.add(l.id)
  flare(p,l.id,38)
  p.pickup={id:l.id,x:l.x,y:l.y-10,age:0}
  p.notice=l.id+' · 已生效'
  p.noticeTime=3
  return true
 }
 if(weaponImages.has(l.id)){
  const slot=p.bag.slice(0,27).indexOf(null)
  p.noticeTime=3
  if(slot<0){p.notice='背包已满';return false}
  p.pickup={id:l.id,x:l.x,y:l.y-10,age:0}
  p.bag[slot]={id:l.id}
  if(ranged.has(l.id)){
   const slots=p.bag.slice(0,27)
   addStack(slots,'箭矢',12)
   p.bag.splice(0,27,...slots)
  }
  p.notice=l.id+' + 12 支箭 · 背包换装'
  refreshWeapons()
  return true
 }
 if(!l.id){p.cash++;return true}
 const slots=p.bag.slice(0,27)
 if(addStack(slots,l.id))return false
 p.bag.splice(0,27,...slots)
 return true
}
function updateLoot(dt){
 loot=loot.filter(l=>{
  if(l.id&&(l.age+=dt)<(weaponImages.has(l.id)?1.05:.45))return true
  const d=dist(p,l)
  if(d<15)return !collect(l)
  if(d<90){l.x+=(p.x-l.x)*dt*10;l.y+=(p.y-l.y)*dt*10}
  return true
 })
}
function drawLoot(l){
 if(!l.id)return gem(l.x,l.y)
 if(weaponImages.has(l.id))return drawWeaponDrop(l)
 const img=icons.get(l.id)
 const y=l.y-Math.sin(Math.min(1,l.age/.45)*Math.PI)*12
 rect(l.x-6,l.y+6,12,3,"#10142088")
 if(img.naturalWidth)g.drawImage(img,Math.round(l.x)-9,Math.round(y)-9,18,18)
}
function preloadWeapons(){
 for(const [id,w] of weapons){
  const icon=new Image()
  icon.src=w.src
  weaponImages.set(id,icon)
 }
}
function bankMaterials(slots,win){
 const totals=new Map()
 for(const entry of p.bag){
  if(entry&&icons.has(entry.id))totals.set(entry.id,(totals.get(entry.id)||0)+entry.qty)
 }
 let saved=0,overflow=0
 for(const [id,total] of totals){
  const count=win?total:Math.floor(total/2)
  const rest=addStack(slots,id,count)
  saved+=count-rest;overflow+=rest
 }
 p.summary='材料入库 '+saved+(overflow?'　仓库已满，未存入 '+overflow:'')
}
function itemHTML(entry){
 if(!entry)return ''
 return '<span class="stack material" title="'+entry.id+'"><img alt="'+entry.id+'" src="'+icons.get(entry.id).getAttribute('src')+'"><b>'+entry.qty+'</b></span>'
}

function drawWeaponDrop(l){
 const t=l.age
 if(t<.18)return
 const u=Math.min(1,(t-.18)/.72)
 const rise=1-(1-u)**3
 const size=12+20*rise-8*u**4
 const y=l.y-10-54*4*u*(1-u)-Math.sin(t*5)*2
 const img=weaponImages.get(l.id)
 g.save()
 if(u<1){
  for(let i=0;i<16;i++){
   const a=i*2.4,r=(28+i*2)*u
   g.globalAlpha=1-u*u
   rect(l.x+Math.cos(a)*r,l.y+Math.sin(a)*r*.6-118*u+95*u*u,3,4,i%2?'#ffe98c':'#fffce4')
  }
  g.globalAlpha=1
 }
 if(relics[l.id])drawAura(l.x,y,l.id,t)
 if(books.has(l.id)){
  glow(l.x,y,32,'#b984ff')
  label(l.id,l.x-28,y-21,13,'#ffeaff')
 }
 if(l.id==='弓'){
  const arrow=icons.get('箭矢')
  if(arrow.naturalWidth)g.drawImage(arrow,l.x+9,y-12,21,21)
  label('×12',l.x+25,y+10,12,'#fff3b0')
 }
 glow(l.x,y,30,'#ffcf5388')
 g.translate(l.x,y)
 g.rotate(-.65*(1-u)+.1*Math.sin(t*5))
 if(img.naturalWidth)g.drawImage(img,-size/2,-size/2,size,size)
 if(books.has(l.id)){
  const x=(t*32)%32-16
  rect(x-4,-x,9,1,'#fff')
  rect(x,-x-4,1,9,'#fff')
 }
 g.restore()
}

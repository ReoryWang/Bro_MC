// Coordinates are in tenths of the supplied 1760 x 1660 texture.
function prepare(){
 if(p.testing?mode!=='shop':mode!=='play')return
 if(p.descent)return
 if(!p.testing&&!room.clear){
  p.notice='房间完成后才可打开'
  p.noticeTime=2
  return
 }
 const slots=Array.from({length:31},(_,i)=>{
  const craft=i>=27,n=craft?i-27:i,cols=craft?2:9
  const x=(craft?97:7)+18*(n%cols),y=(craft?17:83)+18*Math.floor(n/cols)
  return '<button class="cell" data-slot="'+i+'" aria-label="'+(craft?'合成':'背包')+'格 '+(n+1)+'" style="left:'+x/176*100+'%;top:'+y/166*100+'%"></button>'
 }).join('')
 menu('prep',`<small>矿洞　·　${p.testing?"测试关卡":"背包换装"}</small><h2>备战</h2>
 <div class="stats"><span>生命 <b>${p.hp}/${p.max}</b></span><span>攻击 <b id="attackValue">${swordDamage()}</b></span><span>移速 <b>${p.speed}</b></span><span>绿宝石 <b>${p.cash}</b></span></div>
 <div class="bag">
 <canvas class="portrait" width="100" height="140" role="img" aria-label="${p.name}"></canvas>
 ${slots}<button class="cell equipped" data-slot="31" aria-label="快捷栏 1 · 剑"></button><button class="cell equipped secondary" data-slot="32" aria-label="快捷栏 2 · 弓弩"></button></div>
 ${relicBar()}
 <p id="tip" aria-live="polite">1 号栏装备剑 · 2 号栏装备弓弩</p>
 <div class="actions">${p.testing?'<button onclick="shop()">补给站</button>':''}
 <button onclick="leavePrep()">${p.testing?'继续测试':'继续探矿'}　▶</button></div>`)
 const bag=panel.querySelector('.bag'),cells=[...bag.querySelectorAll('.cell')]
 const tip=panel.querySelector('#tip')
 if(p.full){tip.textContent='背包已满，未拾取的材料已丢失';p.full=false}
 for(const btn of panel.querySelectorAll('[data-relic]'))btn.onclick=()=>{
  const id=btn.dataset.relic
  tip.textContent=id+' · '+relics[id]
 }
 let selected=-1,drag=null
 const describe=v=>weapons.has(v.id)?v.id+" · 攻击 "+(p.power+weapons.get(v.id).bonus):v.id+' × '+(v.id==='绿宝石'?p.cash:v.qty)
 function paint(){
  panel.querySelector('#attackValue').textContent=swordDamage()+(p.bag[32]?'/'+(p.power+ranged.get(p.bag[32].id).bonus):'')
  for(const [i,cell] of cells.entries()){
   const v=p.bag[i]
   cell.classList.toggle('selected',i===selected)
   const sword=weapons.get(v?.id)
   if(sword){
    cell.innerHTML='<span class="stack material"><img src="'+sword.src+'" alt="'+v.id+'"></span>'
    continue
   }
   cell.innerHTML=v?.id==='绿宝石'?'<span class="stack material"><img src="texture/items/drops/绿宝石.png" alt="绿宝石"><b>'+p.cash+'</b></span>':itemHTML(v)
  }
 }
 function move(cell,from){
  const to=Number(cell.dataset.slot)
  const a=p.bag[from],b=p.bag[to]
  if((to===rangedSlot&&!ranged.has(a.id))||(from===rangedSlot&&!ranged.has(b?.id))){
   selected=-1
   tip.textContent='2 号栏仅可与弓或弩交换'
   paint()
   return
  }
  if((to===weaponSlot&&!swords.has(a.id))||(from===weaponSlot&&!swords.has(b?.id))){
   selected=-1
   tip.textContent='1 号栏需装备一把剑，请与另一把剑交换'
   paint()
   return
  }
  if(a.id===b?.id&&b.qty<64){
   const n=Math.min(a.qty,64-b.qty)
   b.qty+=n;a.qty-=n
   if(!a.qty)p.bag[from]=null
  }else{
   p.bag[to]=a;p.bag[from]=b
  }
  selected=-1
  tip.textContent=to===rangedSlot||from===rangedSlot?"已装备 "+describe(p.bag[rangedSlot]):to===weaponSlot||from===weaponSlot?'已装备 '+describe(p.bag[weaponSlot]):describe(p.bag[to])+(to>=27?' · 暂无合成配方':'')
  paint()
 }
 function at(e){
  const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell')
  return cell&&bag.contains(cell)?cell:null
 }
 bag.onpointerdown=e=>{
  const cell=e.target.closest('.cell')
  if(!cell||drag)return
  const from=+cell.dataset.slot
  if(selected>=0&&selected!==from){move(cell,selected);return}
  if(!p.bag[from])return
  bag.setPointerCapture(e.pointerId)
  drag={from,id:e.pointerId,x:e.clientX,y:e.clientY,cell}
 }
 bag.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!drag.icon){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
   const icon=drag.icon=drag.cell.firstElementChild.cloneNode(true)
   icon.classList.add('drag')
   icon.style.width=icon.style.height=drag.cell.offsetWidth+'px'
   bag.append(icon)
  }
  drag.icon.style.left=e.clientX+'px'
  drag.icon.style.top=e.clientY+'px'
  drag.target?.classList.remove('target')
  drag.target=at(e)
  drag.target?.classList.add('target')
 }
 bag.onpointerup=bag.onpointercancel=bag.onlostpointercapture=e=>{
  if(!drag||drag.id!==e.pointerId)return
  drag.icon?.remove()
  drag.target?.classList.remove('target')
  if(e.type==='pointerup'){
   const dest=at(e)
   if(dest&&dest!==drag.cell)move(dest,drag.from)
   else if(!drag.icon){
    selected=selected===drag.from?-1:drag.from
    tip.textContent=selected>=0?describe(p.bag[selected])+'　·　点选目标格':'1 号栏装备剑 · 2 号栏装备弓弩'
    paint()
   }
  }
  drag=null
 }
 paint()
}
function leavePrep(){
 if(mode!=='prep')return
 if(p.testing){
  wave=0
  resetArena()
  respawnTimers=mobs.map(()=>0)
  refillTestMobs(0)
 }else resume()
}

function drawPortrait(now){
 const ctx=panel.querySelector('.portrait').getContext('2d')
 ctx.clearRect(0,0,100,140)
 const stride=Math.sin(now/370)*.64
 const y=77+Math.round(Math.cos(now/420)*2)
 sprite(p.art,50,y,4,-1,{stride},(x,y,w,h,color)=>{
  ctx.fillStyle=color
  ctx.fillRect(Math.round(x),Math.round(y),w,h)
 })
}


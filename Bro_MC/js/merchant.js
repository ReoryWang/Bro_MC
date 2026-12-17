const merchantSpot={x:384,y:227}
const traderImage=new Image()
traderImage.src='texture/npc/流浪商人正面.svg'

function drawMerchant(now){
 const {x,y}=merchantSpot
 g.save()
 g.imageSmoothingEnabled=false
 glow(x,y,79,'#64efbf44')
 rect(x-16,y+19,32,6,'#14202aaa')
 if(traderImage.naturalWidth)g.drawImage(traderImage,x-16,y-38,32,60)
 const top=y-68+Math.round(2*Math.sin(now/450))
 rect(x-53,top,106,23,'#0f1929ee')
 gem(x-39,top+11)
 label('流浪商人',x-25,top+17,15,'#b6ffdc')
 if(room.greeted)label('E / 点击商人',x-44,y+63,14,'#fff4bd')
 g.restore()
}

function openMerchant(){
 if(mode!=='play'||p.testing||room.type!=='shop'||dist(p,merchantSpot)>88)return
 room.greeted=true
 renderMerchant()
}
function renderMerchant(message=''){
 const gemIcon='<img class="currency" src="texture/items/drops/绿宝石.png" alt="绿宝石">'
 const products=[
  ['再生药水','恢复 '+potionHeal+' 点生命，满血时留在店内地上',supplies.get('血瓶')],
  ['箭矢 ×15','放入背包，供弓和弩使用',icons.get('箭矢')],
  ...room.stock.map(id=>[id,relics[id],weaponImages.get(id)])
 ]
 const cards=products.map(([name,desc,img],i)=>{
  const sold=room.sold.has(i),price=merchantPrices[i]
  return `<button class="trade" onclick="trade(${i})" ${sold||p.cash<price?'disabled':''}>
   <img src="${img.src}" alt=""><strong>${name}</strong>
   <b>${sold?'已售出':gemIcon+' '+price}</b><span>${desc}</span></button>`
 }).join('')
 menu('merchant',`<div class="tradeHead"><img src="${traderImage.src}" alt=""><h2>流浪商人</h2>
  <span>♥ ${p.hp}/${p.max}　箭矢 ${ammo()}　${gemIcon} ${p.cash}</span></div>
  <div class="tradeList">${cards}</div>
  <p role="status">${message||'每件商品限购一次 · 本层不补货'}</p>
  <button onclick="resume()">离开商店</button>`)
}
const merchantPrices=[5,5,15,15]
function trade(i){
 if(mode!=='merchant'||room.type!=='shop'||!Number.isInteger(i))return
 const price=merchantPrices[i]
 if(!price||p.cash<price||room.sold.has(i))return
 let message
 if(i===0){
  if(collect({id:'血瓶'}))message=p.notice
  else{
   loot.push({x:384,y:320,id:'血瓶',age:0})
   message='已满血，药水放在商人下方，可稍后回来拾取'
  }
 }else if(i===1){
  // Stack into a copy so that a partial fit never changes the bag.
  const slots=p.bag.slice(0,27).map(v=>v&&{...v})
  if(addStack(slots,'箭矢',15))return renderMerchant('背包空间不足，未扣款')
  p.bag.splice(0,27,...slots)
  message='已购买 15 支箭'
 }else{
  const id=room.stock[i-2]
  if(!id||p.relics.has(id))return
  p.reserved.add(id)
  collect({...merchantSpot,id})
  message=p.notice
 }
 room.sold.add(i)
 p.cash-=price
 renderMerchant(message)
}

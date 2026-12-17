const ground=document.createElement('canvas')
ground.width=768
ground.height=432
const gates=[[384,63],[384,417],[14,152],[754,152],[14,328],[754,328]]
const lamps=[[142,68],[626,68],[15,188],[753,188],[15,292],[753,292],[142,412],[626,412]]
const rocks=['石头','安山岩','闪长岩','凝灰岩','深板岩_顶部','泥土','砂土','黑曜石','哭泣的黑曜石'].map(name=>{
 const img=new Image()
 img.src='texture/World/cave/'+name+'.png'
 return img
})
// Rebuild each room from its saved seed.
let caveSeed=314
function generateCave(showGates=true){
 const ctx=ground.getContext('2d')
 ctx.imageSmoothingEnabled=false
 let state=caveSeed
 const random=()=> (state=state*16807%2147483647)/2147483647
 const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function tile(i,x,y){
  if(rocks[i].naturalWidth)ctx.drawImage(rocks[i],x,y,24,24)
  else box(x,y,24,24,['#838488','#747779','#aaa9a5','#626968','#474952','#896646','#997754','#211934','#502386'][i])
 }
 const patches=[[7,1,2.3,2,5],[8,1,1.7,1.4,6],[2,5,2,1.5,5],[12,16,2,1.6,6]]
 for(let i=0;i<22;i++)patches.push([2+random()*28,2+random()*12,1.6+random(),1.2+random(),i<4?1:i<6?2:3])
 for(let j=0;j<16;j++)for(let i=0;i<32;i++){
  const x=i*24,y=48+j*24
  let depth=j+1.6*Math.sin(i*.57)+random()*1.8
  let rock=depth>12?4:depth>9?3:0
  for(const [u,v,a,b,id] of patches){
   if(((i-u)/a)**2+((j-v)/b)**2<.7+random()*.6)rock=id
  }
  const wall=i===0||i===31||j===0||j===15||Math.min(i,31-i)+Math.min(j,15-j)<4
  if(wall){
   box(x,y,24,24,'#090e18')
   const crying=(i*13+j*7+i*j+caveSeed)%11<3
   tile(crying?8:7,x,y)
   box(x,y,24,24,'#170b301a')
   box(x,y,24,3,'#b69ae43d')
   box(x,y+17,24,7,'#09051a80')
   box(x+21,y,3,24,'#0a102750')
  }else{
   tile(rock,x,y)
   box(x,y,24,24,rock===2?'#15213799':'#111c3280')
  }
 }
 // Timber supports and short rail segments at the two shafts.
 for(const [x,y] of (showGates?gates:[])){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(x===14?-Math.PI/2:x===754?Math.PI/2:y>400?Math.PI:0)
  box(-23,-16,46,26,'#050913')
  if(x===384){
   for(let k=10;k<70;k+=12)box(-15,k,30,5,'#492f24')
   for(const d of [-10,7]){
    box(d,8,4,62,'#24222a')
    box(d,8,2,62,'#958975')
   }
  }
  for(const d of [-28,20]){
   box(d,-14,8,32,'#442919')
   box(d,-14,4,30,'#99613c')
   box(d,-3,8,4,'#232333')
  }
  box(-31,-14,62,10,'#633622')
  box(-31,-14,62,3,'#bf8855')
  ctx.restore()
 }
 for(const [x,y] of [[55,110],[701,110],[55,390],[701,390],[240,75],[530,421]]){
  for(let k=0;k<3;k++){
   let h=[13,23,16][k],u=x+k*6
   box(u-5,y-h,8,h,'#106482')
   box(u-4,y-h,5,h-4,'#38daca')
   box(u-3,y-h-3,3,9,'#baffef')
  }
 }
}
generateCave()
Promise.allSettled(rocks.map(img=>img.decode())).then(()=>generateCave(!p||p.testing))
function drawCave(now){
 g.drawImage(ground,0,0)
 for(const [x,y] of lamps){
  glow(x,y,59+4*Math.sin(now/180+x+y),'#ff97258c')
  rect(x-5,y-7,10,16,'#281920')
  rect(x-3,y-5,6,10,'#ff941e')
  rect(x-2,y-4,4,7,'#fff2a1')
 }
 for(const [x,y] of [[61,103],[708,103],[61,382],[707,382],[248,69],[537,412]])glow(x,y,47,'#28ede646')

}
// Project onto the floor and its four diagonal corners. Each projection
// can only shorten a step that starts inside the room.
function placeInCave(actor,x,y){
 const left=38,right=ground.width-38,top=48+40,bottom=ground.height-40
 x=Math.max(left,Math.min(right,x))
 y=Math.max(top,Math.min(bottom,y))
 const nearLeft=x<ground.width/2,nearTop=y<(top+bottom)/2
 const horizontal=nearLeft?x-left:right-x
 const vertical=nearTop?y-top:bottom-y
 const correction=Math.max(0,60-horizontal-vertical)/2
 x+=nearLeft?correction:-correction
 y+=nearTop?correction:-correction
 if(blocked(actor)){
  const t=terrain().blocks.find(b=>insideTile(actor,b,28))
  actor.x=t.x+(actor.x<t.x?-28:28)
 }
 slideTo(actor,x,y)
}
function moveMiner(dx,dy){
 placeInCave(p,p.x+dx,p.y+dy)
}


// Local +y points into the room, so the tracks always meet the walkable floor.
const caveScene={
 door({x,y,dx,dy},open,next,now){
  g.save()
  g.translate(x+dx*19,y+dy*19)
  g.rotate(Math.atan2(dx,-dy))
  rect(-32,-18,64,38,'#100e18')
  rect(-22,-18,44,36,'#040610')
  for(let j=3;j<56;j+=10){
   rect(-16,j,32,6,'#271c1d')
   rect(-15,j,30,3,'#815134')
  }
  for(const side of [-1,1]){
   const u=side*10
   rect(u-2,0,5,57,'#25232d')
   rect(u-1,2,2,54,'#acaaa2')
   const a=side*26-5
   rect(a,-12,10,32,'#633820')
   rect(a+2,-10,4,29,'#b97c46')
   rect(a,8,10,6,'#303139')
   rect(a+3,9,3,3,'#99918b')
   for(let i=0;i<4;i++)rect(side*(12+i*3)-3,-9+i*3,6,6,'#8d532e')
  }
  if(open<1){
   g.save()
   g.beginPath()
   g.rect(-21,-9,42,25)
   g.clip()
   g.translate(0,-Math.round(26*open*open))
   for(let i=-20;i<20;i+=8){
    rect(i,-9,7,25,'#804026')
    rect(i,-9,2,25,'#bc7343')
   }
   for(const v of [-6,9])rect(-21,v,42,5,'#34303b')
   rect(-5,-3,10,13,'#241622')
   rect(-3,0,6,7,'#ff6040')
   g.restore()
  }
  rect(-34,-18,68,10,'#5e321e')
  rect(-33,-18,66,3,'#d39b59')
  for(const a of [-28,24])rect(a,-16,4,5,'#30222a')
  const tint=!open?'#fa4935':roomColors[next.type]||(next.visited?'#95b4d5':'#4feccc')
  glow(0,-10,23+2*Math.sin(now/230),tint+'99')
  rect(-7,-18,14,13,'#221921')
  rect(-4,-16,8,9,tint)
  rect(-2,-15,4,5,'#fff6ca')
  g.restore()
 },
 exit({x,y},now){
  g.save()
  g.translate(x,y)
  glow(0,0,62+3*Math.sin(now/300),'#ffbd4544')
  // Recessed stone lip, dark shaft and rungs fading into the depth.
  rect(-39,-29,78,62,'#141322')
  rect(-32,-33,64,70,'#141322')
  for(const v of [-32,24])for(let i=-32;i<32;i+=16){
   rect(i,v,15,11,'#575461')
   rect(i,v,15,3,'#a6a1a1')
  }
  for(const u of [-38,28])for(let v=-27;v<27;v+=14){
   rect(u,v,10,13,'#615e6a')
   rect(u,v,10,3,'#aaa3a1')
  }
  rect(-28,-21,56,45,'#060711')
  rect(-28,-21,56,9,'#292331')
  rect(-24,-11,20,5,'#16141f')
  rect(0,-11,24,5,'#16141f')
  const wood=['#ffd17a','#e29c4b','#ae6835','#72402b','#40252a']
  wood.forEach((color,i)=>{
   const v=-30+i*10
   for(const u of [-14,9]){
    rect(u-1,v,7,11,'#331e18')
    rect(u,v,4,10,color)
   }
   rect(-10,v+4,20,3,color)
  })
  for(const u of [-33,33]){
   glow(u,18,21,'#ffab3688')
   rect(u-4,12,8,12,'#352125')
   rect(u-2,14,4,7,'#ffcf61')
  }
  g.restore()
 }
}

// Visual-only clocks and deterministic particles never consume the dungeon RNG.
const hues={
 红石块:'#ff4d47',重锤:'#9ec6ff',发射器:'#e3c7a0',盾牌:'#ffd589',
 火焰附加:'#ff7026',霜冻附加:'#67dcff',毒性附加:'#bbff42',散射:'#ffcf54',
 黏液块:'#71ff87',苦力怕之怒:'#ff923c',传送图腾:'#45ffe3',
 深渊意识徽章:'#9884ff',玻璃:'#b4faff',凋灵骷髅头颅:'#db85ff'
}
function flare(o,id,r){
 if(p.fx.length>=40)p.fx.shift()
 p.fx.push({x:o.x,y:o.y,id,r,age:0,duration:r>=40?.52:.34})
}
function fxArc(x,y,r,color,width=1,start=0,end=Math.PI*2){
 g.beginPath();g.arc(x,y,r,start,end)
 g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
function star(x,y,s,color){
 rect(x-s,y-1,2*s,2,color);rect(x-1,y-s,2,2*s,color)
 rect(x-1,y-1,2,2,'#ffffff')
}
function drawAura(x,y,id,t){
 const color=hues[id]
 glow(x,y,38,color+'77')
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2+t*1.6
  fxArc(x,y,22,color+'99',1,a,a+.74)
  star(x+22*Math.cos(a),y+22*Math.sin(a),2+Math.sin(t*5+i),color)
 }
}
function drawFlare(f){
 const u=f.age/f.duration,v=1-(1-u)**3,r=f.r*v,c=hues[f.id]
 const blast=f.id==='苦力怕之怒',glass=f.id==='玻璃'||f.id==='霜冻附加'
 g.save();g.translate(f.x,f.y)
 g.globalAlpha=1-u
 glow(0,0,f.r+10,c+'ba')
 fxArc(0,0,r,c,1+4*(1-u))
 if(blast){
  fxArc(0,0,r*.79,'#fff6b3',4)
  for(let i=0;i<9;i++){
   g.rotate(Math.PI*2/9)
   const size=18*(1-u)+4
   rect(r*.62,-size/2,size,size,i%2?'#ff5715':'#ffd158')
   rect(r*.85,-5,10,10,'#3d3142')
  }
 }
 for(let i=0;i<(f.r>30?16:8);i++){
  g.rotate(2.4)
  const d=r*(.54+i*13%8/12)
  if(glass){
   g.beginPath();g.moveTo(d,-3);g.lineTo(d+14*(1-u),0);g.lineTo(d,3);g.closePath()
   g.fillStyle=i%2?c:'#fff';g.fill()
  }else if(f.id==='黏液块'){
   rect(d,-3,6,6,c);rect(d,-3,2,2,'#fff')
  }else rect(d,-1,2+9*(1-u),2,i%2?c:'#fffbd9')
 }
 g.restore()
}
function drawRelicGround(){
 g.save()
 for(const f of p.fx)drawFlare(f)
 if(p.decoy){
  for(const o of [p.decoy,p]){
   if(o===p&&p.warp<7.3)continue
   g.save();g.translate(o.x,o.y+14);g.scale(1,.42)
   drawAura(0,0,'传送图腾',p.clock*2)
   fxArc(0,0,16,'#cc80ff',3);g.restore()
  }
 }
 const elements=['火焰附加','霜冻附加','毒性附加'].filter(hasRelic)
 if(swing&&p.active===1){
  const end=swing.angle-1.3+Math.min(1,swing.age/.17)*2.6
  elements.forEach((id,i)=>{
   const r=48+8*(p.count-1)+4*i
   fxArc(p.x,p.y,r,hues[id]+'aa',3,Math.max(swing.angle-1.3,end-1.55),end)
   star(p.x+r*Math.cos(end),p.y+r*Math.sin(end),4,hues[id])
  })
 }
 for(const a of arrows){
  const colors=[]
  if(a.split)colors.push(a.echo?'#b196ff':'#ffcf54')
  if(a.bounces)colors.push('#77ff90')
  for(const id of elements)colors.push(hues[id])
  if(!colors.length)continue
  g.save();g.translate(a.x,a.y);g.rotate(a.a)
  colors.forEach((color,i)=>{
   const y=3*(i-(colors.length-1)/2)
   rect(-36,y,30,2,color+'66');rect(-21,y,16,2,color)
   rect(-41,y,3,2,color)
  })
  g.restore()
 }
 for(const o of p.arcs){
  const t=1-o.life/.26,color=o.echo?'#ab93ff':'#ffcb56'
  const r=48+8*(p.count-1)+9*t
  g.save();g.globalAlpha=1-t
  const end=o.a-1.3+2.6*Math.min(1,t*2.5)
  for(let j=0;j<3;j++)fxArc(p.x,p.y,r-j*4,j?color+'88':color,3,o.a-1.3,end)
  star(p.x+r*Math.cos(end),p.y+r*Math.sin(end),5,color)
  g.restore()
 }
 g.restore()
}
function drawRelics(){
 const t=p.clock
 g.save()
 if(p.decoy){
  const {x,y,life}=p.decoy
  g.save();g.globalAlpha=Math.min(.62,life*2)
  sprite(p.art,x,y+Math.sin(t*6)*2,2)
  for(let i=0;i<6;i++)rect(x-13,y+18-(t*24+i*7)%42,26,1,'#55ffee')
  g.restore()
 }
 for(const a of p.shots){
  g.save();g.translate(a.x,a.y);g.rotate(a.a)
  glow(0,0,15,a.color+'aa')
  for(let i=1;i<=4;i++)rect(-i*5,-2,5,4,a.color+['','bb','88','55','22'][i])
  if(a.ignore){
   g.beginPath();g.moveTo(9,0);g.lineTo(-5,-4);g.lineTo(-2,4);g.closePath()
   g.fillStyle='#a7f5ff';g.fill();g.strokeStyle='#fff';g.lineWidth=1;g.stroke()
  }else if(a.color==='#8aff69'){
   rect(-6,-6,12,12,'#269c58');rect(-5,-5,9,9,a.color);rect(-3,-4,5,3,'#eaffcd')
  }else{
   rect(-6,-5,12,10,'#281637');rect(-3,-3,6,6,a.color);star(1,0,4,'#fff')
  }
  g.restore()
 }
 for(let i=0;i<Math.min(3,Math.floor(p.skullKills/5));i++){
  const o=skull(i),img=weaponImages.get('凋灵骷髅头颅')
  const a=Math.atan2(o.y-p.y,o.x-p.x)
  fxArc(p.x,p.y,33,'#c47aff88',2,a-.95,a)
  glow(o.x,o.y,21,'#ac5effbb')
  if(img.naturalWidth)g.drawImage(img,o.x-10,o.y-10,20,20)
  star(o.x+7,o.y-7,3,'#efbaff')
 }
 for(const e of enemies){
  const {x,y}=e
  if(e.burn>0){
   glow(x,y+11,23,'#ff5400ad')
   for(let i=0;i<7;i++){
    const u=(t*2+i*.39)%1,a=x-13+i*4+Math.sin(t*8+i)*2,b=y+16-u*26
    rect(a,b,4,8,u>.65?'#ff6c2599':'#ff5014')
    rect(a+1,b+3,2,4,'#ffda46')
   }
  }
  if(e.slow>0||e.freeze>0){
   const frozen=e.freeze>0
   if(frozen)rect(x-13,y-19,26,37,'#7aeaff55')
   for(let i=0;i<5;i++){
    const a=x-16+i*7,h=frozen?23+(i%2)*12:6
    rect(a,y+18-h,4,h,'#6adfffaa')
    rect(a+1,y+15-h,2,6,'#e0ffff')
   }
   star(x+12,y-13,4+Math.sin(t*6)*2,'#aaffff')
  }
  if(e.poison>0){
   for(let i=0;i<e.poison;i++){
    const u=(t+i*.37)%1
    fxArc(x+Math.sin(t*3+i*5)*16,y+9-31*u,2+2*u,'#baff4e',1.5)
   }
   label('×'+e.poison,x-9,y-21,11,'#cbff66')
  }
 }
 g.restore()
}

// One empty cell between groups leaves room for actors to pass on either side.
function blockPositions(roll){
 const cells=[],placed=[]
 for(const side of [-1,1])for(let col=0;col<6;col++)
  for(const y of [124,160,196,284,320,356])cells.push({x:384+side*(72+36*col),y})
 const count=10+roll(6)
 const pick=items=>items[roll(items.length)]
 while(placed.length<count){
  const free=cells.filter(c=>!placed.some(b=>insideTile(c,b,56)))
  if(!free.length)break
  const group=[pick(free)]
  const size=Math.min(count-placed.length,placed.length?1+roll(4):2+roll(3))
  while(group.length<size){
   const edge=free.filter(c=>!group.includes(c)&&group.some(b=>Math.abs(c.x-b.x)+Math.abs(c.y-b.y)===36))
   if(!edge.length)break
   group.push(pick(edge))
  }
  placed.push(...group)
 }
 return placed.sort((a,b)=>a.y-b.y||a.x-b.x)
}
const terrainTools={石头:'镐',沙砾:'镐',原木:'斧头'}
function blockKind(r){return r<7?'石头':r<9?'原木':'沙砾'}
function gravelPrize(r){return r<2?'补给箱':r<6?'血瓶':null}
function makeTerrain(r){
 let state=r.seed
 function roll(n){state=state*16807%2147483647;return Math.floor(state*n/2147483647)}
 const blocks=blockPositions(roll).map(({x,y})=>{
  const t={x,y,kind:blockKind(roll(10))}
  if(t.kind==='沙砾')t.prize=gravelPrize(roll(10))
  return t
 })
 const hazards=[]
 // Grow each patch by shared edges on a 40px grid, keeping the central cross free.
 const free=[]
 for(const side of [-1,1])for(let col=0;col<6;col++)for(const y of [112,152,192,288,328,368]){
  const cell={x:384+side*(56+40*col),y}
  if(!blocks.some(b=>insideTile(cell,b,40)))free.push(cell)
 }
 const adjacent=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===40
 for(const kind of ['蛛网','岩浆']){
  if(!roll(4))continue
  const size=2+roll(3)
  const starts=free.filter(a=>free.some(b=>adjacent(a,b)))
  if(!starts.length)continue
  const patch=[starts[roll(starts.length)]]
  while(patch.length<size){
   const edge=free.filter(a=>!patch.includes(a)&&patch.some(b=>adjacent(a,b)))
   if(!edge.length)break
   patch.push(edge[roll(edge.length)])
  }
  for(const cell of patch){
   free.splice(free.indexOf(cell),1)
   hazards.push({...cell,kind})
  }
 }
 return {blocks,hazards}
}
function terrain(){return p&&!p.testing?room?.terrain:null}
function insideTile(a,b,r){return Math.abs(a.x-b.x)<r&&Math.abs(a.y-b.y)<r}
function blocked(a,r=28){return terrain()?.blocks.some(t=>insideTile(a,t,r))||false}
function surface(a){return terrain()?.hazards.find(t=>insideTile(a,t,21))?.kind}
function webSpeed(a){return surface(a)==='蛛网' ? .45 : 1}
function lavaTick(a,dt){
 a.lavaTime=Math.max(0,(a.lavaTime||0)-dt)
 if(surface(a)!=='岩浆'||a.lavaTime>0)return
 a.lavaTime=1
 if(a===p)hurt(1)
 else hitMonster(a,1,null,false)
}
// Segment versus expanded squares. The same test handles sight and swept projectiles.
function obstructed(a,b,r=18){
 return terrain()?.blocks.some(t=>{
  let near=0,far=1
  for(const k of ['x','y']){
   const d=b[k]-a[k],v=t[k]-a[k]
   if(!d){if(Math.abs(v)>=r)return false;continue}
   const u=(v-r)/d,w=(v+r)/d
   near=Math.max(near,Math.min(u,w));far=Math.min(far,Math.max(u,w))
   if(near>=far)return false
  }
  return true
 })||false
}
function slideTo(a,x,y){
 if(!blocked({x,y:a.y}))a.x=x
 if(!blocked({x:a.x,y}))a.y=y
}
// Corners have two pixels of clearance. Reuse the shortest routes until the target moves.
function pursue(e,target){
 if(!obstructed(e,target,28))return target
 const field=terrain()
 if(!field.route||dist(field.route,target)>6){
  // Only exposed corners can be reached. Cache their sight lines until a block breaks.
  if(!field.corners){
   const corners=field.corners=[]
   for(const t of field.blocks)for(const dx of [-30,30])for(const dy of [-30,30]){
    const point={x:t.x+dx,y:t.y+dy,links:[]}
    if(blocked(point)||blocked({x:t.x+dx,y:t.y})||blocked({x:t.x,y:t.y+dy}))continue
    for(const other of corners)if(!obstructed(point,other,28)){
     const length=dist(point,other)
     point.links.push([other,length])
     other.links.push([point,length])
    }
    corners.push(point)
   }
  }
  const nodes=field.corners
  for(const n of nodes){
   n.done=false
   n.cost=obstructed(target,n,28)?Infinity:dist(target,n)
  }
  for(;;){
   let best
   for(const n of nodes)if(!n.done&&n.cost<(best?.cost??Infinity))best=n
   if(!best)break
   best.done=true
   for(const [n,length] of best.links)n.cost=Math.min(n.cost,best.cost+length)
  }
  field.route={x:target.x,y:target.y,nodes}
 }
 let point=target,min=Infinity
 for(const n of field.route.nodes){
  const d=dist(e,n)
  if(d>1&&d+n.cost<min&&!obstructed(e,n,28)){min=d+n.cost;point=n}
 }
 return point
}
function nearestBlock(){
 const tool=activeTool()
 if(!tool)return
 if(room.exit&&tool.kind==='镐'&&canMineGuardian())return enemies[0]
 let best,range=58
 for(const b of terrain()?.blocks||[]){
  if(terrainTools[b.kind]!==tool.kind)continue
  const d=dist(b,p)
  if(d<range){range=d;best=b}
 }
 return best
}
function harvest(){
 if(mode!=='play'||p.mining)return
 const block=nearestBlock()
 if(block)p.mining={block,time:0,tool:activeTool()}
}
function updateTerrain(dt){
 lavaTick(p,dt)
 const job=p.mining
 if(!job)return
 const b=job.block,field=terrain()
 if(b.boss){
  if(!canMineGuardian()||activeTool()!==job.tool||b!==enemies[0]){p.mining=null;return}
  if((job.time+=dt)>=.65){
   b.broken++;p.mining=null
   flare(b,'重锤',42)
   loot.push({id:'铁锭',x:p.x,y:p.y,age:0})
  }
  return
 }
 if(activeTool()!==job.tool||!field?.blocks.includes(b)||dist(p,b)>62){p.mining=null;return}
 if((job.time+=dt)<.65)return
 p.mining=null
 field.blocks.splice(field.blocks.indexOf(b),1)
 field.route=null
 field.corners=null
 const id=b.kind==='沙砾'?b.prize:b.kind
 if(id)loot.push({id,x:b.x,y:b.y,age:0})
 else {p.notice='沙砾中没有发现物品';p.noticeTime=1.2}
}
// Project the supplied 128px isometric textures onto a straight front and a shallow top.
const frontTiles=new WeakMap()
function frontTile(img){
 if(frontTiles.has(img))return frontTiles.get(img)
 const tile=document.createElement('canvas')
 tile.width=36
 tile.height=40
 const ctx=tile.getContext('2d')
 ctx.imageSmoothingEnabled=false
 // Top edges in source pixels run (52,25) and (-52,25) from (64,5).
 ctx.save()
 ctx.beginPath()
 ctx.rect(0,0,36,7)
 ctx.clip()
 ctx.transform(36/104,-7/104,36/50,7/50,0,0)
 ctx.drawImage(img,-64,-5)
 ctx.restore()
 // The brighter side runs (53,26) across and (0,64) down from (9,33).
 ctx.beginPath()
 ctx.rect(0,7,36,33)
 ctx.clip()
 ctx.transform(36/53,-33*26/(53*64),0,33/64,0,7)
 ctx.drawImage(img,-9,-33)
 frontTiles.set(img,tile)
 return tile
}
function drawTerrain(now){
 const field=terrain(),job=p.mining
 const target=mode==='play'&&(job?.block||nearestBlock())
 harvestBtn.hidden=!target
 if(target){
  const title=job?'采集中…':target.boss?'E · 开采护甲':'E · 采集'+target.kind+'（'+terrainTools[target.kind]+'）'
  if(harvestBtn.textContent!==title)harvestBtn.textContent=title
 }
 if(!field)return
 g.save()
 g.imageSmoothingEnabled=false
 for(const t of field.hazards){
  const {x,y}=t
  if(t.kind==='岩浆'){
   glow(x,y,39,'#ff5b1466')
   rect(x-21,y-21,42,42,'#49232a')
   const colors=['#ae3017','#f54b14','#ff8124','#ffc039','#fff087']
   for(let i=0;i<9;i++)for(let j=0;j<9;j++){
    const phase=Math.sin(i*3+j*7+now/360)+Math.cos(i*2-j+now/520)
    rect(x-18+i*4,y-18+j*4,4,4,colors[Math.round(2+phase)])
   }
  }else{
   const web=terrainArt.get('蜘蛛网')
   if(web.naturalWidth)g.drawImage(web,x-20,y-20,40,40)
  }
 }
 for(const b of field.blocks){
  const x=b.x-18,y=b.y-22
  const img=terrainArt.get(b.kind)
  rect(x-2,y+35,40,8,'#10131c66')
  rect(x-1,y-1,38,42,'#29242a')
  if(img.naturalWidth)g.drawImage(frontTile(img),x,y)
  else rect(x,y,36,40,'#706b62')
  rect(x,y+6,36,1,'#ffffff38')
  rect(x,y+37,36,3,'#100e1838')
  if(job?.block===b){
   rect(x-1,y-10,38,6,'#191822')
   rect(x,y-9,36*job.time/.65,4,'#ffe576')
   g.save()
   g.translate(b.x+16,b.y+10)
   g.rotate(-.25+.65*Math.sin(job.time*28))
   g.scale(-1,1)
   if(job.tool.icon.naturalWidth)g.drawImage(job.tool.icon,0,-32,32,32)
   g.restore()
  }
 }
 g.restore()
}

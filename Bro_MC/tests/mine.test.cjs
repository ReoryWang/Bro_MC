const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')

function run(code){
 const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})
 const cells=Array.from({length:34},(_,slot)=>({dataset:{slot},classList:{toggle(){}},closest(){return this}}))
 const node={getContext:()=>ctx,addEventListener(){},dataset:{},children:[0,1,2].map(()=>({setAttribute(){}})),
  querySelector(){return this},querySelectorAll(q){return q==='.cell'?cells:[]},setPointerCapture(){},contains(){return true}}
 const game=vm.createContext({assert,cells,requestAnimationFrame(){},document:{createElement:()=>node,querySelector:()=>node,elementFromPoint:x=>cells[x]},window:{},Image:class{decode(){return Promise.resolve()}getAttribute(k){return this[k]}}})
 for(const name of ['drops','terrain','weapons','prep','core','cave','steve','mobs','mine','merchant','boss','relics','effects','main']){
  const src=fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8')
  vm.runInContext(src.split("menu('loading'")[0],game)
 }
 vm.runInContext(code,game)
}

test('terrain weights, clear approaches and safe spawns across 500 layouts',()=>run(`
 start(false,42)
 for(const kind of ['原木','石头','沙砾']){
  const img=terrainArt.get(kind)
  img.naturalWidth=128
  const tile=frontTile(img)
  assert.equal(tile.width,36)
  assert.equal(tile.height,40)
  assert.equal(frontTile(img),tile)
 }
 assert.equal(terrain(),undefined)
 const rolls=Array.from({length:10},(_,i)=>i)
 assert.deepEqual(rolls.map(blockKind),[...Array(7).fill('石头'),'原木','原木','沙砾'])
 assert.deepEqual(rolls.map(gravelPrize),['补给箱','补给箱',...Array(4).fill('血瓶'),null,null,null,null])
 enterRoom(rooms.find(r=>r.type==='challenge'))
 for(let i=1;i<=500;i++){
  room.seed=i*4294967
  room.terrain=makeTerrain(room)
  assert.deepEqual(room.terrain,makeTerrain(room))
  const blocks=terrain().blocks
  assert(blocks.length>=10&&blocks.length<=15)
  assert(blocks.some(a=>blocks.some(b=>dist(a,b)===36)))
  for(const a of blocks)for(const b of blocks)if(a!==b)assert(!insideTile(a,b,36))
  for(const kind of ['蛛网','岩浆']){
   const patch=terrain().hazards.filter(t=>t.kind===kind)
   if(!patch.length)continue
   assert(patch.length>=2&&patch.length<=4)
   const connected=new Set([patch[0]])
   for(const a of connected)for(const b of patch)if(dist(a,b)===40)connected.add(b)
   assert.equal(connected.size,patch.length)
   for(const t of patch)assert(!blocked(t,40))
  }
  for(const t of [...passages,chestSpot,{x:384,y:240}]){
   assert(!blocked(t)&&!surface(t))
  }
  for(const x of [80,384,688])for(const y of [130,240,350]){
   Object.assign(p,{x,y})
   enemies=[]
   room.round=3
   spawnRound()
   assert.equal(enemies.length,7)
   assert(enemies.every(e=>!blocked(e)&&!surface(e)))
  }
  if(i<20)drawTerrain(1000)
 }
`))

test('ordinary combat rooms spawn 4 to 6 monsters safely from every entrance',()=>run(`
 start(false,1)
 const battle=rooms.find(r=>r.type==='combat')
 const counts=new Set()
 for(let i=1;i<=120;i++){
  battle.seed=i*17895697
  battle.terrain=makeTerrain(battle)
  for(const door of passages){
   enterRoom(battle,door)
   counts.add(enemies.length)
   assert.equal(new Set(enemies.map(e=>e.x+','+e.y)).size,enemies.length)
   assert(enemies.every(e=>dist(e,p)>145&&!blocked(e)&&!surface(e)))
  }
 }
 assert.deepEqual([...counts].sort(),[4,5,6])
`))

test('a monster can path around a connected wall and mining invalidates the route',()=>run(`
 start(false,1)
 enterRoom(rooms.find(r=>r.type==='combat'))
 const blocks=[160,196,232].map(y=>({x:240,y,kind:'石头'}))
 room.terrain={blocks,hazards:[]}
 enemies=[]
 Object.assign(p,{x:196,y:196})
 spawnMob(300,196,0)
 const mob=enemies[0]
 for(let i=0;i<500&&dist(p,mob)>26;i++){
  updateMobs(.02)
  assert(!blocked(mob))
 }
 assert(dist(p,mob)<=26)
 assert(terrain().route)
 p.bag[toolSlot]={id:'木镐'}
 selectWeapon(3)
 harvest()
 updateTerrain(.7)
 assert.equal(terrain().route,null)
 assert.equal(terrain().corners,null)
 assert.equal(blocks.length,2)
 assert(!obstructed(p,{x:300,y:196},28))
`))

test('first pickup fills empty matching slots without changing selection or replacing gear',()=>run(`
 start(false,8)
 p.bag[weaponSlot]=null
 for(const [slot,first,second] of [[weaponSlot,'石剑','铁剑'],[rangedSlot,'弩','弓'],[toolSlot,'木镐','木斧']]){
  assert(collect({id:first,x:100,y:100}))
  assert(collect({id:second,x:100,y:100}))
  assert.equal(p.bag[slot].id,first)
  assert(p.bag.slice(0,27).some(v=>v?.id===second))
  assert.equal(p.active,1)
 }
 p.bag[toolSlot]=null
 p.bag.fill({id:'石头',qty:64},0,27)
 assert(collect({id:'木斧',x:100,y:100}))
 assert.equal(p.bag[toolSlot].id,'木斧')
 assert(!collect({id:'木镐',x:100,y:100}))
 assert.equal(p.bag[toolSlot].id,'木斧')
`))

test('axe and pickaxe, cancellation, material storage and persistent mining',()=>run(`
 start(false,8)
 assert(!p.bag[toolSlot]&&!p.bag.some(v=>toolsById.has(v?.id)))
 Object.assign(p,chestSpot)
 for(let j=0;j<90;j++)tick(.02)
 assert.equal(ammo(),12)
 assert(!p.notice&&!(p.noticeTime>0))
 assert.equal(p.bag.filter(v=>toolsById.has(v?.id)).length,2)
 function equip(from,to){
  prepare()
  for(const slot of [from,to]){
   const e={target:cells[slot],clientX:slot,clientY:0,pointerId:1,type:'pointerup'}
   panel.onpointerdown(e)
   panel.onpointerup(e)
  }
  leavePrep()
 }
 assert.equal(p.bag[rangedSlot].id,'弓')
 assert.equal(p.bag[toolSlot].id,'木斧')
 equip(p.bag.findIndex(v=>v?.id==='箭矢'),toolSlot)
 assert.equal(p.bag[toolSlot].id,'木斧')
 const battle=rooms.find(r=>r.type==='combat')
 battle.potion=false // Isolate the gravel potion from the room reward.
 enterRoom(battle)
 enemies=[]
 explore(.1)
 Object.assign(p,{x:200,y:240})
 for(const kind of ['原木','石头','沙砾']){
  room.terrain={blocks:[{kind,x:240,y:240,prize:'血瓶'}],hazards:[]}
  const id=kind==='原木'?'木斧':'木镐'
  if(p.bag[toolSlot]?.id!==id){
   harvest()
   assert(!p.mining)
   equip(p.bag.findIndex(v=>v?.id===id),toolSlot)
  }
  assert.equal(p.bag[toolSlot].id,id)
  selectWeapon(1)
  harvest()
  assert(!p.mining)
  window.onkeydown({key:'3'})
  assert.equal(p.active,3)
  assert(switcher.children[2].innerHTML.endsWith('>'+id))
  updateWeapons(.02)
  drawWeapons()
  harvest()
  assert.equal(p.mining.tool.kind,kind==='原木'?'斧头':'镐')
  selectWeapon(1)
  assert(!p.mining)
  selectWeapon(3)
  harvest()
  p.x=100
  updateTerrain(.7)
  assert.equal(terrain().blocks.length,1)
  p.x=200
  harvest()
  drawTerrain(1)
  updateTerrain(.7)
  assert.equal(terrain().blocks.length,0)
  for(let j=0;j<60;j++)updateLoot(.02)
 }
 assert.equal(loot.length,1)
 assert.equal(loot[0].id,'血瓶')
 p.hp-=5
 for(let j=0;j<30;j++)updateLoot(.02)
 assert.equal(p.hp,p.max-3)
 assert.equal(loot.length,0)
 assert(collect({id:'补给箱'}))
 assert.equal(p.cash,3)
 assert.equal(ammo(),17)
 equip(toolSlot,15)
 assert.equal(p.active,1)
 assert.equal(p.bag[toolSlot],null)
 const warehouse=Array(54).fill(null)
 bankMaterials(warehouse,true)
 for(const id of ['原木','石头'])assert(warehouse.some(v=>v?.id===id&&v.qty===1))
 enterRoom(rooms[0])
 enterRoom(battle)
 assert.equal(terrain().blocks.length,0)
`))

test('solids block both sides, enemies can route around them and hazards are walkable',()=>run(`
 start(false,123)
 enterRoom(rooms.find(r=>r.type==='combat'))
 room.terrain={blocks:[{x:240,y:208,kind:'石头'}],hazards:[]}
 Object.assign(p,{x:200,y:208})
 for(let i=0;i<20;i++)moveMiner(4,0)
 assert.equal(p.x,212)
 enemies=[]
 spawnMob(300,208,0)
 arrows=[{x:220,y:208,a:0,speed:300,damage:1}]
 bolts=[{x:260,y:208,dx:-1,dy:0}]
 updateWeapons(.04)
 updateMobs(.04)
 assert.equal(arrows.length+bolts.length,0)
 for(let i=0;i<250&&dist(p,enemies[0])>25;i++){
  updateMobs(.02)
  assert(!blocked(enemies[0]))
 }
 assert(dist(p,enemies[0])<=25)
 enemies=[]
 room.terrain.hazards=[{x:168,y:208,kind:'蛛网'},{x:168,y:272,kind:'岩浆'}]
 p.x=168
 assert.equal(webSpeed(p),.45)
 assert(!blocked(p))
 p.y=272
 assert.equal(webSpeed(p),1)
 hit=0
 updateTerrain(.02)
 assert.equal(p.hp,p.max-1)
 hit=0
 updateTerrain(.7)
 assert.equal(p.hp,p.max-1)
 updateTerrain(.4)
 assert.equal(p.hp,p.max-2)
`))

test('room doors, minimap and seed controls render across room types',()=>run(`
 guide()
 assert(panel.innerHTML.includes('mapSeed'))
 start(false,123456)
 suspend()
 assert(panel.innerHTML.includes('123456'))
 resume()
 for(const r of rooms){
  enterRoom(r)
  drawMine(caveScene,100)
  mineHud()
 }
`))

test('1000 reproducible layouts with optional side rooms and a farthest boss',()=>run(`
 const sizes=new Set(),choices=new Set()
 const sources={treasure:new Set(),challenge:new Set(),shop:new Set(),boss:new Set()}
 let loops=0
 for(let n=1;n<=1000;n++){
  const s=n*2147483
  const map=generateFloor(s)
  const signature=list=>list.map(r=>[r.x,r.y,r.type,r.seed,r.rewards,r.stock,r.potion,[...r.doors.keys()]])
  assert.deepEqual(signature(map),signature(generateFloor(s)))
  sizes.add(map.length)
  assert.equal(new Set(map.map(r=>r.x+','+r.y)).size,map.length)
  const seen=new Map([[map[0],0]])
  let edges=0
  for(const [r,d] of seen){
   assert.equal(r.depth,d)
   for(const [i,t] of r.doors){
    edges++
    assert.equal(t.doors.get(i^1),r)
    assert.equal(t.x,r.x+passages[i].dx)
    assert.equal(t.y,r.y+passages[i].dy)
    if(!seen.has(t))seen.set(t,d+1)
   }
  }
  if(edges>=map.length*2)loops++
  assert.equal(seen.size,map.length)
  assert.equal(map[0].type,'start')
  for(const type of ['boss','shop','challenge','treasure']){
   const group=map.filter(r=>r.type===type)
   assert.equal(group.length,1)
   assert.equal(group[0].doors.size,1)
  }
  assert.equal(map.find(r=>r.exit).depth,Math.max(...seen.values()))
  const treasure=map.find(r=>r.type==='treasure')
  assert(treasure.depth<=3)
  choices.add(treasure.rewards.length)
  assert.equal(map.find(r=>r.type==='shop').stock.length,2)
  const ids=map.flatMap(r=>r.rewards||r.stock||[])
  for(const r of map)for(const id of r.rewards||r.stock||[])sources[r.type].add(id)
  assert.equal(new Set(ids).size,ids.length)
  assert(map.filter(r=>r.type==='combat').every(r=>!r.chest&&!r.rewards))
 }
 assert(loops>0&&loops<1000)
 for(const source of Object.values(sources))assert.deepEqual(source,new Set(relicPool))
 assert.deepEqual([...sizes].sort(),[10,11,12,13])
 assert.deepEqual([...choices].sort(),[1,2])
`))

test('four locked waves, one potion and one persistent reward chest',()=>run(`
 start(false,42)
 const challenge=rooms.find(r=>r.type==='challenge')
 enterRoom(challenge)
 p.hp=4
 for(let i=1;i<=4;i++){
  assert.equal(room.round,i)
  assert.equal(enemies.length,i+3)
  assert(!room.clear&&!room.chest)
  enemies=[]
  explore(.02)
  if(i<4){
   assert(!room.clear&&!room.chest)
   assert.equal(p.hp,4)
   assert.equal(loot.length,0)
   for(let j=0;j<51;j++)explore(.02)
  }
 }
 assert(room.clear&&room.chest)
 assert.equal(p.hp,4)
 assert.equal(loot.filter(l=>l.id==='血瓶').length,1)
 enterRoom(rooms[0])
 enterRoom(challenge)
 assert.equal(enemies.length,0)
 Object.assign(p,chestSpot)
 explore(.02)
 explore(.02)
 assert.equal(loot.length,2)
 assert.equal(loot[1].id,room.rewards[0])
 assert(!room.chest)
 assert.equal(p.hp,4)
`))

test('live inventory continues combat, wave transitions, damage and death',()=>run(`
 start(false,42)
 enterRoom(rooms.find(r=>r.type==='challenge'),passages[0])
 prepare()
 assert(liveBag())
 const first=enemies[0]
 frame(20)
 assert(first.age>0)
 enemies=[]
 for(let i=2;i<=54;i++)frame(i*20)
 assert.equal(room.round,2)
 assert.equal(enemies.length,5)
 assert(liveBag())
 window.onkeydown({key:'Escape'})
 assert.equal(mode,'play')
 enemies=[]
 spawnMob(p.x+10,p.y,0)
 prepare()
 frame(1100)
 assert.equal(p.hp,p.max-2)
 assert(liveBag())
 hit=0;p.hp=1
 frame(1120)
 assert.equal(mode,'dying')
 assert(panel.hidden&&!syncBag)
`))

test('guardian contact respects invulnerability, stun, weak state and dash damage',()=>run(`
 start(false,42)
 enterRoom(rooms.find(r=>r.exit),passages[1])
 const b=enemies[0]
 Object.assign(p,{x:b.x+24,y:b.y})
 prepare()
 frame(20)
 assert(liveBag())
 assert.equal(p.hp,p.max-2)
 frame(40)
 assert.equal(p.hp,p.max-2)
 hit=0
 for(const state of ['stun','weak']){
  guardianAction(b,state,2)
  updateGuardian(b,.02)
  assert.equal(p.hp,p.max-2)
 }
 b.dx=1;b.dy=0
 guardianAction(b,'dash',2)
 updateGuardian(b,.02)
 assert.equal(p.hp,p.max-6)
`))

test('treasure grants exactly one item, including double clicks',()=>run(`
 const seen=new Set()
 for(let n=1;n<=100&&seen.size<2;n++){
  start(false,n)
  enterRoom(rooms.find(r=>r.type==='treasure'))
  Object.assign(p,chestSpot)
  explore(.02)
  seen.add(room.rewards.length)
  if(room.rewards.length===2){
   assert.equal(mode,'treasure')
   chooseTreasure(1)
   chooseTreasure(0)
   assert(p.relics.has(room.rewards[1]))
  }else{
   for(let i=0;i<65;i++)updateLoot(.02)
   assert(p.relics.has(room.rewards[0]))
  }
  assert.equal(p.relics.size,1)
  assert.equal(mode,'play')
  assert(!room.chest)
 }
 assert.equal(seen.size,2)
`))

test('combat loot survives revisits and boss ladder still works',()=>run(`
 start(false,123)
 const battle=rooms.find(r=>r.type==='combat')
 enterRoom(battle)
 enemies=[]
 loot.push({id:'骨头',x:123,y:220,age:0})
 explore(.02)
 assert(battle.clear&&!battle.chest)
 const i=[...room.doors.keys()][0]
 Object.assign(p,passages[i])
 explore(.4)
 assert.notEqual(room,battle)
 enterRoom(battle)
 assert.equal(enemies.length,0)
 assert.equal(loot[0].id,'骨头')
 enterRoom(rooms.find(r=>r.type==='shop'),passages[1])
 assert(room.clear&&!room.chest&&!enemies.length&&!loot.length)
 const exit=rooms.find(r=>r.type==='boss')
 enterRoom(exit,passages[1])
 assert(!room.clear&&!room.chest&&enemies.length===1)
 assert.equal(enemies[0].hp,300)
 assert.equal(enemies[0].max,300)
 assert.equal(terrain().blocks.length,12)
 Object.assign(p,exitSpot)
 explore(.02)
 assert(!p.descent)
 hitMonster(enemies[0],300)
 updateMobs(.02)
 explore(.02)
 assert(room.clear&&room.chest&&!p.descent)
 assert(p.cash>=10&&p.cash<=15)
 assert.equal(loot.filter(l=>l.id==='血瓶').length,1)
 assert.equal(loot.filter(l=>['铁锭','红石粉'].includes(l.id)).length,2)
 const cash=p.cash
 enterRoom(rooms[0])
 enterRoom(exit)
 assert.equal(enemies.length,0)
 assert(relicPool.includes(exit.rewards[0]))
 Object.assign(p,chestSpot)
 explore(.02)
 assert(!room.chest)
 assert.equal(p.cash,cash)
 Object.assign(p,exitSpot)
 explore(.02)
 assert(p.relics.has(exit.rewards[0]))
 assert(p.descent>0)
`))

test('bow deals eight base damage and frost freezes for half a second on hit four',()=>run(`
 start(false,1)
 collect({id:'弓',x:p.x,y:p.y})
 selectWeapon(2)
 spawnMob(p.x+100,p.y,0)
 const target=enemies[0]
 target.hp=100
 p.relics.add('霜冻附加')
 for(let i=0;i<16;i++)updateWeapons(.02)
 assert.equal(target.hp,92)
 assert.equal(target.cold,1)
 updateRelics(2)
 for(let i=0;i<3;i++)hitMonster(target,8)
 assert.equal(target.cold,3)
 assert(!target.freeze)
 hitMonster(target,8)
 assert.equal(target.cold,0)
 assert.equal(target.freeze,.5)
 updateRelics(.5)
 assert.equal(target.freeze,0)
`))

test('guardian can be defeated with a bow, one shop bundle and scavenged arrows',()=>run(`
 start(false,2)
 collect({id:'弓',x:p.x,y:p.y})
 assert.equal(p.bag[rangedSlot].id,'弓')
 enterRoom(rooms.find(r=>r.type==='shop'))
 Object.assign(p,merchantSpot)
 openMerchant()
 p.cash=5
 trade(1)
 resume()
 assert.equal(ammo(),27)
 for(let i=0;i<15;i++)collect({id:'箭矢'})
 assert.equal(ammo(),42)
 assert(!p.bag[toolSlot])
 selectWeapon(2)
 enterRoom(rooms.find(r=>r.exit),passages[1])
 const b=enemies[0]
 for(let i=0;i<1800&&!room.clear&&p.hp>0;i++){
  // Commit to one direction per warning, then reassess for the next dash.
  if((b.action==='aim'&&b.left<.9)||b.action==='fall'||b.action==='slam'){
   if(!keys.d&&!keys.a)keys=p.x>=384?{a:1}:{d:1}
  }else if(dist(p,b)<120){
   keys={a:b.x>=p.x,d:b.x<p.x,w:b.y>=p.y,s:b.y<p.y}
  }else keys={}
  tick(.02)
 }
 assert.equal(b.broken,0)
 assert(room.clear&&room.chest&&p.hp>0,JSON.stringify({player:p.hp,boss:b.hp,ammo:ammo()}))
`))

test('slam reaches 109px and unobstructed combos retarget without boundary stun',()=>run(`
 start(false,18)
 enterRoom(rooms.find(r=>r.exit),passages[1])
 const b=enemies[0]
 Object.assign(p,{x:b.x+110,y:b.y})
 guardianAction(b,'slam',.01)
 updateGuardian(b,.02)
 assert.equal(p.hp,p.max)
 p.x--
 guardianAction(b,'slam',.01)
 updateGuardian(b,.02)
 assert.equal(p.hp,p.max-3)
 for(const phase of [1,2]){
  Object.assign(b,{x:384,y:240,phase,hp:phase===1?300:150,cycle:1})
  guardianAction(b,'walk',.01)
  updateGuardian(b,.02)
  let starts=0
  for(let i=0;i<500&&b.action!=='walk';i++){
   const prev=b.action
   updateGuardian(b,.02)
   assert.notEqual(b.action,'stun')
   if(prev==='aim'&&b.action==='dash'){
    assert.equal(Math.sign(b.dx),starts%2===0?1:-1)
    starts++
   }
  }
  assert.equal(starts,phase+1)
  assert.equal(b.action,'walk')
  assert.equal(b.charges,0)
 }
`))

test('only the final dash stops and stuns when breaking cover',()=>run(`
 for(const phase of [1,2]){
  start(false,18)
  enterRoom(rooms.find(r=>r.exit),passages[1])
  const b=enemies[0]
  Object.assign(b,{phase,hp:phase===1?300:150,cycle:1,left:0})
  Object.assign(p,{x:510,y:240})
  updateGuardian(b,.02)
  for(let remaining=phase+1;remaining>0;remaining--){
   assert.equal(b.action,'aim')
   assert.equal(b.charges,remaining)
   terrain().blocks=[{kind:'石头',x:b.x+100*b.dx,y:b.y}]
   for(let i=0;i<100&&terrain().blocks.length;i++)updateGuardian(b,.02)
   assert.equal(terrain().blocks.length,0)
   if(remaining>1){
    assert.equal(b.action,'dash')
    for(let i=0;i<100&&b.action==='dash';i++)updateGuardian(b,.02)
   }
  }
  assert.equal(b.action,'stun')
  assert.equal(b.left,2)
 }
`))

test('guardian stages, volleys, warning animations, rock cover and mining limits',()=>run(`
 start(false,18)
 enterRoom(rooms.find(r=>r.exit),passages[1])
 const b=enemies[0]
 b.x=384;b.y=132
 Object.assign(p,{x:460,y:132})
 b.charges=1
 guardianAim(b)
 for(let i=0;i<100&&b.action!=='stun';i++)updateGuardian(b,.02)
 assert.equal(b.action,'stun')
 assert.equal(b.charges,0)
 assert.equal(b.left,2)
 assert(terrain().blocks.length<12)
 assert.equal(p.hp,p.max-4)
 p.x=b.x-45
 p.bag[toolSlot]={id:'木镐'}
 selectWeapon(3)
 for(let i=0;i<3;i++){harvest();updateTerrain(.66)}
 assert.equal(b.broken,2)
 assert(!canMineGuardian())
 hitMonster(b,10)
 assert.equal(b.hp,280.5)
 hitMonster(b,40)
 updateGuardian(b,.02)
 assert.equal(b.phase,1)
 b.hp=150
 updateGuardian(b,.02)
 assert.equal(b.phase,2)
 assert.equal(b.action,'overload')
 Object.assign(b,{x:384,y:240})
 Object.assign(p,{x:570,y:240})
 const seen=new Set()
 let dashes=0
 for(let i=0;i<1600;i++){
  const prev=b.action
  if(!seen.has(prev)){drawMobs(i*20);guardianHud(b);seen.add(prev)}
  updateGuardian(b,.02)
  if(prev==='aim'&&b.action==='dash')dashes++
  if(b.action==='weak')break
 }
 assert.equal(dashes,3)
 for(const state of ['slam','echo','aim','dash','fall','charge','pulse'])assert(seen.has(state))
 assert.equal(b.rounds,8)
 assert.equal(b.action,'weak')
 assert(!blocked(p))
`))

test('all 14 relics share one pool and the four newer relics combine in combat',()=>run(`
 assert.deepEqual(relicPool,['火焰附加','霜冻附加','毒性附加','散射','黏液块','苦力怕之怒','传送图腾','深渊意识徽章','玻璃','凋灵骷髅头颅','红石块','重锤','发射器','盾牌'])
 start(false,2)
 for(const id of ['红石块','重锤','发射器','盾牌'])collect({id,x:p.x,y:p.y})
 enterRoom(rooms.find(r=>r.type==='combat'))
 hurt(3)
 assert.equal(p.hp,p.max)
 assert(!p.guard)
 enemies=[]
 spawnMob(p.x+30,p.y,0)
 spawnMob(p.x+42,p.y,0)
 enemies.forEach(e=>e.hp=50)
 updateSword(.1)
 assert.equal(enemies[1].hp,47)
 assert.equal(fire,p.rate/1.25)
 for(let i=0;i<4;i++)attackExtras(0,2,true)
 assert.equal(p.shots.length,8)
`))

test('combat potion is rolled once, full health leaves it for later',()=>run(`
 start(false,42)
 const battle=rooms.find(r=>r.type==='combat')
 enterRoom(battle)
 enemies=[]
 p.hp=3
 room.potion=false
 explore(.02)
 assert.equal(p.hp,3)
 assert.equal(loot.length,0)
 enterRoom(rooms.find(r=>r.type==='combat'&&!r.clear))
 room.potion=true
 enemies=[]
 p.hp=p.max
 Object.assign(p,{x:384,y:288})
 for(let i=0;i<60;i++){explore(.02);updateLoot(.02)}
 assert.equal(loot.length,1)
 const saved=room
 const i=[...room.doors.keys()][0]
 Object.assign(p,passages[i])
 explore(.02)
 enterRoom(saved)
 assert.equal(loot.length,1)
 p.hp=3
 Object.assign(p,{x:384,y:288})
 updateLoot(.02)
 explore(.02)
 assert.equal(p.hp,5)
 assert.equal(loot.length,0)
`))

test('all four products stay sold after returning, full-health potion stays on floor',()=>run(`
 start(false,123)
 const store=rooms.find(r=>r.type==='shop')
 enterRoom(store,passages[0])
 Object.assign(p,merchantSpot)
 explore(.02)
 assert.equal(mode,'merchant')
 assert(panel.innerHTML.includes('流浪商人'))
 p.cash=4
 trade(0);trade(1);trade(2)
 assert.equal(p.cash,4)
 assert.equal(store.sold.size,0)
 assert.equal(loot.length,0)
 p.cash=50
 trade(0)
 assert.equal(p.cash,45)
 assert.equal(loot.length,1)
 trade(1)
 assert.equal(ammo(),15)
 assert.equal(p.cash,40)
 trade(2);trade(2)
 assert.equal(p.cash,25)
 assert(p.relics.has(store.stock[0]))
 resume()
 explore(.02)
 assert.equal(mode,'play')
 Object.assign(p,passages[[...store.doors.keys()][0]])
 explore(.02)
 enterRoom(store,passages[0])
 Object.assign(p,merchantSpot)
 explore(.02)
 assert(panel.innerHTML.includes('已售出'))
 assert.equal(loot.length,1)
 trade(0);trade(1);trade(2);trade(3)
 assert.equal(ammo(),15)
 assert.equal(loot.length,1)
 assert.equal(store.sold.size,4)
 assert.equal(panel.innerHTML.split('已售出').length-1,4)
 assert.equal(p.cash,10)
 assert.equal(p.relics.size,2)
 p.hp=2
 trade(0)
 assert.equal(p.hp,2)
 assert.equal(p.cash,10)
 window.onkeydown({key:'Escape'})
 assert.equal(mode,'play')
 Object.assign(p,{x:384,y:320})
 updateLoot(.6)
 assert.equal(p.hp,4)
 assert.equal(loot.length,0)
`))

test('a failed arrow purchase leaves stock intact and a new run resets the shop',()=>run(`
 start(false,123)
 enterRoom(rooms.find(r=>r.type==='shop'))
 Object.assign(p,merchantSpot)
 openMerchant()
 p.cash=10
 p.bag[1]={id:'箭矢',qty:63}
 p.bag.fill({id:'石头',qty:64},2,27)
 trade(1)
 assert.equal(ammo(),63)
 assert.equal(p.cash,10)
 assert(!room.sold.has(1))
 p.bag[2]=null
 trade(1)
 assert.equal(ammo(),78)
 assert.equal(p.cash,5)
 assert(room.sold.has(1))
 p.hp=2
 trade(0)
 assert.equal(p.hp,4)
 assert(room.sold.has(0))
 start(false,123)
 assert.equal(rooms.find(r=>r.type==='shop').sold.size,0)
`))

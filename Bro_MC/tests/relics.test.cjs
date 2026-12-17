const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
test('starting bow, ammo, unique relics and combined combat',()=>{
 const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})
 const node={getContext:()=>ctx,addEventListener(){},dataset:{},children:[1,2,3].map(()=>({setAttribute(){}}))}
 const game=vm.createContext({assert,document:{createElement:()=>node,querySelector:()=>node},window:{},Image:class{decode(){return Promise.resolve()}}})
 for(const name of ['drops','terrain','weapons','core','cave','steve','mobs','mine','merchant','boss','relics','effects','main']){
  const src=fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8')
  vm.runInContext(src.split("menu('loading'")[0],game)
 }
 vm.runInContext(`
 for(let n=0;n<50;n++){
  start()
  assert(rooms.some(r=>r.depth&&r.chest))
  Object.assign(p,chestSpot)
  for(let i=0;i<80;i++)tick(.02)
  assert.equal(ammo(),12)
  assert.equal(p.bag[rangedSlot].id,'弓')
  assert.equal(loot.length,0)
  room=rooms.find(r=>r.type==='combat')
  for(let i=0;i<relicPool.length;i++){
   const id=chestReward()
   assert(relics[id]&&!p.relics.has(id))
   collect({id,x:100,y:100})
  }
  assert.equal(p.relics.size,14)
  assert.equal(chestReward(),null)
  spawnMob(410,183,0)
  enemies[0].hp=100
  attackExtras(0,2,true)
  assert.equal(p.echoes.length,5)
  hitMonster(enemies[0],2)
  assert.equal(p.shots.length,5)
  assert.equal(enemies[0].poison,1)
  assert.equal(enemies[0].burn,3)
  hit=0;hurt(1);assert(p.decoy)
  if(n===0){
   p.skullKills=15
   for(const id of p.relics){
    flare(p,id,52)
    drawWeaponDrop({id,x:240,y:160,age:.6})
   }
   for(let i=0;i<100;i++){
    tick(.02)
    drawRelicGround()
    drawRelics()
   }
   enterRoom(rooms[0])
   assert.equal(p.fx.length,0)
  }else for(let i=0;i<100;i++)tick(.02)
 }
 `,game)
})

// Run with node --test tests/combat.test.cjs
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')

function arena(){
 const ctx=new Proxy({},{get:()=>()=>{}})
 const c={width:768,height:432,getContext:()=>ctx}
 const game=vm.createContext({
  document:{createElement:()=>({...c}),querySelector:()=>c},
  Image:class{decode(){return Promise.resolve()}},
  p:{x:610,y:240,testing:true,count:1,rate:.45},
  enemies:[],wave:5,fire:0,kills:0,dropMaterials(){},swordDamage:()=>2,
  dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 })
 for(const name of ['core','terrain','cave','mobs']){
  const source=fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8')
  vm.runInContext(source,game)
 }
 return game
}

test('right-side sword hit knocks a surviving monster back by eight pixels',()=>{
 const a=arena()
 a.spawnMob(650,240,0)
 a.updateSword(.09)
 assert.equal(a.enemies[0].x,658)
 assert.equal(a.enemies[0].y,240)
})

test('knockback stays on the floor and never exceeds eight pixels',()=>{
 const a=arena()
 for(const x of [38,98,348,384,610,670,730]){
  for(const y of [88,148,240,332,392]){
   const inset=Math.max(0,148-y,y-332)
   if(x<38+inset||x>730-inset)continue
   for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
    a.p.x=x+dx*25;a.p.y=y+dy*25
    const e={x,y,hp:5}
    a.hitMonster(e,1)
    const margin=Math.max(0,148-e.y,e.y-332)
    assert(e.y>=88&&e.y<=392&&e.x>=38+margin-1e-9&&e.x<=730-margin+1e-9,JSON.stringify({x,y,dx,dy,e,margin}))
    assert(Math.hypot(e.x-x,e.y-y)<=8+1e-9)
   }
  }
 }
})

test('split slimes stay inside the right wall and avoid the same swing',()=>{
 const a=arena(),touched=new Set()
 a.hitMonster({type:3,x:730,y:240,hp:1},2,touched)
 assert.equal(a.enemies.length,2)
 for(const baby of a.enemies)assert(baby.x>=718&&baby.x<=730&&touched.has(baby))
})

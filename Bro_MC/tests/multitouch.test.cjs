const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
test('secondary taps switch weapons while joystick remains captured',()=>{
 const listeners={},captured=[]
 const listen=(type,fn)=>listeners[type]=fn
 const read=name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8')
 const c={getBoundingClientRect:()=>({left:0,top:0,width:768,height:432}),width:768,height:432,setPointerCapture:id=>captured.push(id)}
 let clicks=0
 const btn={closest:()=>btn,setPointerCapture:c.setPointerCapture,contains:el=>el===btn,click:()=>{clicks++;game.selectWeapon(2)}}
 const game=vm.createContext({c,mode:'play',room:{type:'combat'},p:{active:1,bag:{32:{}}},swing:null,refreshWeapons(){},
  document:{addEventListener:listen,elementFromPoint:x=>x>600?btn:c},window:{addEventListener:listen}})
 const source=read('main')
 vm.runInContext('let stick;'+source.slice(source.indexOf('function point('),source.indexOf('c.onlostpointercapture')).concat(source.match(/c\.onlostpointercapture=.*/)[0]),game)
 vm.runInContext(read('weapons').match(/function selectWeapon[\s\S]*?\n}/)[0],game)
 vm.runInContext(read('multitouch'),game)
 const left={pointerId:1,clientX:40,clientY:200}
 c.onpointerdown(left)
 c.onpointermove({...left,clientX:100})
 const right={pointerId:2,pointerType:'touch',isPrimary:false,target:btn,clientX:700,clientY:390,preventDefault(){}}
 listeners.pointerdown(right)
 listeners.pointerup(right)
 assert.equal(game.p.active,2)
 assert.deepEqual(captured,[1,2])
 for(const type of ['pointercancel','lostpointercapture']){
  listeners.pointerdown(right);listeners[type](right);listeners.pointerup(right)
 }
 listeners.pointerdown(right);listeners.pointerup({...right,clientX:50})
 listeners.pointerdown({...right,isPrimary:true});listeners.pointerup(right)
 assert.equal(clicks,1)
 assert.equal(vm.runInContext('stick.dx',game),1)
 c.onpointerup(left)
 assert.equal(vm.runInContext('stick',game),null)
})

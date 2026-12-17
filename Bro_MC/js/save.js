const saveKey='minebro.profile.v1'
function newProfile(){
 return {saveVersion:1,emeralds:0,updated:Date.now(),character:'Steve',shelter:{rug:0,warehouse:Array(54).fill(null)},progress:{runs:0,wins:0,kills:0}}
}
function validProfile(x){
 const num=n=>Number.isSafeInteger(n)&&n>=0
 if(x?.saveVersion===1&&x.emeralds===undefined)x.emeralds=0
 const s=x?.shelter,t=x?.progress
 return x?.saveVersion===1&&x.character==='Steve'&&num(x.emeralds)&&num(x.updated)&&x.updated<=8640000000000000&&
  num(s?.rug)&&s.rug<3&&Array.isArray(s.warehouse)&&s.warehouse.length===54&&s.warehouse.every(v=>v===null||(icons.has(v?.id)&&num(v.qty)&&v.qty>0&&v.qty<=64))&&
  num(t?.runs)&&num(t.wins)&&t.wins<=t.runs&&num(t.kills)
}
let profile=newProfile(),backup=null,storageName='临时内存',saveState='',saving=Promise.resolve()
let storeProfile
async function openProfile(){
 let pair
 try{
  const db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('MINEBRO',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('profiles')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=req.onblocked=()=>reject(Error())
  })
  pair=await new Promise((resolve,reject)=>{
   const req=db.transaction('profiles').objectStore('profiles').get(saveKey)
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(Error())
  })
  storeProfile=value=>new Promise((resolve,reject)=>{
   const tx=db.transaction('profiles','readwrite')
   tx.oncomplete=resolve
   tx.onabort=()=>reject(tx.error)
   tx.objectStore('profiles').put(value,saveKey)
  })
  storageName='IndexedDB'
 }catch{
  try{
   const raw=localStorage.getItem(saveKey)
   pair=raw===null?undefined:JSON.parse(raw)
   storeProfile=value=>localStorage.setItem(saveKey,JSON.stringify(value))
   storageName='localStorage'
  }catch{saveState='本地存储不可用，请手动导出';return}
 }
 if(pair===undefined)return persist()
 if(validProfile(pair?.current)){
  profile=pair.current
  if(validProfile(pair.previous))backup=pair.previous
  saveState='已读取本机存档'
 }else if(validProfile(pair?.previous)){
  profile=pair.previous
  saveState='主档异常，已读取备份'
 }else{
  storeProfile=null
  saveState='存档不兼容，已暂停写入'
 }
}
function persist(){
 if(!storeProfile)return
 saveState='正在保存…'
 const pair=structuredClone({current:profile,previous:backup})
 saving=saving.then(()=>storeProfile(pair)).then(()=>{
  saveState='已自动保存'
 }).catch(()=>{saveState='保存失败，请手动导出'}).finally(refreshSaveStatus)
 return saving
}
function changeProfile(edit){
 const next=structuredClone(profile)
 edit(next)
 next.updated=Date.now()
 if(!validProfile(next))throw Error('存档格式错误')
 backup=profile
 profile=next
 return persist()
}
function refreshSaveStatus(){
 const line=document.querySelector('#saveStatus')
 if(line)line.textContent=saveState
}
function exportProfile(){
 if(window.MinebroAndroid)return window.MinebroAndroid.exportSave(JSON.stringify(profile,null,2))
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(profile,null,2)],{type:'application/json'}))
 link.download='MINEBRO-'+Date.now()+'.json'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
async function importProfile(file){
 if(!file)return
 try{
  if(file.size>65536)throw Error()
  const value=JSON.parse(await file.text())
  if(!validProfile(value))throw Error()
  if(mode!=='saves'||!confirm('读取该存档并替换当前进度？当前进度将作为上一份备份。'))return
  changeProfile(next=>Object.assign(next,value))
  showSaves()
 }catch{alert('文件损坏或版本不兼容，当前存档未变更。')}
}
function restoreProfile(){
 if(!backup||!confirm('恢复上一份存档？恢复后仍可切回当前进度。'))return
 changeProfile(next=>Object.assign(next,backup))
 showSaves()
}
function showSaves(){
 menu('saves',`<small>庇护所　/　本机存档</small><h2>存档管理</h2>
 <article>存储方式　${storageName}<br>更新时间　${new Date(profile.updated).toLocaleString('zh-CN')}<br>
 <span id="saveStatus">${saveState}</span></article>
 <p>存档保存在当前浏览器，清除数据或更换设备前请导出。仅记录局外进度。</p>
 <div><button onclick="exportProfile()">导出 JSON</button><button onclick="document.querySelector('#loadFile').click()">导入 JSON</button></div>
 <input hidden type="file" id="loadFile" accept=".json,application/json" onchange="importProfile(this.files[0]);this.value=''">
 <button class="stone" ${backup?'':'disabled'} onclick="restoreProfile()">恢复上一份存档</button>
 <button onclick="shelter()">返回庇护所</button>`)
}


const rugNames=['青绿','赤红','靛蓝']
function shelter(){
 const t=profile.progress
 menu('shelter',`<header><h2>庇护所</h2><p style="color:#8affe0"><img class="currency" src="texture/items/drops/绿宝石.png" alt="绿宝石"> ${profile.emeralds}</p></header>
 <button class="fixture chest" onclick="facility(false)"><span>仓库</span></button>
 <button class="fixture bench" onclick="facility(true)"><span>合成站</span></button>
 <button class="rug" aria-label="更换地毯颜色" onclick="changeProfile(x=>x.shelter.rug=(x.shelter.rug+1)%3);shelter()">地毯 · ${rugNames[profile.shelter.rug]}　↻</button>
 <footer><p>探矿 ${t.runs}　　通关 ${t.wins}　　击败 ${t.kills}</p>
 <div><button onclick="home()">返回大厅</button><button class="confirm" onclick="showSaves()">存档管理</button></div>
</footer>`)
}
function facility(craft){
 const slots=craft?9:profile.shelter.warehouse.length
 menu('facility',`<small>庇护所　/　${craft?'工作台':'储物箱'}</small>
 <h2>${craft?'合成站':'仓库'}</h2>
 <div class="rack ${craft?'craft':''}"><div>${craft?'<i></i>'.repeat(slots):profile.shelter.warehouse.map((v,i)=>'<i onclick="inspectStack('+i+')">'+itemHTML(v)+'</i>').join('')}</div>${craft?'<b>➜</b><i></i>':''}</div>
 <p id="rackInfo">${craft?'暂无合成配方':profile.shelter.warehouse.filter(Boolean).length+' / 54 格　·　点击查看材料'}</p>
 <button onclick="shelter()">返回庇护所</button>`)
}
function drawShelter(now){
 g.save()
 g.translate(204,-68)
 rect(-204,0,768,600,'#1b1b25')
 if(brick.naturalWidth)for(let y=0;y<300;y+=72)for(let x=-204;x<564;x+=72)g.drawImage(brick,x,y,72,72)
 rect(-204,0,768,300,'#0d12248c')
 // Timber frame and staggered plank floor
 function wood(x,y,w,h){
  rect(x,y,w,h,'#241617');rect(x+2,y+2,w-4,h-5,'#75412a')
  rect(x+2,y+2,w-4,3,'#b87340');rect(x+4,y+6,3,h-11,'#905435')
 }
 for(let j=0;j<14;j++)for(let i=-3;i<6;i++){
  const x=i*104+(j%2)*52,y=292+j*23
  wood(x,y,104,23)
  rect(x+12,y+9,30+(j*13+i*19+40)%36,3,'#60301e')
  rect(x+56,y+14,34,2,'#975638')
 }
 for(const x of [-204,-128,0,106,235,341,469,545])wood(x,0,19,296)
 for(const y of [103,274])wood(-204,y,768,20)
 // Books and mineral samples flank the two work areas.
 for(const side of [0,1]){
  g.save()
  if(side){g.translate(360,0);g.scale(-1,1)}
  for(const y of [178,234]){
   wood(22,y,80,10)
   for(let i=0;i<7;i++){
    const h=19+(i*13+y)%17,x=27+i*10
    rect(x,y-h,8,h,['#993d37','#338484','#ba814e','#525c8a'][(i+y+side)%4])
    rect(x,y-h+4,8,2,'#e6ba75')
   }
  }
  for(let i=0;i<3;i++){
   const x=-200+i%2*49,y=258-Math.floor(i/2)*46
   wood(x,y,48,45)
   for(let j=0;j<8;j++)rect(x+4+j*4,y+4+j*4,7,7,'#a76a3d')
  }
  glow(-162,202,65,'#27cfc466')
  for(let i=0;i<3;i++){
   const h=[22,39,16][i]
   rect(-191+i*10,213-h,9,h,'#138879')
   rect(-190+i*10,213-h,3,h-4,'#8affeb')
  }
  g.restore()
 }
 // Night window
 wood(127,136,106,99)
 rect(134,143,92,84,'#122044')
 for(let i=0;i<18;i++)rect(137+i*37%85,147+i*13%53,2,2,'#bee8fa')
 rect(192,154,17,17,'#fff1bd');rect(198,151,13,14,'#122044')
 for(let i=0;i<11;i++){
  const x=134+i*8,y=198+Math.round(7*Math.sin(i))
  rect(x,y,8,227-y,'#235363');rect(x,y+9,8,218-y,'#143338')
 }
 rect(177,142,6,86,'#44211a');rect(134,184,92,5,'#44211a')
 wood(121,226,118,12)
 for(const x of [-56,416]){
  rect(x-2,121,5,39,'#17101a')
  glow(x,173,95+4*Math.sin(now/240+x),'#ff9935b0')
  rect(x-12,156,24,34,'#36202a');rect(x-9,161,18,24,'#fa8a25')
  rect(x-5,164,10,18,'#fff3a6');rect(x-14,154,28,5,'#533327')
 }
 const [base,trim]=[['#126264','#62e0bf'],['#902f37','#ffb46e'],['#40397e','#acbaff']][profile.shelter.rug]
 rect(87,303,186,131,'#251a1c')
 rect(90,305,180,125,base)
 for(const y of [314,418])rect(96,y,168,3,trim)
 for(const x of [98,259])rect(x,314,3,106,trim)
 for(let i=0;i<15;i++)rect(97+i*11,430,5,6,'#d4b183')
 for(const x of [-56,416]){
  rect(x-43,292,86,11,'#241617aa')
  wood(x-39,229,78,68)
 }
 g.save();g.translate(-121,0)
 // Chest with brass clasp
 rect(30,234,70,56,'#c77a24')
 rect(30,250,70,7,'#35201c');rect(30,234,70,5,'#ffbb50')
 for(const x of [32,89])rect(x,234,8,56,'#70401f')
 rect(56,246,18,22,'#342526');rect(59,248,12,17,'#cdd9d7');rect(62,250,6,9,'#ffffed')
 g.restore();g.save();g.translate(121,0)
 // Crafting bench
 rect(260,232,70,23,'#ac5630')
 for(let i=0;i<4;i++)rect(260+22*i,232,4,24,'#472120')
 for(let i=0;i<3;i++)rect(260,232+10*i,70,3,'#472120')
 rect(266,257,58,33,'#cf914e')
 for(const x of [270,314])rect(x,258,6,32,'#77472b')
 rect(289,265,6,24,'#663b2d');rect(280,262,26,7,'#392321');rect(281,262,23,4,'#c9d4d4')
 g.restore()
 sprite(roster[selected].art,180,337+Math.round(Math.sin(now/390)*2),5,-1,{stride:.55*Math.sin(now/320)})
 for(let i=0;i<17;i++)rect(-186+i*97%748,300-(i*31+now*.012)%177,2,2,'#ffde8999')
 g.restore()
}

function inspectStack(i){
 const stack=profile.shelter.warehouse[i]
 if(stack)panel.querySelector('#rackInfo').textContent=stack.id+' × '+stack.qty
}

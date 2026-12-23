// IDs 0–2 are bottled drinks in farm stock order. The others are reusable toys.
const cabinToys=['🧸','🪴','⛵']
function cabinState(data){
  const valid=i=>Number.isInteger(i)&&i>=0&&i<6
  if(!Array.isArray(data?.bag)||data.bag.length!==6||
    !data.bag.every(n=>Number.isSafeInteger(n)&&n>=0)||
    !Array.isArray(data.shelf)||data.shelf.length!==3||
    !data.shelf.every(i=>i===null||valid(i))||![0,1,2].includes(data.wall))
    return {bag:[0,0,0,1,1,1],shelf:[null,null,null],wall:0}
  return data
}
function cabinMove(room,stock,action,i,slot){
  if(!Number.isInteger(i)||i<0||i>=6)return false
  if(action==='press'){
    if(i>=3||!stock[i])return false
    stock[i]--
    room.bag[i]++
  }else if(action==='place'){
    if(!Number.isInteger(slot)||slot<0||slot>=3||!room.bag[i])return false
    const old=room.shelf[slot]
    if(old!==null)room.bag[old]++
    room.shelf[slot]=i
    room.bag[i]--
  }else if(action==='pack'){
    if(room.shelf[slot]!==i)return false
    room.shelf[slot]=null
    room.bag[i]++
  }else return false
  return true
}
function islandMap(view='map'){
  stopSound()
  const room=progress.cabin=cabinState(progress.cabin)
  const stock=(progress.farm=farmState(progress.farm)).stock
  const fruit=i=>fruitMenu[farmCrops[i]]
  const icon=i=>i<3?'<i class="bottle" style="--syrup:'+fruit(i)[3]+'">'+fruit(i)[0]+'</i>':cabinToys[i-3]
  const key=(cmd,label,cls='')=>'<button class="'+cls+'" data-trip="'+cmd+'">'+label+'</button>'
  let selection=null
  function draw(message){
    const map=view==='map',bar=view==='bar'
    const drinks=room.bag.slice(0,3).reduce((a,b)=>a+b,0)
    const count=stock.reduce((a,b)=>a+b,0)
    const next=drinks?2:count?1:0
    const labels=['快乐农场','果汁屋','我的家']
    const jump=['field','bar','room']
    const title=map?'小岛探索':bar?'果汁屋 · 外带':'我的家'
    let body,footer
    if(map){
      const stops=labels.map((label,i)=>key(jump[i],'<b>'+label+'</b><small>'+['🧺 '+count,'🥤 '+drinks,'🎁 '+room.shelf.filter(x=>x!==null).length+' / 3'][i]+'</small>','stop s'+i+(i===next?' here':''))).join('')
      body='<svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="500" cy="265" rx="485" ry="211" fill="#75bc6b" stroke="#fff1b3" stroke-width="34"/><ellipse cx="500" cy="240" rx="482" ry="206" fill="#bce576"/><path d="M175 320 Q340 460 500 150 T825 320" fill="none" stroke="#fff1be" stroke-width="44" stroke-linecap="round" stroke-dasharray="8 55"/></svg><span class="sail">⛵</span><div class="grove">🌴 🌴</div>'+stops
      footer=key(jump[next],['🌱 去摘水果','🍹 去榨果汁','🏡 带回家'][next]+' ›','routeGo')
    }else if(bar){
      body='<div class="awning"></div><div class="counter">'+stock.map((n,i)=>key('press'+i,'<span>'+fruit(i)[0]+'</span>'+fruit(i)[1]+' × '+n,n?'fresh':'empty')).join('')+'</div>'
      footer=key('field','🌱 农场')+key('room','🥤 '+drinks+'　回家 ›','routeGo')
    }else{
      const shelf=room.shelf.map((item,n)=>key('slot'+n,item===null?'＋':icon(item),'spot')).join('')
      body='<div class="window">☀️</div><div class="rack">'+shelf+'</div><div class="rug"></div>'
      footer=room.bag.map((n,i)=>key('item'+i,'<span>'+icon(i)+'</span>× '+n,'thing'+(selection===i?' chosen':n?'':' empty'))).join('')
    }
    game.className='trip '+view+' wall'+room.wall
    const tip=message||(map?['先去农场摘水果','水果可以榨汁啦','把果汁摆上桌吧'][next]:bar?count?'点一个水果，榨一杯汁':'先去农场摘水果':selection!==null?'点桌子，摆一摆':'选个宝贝，放到桌上')
    game.innerHTML='<header>'+key('back',map?'‹ 首页':'‹ 地图')+'<strong>'+title+'</strong>'+(view==='room'?key('wall','🎨 换色'):'<b>🧺 '+count+'</b>')+'</header><div class="guide" role="status">'+tip+'</div><section>'+body+'</section><footer>'+footer+'</footer>'
    game.querySelector('header button').id='lessonBack'
    game.querySelectorAll('[data-trip]').forEach(b=>b.onclick=()=>{if(b.isConnected)act(b.dataset.trip)})
  }
  function act(cmd){
    if(cmd==='back'&&view==='map'){stopKitchenSound();go(0);return}
    if(cmd==='field'){farm(null,true);return}
    const i=Number(cmd.slice(-1))
    let msg
    if(['back','room','bar'].includes(cmd)){
      selection=null
      view=cmd==='back'?'map':cmd
      draw();sprinkle([440,660]);return
    }
    if(cmd==='wall')room.wall=(room.wall+1)%3
    else if(cmd.startsWith('press')){
      if(!cabinMove(room,stock,'press',i))return draw('这种水果要去农场摘哦')
      msg=fruit(i)[1]+'汁装好啦！'+icon(i)
      if(sound)speak('juice-f'+farmCrops[i])
    }else if(cmd.startsWith('item')){
      if(!room.bag[i])return draw(i<3?'去果汁屋带一杯吧':'点桌上的宝贝收回来')
      selection=selection===i?null:i
      sprinkle([392,523]);draw();return
    }else if(cmd.startsWith('slot')){
      const pack=selection===null
      if(!cabinMove(room,stock,pack?'pack':'place',pack?room.shelf[i]:selection,i))return draw('先选下面的宝贝')
      selection=null
      msg=pack?'收进背包啦！':'摆好啦！点它可以收回'
    }else return
    saveProgress()
    sprinkle([440,554,659,880],.12)
    draw(saved?msg:'本机无法保存，退出后可能丢失')
  }
  draw()
}

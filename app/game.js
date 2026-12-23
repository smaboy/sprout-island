const scenes=['tablet-02-island','tablet-03-mountain','orchard','05-english','06-story']
const artStyle=document.createElement('style')
document.head.append(artStyle)
const audio=new Audio()
function stopSound(){
  document.querySelector('.paper')?.stopReading?.()
  audio.pause()
  audio.onended=null
  window.speechSynthesis?.cancel()
  window.IslandVoice?.stop()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSound();stopKitchenSound()}})
const game=document.querySelector('main')
// Measure the usable area without rebuilding the active lesson on rotation.
new ResizeObserver(([{contentRect:{width:w,height:h}}])=>{
  if(!w||!h)return
  const body=document.body
  body.classList.toggle('tall',w<h)
  body.style.setProperty('--w',w/100+'px')
  body.style.setProperty('--h',h/100+'px')
}).observe(document.body)
audio.addEventListener('playing',()=>game.classList.add('talking'))
for(const event of ['pause','ended','error'])audio.addEventListener(event,()=>game.classList.remove('talking'))
let page,stage,timer,busy=false,stars=0,sound=true
try{stars=Number(localStorage.sproutStars)||0;sound=localStorage.sproutSound!=='off'}catch{}
function play(id,next){
  stopSound()
  audio.onended=next||null
  if(!sound)return
  audio.src='audio/'+id+'.m4a'
  audio.play().catch(()=>{})
}
function box(el,x,y,w,h){
  // Legacy hotspots use a 16:9 illustration inset in the original 4:3 stage.
  if(game.classList.contains('panorama')){
    y=(y-12.5)/.75
    h/=.75
  }
  Object.assign(el.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'})
  game.append(el)
  return el
}
function button(label,x,y,w,h,fn,cls='hot'){
  const el=document.createElement('button')
  el.setAttribute('aria-label',label)
  el.className=cls
  if(!cls.includes('hot'))el.textContent=label
  el.onclick=()=>{if(!busy&&!document.querySelector('#veil'))fn()}
  return box(el,x,y,w,h)
}
function badge(label,x,y,w,h){
  const el=document.createElement('div')
  el.className='badge'
  el.textContent=label
  return box(el,x,y,w,h)
}
function hint(text){
  document.querySelector('#hint')?.remove()
  const el=document.createElement('div')
  el.id='hint';el.textContent=text;el.role='status';game.append(el)
  setTimeout(()=>el.remove(),2200)
}
// Android uses the same action as the visible back control.
function islandBack(){
  const dialog=document.getElementById('veil')
  if(dialog){
    if(dialog.cancelIndex!==null){
      dialog.querySelectorAll('button')[dialog.cancelIndex].click()
      return true
    }
    if(progress.level===null)return false
    dialog.remove()
    stopSound()
    return true
  }
  if(game.classList.contains('home'))return false
  document.getElementById('lessonBack')?.click()
  return true
}
function modal(title,options,cancelIndex=0){
  audio.pause()
  const el=document.createElement('div')
  el.id='veil'
  el.cancelIndex=cancelIndex
  el.innerHTML='<article>'+title+'<br></article>'
  for(const [label,fn] of options){
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=()=>{el.remove();fn()}
    el.firstChild.append(b)
  }
  game.append(el)
}
function pause(){
  modal('休息一下吧',[['回小岛',()=>go(0)],['继续玩',()=>{if(sound&&audio.src&&!audio.ended)audio.play().catch(()=>{})}]],1)
}
function awardStar(){
  window.webkit?.messageHandlers?.islandHome?.postMessage('changed')
  progress.rounds++;saveProgress()
  stars++
  try{localStorage.sproutStars=stars}catch{}
}
function win(retry=()=>go(page),more,flower){
  busy=true
  awardStar()
  if(flower){
    modal('<span class="blossom">'+flower+'</span>花开啦！获得一颗星星',[['看花园',more],['再种一朵',retry]])
    if(sound)speak('bloom')
    return
  }
  modal('🌟 太棒啦！获得一颗星星',[['回小岛',()=>go(0)],['再玩一次',retry],...(more?[['继续',more]]:[])])
  speak('celebrate')
}
function go(p,n=0){
  clearTimeout(timer);stopSound();game.className=''
  page=p;stage=n;busy=false
  game.textContent=''
  const scene='url("../design/'+scenes[Math.min(p,4)]+'.png")'
  game.className=p>=3?'panorama':p?'orchard':'home'
  artStyle.textContent='body:before,'+(p>=3?'.wide':p?'main':'.place:before')+'{background-image:'+scene+'}'
  if(!p){
    badge('⭐ '+stars,4,3,16,10)
    const heading=document.createElement('h1')
    heading.textContent='萌芽奇趣岛'
    game.append(heading)
    const places=document.createElement('div')
    places.className='places'
    game.append(places)
    const open=[charShelf,numShelf,englishShelf,storyShelf,town,()=>gamesMenu(brain)]
    ;['汉字王国','数字城堡','英语乐园','故事森林','礼仪小镇','益智乐园'].forEach((s,i)=>{
      places.append(button(s,0,0,0,0,()=>open[i](),'place'))
    })
    button('家长中心',79,3,17,10,family,'settings').textContent='⚙︎ 家长'
    const shortcuts=document.createElement('div')
    shortcuts.className='shortcuts'
    game.append(shortcuts)
    for(const [name,openFeature,cls] of [
      ['☀️ 今日学习',today,''],['🏝️ 探索岛',islandMap,'mapEntry'],['🚂 游乐场',playPark,'parkEntry'],['🌱 农场',farm,'farmEntry'],
      ['🍹 果汁屋',juiceShop,'juiceEntry'],['🌷 听音花园',()=>garden(true),'gardenEntry'],['📜 古诗国学',verseHome,'scrollEntry']
    ])shortcuts.append(button(name,0,0,0,0,openFeature,'startDay '+cls))
    if(progress.level===null)chooseAge()
    return
  }
  if(p>=3){
    const art=document.createElement('div')
    art.className='wide';game.append(art)
  }
  const wide=p>=3
  button(p===2||p===4?'返回目录':'返回小岛',0,wide?12.5:1,12,wide?14:13,()=>p===2?numShelf():p===3?englishShelf():p===4?storyShelf():p===5&&!stage?town():go(0),p===2?'nav':'hot').id='lessonBack'
  button('暂停',88,wide?12.5:1,12,wide?14:13,pause,p===2?'nav':'hot')
  if(p===2){
    game.children[0].textContent='←';game.children[1].textContent='Ⅱ'
  }

  if(p===2)apples()
  if(p===3)english()
  if(p===4)story()
  if(p===5)manners()
  if(p>=2){
    // Share the existing actions so a rotation never resets the game.
    const [back,stop,...actions]=game.querySelectorAll('button')
    const top=document.createElement('section'),bottom=document.createElement('section')
    top.className=bottom.className='extra'
    const link=(row,label,target)=>{
      const b=document.createElement('button')
      b.textContent=label
      b.onclick=()=>target.click()
      row.append(b)
    }
    link(top,'← 返回',back)
    const title=document.createElement('strong')
    title.textContent=['摘苹果','听音找水果','小熊的生日','收到礼物怎么说'][p-2]
    top.append(title)
    link(top,'Ⅱ 暂停',stop)
    if(p===2)link(bottom,'🔊 把三个苹果放进篮子',actions[0])
    if(p===3){
      link(bottom,'🔊 重听',actions[0])
      ;['🍌','🍎','🍇'].forEach((fruit,i)=>link(bottom,fruit,actions[i+2]))
    }
    if(p===4){
      link(bottom,'🔊 重听',actions[1])
      link(bottom,actions[2].textContent,actions[2])
    }
    if(p===5){
      link(bottom,'谢谢你',actions[2])
      link(bottom,'我还要',actions[4])
    }
    game.append(top,bottom)
  }
}
function trace(strokes,progressLabel,done){
  const board=document.createElementNS('http://www.w3.org/2000/svg','svg')
  board.setAttribute('viewBox','0 0 100 100')
  board.setAttribute('preserveAspectRatio','none')
  game.append(board)
  let step=0,pen=null,progress=0,guide
  const width=strokes.length<=5?8:strokes.length<=10?5:3.5
  function draw(){
    board.innerHTML='<path d="M50 0V100 M0 50H100" stroke="#efa481" stroke-width=".4" stroke-dasharray="2 2"/>'
    strokes.forEach((points,i)=>{
      board.innerHTML+='<polyline points="'+points.join(' ')+'" stroke="'+(i<step?'#32aa94':i===step?'#ff9829':'#d6ccc0')+'" fill="none" stroke-width="'+width+'"  stroke-linecap="round" stroke-linejoin="round"/>'
    })
    if(step===strokes.length)return
    progressLabel.textContent="第 "+(step+1)+" 笔"
    const [x,y]=strokes[step][0]
    const [a,b]=strokes[step].find(([u,v])=>Math.hypot(x-u,y-v)>10)||strokes[step][strokes[step].length-1]
    const angle=Math.atan2(b-y,a-x)*180/Math.PI-90
    board.innerHTML+='<polyline points="'+strokes[step].join(' ')+'" stroke="#31b995" stroke-width="'+width+'"  stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="'+x+'" cy="'+y+'" r="3" fill="white"/><path d="M-2 0L0 2L2 0" transform="translate('+x+' '+y+') rotate('+angle+') translate(0 7)" fill="none" stroke="white" stroke-width="1"/>'
    guide=board.querySelectorAll('polyline')[strokes.length]
    guide.style.strokeDasharray='0 300'
  }
  function point(e){
    const r=board.getBoundingClientRect()
    return [(e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height]
  }
  board.onpointerdown=e=>{
    if(pen!==null||busy||demoing||!e.isPrimary)return
    const [x,y]=point(e),[a,b]=strokes[step][0]
    if(Math.hypot(x-a,y-b)>12){play(4);hint('从白色圆点开始哦');return}
    pen=e.pointerId;progress=0;board.setPointerCapture(pen)
  }
  board.onpointermove=e=>{
    if(e.pointerId!==pen)return
    const [x,y]=point(e),length=guide.getTotalLength(),limit=progress+22
    for(let i=progress;i<=Math.min(limit,length);i++){
      const pt=guide.getPointAtLength(i)
      if(Math.hypot(pt.x-x,pt.y-y)<9)progress=i
    }
    guide.style.strokeDasharray=progress+' 300'
  }
  board.onpointerup=e=>{
    if(e.pointerId!==pen)return
    pen=null
    if(progress>0&&progress>=guide.getTotalLength()-Math.min(5,guide.getTotalLength()/2)){
      step++
      if(step===strokes.length){draw();busy=true;timer=setTimeout(done,550);return}
    }else{play(4);hint('沿着橙色笔画，慢慢写到头')}
    draw()
  }
  board.onpointercancel=()=>{pen=null;draw()}
  let demoing=false
  draw()
  return ()=>{
    if(demoing||pen!==null)return
    demoing=true;step=0
    function show(){
      draw()
      if(step===strokes.length){
        timer=setTimeout(()=>{step=0;draw();demoing=false},800)
        return
      }
      const guideLength=guide.getTotalLength()
      guide.animate([{strokeDasharray:'0 300'},{strokeDasharray:guideLength+' 300'}],{duration:650,fill:'forwards'})
      step++
      timer=setTimeout(show,750)
    }
    show()
  }
}
function apples(){
  let count=0
  const counter=badge('0 / 3',56,78,17,8)
  button('🔊 摘下3个苹果',28,3,44,10,()=>play(5),'')
  play(5)
  ;[[17,31],[35,28],[6,47],[24,45],[42,44]].forEach(([x,y])=>{
    const a=button('苹果',x,y,14,17,()=>pick(),'hot apple')
    a.textContent='🍎'
    let drag
    function pick(){
      if(busy||a.disabled)return
      a.disabled=true;a.style.pointerEvents='none'
      a.style.transition='left .3s,top .3s,scale .3s'
      Object.assign(a.style,{left:(51+count*6)+'%',top:(61-count%2*3)+'%',scale:'.57'})
      count++
      counter.textContent=count+' / 3'
      play(5+count)
      if(count===3){busy=true;timer=setTimeout(win,1300)}
    }
    a.onpointerdown=e=>{
      if(!e.isPrimary||busy)return
      drag=game.getBoundingClientRect();a.setPointerCapture(e.pointerId)
      a.style.zIndex=2;a.style.transition='none'
    }
    a.onpointermove=e=>{
      if(!drag||!e.isPrimary)return
      a.style.left=(100*(e.clientX-drag.left)/drag.width-7)+'%'
      a.style.top=(100*(e.clientY-drag.top)/drag.height-8)+'%'
    }
    function reset(){
      drag=null;Object.assign(a.style,{left:x+'%',top:y+'%',zIndex:'',transition:''})
    }
    a.onpointercancel=reset
    a.onpointerup=e=>{
      if(!drag||!e.isPrimary)return
      const u=100*(e.clientX-drag.left)/drag.width,v=100*(e.clientY-drag.top)/drag.height
      reset()
      if((u>=46&&u<=84&&v>=52&&v<=94)||Math.hypot(u-x-7,v-y-8)<12)pick()
      else hint('把苹果放进篮子里吧')
    }
    a.onclick=e=>{if(!e.detail)pick()}
  })
}
function english(){
  const words=['Apple','Banana','Grapes']
  const repeat=()=>play(9+stage)
  button('听一听',21,13,58,13,repeat)
  button('再听一次',20,35,21,33,repeat)
  badge(words[stage],21.6,58,18.7,9)
  ;['Banana','Apple','Grapes'].forEach((word,i)=>{
    const b=button(word,41+i*18.5,37,18,36,()=>{
      record('英语 · '+words[stage].toLowerCase(),word===words[stage])
      if(word!==words[stage]){hint('再听一遍吧！');play(12,repeat);return}
      b.style.boxShadow='inset 0 0 0 min(.7vw,.93333vh) #27c882'
      afterSpeech('right',()=>stage===2?win():go(3,stage+1))
    })
  })
  badge((stage+1)+' / 3',44,80,12,7)
  repeat()
}
function story(){
  const lines=['团团来给小熊过生日啦','小熊伸出双手，接过礼物','他们一起分享了生日蛋糕']
  const read=()=>play([13,14,18][stage])
  button('🔊 小熊的生日',23,12.5,54,13,read,'caption')
  button('🔊 '+lines[stage],4,71,67,16,read,'caption')
  button(stage===2?'完成 ★':stage===1?'帮帮小熊':'下一页 ➜',72,71,25,16,()=>{
    if(stage===2)win()
    else if(stage===1)go(5,1)
    else go(4,stage+1)
  },'caption')
  read()
}
function manners(){
  button('听问题',19,13,62,12,()=>play(15))
  ;[5,53].forEach((x,i)=>{
    button('试听',x,72,11,14,()=>play(16+i))
    button(i?'我还要':'谢谢你',x+11,72,31,14,()=>{
      record('礼仪 · 收到礼物',!i)
      if(i){hint('怎样说能让朋友开心呢？');play(19);return}
      if(stage===1){go(4,2);return}
      busy=true;play(16);hint('谢谢你！');timer=setTimeout(win,1600)
    })
  })
  play(15)
}
const homeCache=window.webkit?.messageHandlers?.islandHome
if(homeCache){
  new MutationObserver(()=>{
    homeCache.postMessage(game.classList.contains('home')&&!document.querySelector('#veil')?'home':'away')
  }).observe(game,{attributes:true,attributeFilter:['class'],childList:true})
}
go(0)

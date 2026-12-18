// Progress stays on this device. A visit, an answer and a completed round are different events.
const ages=['3～4 岁','4～5 岁','5～6 岁']
const progress={level:null,items:{},last:[],day:'',done:[],rounds:0}
let saved=true
try{
  const data=JSON.parse(localStorage.getItem('sproutProgress'))
  if(data&&Number.isInteger(data.level)&&ages[data.level]&&data.items&&Array.isArray(data.last)&&Array.isArray(data.done))Object.assign(progress,data)
}catch{saved=false}
function saveProgress(){
  try{localStorage.setItem('sproutProgress',JSON.stringify(progress))}
  catch{saved=false}
}
function record(key,ok,reviewing=false,hadMiss=false){
  const item=progress.items[key]||(progress.items[key]={yes:0,no:0})
  if(ok!==undefined){
    item[ok?'yes':'no']++
    const now=Date.now()
    if(!ok){
      item.review=true;item.due=now;item.streak=0
    }else if(!item.review||(reviewing&&!hadMiss)||!/^(识字|英语|听音|算术) · /.test(key)){
      item.review=false
      item.streak=Math.min(3,(item.streak||0)+1)
      item.due=now+[0,1,3,7][item.streak]*86400000
    }else if(reviewing)item.due=now+600000
  }
  progress.last=[key,...progress.last.filter(k=>k!==key)].slice(0,40)
  saveProgress()
}
function chooseAge(){
  modal('🌱 选择适合孩子的年龄段<br><small>随时可在设置中调整</small>',ages.map((age,i)=>[age,()=>{
    progress.level=i
    saveProgress()
    today()
  }]),null)
  speak('select')
}
function family(){
  lessonScreen('⚙️ 家长中心 · '+ages[progress.level],()=>go(0))
  button('🌱 调整年龄',5,17,29,12,chooseAge,'active')
  button(sound?'🔊 关闭声音':'🔇 打开声音',35.5,17,29,12,()=>{
    sound=!sound
    try{localStorage.sproutSound=sound?'on':'off'}catch{saved=false}
    family()
    if(sound)play(0)
  },'')
  button('☀️ 今日学习',66,17,29,12,today,'')
  const rows=Object.entries(progress.items)
  const sum=field=>rows.reduce((n,[,v])=>n+v[field],0)
  const review=rows.filter(([,v])=>v.review).map(([k])=>k)
  button('🔊 试听配音',5,32,43,11,()=>{
    stopSound()
    modal('听听四位伙伴的声音',[
      ['返回',()=>{}],['晓晓 · 故事',()=>speak('s0-0')],['晓伊 · 鼓励',()=>play(20)],
      ['云夏 · 游戏',()=>speak('pair')],['Jenny · 英语',()=>speak('do0-0')]
    ])
  },'')
  button('📖 温习一下',51,32,44,11,()=>reviewLesson(family),'active')
  const report=box(document.createElement('div'),5,47,90,49)
  report.className='textPage report'
  report.textContent=(saved?'本机累计':'本机存储不可用，退出后新记录可能丢失')+'  ·  完成 '+progress.rounds+' 轮  ·  ⭐ '+stars+'\n答对 '+sum('yes')+' 次  ·  再试 '+sum('no')+' 次（含重复作答）\n\n建议再练\n'+(review.join('、')||'暂时没有')+'\n\n最近学习（最多 40 项）\n'+(progress.last.map(k=>{
    const v=progress.items[k]
    return k+'　'+(v.yes+v.no?'答对 '+v.yes+' 次 · 再试 '+v.no+' 次':'看过')
  }).join('\n')||'从今日学习开始吧！')
}
const games={
  pieces:['🧩','趣味拼图'],pair:['🃏','记忆翻牌'],shade:['🐘','影子配对'],pattern:['🚂','寻找规律'],
  sort:['🧺','分一分'],compare:['🍓','比多少'],shape:['🔷','图形配对'],split:['🍎','分水果']
}
const brain=['pieces','pair','shade','pattern'],thinking=['sort','compare','shape','split']
function menu(title,entries,back,voice){
  lessonScreen(title,back)
  const grid=box(document.createElement('div'),5,18,90,76)
  grid.className='activityGrid'
  grid.style.setProperty('--cols',entries.length===3?3:entries.length===4?2:3)
  entries.forEach(([icon,name,fn])=>{
    const b=button(name,0,0,0,0,fn,'tile activity')
    const art=document.createElement('span')
    art.textContent=icon
    b.prepend(art)
    grid.append(b)
  })
  if(voice)speak(voice)
}
function gamesMenu(list){
  const math=list===thinking
  const back=()=>gamesMenu(list)
  menu((math?'🔢 数学思维':'🧩 益智乐园')+' · '+ages[progress.level],list.map(k=>[...games[k],()=>startGame(k,back)]),math?()=>numShelf():()=>go(0),'playroom')
}
function today(){
  const d=new Date(),date=d.toLocaleDateString()
  const day=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)
  if(progress.day!==date){progress.day=date;progress.done=[];saveProgress()}
  const level=progress.level
  const keys=['photo',thinking[(day+level)%4],brain[(day+level)%4]]
  const group=(day+level)%6
  menu('☀️ 今日学习 · '+ages[level]+' · '+keys.filter(k=>progress.done.includes(level+k)).length+'/3',keys.map(k=>{
    const [icon,title]=k==='photo'?[explore.groups[group][1][0][0],explore.groups[group][0]]:games[k]
    return [icon,(progress.done.includes(level+k)?'✓ ':'')+title,()=>startGame(k,today,group)]
  }),()=>go(0),'plan')
  const grid=game.querySelector('.activityGrid')
  grid.classList.add('daily')
  grid.style.height='58%'
  const due=reviewItems().filter(isDue)
  button(due.length?'🌱 复习提醒 · '+due.length+' 项':'📖 温习一下',15,80,70,15,()=>reviewLesson(today),'active')
}
const flowers=['🌻','🌷','🌺','🌼','🪷','🌹']
function plotFor(i){
  const level=progress.level
  const plots=progress.garden??={}
  const id=level+'-'+i
  return plots[id]??={flowers:0,step:0,deck:[]}
}
function garden(intro=false){
  const plots=explore.groups.map((_,i)=>plotFor(i))
  const count=plots.filter(p=>p.flowers>0).length
  lessonScreen('听音花园 · 已开花 '+count+' / 6',()=>go(0))
  game.classList.add('garden')
  const field=box(document.createElement('div'),4,16,92,69)
  field.className='activityGrid beds'
  explore.groups.forEach(([name,cards],i)=>{
    const {flowers:total,step}=plots[i]
    const b=button(name,0,0,0,0,()=>water(i),'bed')
    const art=document.createElement('span')
    art.textContent=cards[0][0]
    const label=document.createElement('small')
    label.textContent=(total?flowers[i]+' × '+total:'🌱')+'   💧 '+step+'/'+(3+progress.level)
    b.prepend(art);b.append(label);field.append(b)
  })
  const help=button(sound?'🔊 听玩法 · 选一块花田':'看图配对 · 选一块花田',21,88,58,9,()=>{
    if(sound)speak('garden')
    else hint('找出相同的图片，给小苗浇水')
  },'active')
  if(intro&&sound)help.click()
}
function water(i){
  const [name,cards]=explore.groups[i],p=plotFor(i)
  const size=progress.level+2,total=size+1
  // Finish the whole theme before recycling a word, even across visits.
  if(!p.deck.length){
    p.deck=shuffled(cards.map((_,j)=>j))
    if(p.deck[0]===p.last)p.deck.reverse()
    saveProgress()
  }
  const target=cards[p.deck[0]]
  const options=shuffled([target,...shuffled(cards.filter(c=>c!==target)).slice(0,size-1)])
  console.assert(options.length===size&&new Set(options).size===size&&options.includes(target))
  const [icon,c,word]=target
  lessonScreen(name+' · '+(p.step+1)+' / '+total,()=>garden())
  game.classList.add('garden')
  const plant=badge('🌱',6,16,29,29)
  plant.className='badge seedling'
  const drops=badge('',34,16,58,10)
  drops.classList.add('drops')
  function grow(){
    drops.textContent='💧'.repeat(p.step)+'○'.repeat(total-p.step)
    plant.style.setProperty('--growth',.6+.4*p.step/total)
  }
  grow()
  const prompt=button(sound?'🔊 再听一次':icon+'  找一样的',36,29,54,14,listen,'active listenAgain')
  function listen(){
    if(sound)speak('pic'+c)
    else prompt.textContent=icon+'  '+word
  }
  const grid=box(document.createElement('div'),5,49,90,39)
  grid.className='petals count'+size
  grid.style.setProperty('--choices',size)
  badge(sound?'听一听，点图片给小苗浇水':'找一找，点相同的图片',12,90,76,7).className='badge gardenTip'
  let missed=false
  options.forEach(row=>{
    const b=button(row[0],0,0,0,0,()=>{
      const ok=row===target
      record('听图 · '+c,ok)
      if(!ok){
        b.disabled=true
        b.classList.add('shake')
        if(missed||size===2)prompt.textContent=icon+'  '+word
        else prompt.textContent='🔊 '+word
        missed=true
        if(sound)speak('try',listen)
        return
      }
      b.classList.add('heard')
      prompt.textContent=c+' · '+word
      p.last=p.deck.shift()
      p.step++
      grow()
      plant.classList.add('watered')
      if(p.step===total){
        p.flowers++;p.step=0
        plant.textContent=flowers[i]
        win(()=>water(i),()=>garden(),flowers[i])
      }else{
        saveProgress()
        afterSpeech(p.step===1?'water':'right',()=>water(i))
      }
    },'petal')
    b.setAttribute('aria-label',row[2])
    grid.append(b)
  })
  listen()
}
function pictureWords(){
  menu('看图识字 · 60 字',explore.groups.map(([title,list],i)=>[list[0][0],title,()=>wordShelf(i)]),()=>charShelf())
}
function wordShelf(i){
  const [name,list]=explore.groups[i]
  lessonScreen(name+' · 点图学字词和句子',pictureWords)
  const grid=box(document.createElement('div'),4,17,92,62)
  grid.className='activityGrid vocabulary'
  list.forEach(([icon,c,word],index)=>{
    const b=button(icon+'\n'+c+' · '+word,0,0,0,0,()=>{
      wordLesson(i,index)
    },'tile vocab')
    grid.append(b)
  })
  button('🎧 看图选字',26,83,48,13,()=>startGame('photo',()=>wordShelf(i),i),'active')
}
function respond(b,key,ok){
  document.querySelector('#hint')?.remove()
  record(key,ok)
  b.classList.remove('shake')
  if(!ok){
    void b.offsetWidth
    b.classList.add('shake')
    hint('再试一次吧');speak('try')
  }else b.classList.add('heard')
}
function startGame(k,back,g=0){
  const level=progress.level
  const finish=()=>{
    if(back===today&&!progress.done.includes(level+k)){progress.done.push(level+k);saveProgress()}
    win(()=>startGame(k,back,g),back)
  }
  if(k==='pieces')return puzzle(level,back,finish)
  if(k==='pair')return memory(level,back,finish)
  const length=level+3
  const list=shuffled(explore.groups[g][1])
  const animals=shuffled(['🐘','🐓','🐇','🦒','🐪','🦕','🐠','🐢'])
  const shapes=shuffled([['🔴','🕒','圆'],['🔺','🍕','三角'],['🟨','🟩','方'],['🟦','🪟','方'],['🟠','⚽','圆']])
  function round(n){
    lessonScreen((k==='photo'?'看图识字':games[k][1])+' · '+(n+1)+' / '+length,back)
    const next=()=>n+1===length?finish():round(n+1)
    const pick=a=>a[Math.floor(Math.random()*a.length)]
    const choices=level===0?2:3
    let prompt,question,answer,options,voice=k,key=games[k]?.[1],success='答对啦！'
    if(k==='split')return share(level,next)
    if(k==='photo'){
      const [icon,c,word]=list[n]
      prompt='选出图片里的字';question=icon;answer=c;key='识字 · '+c
      options=list.map(row=>row[1]);success=c+' · '+word
    }else if(k==='shade'){
      prompt='这是谁的影子？';question=answer=animals[n];options=animals;key+=' '+answer
    }else if(k==='pattern'){
      const icons=shuffled(['🍓','🍋','🍇','🥝','🍊','🍑'])
      const order=[[0,1],[0,0,1],[0,1,2]][level]
      const seq=[...order,...order,order[0]].map(i=>icons[i])
      answer=seq.pop();question=seq.join('')+'❔';prompt='下一个是什么？';options=icons.slice(0,choices)
    }else if(k==='shape'){
      const [shape,obj,type]=shapes[n]
      prompt='找相同的形状';question=shape;answer=obj
      options=[answer,...shapes.filter(row=>row[2]!==type).map(row=>row[1])]
      key+=' '+shape
    }else if(k==='sort'){
      const sets=shuffled([['🐱','🐶','🐰'],['🚗','🚂','🚌'],['🍐','🍎','🍌'],['👒','🧢','🎩'],['⚽','🏀','🏈']])
      const [first,second,target]=shuffled(sets[0])
      prompt='谁和它们是一家？';question=first+' '+second;answer=target
      options=[answer,...sets.slice(1).map(pick)];key+=' '+first
    }else{
      const a=2+Math.floor(Math.random()*(2+level*2)),b=a-1-Math.floor(Math.random()*(a-1))
      voice=level&&n%2?'less':'more'
      prompt=voice==='more'?'哪边更多？':'哪边更少？';question='🍓'
      options=['🍓'.repeat(a),'🍓'.repeat(b)];answer=options[voice==='more'?0:1]
    }
    const listen=()=>speak(voice)
    button('🔊 '+prompt,16,17,68,12,listen,'active')
    const q=badge(question,6,33,88,25)
    q.className='badge riddle '+k
    if(k==='shade')q.dataset.shadow=answer
    const answers=shuffled([answer,...shuffled(options.filter(o=>o!==answer)).slice(0,choices-1)])
    console.assert(answers.length>=2&&new Set(answers).size===answers.length)
    const w=94/answers.length
    answers.forEach((v,i)=>{
      const b=button(v,4+i*w,63,w-2,30,()=>{
        respond(b,key,v===answer)
        if(v!==answer)return
        busy=true;q.textContent=success;q.className='badge solved'
        afterSpeech(k==='photo'?'pic'+answer:'right',next)
      },'tile choice '+(k==='compare'?'berries':''))
    })
    listen()
  }
  round(0)
}
function memory(level,back,finish){
  lessonScreen('记忆翻牌 · 找到一样的伙伴',back)
  const icons=shuffled(['🐼','🐥','🐸','🐶','🐳','🐰']).slice(0,level+2)
  let first=null,pairs=0
  const cols=icons.length
  const prompt=button('🔊 翻开两张卡片',21,16,58,11,()=>speak('pair'),'active')
  shuffled([...icons,...icons]).forEach((v,i)=>{
    const b=button('？',5+i%cols*90/cols,31+Math.floor(i/cols)*33,90/cols-2,29,()=>{
      if(b===first||b.disabled)return
      b.textContent=v;b.classList.add('turned')
      if(!first){first=b;return}
      const other=first
      first=null
      const ok=other.textContent===v
      record('记忆翻牌',ok)
      if(ok){
        b.disabled=other.disabled=true
        b.classList.add('heard');other.classList.add('heard')
        prompt.textContent='⭐ '+(++pairs)+' / '+cols
        if(pairs===cols)afterSpeech('right',finish)
        else speak('right')
      }else{
        busy=true
        timer=setTimeout(()=>{
          for(const card of [b,other]){card.textContent='？';card.classList.remove('turned')}
          busy=false
        },1050)
      }
    },'tile memory')
  })
  speak('pair')
}
function puzzle(level,back,finish){
  lessonScreen('趣味拼图 · 拼出左边的画',back)
  const cols=level===2?3:2,rows=level===0?1:2
  const ids=Object.keys(pictures).flatMap(id=>[+id,+id+1,+id+2])
  const id=ids[Math.floor(Math.random()*ids.length)]
  const ref=button('再听提示',4,24,29,44,()=>speak('pieces'),'hot sample')
  ref.append(picture(id,0))
  badge('🔊 点两块交换\n或拖到另一块',3,71,31,19).classList.add('puzzleTip')
  const board=box(document.createElement('div'),37,17,59,78)
  board.className='jigsaw'
  board.style.gridTemplateColumns='repeat('+cols+',1fr)'
  board.style.gridTemplateRows='repeat('+rows+',1fr)'
  const order=shuffled(Array.from({length:cols*rows},(_,i)=>i))
  const complete=()=>order.every((v,i)=>v===i)
  if(complete())order.push(order.shift())
  let selected=null
  function swap(i,j){
    if(selected!==null)board.children[selected].classList.remove('selected')
    selected=null
    if(i===j)return
    ;[order[i],order[j]]=[order[j],order[i]]
    const a=board.children[i],b=board.children[j]
    const temp=a.firstChild
    a.append(b.firstChild);b.append(temp)
    if(complete()){
      busy=true;record('趣味拼图',true);board.classList.add('heard')
      afterSpeech('right',finish)
    }
  }
  order.forEach((v,i)=>{
    const b=button('拼图块 '+(i+1),0,0,0,0,()=>{
      if(selected!==null)swap(selected,i)
      else {selected=i;b.classList.add('selected')}
    },'hot piece')
    const frame=picture(id,0)
    Object.assign(frame.style,{width:cols*100+'%',height:rows*100+'%',left:-v%cols*100+'%',top:-Math.floor(v/cols)*100+'%'})
    b.append(frame);board.append(b)
    let start
    b.onpointerdown=e=>{
      if(busy||!e.isPrimary)return
      start=e;b.setPointerCapture(e.pointerId)
    }
    b.onpointermove=e=>{
      if(!start||!e.isPrimary)return
      b.style.transform='translate('+(e.clientX-start.clientX)+'px,'+(e.clientY-start.clientY)+'px)'
      b.style.zIndex=3
    }
    b.onpointercancel=()=>{start=null;b.style.transform=b.style.zIndex=''}
    b.onpointerup=e=>{
      if(!start||!e.isPrimary)return
      b.onpointercancel()
      const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.piece')
      if(target&&target!==b){
        swap(i,Array.from(board.children).indexOf(target))
        // Suppress the synthetic tap following this drag.
        const click=b.onclick;b.onclick=null
        requestAnimationFrame(()=>{b.onclick=click})
      }
    }
  })
  speak('pieces')
}
function share(level,next){
  const total=3+Math.floor(Math.random()*(2+level*2))
  const target=1+Math.floor(Math.random()*(total-1))
  const prompt=button('🔊 点苹果，分给两个朋友',10,17,80,12,()=>speak('split'),'active')
  const trays=[0,1].map(i=>{
    badge((i?'🐶':'🐰')+' 想要 '+(i?target:total-target)+' 个',5+46*i,32,44,11)
    const tray=box(document.createElement('div'),5+46*i,45,44,32)
    tray.className='basket'
    return tray
  })
  for(let i=0;i<total;i++){
    const b=button('🍎',0,0,0,0,()=>{
      trays[b.parentNode===trays[0]?1:0].append(b)
      b.classList.remove('jump');void b.offsetWidth;b.classList.add('jump')
      update()
    },'hot fruit')
    b.textContent='🍎'
    trays[0].append(b)
  }
  const check=button('分好了 ✓',24,81,52,14,()=>{
    const ok=trays[1].childElementCount===target
    respond(check,'分水果 · '+total+' 个',ok)
    if(!ok)return
    afterSpeech('right',next)
  },'active')
  function update(){
    prompt.textContent='🔊 🐰 '+trays[0].childElementCount+' 个　🐶 '+trays[1].childElementCount+' 个'
  }
  update();speak('split')
}
function town(page=0){
  lessonScreen('🏡 礼仪小镇',()=>go(0))
  const grid=box(document.createElement('div'),4,17,92,62)
  grid.className='activityGrid vocabulary town'
  const start=page*10
  explore.scenes.slice(start,start+10).forEach(([icon,q],k)=>{
    const i=start+k
    grid.append(button(icon+'\n'+q,0,0,0,0,()=>situation(i),'tile vocab'))
  })
  button(page?'◀ 前 10 个':'更多礼仪 ▶',4,83,27,12,()=>town(1-page),'tab')
  button('🌈 心情小屋',33,83,34,12,feelings,'active')
  button('🎁 收到礼物',69,83,27,12,()=>go(5),'tab')
  speak('kind')
}
function feelings(){
  menu('🌈 心情小屋',explore.feelings.map(([icon,name],i)=>[icon,name,()=>feeling(i)]),()=>town(),'feel')
}
function feeling(i){
  const [icon,name,story,a,b,care]=explore.feelings[i]
  lessonScreen('心情小屋 · '+name,feelings)
  const say=(j,next)=>speak('feel'+i+'-'+j,next)
  const hear=()=>say(0,()=>speak('feelTalk',()=>say(1,()=>say(2))))
  const card=button(icon+'\n'+story,5,17,90,32,hear,'tile situation')
  const reset=()=>feeling(i)
  const choices=[a,b].map((phrase,j)=>button('🔊 '+phrase,5+46*j,53,44,25,()=>{
    choices.forEach(el=>el.classList.remove('heard'))
    choices[j].classList.add('heard')
    card.textContent=icon+'\n'+care
    card.setAttribute('aria-label',care)
    card.onclick=()=>say(3)
    say(j+1,()=>say(3))
  },'tile phrase'))
  button('再听故事',5,83,40,12,reset,'')
  button('换个心情',50,83,45,12,feelings,'active')
  hear()
}
function situation(i){
  const [icon,q,a,b,why]=explore.scenes[i]
  lessonScreen('你会怎么做？ · '+(i+1)+' / '+explore.scenes.length,()=>town(Math.floor(i/10)))
  const ask=()=>speak('ask'+i,()=>speak('line'+i+'-0',()=>speak('line'+i+'-1')))
  const scene=button(icon+'\n🔊 '+q,6,18,88,37,ask,'tile situation')
  ;[a,b].forEach((label,j)=>{
    const option=button(label,5+46*j,60,44,21,()=>{
      const ok=j===i%2
      respond(option,'礼仪 · '+q,ok)
      if(!ok)return
      busy=true
      scene.textContent=icon+'\n'+why
      afterSpeech('line'+i+'-2',()=>win(()=>situation(i),()=>i+1===explore.scenes.length?town():situation(i+1)))
    },'tile phrase')
    button('🔊 听一听',8+46*j,84,38,12,()=>speak('line'+i+'-'+j),'active')
  })
  ask()
}

// From a picture to its character, a familiar word and a sentence.
function wordLesson(groupIndex,index){
  const [name,cards]=explore.groups[groupIndex]
  const [icon,c,word,sentence]=cards[index]
  lessonScreen(name+' · '+(index+1)+' / '+cards.length,()=>wordShelf(groupIndex))
  record('识字 · '+c)
  game.classList.add('wordLesson')
  const illustration=button(icon,5,18,42,59,show,'tile magicIcon')
  button('🔊 '+c+' · '+word,50,18,45,24,()=>speak('pic'+c),'active wordTitle')
  button('🔊 '+sentence,50,46,45,31,()=>speak('sentence'+c),'tile sentence')
  illustration.setAttribute('aria-label','图画变汉字 '+c)
  function show(){
    if(typeof characters==='undefined')return loadCourseData('characters',show)
    const asText=illustration.classList.toggle('asText')
    if(!asText){
      illustration.textContent=icon
      speak('magic')
      return
    }
    const paths=characters[c][1]
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','-4 -4 108 108')
    const duration=Math.min(370,2500/paths.length)
    paths.forEach((points,n)=>{
      const line=document.createElementNS(svg.namespaceURI,'polyline')
      line.setAttribute('points',points.join(' '))
      line.setAttribute('stroke-width',paths.length<6?7:4)
      line.style.animationDelay=n*duration+'ms'
      line.style.animationDuration=duration+'ms'
      svg.append(line)
    })
    illustration.textContent=''
    illustration.append(svg)
    speak('pic'+c,()=>speak('sentence'+c))
  }
  button('◀ 上一张',4,83,26,12,()=>wordLesson(groupIndex,(index+cards.length-1)%cards.length),'')
  button('✏️ 写一写',33,83,34,12,()=>{
    sequence=cards.map(card=>card[1])
    learn(index,i=>wordLesson(groupIndex,i))
  },'')
  button('下一张 ▶',70,83,26,12,()=>wordLesson(groupIndex,(index+1)%cards.length),'active')
  speak('pic'+c,()=>speak('sentence'+c))
}
function lifeMenu(){
  menu('🎧 生活英语',explore.englishScenes.map(([icon,name],i)=>[icon,name,()=>life(i)]),englishShelf,'scene')
}
function life(i,j=0){
  const [icon,title,theme,...steps]=explore.englishScenes[i]
  const [phrase,cn,word]=steps[j]
  const cards=topics.find(([name])=>name===theme)[1]
  const goal=cards.find(row=>row[1]===word)
  const options=shuffled([goal,...shuffled(cards.filter(row=>row!==goal)).slice(0,progress.level+1)])
  lessonScreen(icon+' '+title+' · '+(j+1)+' / 3',lifeMenu)
  const listen=()=>speak('do'+i+'-'+j)
  button('🔊 '+phrase,5,18,90,19,listen,'active request')
  const translate=button(progress.level===0?cn:'💡 看中文提示',10,40,80,12,()=>{
    translate.textContent=cn;listen()
  },'')
  options.forEach(([pic,w],idx)=>{
    const width=92/options.length
    const b=button(pic,5+idx*width,58,width-2,34,()=>{
      respond(b,'英语 · '+word,w===word)
      if(w!==word)return
      busy=true;translate.textContent=cn+'  ✓ '+word
      b.classList.add('delivered')
      afterSpeech('en-'+word,()=>j===2?win(()=>life(i),lifeMenu):life(i,j+1))
    },'tile choice')
  })
  listen()
}

function isDue(k){
  const item=progress.items[k]
  return item.due?item.due<=Date.now():item.review
}
function reviewItems(){
  const due=k=>progress.items[k].due||0
  return Object.keys(progress.items).filter(key=>{
    const [area,value]=key.split(' · ')
    if(area==='识字')return explore.groups.some(([,cards])=>cards.some(c=>c[1]===value))
    if(area==='英语')return !!narration['en-'+value]
    if(area==='听音')return !!narration[value]&&(allChars.includes(value)||counts.includes(Number(value)))
    return area==='算术'&&/^\d{1,2}[+−]\d{1,2}$/.test(value)
  }).sort((a,b)=>due(a)-due(b))
}
function reviewLesson(back){
  const keys=reviewItems()
  const due=keys.filter(isDue)
  const list=(due.length?due:shuffled(keys)).slice(0,3+progress.level)
  console.assert(list.length<=5&&new Set(list).size===list.length)
  if(!list.length){
    menu('先认识几个新朋友吧',[['🌈','看图识字',pictureWords],['🎧','生活英语',lifeMenu],['🍎','数字城堡',()=>numShelf()]],back,'review')
    return
  }
  function round(i){
    const key=list[i],[area,value]=key.split(' · ')
    let prompt='听一听',answer=value,pool,voice=value
    if(area==='识字'){
      const cards=explore.groups.find(([,row])=>row.some(c=>c[1]===value))[1]
      prompt=cards.find(c=>c[1]===value)[0]
      pool=cards.map(c=>c[1]);voice='photo'
    }else if(area==='英语'){
      const cards=topics.find(([,row])=>row.some(c=>c[1]===value))?.[1]||alphabet
      pool=cards.map(c=>c[0]);answer=cards.find(c=>c[1]===value)[0];voice='en-'+value
    }else if(area==='算术'){
      const [a,b]=value.split(/[+−]/).map(Number)
      answer=String(value.includes('+')?a+b:a-b)
      pool=counts.slice(0,11).map(String);prompt=value+' = ?';voice='pick'
    }else pool=allChars.includes(value)?starter.flatMap(([,str])=>[...str]):counts.map(String)
    lessonScreen('🌱 温习一下 · '+(i+1)+' / '+list.length,back)
    const listen=()=>speak(voice)
    const task=button('🔊 '+prompt,10,20,80,26,listen,'active request')
    const options=shuffled([answer,...shuffled(pool.filter(x=>x!==answer)).slice(0,progress.level?2:1)])
    const width=92/options.length
    let missed=false
    options.forEach((x,j)=>{
      const b=button(x,5+j*width,53,width-2,35,()=>{
        record(key,x===answer,true,missed)
        if(x!==answer){
          missed=true;hint('再试一试');speak('try',listen);return
        }
        b.classList.add('heard')
        task.textContent=area==='算术'?value+' = '+answer:area==='英语'?value:'答对了！'
        afterSpeech(area==='识字'?'pic'+value:'right',()=>i+1<list.length?round(i+1):win(()=>reviewLesson(back),back))
      },'tile choice')
    })
    listen()
  }
  round(0)
}

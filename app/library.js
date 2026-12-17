// Only the APK splits these two large data sets into local scripts.
function loadCourseData(name,open){
  if(busy)return
  busy=true
  const script=document.createElement('script')
  script.src=name+'.js'
  script.onload=()=>{busy=false;open()}
  script.onerror=()=>{busy=false;hint('课本加载失败，请再试一次')}
  document.head.append(script)
}
const counts=Array.from({length:101},(_,i)=>i)
let bookTab=0,bookPage=0,group=0,lessonPage=0,numberGroup=0
let sequence=allChars
// Rotate short feedback without changing the pronunciation of teaching material.
const reactions={
  right:[narration.right,voices[21],narration.praise1,narration.praise2,narration.praise3],
  try:[narration.try,narration.hint1,narration.hint2],
  celebrate:[voices[20],narration.star1,narration.star2]
}
function speak(key,next){
  stopSound()
  if(!sound){hint('声音已关闭，可在家长中心打开');return}
  const missing=()=>hint('请在系统中安装中文语音')
  const options=Object.prototype.hasOwnProperty.call(reactions,key)?reactions[key]:null
  if(options||narration[key]){
    audio.onended=next||null
    audio.src=options?options[0]:narration[key]
    if(options)options.push(options.shift())
    audio.play().catch(e=>{if(e.name!=='AbortError')missing()})
  }else if(window.IslandVoice){
    if(!IslandVoice.read(key))missing()
  }else if(window.speechSynthesis){
    const voice=new SpeechSynthesisUtterance(key)
    voice.lang='zh-CN';voice.rate=.75
    voice.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))missing()}
    speechSynthesis.speak(voice)
  }else missing()
}
function afterSpeech(key,next){
  busy=true
  document.querySelector('#hint')?.remove()
  function advance(){
    clearTimeout(timer)
    audio.onended=null
    timer=setTimeout(next,250)
  }
  timer=setTimeout(advance,sound?7500:950)
  if(sound)speak(key,advance)
}
function lessonScreen(title,back){
  clearTimeout(timer);stopSound();busy=false
  game.textContent=''
  game.className='library'
  button('←',3,3,10,10,back,'').id='lessonBack'
  badge(title,16,3,68,10)
  button('🏠',87,3,10,10,()=>go(0),'')
}
function tab(label,x,y,w,selected,fn){
  return button(label,x,y,w,9,fn,selected?'active tab':'tab')
}
function pagination(index,total,change){
  if(index>0)button('◀ 上一页',5,86,25,10,()=>change(index-1),'')
  badge((index+1)+' / '+total,36,86,28,10)
  if(index+1<total)button('下一页 ▶',70,86,25,10,()=>change(index+1),'active')
}
function search(placeholder,fn){
  const el=document.createElement('input')
  el.placeholder=el.ariaLabel=placeholder
  el.maxLength=20
  el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)fn(el.value.trim())}
  box(el,game.classList.contains('characters')?30:20,16,game.classList.contains('characters')?36:46,9)
  tab('查找',68,16,15,true,()=>fn(el.value.trim()))
}
function charShelf(g=group,n=lessonPage){
  group=g;lessonPage=n
  const full=g===8
  lessonScreen(full?'📚 常用汉字 · 3500 字':'🏯 汉字王国 · 启蒙 128 字',()=>go(0))
  game.classList.add('characters')
  button('🖼 看图识字',3,16,25,9,pictureWords,'tab')
  search('输入一个汉字',value=>{
    const i=allChars.indexOf(value)
    if(i<0){hint('请输入字表中的一个字');return}
    group=8;lessonPage=Math.floor(i/16);sequence=allChars;learn(i)
  })
  ;[...starter.map(row=>row[0]),'全部'].forEach((name,i)=>tab(name,3+i*10.5,28,9.6,i===g,()=>charShelf(i,0)))
  sequence=full?allChars:[...starter[g][1]]
  sequence.slice(n*16,n*16+16).forEach((char,i)=>{
    button(char,3+i%8*11.9,40+Math.floor(i/8)*22,10.6,19,()=>learn(n*16+i),'tile han')
  })
  if(full)pagination(n,Math.ceil(sequence.length/16),j=>charShelf(g,j))
  else button('🎧 听音找字',30,86,40,10,()=>quiz(sequence,()=>charShelf()),'active')
}
function learn(i,fromWord){
  if(typeof characters==='undefined')return loadCourseData('characters',()=>learn(i,fromWord))
  const back=()=>fromWord?fromWord(i):charShelf()
  const write=j=>learn(j,fromWord)
  const c=sequence[i], [pin,paths]=characters[c]
  if(!fromWord&&group===8)lessonPage=Math.floor(i/16)
  lessonScreen('✍️ 写一写 · '+paths.length+' 笔',back)
  record('描红 · '+c)
  game.classList.add('writing')
  const voice=narration[c]?c:fromWord?'pic'+c:c
  const card=button(pin+'\n'+c+'\n🔊',4,27,20,46,()=>speak(voice),'word')
  card.setAttribute('aria-label','听读音 '+c)
  button('重写',79,31,17,11,()=>write(i),'writeAction')
  button('看笔顺',79,47,17,11,()=>demo(),'writeAction')
  button('选字',79,63,17,11,back,'writeAction')
  if(i>0)button('◀ 上一个',4,86,23,10,()=>write(i-1),'')
  if(i<sequence.length-1)button('下一个 ▶',73,86,23,10,()=>write(i+1),'active')
  const progress=badge('第 1 笔',34,86,32,10)
  const demo=trace(paths,progress,()=>win(()=>write(i),i+1<sequence.length?()=>write(i+1):back))
  speak(voice)
}
function numShelf(g=numberGroup){
  numberGroup=g
  lessonScreen('🏰 数字城堡 · 0 到 100',()=>go(0))
  button('🍎 摘苹果',3,17,21,11,()=>go(2),'')
  button('加减法',26,17,21,11,mathShelf,'active')
  button('数学思维',49,17,21,11,()=>gamesMenu(thinking),'active')
  button('🎧 听音找数',72,17,25,11,()=>quiz(counts.slice(g*10,g===9?101:g*10+10),()=>numShelf()),'active')
  for(let k=0;k<10;k++){
    tab(k*10+'–'+(k===9?100:k*10+9),4+k%5*18.5,32+Math.floor(k/5)*10.5,17,k===g,()=>numShelf(k))
  }
  counts.slice(g*10,g===9?101:g*10+10).forEach((n,i)=>{
    button(String(n),4+i%5*18.5,55+Math.floor(i/5)*14,17,12,()=>numberCard(n),'tile')
  })
}
function numberCard(n){
  numberGroup=Math.min(9,Math.floor(n/10))
  lessonScreen('数一数 · 一行十颗',()=>numShelf())
  record('数字 · '+n)
  const digits='零一二三四五六七八九'
  const cn=n===100?'一百':n<10?digits[n]:(n<20?'':digits[Math.floor(n/10)])+'十'+(n%10?digits[n%10]:'')
  button(n+'\n🔊',5,24,30,37,()=>speak(n),'number')
  badge(cn,5,65,30,11)
  game.classList.add('counting')
  const dots=box(document.createElement('div'),39,17,55,65)
  dots.className='dots'
  for(let j=0;j<100;j++){
    const dot=document.createElement('i')
    if(j<n)dot.className=Math.floor(j/10)%2?'lit':'lit mint'
    dots.append(dot)
  }
  if(n)button('◀ 少一个',4,86,25,10,()=>numberCard(n-1),'')
  badge(Math.floor(n/10)+' 个十 · '+n%10+' 个一',31,86,38,10)
  if(n<100)button('多一个 ▶',71,86,25,10,()=>numberCard(n+1),'active')
  speak(n)
}
function quiz(list,back,round=0){
  const pool=list.slice(),pick=()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]
  const choices=[pick(),pick(),pick()],answer=choices[Math.floor(Math.random()*3)]
  lessonScreen('听一听，找一找 · '+(round+1)+' / 3',back)
  button('🔊 再听一次',31,22,38,14,()=>speak(answer),'active')
  choices.forEach((c,i)=>button(String(c),6+i*30,45,27,33,()=>{
    record('听音 · '+answer,c===answer)
    if(c!==answer){hint('再听一遍吧');speak(answer);return}
    if(round===2)win(()=>quiz(list,back),back)
    else afterSpeech('right',()=>quiz(list,back,round+1))
  },'tile choice'))
  speak(answer)
}
function storyShelf(t=bookTab,n=bookPage){
  bookTab=t;bookPage=n
  lessonScreen('📚 故事森林',()=>go(0))
  ;['格林童话','中国故事','玩故事','亲子共读'].forEach((name,i)=>tab(name,3+i*23.7,16,22.8,i===t,()=>storyShelf(i,0)))
  if(t===2){
    const back=()=>storyShelf()
    button('🐘 帮曹冲称大象',5,31,90,18,()=>weigh(back),'active')
    button('🖼️ 排一排 · 随机故事',5,54,90,17,()=>{
      const id=Math.floor(Math.random()*stories.length)
      retell(id,()=>readStory(id))
    },'tile')
    button('🎁 小熊的生日',5,76,90,17,()=>go(4),'tile')
    speak('shelfPlay')
    return
  }
  if(t===3){
    button('🐻 小熊的生日 · 互动故事',12,32,76,14,()=>go(4),'tile')
    button('家长书架 · 格林全集导读 211 篇',12,52,76,13,()=>{
      modal('部分原文含惊吓和暴力情节<br>请家长先读，再选择适合的篇目',[['返回',()=>{}],['家长阅读',()=>archive()]])
    },'')
    button('内容来源与许可',26,71,48,11,()=>textPage('内容来源与许可',credits,()=>storyShelf()),'')
    return
  }
  const list=stories.map((s,i)=>i).filter(i=>Boolean(stories[i][0])===(t===0))
  list.slice(n*6,n*6+6).forEach((id,i)=>{
    const tile=button(stories[id][2],4+i%2*47,29+Math.floor(i/2)*18,45,15,()=>readStory(id),'tile storyTile cover')
    tile.prepend(picture(id,0))
  })
  pagination(n,Math.ceil(list.length/6),j=>storyShelf(t,j))
}
function picture(id,j){
  const src=pictures[id-id%3]
  const frame=document.createElement('span')
  frame.className='scene'
  const img=document.createElement('img')
  img.src=src;img.alt='';img.draggable=false
  img.style.left=(-1-102*j)+'%'
  // The middle row of sheet 45 ends at y=650 instead of y=683.
  const [y,end]=id===46?[340,650]:id===47?[650,1024]:[id%3*1024/3,(id%3+1)*1024/3]
  const scale=100/(end-y-10)
  img.style.height=1024*scale+'%'
  img.style.top=-(y+5)*scale+'%'
  frame.append(img)
  return frame
}
function guideBear(x,y){
  const bear=box(document.createElement('div'),x,y,10,11)
  bear.className='bear'
  bear.innerHTML='<i></i><i></i><b></b><span>🌱</span>'
  bear.setAttribute('aria-hidden','true')
}
function readStory(id,j=0,auto=false){
  const [,,title,...pages]=stories[id]
  lessonScreen(title+'  ·  '+(j+1)+' / 4',()=>storyShelf())
  record('绘本 · '+title)
  game.classList.add('reading')
  const read=()=>speak('s'+id+'-'+j,()=>{
    if(auto&&j<3)readStory(id,j+1,true)
  })
  const art=picture(id,Math.min(2,j))
  const panel=button('重听本页',4,17,54,49,read,'hot painting')
  panel.append(art)
  guideBear(60,19)
  const toggle=button(j===3?'一起想一想':auto?'Ⅱ 停止连读':'▶ 连续听',73,18,23,11,()=>{
    if(j===3||!sound){read();return}
    if(auto){auto=false;stopSound();toggle.textContent='▶ 连续听'}
    else {auto=true;toggle.textContent='Ⅱ 停止连读';read()}
  },'active tab')
  button(pages[j],60,32,36,48,read,'pageText')
  const elephant=id===40&&j<3
  const resume=()=>readStory(id,j)
  button(elephant?'🐘 称大象':'🖼️ 排图讲故事',5,69,52,11,()=>elephant?weigh(resume):retell(id,resume),'storyAction')
  if(j)button('◀ 上一页',4,85,23,11,()=>readStory(id,j-1,auto),'')
  button('🔊 再听一遍',33,85,34,11,read,'')
  button(j===3?'读完啦 ★':'下一页 ▶',73,85,23,11,()=>j===3?win(()=>readStory(id),()=>storyShelf()):readStory(id,j+1,auto),'active')
  read()
}
function archive(n=0,term=''){
  if(typeof grimm==='undefined')return loadCourseData('grimm',()=>archive(n,term))
  const found=grimm.map(([title],i)=>i).filter(i=>(names[i]+grimm[i][0]).toLowerCase().includes(term.toLowerCase()))
  lessonScreen('家长书架 · 中文导读与英文原文 '+found.length+' 篇',()=>storyShelf())
  search(term||'中英文篇名，留空看全部',v=>archive(0,v))
  found.slice(n*8,n*8+8).forEach((i,k)=>{
    button((i+1)+' · '+names[i],4+k%2*47,29+Math.floor(k/2)*13.5,45,12,()=>textPage(names[i],summaries[i]+'\n\n中文导读与英文原文 · '+grimm[i].join('\n\n'),()=>archive(n,term)),'tile storyTile')
  })
  if(found.length)pagination(n,Math.ceil(found.length/8),j=>archive(j,term))
  else badge('没有找到，换个词试试',21,46,58,12)
}
function textPage(title,body,back){
  lessonScreen(title,back)
  const el=box(document.createElement('div'),4,16,92,80)
  el.className='textPage';el.textContent=body;el.tabIndex=0
}

function shuffled(list){
  const copy=list.slice()
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[copy[i],copy[j]]=[copy[j],copy[i]]
  }
  return copy
}
function englishShelf(){
  lessonScreen('🎡 英语乐园',()=>go(0))
  button('🔤 A – Z',4,17,24,13,()=>cardsFor(8),'active')
  button('🎧 生活英语',30,17,37,13,lifeMenu,'active')
  button('🍎 水果游戏',69,17,27,13,()=>go(3),'')
  game.classList.add('topics')
  topics.forEach(([name,cards],i)=>{
    button(cards[0][0]+'\n'+name,4+i%4*23.5,35+Math.floor(i/4)*30,21.5,26,()=>cardsFor(i),'tile topic')
  })
  speak('en')
}
function cardsFor(group,n=0){
  const letters=group===8
  const start=[0,6,11,16,21,26]
  const list=letters?alphabet.slice(start[n],start[n+1]):topics[group][1]
  lessonScreen(letters?'字母乐园 · '+(n+1)+' / 5':topics[group][0]+' · 点一点听发音',englishShelf)
  game.classList.add('cards')
  list.forEach(([icon,word,cn],i)=>{
    const card=button(letters?icon:icon+'\n'+word+'\n'+cn,4+i%3*31,17+Math.floor(i/3)*32,29,29,()=>{
      game.querySelector('.heard')?.classList.remove('heard')
      record('英语 · '+word)
      card.classList.add('heard')
      speak('en-'+word)
    },letters?'tile choice':'tile flashcard')
    card.ariaLabel=word+' '+cn
  })
  if(letters&&n)button('◀ 上一组',4,85,24,11,()=>cardsFor(group,n-1),'')
  if(letters&&n<4)button('下一组 ▶',72,85,24,11,()=>cardsFor(group,n+1),'')
  button(letters?'🎧 听音找字母':'🎧 听音找图',30,85,40,11,()=>englishRound(shuffled(list),()=>cardsFor(group,n)),'active')
}
function englishRound(list,back,i=0){
  const target=list[i]
  const options=shuffled([target,...shuffled(list.filter(c=>c!==target)).slice(0,2)])
  lessonScreen('听一听，找一找 · '+(i+1)+' / '+list.length,back)
  guideBear(14,23)
  const listen=()=>speak('en-'+target[1])
  button('🔊 再听一次',29,21,42,14,listen,'active')
  options.forEach((card,k)=>{
    const b=button(card[0],4+k*31,42,29,33,()=>{
      record('英语 · '+target[1],card===target)
      if(card!==target){hint('仔细听，再试试');speak('listen',listen);return}
      b.classList.add('heard')
      badge(target[1]+'  '+target[2],26,82,48,13)
      afterSpeech('right',()=>i+1===list.length?win(()=>englishRound(shuffled(list),back),back):englishRound(list,back,i+1))
    },'tile choice')
    b.ariaLabel=card[1]
  })
  listen()
}
function mathShelf(){
  lessonScreen('🍎 小熊的苹果店',()=>numShelf())
  guideBear(45,20)
  ;[5,10].forEach((limit,j)=>{
    for(const minus of [false,true]){
      button(limit+' 以内\n'+(minus?'− 减法':'＋ 加法'),minus?52:7,36+j*29,41,24,()=>mathRound(limit,minus),'tile topic')
    }
  })
  speak('math')
}
function mathRound(limit,minus,round=0){
  const rand=max=>1+Math.floor(Math.random()*max)
  const a=minus?rand(limit):rand(limit-1)
  const b=rand(minus?a:limit-a)
  const answer=minus?a-b:a+b
  console.assert(answer>=0&&answer<=limit)
  const task=minus?'minus':'plus'
  lessonScreen(limit+' 以内'+(minus?'减':'加')+'法 · '+(round+1)+' / 5',mathShelf)
  guideBear(6,18)
  const equation=badge(a+(minus?' − ':' ＋ ')+b+' = ?',20,16,39,13)
  let moved=0
  const prompt=button('',61,16,35,13,()=>speak(moved===b?'pick':task),'active tab')
  game.classList.add('arithmetic')
  const tray=box(document.createElement('div'),5,33,90,35)
  tray.className='tray'
  function update(){
    prompt.textContent='🔊 '+(moved===b?'选答案':(minus?'再拿走 ':'再放入 ')+(b-moved)+' 个')
  }
  function move(el){
    if(el.disabled||moved===b)return
    moved++
    el.disabled=true
    el.className=minus?'fruit removed':'fruit placed'
    update()
    if(moved<b)return
    game.querySelector('.instruction').remove()
    tray.querySelectorAll('button').forEach(item=>{item.disabled=true;item.classList.remove('ready')})
    speak('pick')
    const others=shuffled(counts.slice(0,limit+1).filter(n=>n!==answer))
    shuffled([answer,...others.slice(0,2)]).forEach((v,k)=>{
      const option=button(String(v),10+k*28,74,24,20,()=>{
        record('算术 · '+a+(minus?'−':'+')+b,v===answer)
        if(v!==answer){hint('再数一数吧');speak('again');return}
        equation.textContent=equation.textContent.replace('?',String(answer))
        option.classList.add('heard')
        afterSpeech('right',()=>round===4?win(()=>mathRound(limit,minus),mathShelf):mathRound(limit,minus,round+1))
      },'tile choice')
    })
  }
  for(let i=0;i<(minus?a:a+b);i++){
    const canMove=minus||i>=a
    const apple=document.createElement('button')
    apple.className='fruit'+(canMove?' ready':'')+(canMove&&!minus?' waiting':'')
    apple.textContent='🍎'
    apple.disabled=!canMove
    apple.ariaLabel=canMove?(minus?'拿走苹果':'放入苹果'):'已有苹果'
    apple.onclick=()=>move(apple)
    tray.append(apple)
  }
  update()
  badge(minus?'点苹果，拿走一些':'点虚线里的苹果，把它们放进来',13,76,74,13).classList.add('instruction')
  speak(task)
}
function retell(id,back){
  const title=stories[id][2]
  lessonScreen(title+' · 排一排',back)
  game.classList.add('retelling')
  const order=shuffled([0,1,2])
  if(order.every((n,i)=>n===i))order.push(order.shift())
  let step=0,missed=false
  const prompt=button('🔊 按顺序点图，先发生了什么？',5,17,90,12,()=>{
    if(step===3)speak('retellDone')
    else speak('retell')
  },'active')
  const strip=box(document.createElement('div'),4,33,92,43)
  strip.className='sequenceStrip'
  const answer=()=>speak('s'+id+'-'+Math.min(2,step))
  const clue=button('🔊 听线索',5,82,42,13,answer,'')
  const again=button('📖 回到绘本',53,82,42,13,back,'')
  order.forEach(j=>{
    const b=button('故事图片',0,0,0,0,()=>{
      if(step===3){speak('s'+id+'-'+j);return}
      if(j<step){speak('s'+id+'-'+j);return}
      if(j!==step){
        if(!missed)record('故事排序 · '+title,false)
        missed=true
        b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')
        hint('听听提示，再找一找')
        speak('retellHint',answer)
        return
      }
      document.querySelector('#hint')?.remove()
      b.classList.add('heard')
      b.lastChild.textContent=['① 开始','② 后来','③ 最后'][step++]
      if(step<3){
        prompt.textContent=step===1?'🔊 接下来呢？':'🔊 最后发生了什么？'
        speak('right')
        return
      }
      for(const card of strip.children)card.style.order=card.dataset.page
      prompt.textContent='🔊 看着图，把故事讲给家人听吧！'
      clue.textContent='↻ 重新排'
      clue.setAttribute('aria-label',clue.textContent)
      clue.onclick=()=>retell(id,back)
      again.textContent='讲完啦 ★'
      again.setAttribute('aria-label',again.textContent)
      again.onclick=()=>{if(!busy)win(()=>retell(id,back),()=>storyShelf())}
      record('故事排序 · '+title,true)
      speak('retellDone')
    },'tile orderCard')
    b.textContent=''
    b.dataset.page=j
    const label=document.createElement('span')
    label.textContent='？'
    b.append(picture(id,j),label)
    strip.append(b)
  })
  speak('retell')
}
function weigh(back){
  lessonScreen('曹冲称象 · 水面到哪里？',back)
  const target=3+progress.level
  game.classList.add('weighing')
  let stage=0,count=0
  const messages=['weighStart','weighMark','weighLeave','weighLoad']
  const prompt=button('',4,16,92,12,()=>speak(messages[stage]),'active')
  const river=box(document.createElement('div'),4,31,92,45)
  river.className='river'
  river.innerHTML='<div class="bank"></div><div class="skiff"><div class="load"></div><div class="hull"></div><div class="mark"></div></div><div class="water"></div><div class="waterline"></div>'
  const ship=river.querySelector('.skiff'),mark=river.querySelector('.mark')
  const cargo=river.querySelector('.load')
  // The hull translates with load. Its painted mark stays fixed to the hull.
  mark.style.top=(70-41-target*3.2)/37*100+'%'
  function update(){
    const elephant=stage===1||stage===2
    const weight=elephant?target:count
    ship.style.top=(41+weight*3.2)+'%'
    mark.hidden=stage<2
    cargo.classList.toggle('elephant',elephant)
    cargo.textContent=elephant?'🐘':''
    for(let i=0;i<count;i++)cargo.append(document.createElement('i'))
    prompt.textContent='🔊 '+['请大象上船','在船边标出水面的位置','请大象回到岸上','放石头，红线碰到水面就停 · '+count+' 块'][stage]
    console.assert(count>=0&&count<=target+2)
  }
  const act=button('🐘 大象上船',22,81,56,14,()=>{
    if(stage===3)return
    stage++
    update()
    speak(messages[stage])
    if(stage<3){
      act.textContent=stage===1?'🖍️ 画红线':'🐘 大象上岸'
      act.setAttribute('aria-label',act.textContent)
      return
    }
    act.remove()
    const less=button('− 拿回',4,81,26,14,()=>move(-1),'')
    const more=button('＋ 放石头',32,81,35,14,()=>move(1),'active')
    function move(delta){
      count+=delta
      less.disabled=count===0
      more.disabled=count===target+2
      stopSound()
      document.querySelector('#hint')?.remove()
      update()
    }
    less.disabled=true
    button('停！',69,81,27,14,()=>{
      const ok=count===target
      record('故事互动 · 曹冲称象',ok)
      if(!ok){
        hint(count<target?'红线还在水面上方，再放一块':'红线在水下，拿回一块')
        speak(count<target?'weighMore':'weighLess')
        return
      }
      ship.classList.add('balanced')
      prompt.textContent='红线和水面对齐了！石头和大象一样重。'
      afterSpeech('weighDone',()=>win(()=>weigh(back),back))
    },'stopBoat')
  },'active')
  update()
  speak(messages[stage])
}

// Each work has a spoken title, a parent-child prompt, then one clip per line.
function verseHome(){
  lessonScreen('古诗国学 · 诗词与蒙学',()=>go(0))
  game.classList.add('ink')
  const grid=box(document.createElement('div'),5,17,90,77)
  grid.className='activityGrid verseGrid'
  const categories=[...new Set(classics.map(v=>v.category))]
  categories.forEach((name,i)=>{
    const group=classics.filter(v=>v.category===name)
    const b=button(name,0,0,0,0,()=>primers[name]?primerList(name):verseList(group),'tile')
    const art=document.createElement('span')
    art.textContent=['🌕','🌺','🚣','🪁','🌱','🏠','🌏','🎶'][i]
    b.prepend(art)
    const count=document.createElement('small')
    count.textContent=primers[name]?'全本 · '+primers[name].length+' 节':group.length+' 篇'
    b.append(count)
    grid.append(b)
  })
  speak('verseHome')
}
function primerList(name,p=0){
  const book=primers[name]
  const savedIndex=progress.bookmarks?.[name]
  const resume=Number.isInteger(savedIndex)&&book[savedIndex]?savedIndex:0
  lessonScreen(name+' · 全本目录',verseHome)
  game.classList.add('ink')
  button('📖 亲子选读',5,16,36,10,()=>verseList(classics.filter(v=>v.category===name),0,p),'')
  button(resume?'▶ 续读第 '+(resume+1)+' 节':'▶ 从头读',44,16,51,10,()=>verseRead(book[resume],book),'active')
  const grid=box(document.createElement('div'),5,29,90,53)
  grid.className='activityGrid primerIndex'
  book.slice(p*12,p*12+12).forEach((v,j)=>{
    const index=p*12+j
    const b=button((index+1)+'　'+v.source,0,0,0,0,()=>verseRead(v,book),index===savedIndex?'tile active':'tile')
    grid.append(b)
  })
  pagination(p,Math.ceil(book.length/12),n=>primerList(name,n))
}
function verseList(group,p=0,from=0){
  const name=group[0].category
  lessonScreen(name+(primers[name]?' · 亲子选读':' · 选一篇'),primers[name]?()=>primerList(name,from):verseHome)
  game.classList.add('ink')
  const grid=box(document.createElement('div'),5,17,90,65)
  grid.className='activityGrid verseGrid titles'
  group.slice(p*6,p*6+6).forEach(v=>{
    const b=button(v.title,0,0,0,0,()=>verseRead(v,group,false,from),'tile')
    const art=document.createElement('span')
    art.textContent=v.icon
    b.prepend(art)
    const info=document.createElement('small')
    info.textContent=(progress.items['诗文 · '+v.title]?.yes?'★ ':'')+v.source
    b.append(info)
    grid.append(b)
  })
  pagination(p,Math.ceil(group.length/6),n=>verseList(group,n))
}
function verseRead(v,group,continuous=false,from=0){
  const index=group.indexOf(v),key='verse'+v.id+'-',label='诗文 · '+v.title
  const full=group===primers[v.category]
  const back=()=>full?primerList(v.category,Math.floor(index/12)):verseList(group,Math.floor(index/6),from)
  const again=()=>verseRead(v,group,false,from)
  lessonScreen(full?v.title+' / '+group.length:v.icon+' '+v.title,back)
  game.classList.add('ink')
  if(full){
    game.classList.add('primer')
    if(!progress.bookmarks)progress.bookmarks={}
    progress.bookmarks[v.category]=index
  }
  record(label)
  const sheet=box(document.createElement('div'),5,17,54,65)
  sheet.className='paper'
  const by=document.createElement('small')
  by.textContent=v.source
  sheet.append(by)
  const rows=v.lines.map((line,i)=>{
    const b=button(line,0,0,0,0,()=>read(i,false),'verseLine')
    sheet.append(b)
    return b
  })
  const next=()=>full&&index===group.length-1?back():verseRead(group[(index+1)%group.length],group,false,from)
  let chain
  if(full){
    if(index>0)button('← 上一节',5,72,27,10,()=>verseRead(group[index-1],group),'')
    chain=button('▷ 连续听',36,72,28,10,()=>{
      if(running===chain){stopSound();return}
      continuous=true
      read(0,true)
    },'')
    chain.removeAttribute('aria-label')
    button(index===group.length-1?'读完啦':'下一节 →',68,72,27,10,next,'')
  }else{
    const prompt=button(v.note,62,17,33,45,()=>speak(key+1),'verseNote')
    const tag=document.createElement('span')
    tag.textContent='🔊 亲子聊一聊'
    prompt.prepend(tag)
    button('下一篇 →',62,66,33,15,next,'nextVerse')
  }
  const listenLabel=full?'▶ 听本节':'▶ 听全文'
  const listen=button(listenLabel,5,85,28,11,()=>{
    if(running===listen){stopSound();return}
    continuous=false
    read(full?0:-1,true)
  },'active')
  const echo=button('🗣 跟读',36,85,28,11,()=>running===echo?stopSound():read(0,true,true),'')
  button('接下一句 ▶',67,85,28,11,()=>verseGame(v,again,next),'active')
  let running=null
  sheet.stopReading=clearReading
  listen.removeAttribute('aria-label')
  echo.removeAttribute('aria-label')
  function clearReading(){
    clearTimeout(timer)
    running=null
    if(chain)chain.textContent='▷ 连续听'
    listen.textContent=listenLabel
    echo.textContent='🗣 跟读'
    rows.forEach(b=>b.classList.remove('active'))
  }
  function read(i,all,repeat=false){
    if(!sound){hint('声音已关闭，可在家长中心打开');return}
    speak(key+(i<0?0:i+2),()=>{
      if(repeat)echo.textContent='轮到你啦'
      timer=setTimeout(()=>{
        if(all&&i+1<rows.length)read(i+1,true,repeat)
        else if(all&&!repeat&&continuous&&index+1<group.length)verseRead(group[index+1],group,true)
        else stopSound()
      },repeat?Math.max(1800,audio.duration*1100):280)
    })
    if(i>=0)rows[i].classList.add('active')
    if(all){running=repeat?echo:continuous?chain:listen;running.textContent='■ 停止'}
  }
  if(sound)read(full?0:-1,true)
}
function verseGame(v,again,next){
  lessonScreen(v.title+' · 接下一句',again)
  game.classList.add('ink')
  if(v.lines.some(line=>line.length>9))game.classList.add('longLines')
  const target=1+Math.floor(Math.random()*(v.lines.length-1))
  const key=i=>'verse'+v.id+'-'+(i+2)
  const choices=shuffled([target,...shuffled(v.lines.map((_,i)=>i).filter(i=>i!==target&&i!==target-1)).slice(0,progress.level===2?2:1)])
  const replay=()=>speak(key(target-1))
  button('🔊 '+v.lines[target-1],6,18,88,18,replay,'active verseCue')
  badge('听一听，下一句是哪句？',7,37,86,9)
  choices.forEach((i,n)=>{
    const y=48+n*16
    button('🔊',6,y,15,13,()=>speak(key(i)),'')
    const option=button(v.lines[i],24,y,70,13,()=>{
      record('诗文 · '+v.title,i===target)
      if(i!==target){
        hint('再听听上一句吧')
        if(sound)speak('verseAgain',replay)
        return
      }
      option.classList.add('active')
      afterSpeech(key(i),()=>win(()=>verseGame(v,again,next),next))
    },'verseAnswer')
  })
  if(sound)speak('verseNext',replay)
}

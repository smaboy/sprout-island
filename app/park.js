// A round uses one age setting. All boards can be filled with unit blocks.
function parkRound(level,round){
  const beats=[[0,1,0],[0,1,2,1],[0,2,1,1,2,0]][level]
  return {span:4+level+round%2,goal:2+level+round%2,fruit:round%3,
    beats:beats.map(i=>(i+round)%(level===0?2:3))}
}
function parkMove(mode,plan,placed,value){
  const size=placed.reduce((sum,item)=>sum+item,0)
  if(mode==='bridge'){
    if(size+value>plan.span)return 'long'
    placed.push(value)
    return size+value===plan.span?'ready':'short'
  }
  if(mode==='cargo'){
    if(size===plan.goal)return 'full'
    if(value!==plan.fruit)return 'wrong'
    placed.push(1)
    return size+1===plan.goal?'full':'more'
  }
  if(value!==plan.beats[placed.length])return 'again'
  placed.push(value)
  return placed.length===plan.beats.length?'music':'turn'
}
function parkEngine(){
  return `<svg viewBox="0 0 210 140" aria-hidden="true">
    <g stroke="#673d41" stroke-width="4" stroke-linejoin="round">
    <path d="M20 24h84v87H20z" fill="#ff7650"/>
    <rect x="31" y="34" width="60" height="49" rx="14" fill="#c6faff"/>
    <path d="M12 27Q5 6 31 5h60q27 1 23 22Z" fill="#187f9b"/>
    <g fill="#ffc268"><circle cx="42" cy="55" r="8"/><circle cx="80" cy="55" r="8"/><ellipse cx="61" cy="65" rx="23" ry="18"/></g>
    <path d="M52 62v3m18-3v3m-13 6q4 6 9 0" fill="none" stroke-linecap="round"/>
    <path d="M132 61l-5-33h33l-4 33" fill="#1e8ba1"/>
    <rect x="120" y="19" width="46" height="15" rx="6" fill="#ffbd44"/>
    <rect x="97" y="56" width="84" height="50" rx="18" fill="#19b9a8"/>
    <path d="M116 59v44m34-44v44" stroke="#fff1ad" stroke-width="9"/>
    <circle cx="178" cy="76" r="12" fill="#ffe86e"/>
    <path d="M8 96h175l18 23H8z" fill="#f54f44"/>
    ${[46,100,159].map(x=>'<g class="pWheel"><circle cx="'+x+'" cy="114" r="21" fill="#40506b"/><circle cx="'+x+'" cy="114" r="12" fill="#ffdf69"/><path d="M'+x+' 104v20"/></g>').join('')}</g></svg>`
}
function playPark(){
  stopSound()
  game.className='park'
  const scene=document.createElement('section')
  game.replaceChildren(scene)
  const modes=['bridge','cargo','rhythm'],names=['积木搭桥','火车装货','节拍乐队']
  const pictures=['🍎','🍊','🍇'],marks=['●','▲','★']
  const words={open:'挑一个，开玩啦！',bridge:'挑积木，搭小桥',long:'太长啦，换一块',short:'再搭一块吧',ready:'桥搭好啦！',across:'过桥成功！',cargo:'照车票装水果',wrong:'找一样的水果',more:'还有空位哦',full:'装满啦！',sent:'水果送到啦！',rhythm:'先看小鼓跳一跳',turn:'轮到你啦！',again:'试试亮起的小鼓',music:'合奏成功！',undo:'换个办法吧'}
  let mode='open',plan,placed=[],round=0,phase='play',drag
  const say=tag=>{if(sound&&!document.hidden)speak('park-'+tag)}
  const btn=(cmd,body,cls='',label='')=>'<button data-park="'+cmd+'" class="'+cls+'"'+(label?' aria-label="'+label+'"':'')+'>'+body+'</button>'
  const dots=n=>'<span style="--cells:'+n+'" class="pBlock color'+(n-1)+'">'+Array(n).fill('<i></i>').join('')+'</span>'
  const drum=i=>'<span class="pDrum color'+i+'"><i>'+marks[i]+'</i></span>'
  const total=()=>placed.reduce((a,b)=>a+b,0)
  const ready=()=>mode==='bridge'?total()===plan.span:mode==='cargo'&&placed.length===plan.goal
  function prompt(key){
    scene.querySelector('.pMessage').textContent=words[key]
    say(key)
  }
  function render(key){
    const finish=phase==='done'
    scene.className='parkScene '+mode+' '+phase
    const target=mode==='open'?'游乐场':names[modes.indexOf(mode)]
    let area='',tray='',info=''
    if(mode==='open'){
      area='<div class="parkMenu">'+modes.map((id,i)=>btn(id,'<span>'+[parkEngine()+'<b>🌉</b>','<b>🍊🍎</b>🛒',drum(0)+drum(1)][i]+'</span>'+names[i],'pCard')).join('')+'</div>'
    }else if(mode==='rhythm'){
      info='<div class="pScore">'+plan.beats.map((n,i)=>'<span class="color'+n+(i<placed.length?' hit':'')+'">'+(i<placed.length?'✓':marks[n])+'</span>').join('')+'</div>'
      area='<div class="pBand">'+marks.slice(0,progress.level===0?2:3).map((m,i)=>btn('add'+i,drum(i),'pad','小鼓 '+(i+1))).join('')+'</div>'
      tray=btn('demo','↻ 再听一次','pGo')
    }else{
      const bridge=mode==='bridge'
      info=bridge?'<div class="pTicket">🧱 '+total()+' / '+plan.span+'</div>':'<div class="pTicket">🎫 '+pictures[plan.fruit]+' × '+plan.goal+'</div>'
      const filled=placed.map(dots).join('')
      area='<div class="pRail"></div><div class="pDestination">🚩</div>'+
        (bridge?'<div class="pGap">'+filled+Array(plan.span-total()).fill('<i></i>').join('')+'</div>':'')+
        '<div class="pTrain">'+(bridge?'':'<div class="pWagon">'+Array.from({length:plan.goal},(_,i)=>'<i>'+(i<placed.length?pictures[plan.fruit]:'')+'</i>').join('')+'</div>')+
        btn('go',parkEngine(),'engine','小火车出发')+'</div>'
      tray=btn('undo','↶ 撤回','pUndo')+btn('go','出发 ▶','pGo'+(ready()?'':' waiting'))
      if(!finish)area+='<div class="pToys">'+(bridge?[1,2,3].map(n=>btn('add'+n,dots(n),'toy','积木 '+n+' 格')):pictures.map((p,i)=>btn('add'+i,p,'toy','装'+['苹果','橙子','葡萄'][i]))).join('')+'</div>'
      if(!bridge)info+='<div class="pAmount">'+placed.length+' / '+plan.goal+'</div>'
    }
    if(finish)tray='<strong>⭐ +1</strong>'+btn('repeat','再玩一次','pGo')+btn('next','下一站 ›')
    scene.innerHTML='<div class="pSky"></div><div class="pHills"></div>'+
      btn('back',mode==='open'?'‹ 小岛':'‹ 乐园','pBack')+'<div class="pTitle">'+target+'</div>'+
      btn('listen','<span class="pMessage">'+words[key]+'</span> '+(sound?'🔊':'💬'),'pHint')+info+area+'<div class="pControls">'+tray+'</div>'
    scene.querySelector('.pBack').id='lessonBack'
    if(mode==='rhythm'&&phase==='play')scene.querySelectorAll('.pad')[plan.beats[placed.length]]?.classList.add('cue')
  }
  function finish(key){
    phase='done'
    awardStar()
    render(key)
    sprinkle([440,554,659,880],.22)
    say(key)
  }
  function light(n){
    const pad=scene.querySelectorAll('.pad')[n]
    pad.classList.add('lit')
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      pad.animate([{transform:'translateY(0)'},{transform:'translateY(-22%) scale(1.12)'},{transform:'translateY(0)'}],{duration:510})
    sprinkle([[175,131],[330,392],[523,659]][n],.17)
  }
  function demo(){
    stopSound();stopKitchenSound()
    phase='demo';render('rhythm')
    say('rhythm')
    let i=0
    function tick(){
      if(!scene.isConnected)return
      scene.querySelector('.lit')?.classList.remove('lit')
      if(i===plan.beats.length){
        phase='play';render('turn');say('turn')
        return
      }
      light(plan.beats[i])
      scene.querySelectorAll('.pScore span')[i].classList.add('current')
      i++
      timer=setTimeout(tick,progress.level===2?620:820)
    }
    timer=setTimeout(tick,550)
  }
  function enter(next){
    clearTimeout(timer);stopSound();stopKitchenSound();drag=null
    mode=next;phase='play';placed=[]
    plan=parkRound(progress.level,round)
    if(mode==='rhythm')return demo()
    render(mode);say(mode)
  }
  function act(cmd){
    if(!scene.isConnected)return
    if(cmd==='back'){
      if(mode==='open'){stopKitchenSound();go(0)}
      else{round=0;enter('open')}
      return
    }
    if(phase==='done'){
      if(cmd==='repeat'){round++;enter(mode)}
      else if(cmd==='next'){round=0;enter(modes[(modes.indexOf(mode)+1)%3])}
      else if(cmd==='listen')say(['across','sent','music'][modes.indexOf(mode)])
      return
    }
    if(phase!=='play')return
    if(modes.includes(cmd))return enter(cmd)
    if(cmd==='listen')return prompt(mode==='rhythm'?'turn':mode)
    if(cmd==='demo')return demo()
    if(cmd==='undo'){
      if(placed.length){placed.pop();render('undo');say('undo')}
      return
    }
    if(cmd==='go'){
      if(!ready())return prompt(mode==='bridge'?'short':'more')
      phase='moving';scene.classList.add('moving')
      stopSound();sprinkle([490,660,660],.28)
      timer=setTimeout(()=>finish(mode==='bridge'?'across':'sent'),2700)
      return
    }
    if(!cmd.startsWith('add'))return
    const n=Number(cmd.slice(-1))
    const result=parkMove(mode,plan,placed,n)
    if(mode==='rhythm'){
      if(result==='again')return prompt(result)
      stopSound()
      scene.querySelectorAll('.pScore span')[placed.length-1].textContent='✓'
      scene.querySelector('.cue')?.classList.remove('cue')
      light(n)
      phase='hit'
      timer=setTimeout(()=>{
        if(result==='music')finish(result)
        else{phase='play';render('turn')}
      },390)
    }else{
      render(result)
      sprinkle(result==='long'||result==='wrong'?[290]:[370,550])
      if(result==='more'&&sound)speak(String(placed.length))
      else say(result)
    }
  }
  scene.onclick=e=>{
    const b=e.target.closest('button')
    if(b&&(!e.detail||!b.classList.contains('toy')))act(b.dataset.park)
  }
  scene.onpointerdown=e=>{
    const b=e.target.closest('.toy')
    if(!b||!e.isPrimary||phase!=='play')return
    drag={b,id:e.pointerId,x:e.clientX,y:e.clientY}
    b.setPointerCapture(e.pointerId)
  }
  scene.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    drag.b.style.transform='translate('+(e.clientX-drag.x)+'px,'+(e.clientY-drag.y)+'px)'
    drag.b.style.zIndex=5
  }
  scene.onpointerup=scene.onpointercancel=e=>{
    if(drag?.id!==e.pointerId)return
    const {b,x,y}=drag;drag=null;b.removeAttribute('style')
    if(!b.isConnected||e.type==='pointercancel')return
    const r=scene.querySelector(mode==='bridge'?'.pGap':'.pWagon').getBoundingClientRect()
    if(Math.hypot(e.clientX-x,e.clientY-y)<14||
      (e.clientX>=r.left-18&&e.clientX<=r.right+18&&e.clientY>=r.top-22&&e.clientY<=r.bottom+22))act(b.dataset.park)
  }
  enter('open')
}

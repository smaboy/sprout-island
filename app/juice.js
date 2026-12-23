// Fruit order is shared by the illustrated tray and its recorded color prompts.
const fruitMenu=[
  ['🍎','苹果','apple','#f45950'],['🍊','橙子','orange','#ff9926'],
  ['🍇','葡萄','grapes','#8954c9'],['🍌','香蕉','banana','#ffe596'],
  ['🍓','草莓','strawberry','#ff5279'],['🍋','柠檬','lemon','#ffdc31']
]
function juiceColor(bag){
  return 'rgb('+[1,3,5].map(p=>Math.round(bag.reduce((n,i)=>n+parseInt(fruitMenu[i][3].slice(p,p+2),16),0)/bag.length)).join(',')+')'
}
function flavor(bag,guest){
  if(bag.includes(5))return 'sour'
  if(new Set(bag).size>=3)return 'mix'
  return bag.includes([0,4,2][guest])?'favorite':'sweet'
}
let kitchenAudio
function stopKitchenSound(){
  kitchenAudio?.close()
  kitchenAudio=null
}
function sprinkle(notes,length=.16){
  const Context=window.AudioContext||window.webkitAudioContext
  if(!sound||!Context||document.hidden)return
  const ctx=kitchenAudio??=new Context()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  notes.forEach((pitch,i)=>{
    const tone=ctx.createOscillator(),volume=ctx.createGain(),t=ctx.currentTime+i*length*.65
    tone.frequency.setValueAtTime(pitch,t)
    tone.frequency.exponentialRampToValueAtTime(pitch*1.32,t+length)
    volume.gain.setValueAtTime(.0001,t)
    volume.gain.exponentialRampToValueAtTime(.055,t+.025)
    volume.gain.exponentialRampToValueAtTime(.0001,t+length)
    tone.connect(volume).connect(ctx.destination)
    tone.start(t);tone.stop(t+length)
  })
}
function juiceFriend(id,mood){
  const rabbit=id===1,panda=id===2
  const fur=id?'#fffaf1':'#ffb665',ink='#522e31',ear=panda?ink:fur
  return '<svg viewBox="0 0 220 200" aria-hidden="true">'+
    '<ellipse cx="110" cy="197" rx="68" ry="51" fill="#1bad99"/>'+
    '<g class="jHead" stroke="'+ink+'" stroke-width="4" fill="'+fur+'">'+
    [0,1].map(side=>'<g transform="translate('+side*220+' 0) scale('+(side?-1:1)+' 1)">'+
      '<ellipse cx="58" cy="57" rx="'+(rabbit?21:30)+'" ry="'+(rabbit?53:30)+'" fill="'+ear+'" transform="rotate(-18 58 57)"/>'+
      '<ellipse cx="56" cy="50" rx="12" ry="'+(rabbit?32:14)+'" fill="#ff968c" stroke="none" transform="rotate(-18 56 50)"/></g>').join('')+
    '<rect x="23" y="53" width="174" height="125" rx="61"/><ellipse cx="110" cy="140" rx="36" ry="29" stroke="none" fill="#fff6d8"/>'+
    [73,147].map(x=>(panda?'<ellipse cx="'+x+'" cy="112" rx="24" ry="27" fill="'+ink+'"/>':'')+
      '<ellipse cx="'+(x<100?56:164)+'" cy="139" rx="15" ry="8" stroke="none" fill="#ff9187"/>'+
      '<g transform="translate('+x+' 112)" stroke="'+(panda?'white':ink)+'">'+
      (mood?'<path d="'+(mood==='sour'?(x<100?'M-9 -8L8 0 -9 8':'M9 -8L-8 0 9 8'):'M-10 3Q0 -13 10 3')+'" fill="none" stroke-linecap="round"/>':
      '<g class="jEye"><ellipse rx="8" ry="11" fill="'+ink+'"/><circle cx="-3" cy="-4" r="3" fill="white" stroke="none"/></g>')+'</g>').join('')+
    '<path d="M104 126Q110 123 116 126Q110 136 104 126" fill="'+ink+'"/>'+
    (mood==='sour'?'<path d="M94 148q4 -10 8 0t8 0t8 0t8 0" fill="none"/>':'<path class="jSmile" d="M95 142Q110 146 125 142Q110 170 95 142" fill="#f56b79"/>')+
    '</g><g stroke="'+ink+'" stroke-width="4" fill="'+fur+'"><ellipse cx="52" cy="183" rx="24" ry="14"/><ellipse cx="168" cy="183" rx="24" ry="14"/></g></svg>'
}
function juiceShop(harvest=[]){
  // Keep farm fruit at the front. It stays in storage until the drink is served.
  let carried=harvest.length
  const fromFarm=carried>0
  game.className='juice'
  const desk=document.createElement('div')
  game.replaceChildren(desk)
  const guests=['乐乐熊','米米兔','团团'],cups=['#16aaa1','#f4658a','#7e70ca'],tops=['🌿','🌸','☂️']
  let guest=0,order=[],bag=harvest.slice(),cut=[],loaded=[],cup=0,top=0,step,locked=false
  const icon=i=>fruitMenu[i][0]
  const count=(arr,i)=>arr.filter(n=>n===i).length
  const say=tag=>{if(sound&&!document.hidden)speak('juice-'+tag)}
  const btn=(cmd,label,cls='')=>'<button class="'+cls+'" data-cmd="'+cmd+'">'+label+'</button>'
  const done=()=>order.length?bag.length===order.length:bag.length>0
  function drink(){
    return '<span class="jCup cup'+cup+'" style="--rim:'+cups[cup]+'"><i>'+tops[top]+'</i><b>'+['★','♥','✿'][cup]+'</b></span>'
  }
  function draw(next,voice=next){
    step=next
    const mood=['sour','sweet','mix','favorite'].includes(step)?step:''
    const titles={open:'今天想做什么呀？',pick:'挑一挑喜欢的水果',order:'请帮我做一杯！',wash:'给水果洗个澡',cut:'划一划，切开水果',load:'拖进果汁机里',blend:'按下按钮，转起来！',dress:'选杯子，加点装饰',serve:'送到我嘴边吧！',sour:'呀，酸得耳朵都抖啦！',sweet:'甜丝丝的，谢谢你！',mix:'哇，好多种水果！',favorite:'是我最爱的味道！'}
    let work='',footer='',ticket=''
    if(step==='open'){
      work=btn('free','<span>🍓🍹</span>自由制作<small>调一杯自己的味道</small>','jMode')+btn('ticket','<span>🧾🍊</span>顾客订单<small>看图帮朋友配果汁</small>','jMode')
    }else if(step==='pick'||step==='order'){
      ticket=[...new Set(order)].map(i=>icon(i)+' '+count(bag,i)+'/'+count(order,i)).join('　')
      work=fruitMenu.map(([pic,name,en],i)=>btn('add'+i,'<span>'+pic+'</span>'+name+'<small>'+en+'</small>','jFruit')).join('')
      footer='<div class="jBag">🧺 '+(bag.map((i,n)=>btn('remove'+n,icon(i))).join('')||'点水果放进来')+'</div>'+btn('wash','洗一洗 ›',done()?'jGo':'')
    }else if(step==='wash'){
      work='<div class="jSink">'+btn('water','🚰 点我放水','jGo')+'<div>'+bag.map(icon).join('')+'</div></div>'
    }else if(step==='cut'||step==='load'||step==='blend'){
      const cutting=step==='cut'
      work='<div class="jBoard">'+bag.map((i,n)=>loaded.includes(n)?'':btn((cutting?'slice':'drop')+n,cut.includes(n)?'<i>'+icon(i)+'</i><i>'+icon(i)+'</i>':icon(i),'jPiece')).join('')+'</div>'
      if(!cutting)work+='<div class="jMachine"><div>'+loaded.map(n=>icon(bag[n])).join('')+'</div>'+btn('spin','⏻ 启动',step==='blend'?'jGo':'')+'</div>'
      footer=cutting?(cut.length===bag.length?btn('load','去榨汁 ›','jGo'):'也可以点一点　'+cut.length+' / '+bag.length):'已放入 '+loaded.length+' / '+bag.length
    }else if(step==='dress'){
      work=drink()+'<div class="jOptions">'+[cups.map((color,i)=>btn('cup'+i,'<b style="color:'+color+'">'+['★','♥','✿'][i]+'</b>',cup===i?'chosen':'')),tops.map((t,i)=>btn('top'+i,t,top===i?'chosen':''))].map(row=>'<div>'+row.join('')+'</div>').join('')+'</div>'
      footer=btn('serve','请朋友尝尝 ›','jGo')
    }else if(step==='serve'){
      work=btn('sip',drink(),'jServe')
      footer='拖到小伙伴嘴边，或点一下果汁'
    }else{
      work=drink()+'<div class="jReward">⭐ +1<br>'+bag.map(icon).join('')+'</div>'
      footer=btn('again','再做一杯 ›','jGo')
    }
    if(bag.length)desk.style.setProperty('--drink',juiceColor(bag))
    desk.className='jDesk j-'+step
    desk.innerHTML=btn('back',fromFarm?'‹ 农场':'‹ 小岛','jBack')+'<div class="jSign">奇趣果汁屋</div>'+btn('guest',juiceFriend(guest,mood),'jFriend')+
      btn('listen','<small>'+guests[guest]+'　🔊</small><strong>'+titles[step]+'</strong>'+(ticket?'<span>'+ticket+'</span>':''),'jBubble')+
      '<div class="jWork">'+work+'</div><div class="jFooter">'+footer+'</div>'
    desk.querySelector('.jBack').id='lessonBack'
    if(voice)say(voice)
  }
  function wait(ms,finish){
    locked=true
    timer=setTimeout(()=>{locked=false;finish()},ms)
  }
  function remind(tag,text){
    desk.querySelector('strong').textContent=text
    say(tag)
  }
  function act(cmd){
    if(cmd==='back'){stopKitchenSound();if(fromFarm)farm(carried?'save':null);else go(0);return}
    if(locked||!desk.isConnected)return
    const n=Number(cmd.slice(-1))
    if(cmd==='listen')return say(step)
    if(cmd==='guest'&&step!=='serve')return say('guest'+guest)
    if(cmd==='again'){
      guest=(guest+1)%3;bag=[];order=[];cut=[];loaded=[];cup=top=0
      return draw('open','again')
    }
    if(cmd==='free')return draw('pick')
    if(cmd==='ticket'){
      const [a,b]=shuffled([0,1,2,3,4,5])
      order=[[a,b],[a,a,b],[a,b,b,a]][progress.level??0]
      return draw('order')
    }
    if(cmd.startsWith('add')){
      if(order.length&&count(bag,n)>=count(order,n))return remind('other','看看还要什么？')
      if(bag.length>=4)return remind('full','篮子满啦，点水果取回')
      bag.push(n)
      sprinkle([360+bag.length*65])
      draw(step,null)
      if(sound)speak('juice-f'+n,()=>{if(!document.hidden)speak(n===5?'juice-lemon':'en-'+fruitMenu[n][2],()=>{if(order.length&&done())say('ready')})})
    }else if(cmd.startsWith('remove')){
      if(n<carried)carried--
      bag.splice(n,1);stopSound();draw(step,null)
    }else if(cmd==='wash'){
      if(done())draw('wash')
      else remind(order.length?'missing':'pick',order.length?'还差一点儿哦':'先挑一个水果吧')
    }else if(cmd==='water'){
      desk.classList.add('washing');stopSound();sprinkle([430,340,590,690,460,710,830,610,900],.2)
      wait(1550,()=>draw('cut'))
    }else if(cmd.startsWith('slice')&&!cut.includes(n)){
      cut.push(n);sprinkle([670,390],.09);draw(step,null)
    }else if(cmd==='load')draw('load')
    else if(cmd.startsWith('drop')){
      loaded.push(n);sprinkle([240,470]);draw(loaded.length===bag.length?'blend':'load',loaded.length===bag.length?'blend':null)
    }else if(cmd==='spin'){
      if(step!=='blend')return say('load')
      desk.classList.add('spinning');stopSound();sprinkle([90,105,120,140,160,180,205,240,310,490,660],.21)
      wait(1750,()=>draw('dress'))
    }else if(cmd.startsWith('cup')||cmd.startsWith('top')){
      if(cmd.startsWith('cup'))cup=n
      else top=n
      sprinkle([460+n*90]);draw('dress',null)
    }else if(cmd==='serve')draw('serve')
    else if(cmd==='sip'||cmd==='guest'){
      stopSound();sprinkle([390,270,330,210],.22)
      const face=desk.querySelector('.jFriend').getBoundingClientRect(),glass=desk.querySelector('.jServe'),r=glass.getBoundingClientRect()
      glass.style.transform='translate('+(face.x+face.width/2-r.x-r.width/2)+'px,'+(face.y+face.height*.73-r.y)+'px) rotate(-24deg) scale(.67)'
      desk.classList.add('sipping')
      wait(1150,()=>{
        if(carried){
          consumeFruit(progress.farm.stock,bag.slice(0,carried))
          carried=0
        }
        awardStar();draw(flavor(bag,guest))
      })
    }
  }
  desk.onclick=e=>{const b=e.target.closest('button');if(b)act(b.dataset.cmd)}
  let drag
  desk.onpointerdown=e=>{
    const b=e.target.closest('.jPiece,.jServe')
    if(!b||locked||drag||!e.isPrimary)return
    e.preventDefault()
    drag={b,x:e.clientX,y:e.clientY,id:e.pointerId}
    b.setPointerCapture(e.pointerId)
  }
  desk.onpointermove=e=>{
    if(drag?.id!==e.pointerId||step==='cut')return
    drag.b.classList.add('moving')
    drag.b.style.transform='translate('+(e.clientX-drag.x)+'px,'+(e.clientY-drag.y)+'px)'
  }
  desk.onpointerup=desk.onpointercancel=e=>{
    if(drag?.id!==e.pointerId)return
    const {b,x,y}=drag
    drag=null
    b.classList.remove('moving')
    b.style.transform=''
    if(e.type==='pointercancel')return
    const target=desk.querySelector(step==='load'?'.jMachine':'.jFriend').getBoundingClientRect()
    if(step==='cut'||Math.hypot(e.clientX-x,e.clientY-y)<12||
       (e.clientX>=target.left-15&&e.clientX<=target.right+15&&e.clientY>=target.top-15&&e.clientY<=target.bottom+15))act(b.dataset.cmd)
  }
  desk.addEventListener('click',e=>{if(e.detail&&e.target.closest('.jPiece,.jServe'))e.stopImmediatePropagation()},true)
  draw(fromFarm?'pick':'open',fromFarm?null:'open');if(fromFarm&&sound)speak('farm-carry')
}

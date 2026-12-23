// Indices match the fruit tray in juice.js. Only the three crops have stock.
const farmCrops=[0,1,4]
function basketFruit(stock){
  return farmCrops.flatMap((i,n)=>Array(Math.min(stock[n],4)).fill(i)).slice(0,4)
}
function consumeFruit(stock,items){
  for(const i of items){
    const n=farmCrops.indexOf(i)
    if(stock[n]>0)stock[n]--
  }
}
function farmState(data){
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  if(!data||!Array.isArray(data.stock)||data.stock.length!==3||!data.stock.every(valid)||
    ![0,1,2].includes(data.friend)||![0,1,2,3].includes(data.care)||
    ![null,...farmCrops].includes(data.crop)||![0,1,2].includes(data.water)||
    !valid(data.fruit)||data.fruit>15||!valid(data.picked)||data.picked>4||!valid(data.total)||
    (data.crop===null)!==(data.fruit===0))return {stock:[0,0,0],friend:0,care:0,crop:null,water:0,fruit:0,picked:0,total:0}
  return data
}
function farm(message,exploring=false){
  stopSound()
  const f=progress.farm=farmState(progress.farm)
  const names=['乐乐熊','米米兔','团团']
  const plot=document.createElement('section')
  game.className='farm'
  game.replaceChildren(plot)
  plot.className='pasture'
  let locked=false
  const icon=i=>fruitMenu[i][0]
  const say=key=>{if(sound&&!document.hidden)speak(key)}
  const button=(id,label,body,cls='')=>'<button data-farm="'+id+'" aria-label="'+label+'" class="'+cls+'">'+body+'</button>'
  const tip=()=>['feed','soap','rinse','happy'][f.care]
  const growing=()=>f.crop===null?'seed':f.water===0?'water':f.water===1?'bloom':'pick'
  const prompt=()=>f.care||basketFruit(f.stock).length?tip():growing()
  const titles={seed:'选一包种子吧',first:'先选种子吧',water:'给小苗浇水',bloom:'开花啦，再浇一次',pick:'摘果子，数一数',feed:'肚子咕噜咕噜',soap:'帮我搓泡泡吧',rinse:'冲掉泡泡吧',happy:'香喷喷，谢谢你！',empty:'先摘点水果吧',save:'水果还在篮子里'}
  const land='<svg class="fLand" viewBox="0 0 1000 650" preserveAspectRatio="none" aria-hidden="true">'+
    '<path fill="#79c8a1" d="M0 270Q160 40 430 230T1000 190V530H0Z"/>'+
    '<path fill="#b6e47a" d="M0 190Q300 410 620 228T1000 245V650H0Z"/>'+
    '<path fill="#8dd36e" d="M0 310Q400 165 1000 350V650H0Z"/>'+
    '<path fill="#ffdc90" d="M1000 238Q835 242 900 350T515 650H290Q850 480 823 358T1000 238"/>'+
    '<g fill="#fff0c0" stroke="#d49b5a" stroke-width="3"><path d="M0 257H1000V271H0Z"/>'+
    Array.from({length:23},(_,i)=>'<path d="M'+(i*46)+' 296v-65l10-10 10 10v65Z"/>').join('')+'</g></svg>'
  function render(key=prompt()){
    const bag=basketFruit(f.stock),stage=growing()
    const action=['喂一口','搓泡泡','冲一冲','换伙伴'][f.care]
    const tool=[bag.length?icon(bag[0]):'🥣','🧼','🚿','💞'][f.care]
    const seeds=farmCrops.map(i=>button('seed'+i,fruitMenu[i][1]+'种子','<span>'+icon(i)+'</span>'+fruitMenu[i][1],'seedPack')).join('')
    const fruit=[0,1,2,3].map(n=>f.fruit&(1<<n)?button('pick'+n,'摘'+fruitMenu[f.crop][1],icon(f.crop),'ripe r'+n):'').join('')
    const tree='<div class="plant phase'+f.water+'"><div class="stem"></div><div class="leaves"></div>'+
      (f.water===1?'<span>🌸　🌼</span>':'')+'</div>'
    const water=button('water','浇水','💦 浇水　'+f.water+' / 2','waterCan')
    const soil='<div class="furrow"></div>'
    const crops=stage==='seed'?soil+'<div class="packets">'+seeds+'</div>':
      soil+tree+(stage==='pick'?fruit+'<div class="pickNote">👆 摘一摘</div>':water)
    const items=f.stock.map((v,n)=>v?'<span>'+icon(farmCrops[n])+' × '+v+'</span>':'').join('')
    plot.innerHTML=land+'<div class="cloud"></div><div class="sun">☀️</div><div class="barn">🏡</div>'+
      button('back','返回',exploring?'‹ 地图':'‹ 小岛','fBack')+'<div class="farmTitle">快乐农场</div><div class="fCount">💗 '+f.total+'</div>'+
      button('sound','重听提示','🔊 '+titles[key],'farmTip')+
      '<div class="petZone">'+button('pet',names[f.friend],juiceFriend(f.friend,f.care===3?'sweet':'')+
        ['<em>🍽️</em>','<em>🧼</em><i class="smudge"></i>','<i class="foam">🫧</i><em>🚿</em>','<em>💕</em>'][f.care],'pet')+
      button('care',action,tool+' '+action,'careTool')+'</div>'+
      '<div class="fPlot">'+crops+'</div>'+
      '<footer><div class="stock">🧺 '+(items||'空篮子')+'</div>'+button('carry','带水果去果汁屋','🍹 去果汁屋 ›','deliver')+'</footer>'
    plot.querySelector('.fBack').id='lessonBack'
  }
  function show(key){
    plot.querySelector('.farmTip').textContent='🔊 '+titles[key]
    say('farm-'+key)
  }
  function animate(el,cls,ms,finish){
    locked=true
    el.classList.add(cls)
    timer=setTimeout(()=>{
      locked=false
      finish()
      saveProgress()
      render()
      if(!saved)hint('本机存储不可用，退出后进度可能丢失')
    },ms)
  }
  function act(b){
    const cmd=b.dataset.farm
    if(cmd==='back'){stopKitchenSound();exploring?islandMap():go(0);return}
    if(locked||!b.isConnected)return
    const bag=basketFruit(f.stock)
    const n=Number(cmd.slice(-1))
    if(cmd==='sound')return show(prompt())
    if(cmd==='carry'){
      if(!bag.length)return show('empty')
      sprinkle([440,550,660])
      if(exploring)islandMap('bar')
      else juiceShop(bag)
      return
    }
    if(cmd.startsWith('seed')){
      f.crop=n;f.fruit=(1<<(2+progress.level))-1
      saveProgress();render('water')
      sprinkle([320,540]);if(sound)speak('juice-f'+n,()=>say('farm-water'))
    }else if(cmd==='water'){
      sprinkle([430,590,470,730,520,690])
      animate(plot.querySelector('.fPlot'),'raining',650,()=>{
        f.water++;say('farm-'+growing())
      })
    }else if(cmd.startsWith('pick')){
      const target=plot.querySelector('.stock').getBoundingClientRect(),r=b.getBoundingClientRect()
      b.style.setProperty('--flyX',target.x+target.width*.45-r.x-r.width/2+'px')
      b.style.setProperty('--flyY',target.y+target.height/2-r.y-r.height/2+'px')
      sprinkle([480,790],.12)
      animate(b,'fly',360,()=>{
        f.stock[farmCrops.indexOf(f.crop)]++
        f.fruit&=~(1<<n)
        const picked=++f.picked
        if(!f.fruit){f.crop=null;f.water=0;f.picked=0}
        if(sound)speak(String(picked),()=>{if(!f.fruit)say('farm-'+tip())})
      })
    }else if(cmd==='pet'||cmd==='care'){
      if(!f.care&&!bag.length)return show(f.crop===null?'first':growing())
      const pet=plot.querySelector('.pet')
      if(!f.care)pet.insertAdjacentHTML('beforeend','<span class="snack">'+icon(bag[0])+'</span>')
      sprinkle([[360,240,470],[540,670,850,760],[600,530,480,760,920],[390,520,650]][f.care])
      animate(pet,['munch','scrub','raining','wave'][f.care],750,()=>{
        if(!f.care)consumeFruit(f.stock,[bag[0]])
        f.care=(f.care+1)%4
        if(f.care===3){f.total++;awardStar()}
        if(!f.care)f.friend=(f.friend+1)%3
        say('farm-'+prompt())
      })
    }
  }
  plot.onclick=e=>{const b=e.target.closest('button');if(b)act(b)}
  // A short rub on the animal also works for children who cannot read the tool label.
  let rub
  plot.onpointerdown=e=>{
    if(f.care===1&&!locked&&e.isPrimary&&e.target.closest('.pet')){
      rub=[e.clientX,e.clientY,e.pointerId]
      plot.setPointerCapture(e.pointerId)
    }
  }
  plot.onpointercancel=()=>{rub=null}
  plot.onpointerup=e=>{
    if(rub?.[2]!==e.pointerId)return
    const [x,y]=rub;rub=null
    const pet=plot.querySelector('.pet')
    if(Math.hypot(e.clientX-x,e.clientY-y)>12||pet.contains(document.elementFromPoint(e.clientX,e.clientY)))act(pet)
  }
  render(message||prompt())
  say('farm-'+(message||prompt()))
}

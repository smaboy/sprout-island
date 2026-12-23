import {copyFileSync,readFileSync as read,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const android=!!process.argv[2]
const output=process.argv[2]||'dist'
mkdirSync(output,{recursive:true})
if(android)mkdirSync(output+'/media',{recursive:true})
let mediaId=0
function data(path,type){
  if(!android)return 'data:'+type+';base64,'+read(path).toString('base64')
  const file='media/'+(mediaId++)+path.slice(path.lastIndexOf('.'))
  copyFileSync(path,output+'/'+file)
  return file
}
const input=name=>read('app/'+name,'utf8').trim()
const characters=JSON.parse(input('characters.json')),grimm=JSON.parse(input('grimm.json'))
const names=input('titles.txt').split(/\s+/)
const starter=input('starter.txt').split('\n').map(row=>row.split(' '))
const stories=input('stories.txt').split('\n').map(row=>{
  const [header,...pages]=row.trim().split('|')
  const [id,icon,title]=header.split(' ')
  assert(pages.length===4&&pages.every(p=>p.length&&p.length<100),header)
  if(+id)assert.equal(title,names[id-1])
  return [+id,icon,title,...pages]
})
assert.equal(Object.keys(characters).length,3500)
assert.equal(grimm.length,211)
assert.equal(names.length,grimm.length)
assert.equal(new Set(stories.map(s=>s[2])).size,stories.length)
const summaries=Array(grimm.length).fill('')
for(const line of input('summaries.txt').split('\n')){
  const [index,text]=line.split(' ')
  assert(+index>=1&&+index<=grimm.length&&text&&!summaries[index-1])
  summaries[index-1]='中文梗概 · '+text
}
for(const [id,,title,...pages] of stories){
  if(!id)continue
  assert(!summaries[id-1],title)
  summaries[id-1]='幼儿改写 · '+pages.slice(0,3).join('')
}
assert(summaries.every(Boolean)&&grimm.every(([title,body])=>title&&body.length>90))
const letters=starter.flatMap(([,chars])=>[...chars])
assert.equal(new Set(letters).size,128)
for(const [pin,strokes] of Object.values(characters)){
  assert(pin&&strokes.length&&strokes.every(p=>p.length>=2&&p.flat().every(Number.isFinite)))
}
assert(letters.every(c=>characters[c]))
const topics=input('english.txt').split('\n').map(line=>{
  const [title,...cards]=line.split(' ')
  assert.equal(cards.length,6)
  return [title,cards.map(card=>{
    const [,icon,word,cn]=card.match(/^([^a-z]+)([a-z-]+)([一-龥]+)$/u)
    return [icon,word,cn]
  })]
})
const alphabet=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',c=>[c+' '+c.toLowerCase(),c,''])
const wordKeys=topics.flatMap(([,cards])=>cards.map(c=>c[1]))
assert.equal(new Set(wordKeys).size,48)
const pictures=Object.fromEntries(Array.from({length:stories.length/3},(_,n)=>{
  const id=3*n
  return [id,data('design/scenes-'+id+'.jpg','image/jpeg')]
}))
assert.equal(Object.keys(pictures).length*3,stories.length)
assert.equal(stories[40][2],'曹冲称象')
const explore=JSON.parse(input('explore.json'))
const picKeys=[]
const lessonKeys=['garden','bloom','water','magic','review','scene','praise1','praise2','praise3','hint1','hint2','star1','star2']
for(const [i,group] of explore.groups.entries()){
  const sentences=explore.sentences[i].split(' ')
  assert.equal(sentences.length,10)
  group[1]=group[1].split(' ').map((entry,j)=>{
    const [,icon,c,word]=entry.match(/^(.+?)([一-龥])([一-龥]+)$/u)
    assert(characters[c]&&word.includes(c))
    picKeys.push('pic'+c)
    assert(sentences[j].includes(word))
    lessonKeys.push('sentence'+c)
    return [icon,c,word,sentences[j]]
  })
  assert.equal(group[1].length,10)
}
assert.equal(new Set(picKeys).size,60)
delete explore.sentences
assert.equal(explore.englishScenes.length,4)
for(const [i,[,,theme,...steps]] of explore.englishScenes.entries()){
  const cards=topics.find(([name])=>name===theme)[1]
  assert.equal(steps.length,3)
  steps.forEach(([phrase,cn,word],j)=>{
    assert(phrase&&cn&&cards.some(card=>card[1]===word))
    lessonKeys.push('do'+i+'-'+j)
  })
}
assert.equal(explore.scenes.length,20)
assert.equal(explore.feelings.length,6)
for(const [i,row] of explore.feelings.entries()){
  assert(row.length===6&&row.every(Boolean))
  row.slice(2).forEach((_,j)=>lessonKeys.push('feel'+i+'-'+j))
}
lessonKeys.push(...Object.keys(explore.readingAudio))
const sceneKeys=explore.scenes.flatMap((row,i)=>{
  assert(row.length===5&&row.every(Boolean)&&row[2]!==row[3])
  return ['ask'+i,...[0,1,2].map(j=>'line'+i+'-'+j)]
})
const verseKeys=['verseHome','verseNext','verseAgain']
const classics=input('classics.txt').split('\n').map((row,id)=>{
  const [category,icon,title,source,text,note]=row.split('|')
  const lines=text.split(' ')
  assert(category&&icon&&title&&source&&note&&lines.length>=3&&lines.length<=7&&lines.every(l=>l&&l.length<=9),row)
  verseKeys.push(...[title,note,...lines].map((_,i)=>'verse'+id+'-'+i))
  return {id,category,icon,title,source,lines,note}
})
assert.equal(classics.length,84)
assert.equal(new Set(classics.map(v=>v.title)).size,classics.length)
const keys=[...verseKeys,...lessonKeys,...picKeys,...sceneKeys,...Object.keys(explore.prompts),'plus','minus','pick','again','right','listen','math','en',...[...wordKeys,...alphabet.map(c=>c[1])].map(w=>'en-'+w),...Array.from({length:101},(_,i)=>String(i)),...letters,...stories.flatMap((s,i)=>s.slice(3).map((p,j)=>'s'+i+'-'+j))]
const shopKeys=Object.keys(JSON.parse(read('voice-map.json','utf8'))).filter(k=>k.startsWith('narration/juice-')).map(k=>k.slice(10))
assert(shopKeys.length===28&&shopKeys.every(k=>/^juice-[a-z0-9]+$/.test(k)))
const farmKeys='seed water bloom pick feed soap rinse happy carry empty first save'.split(' ').map(k=>'farm-'+k)
const parkKeys='open bridge long short ready across cargo wrong full more sent rhythm turn again music undo'.split(' ').map(k=>'park-'+k)
const narration=Object.fromEntries(keys.concat(shopKeys,farmKeys,parkKeys).map(k=>[k,data('app/narration/'+k+'.m4a','audio/mp4')]))
const images=['tablet-02-island','tablet-03-mountain','orchard','05-english','06-story'].map((n,i)=>
  i===0 && process.argv[3] ? data(process.argv[3],'image/jpeg') : data('design/'+n+'.png','image/png'))
const voices=Array.from({length:25},(_,i)=>data('app/audio/'+i+'.m4a','audio/mp4'))
const script=input('island.js')+'\n'+input('park.js')+'\n'+input('farm.js')+'\n'+input('juice.js')+'\n'+input('explore.js')+'\n'+input('library.js')+'\n'+input('game.js')
 .replace("'audio/'+id+'.m4a'",'voices[id]')
 .replace("'url(\"../design/'+scenes[Math.min(p,4)]+'.png\")'", "'url('+images[Math.min(p,4)]+')'")
assert(!script.includes('../design/')&&!script.includes('audio/'))
const primers=JSON.parse(input('primers.json'))
const expected={'三字经':[24,1140],'百家姓':[12,568],'千字文':[21,1000],'声律启蒙':[90,6936]}
assert.deepEqual(Object.keys(primers),Object.keys(expected))
if(android)mkdirSync(output+'/recite',{recursive:true})
for(const [bookIndex,name] of Object.keys(primers).entries()){
  const pages=primers[name]
  const text=pages.flatMap(page=>page[1]).join('').replace(/[，。；？]/g,'')
  assert.deepEqual([pages.length,Array.from(text).length],expected[name],name)
  primers[name]=pages.map(([heading,lines],i)=>{
    assert(heading&&lines.length>=3&&lines.length<=7&&lines.every(line=>line.length&&line.length<=16))
    const id='book'+bookIndex+'-'+i
    lines.forEach((_,j)=>{
      const path='recite/'+bookIndex+'-'+i+'-'+j+'.m4a'
      if(android)copyFileSync('app/'+path,output+'/'+path)
      narration['verse'+id+'-'+(j+2)]=android?path:data('app/'+path,'audio/mp4')
    })
    return {id,category:name,title:name+' · '+(i+1),source:heading,lines}
  })
}
const resources={primers,classics,explore,topics,alphabet,pictures,images,voices,allChars:Object.keys(characters),names,summaries,starter,stories,narration,credits:input('credits.txt')}
// Keep the Android start page independent of stroke paths and full English books.
for(const [name,content] of Object.entries({characters,grimm})){
  if(android)writeFileSync(output+'/'+name+'.js','const '+name+'='+JSON.stringify(content)+';')
  else resources[name]=content
}
const constants=Object.entries(resources).map(([k,v])=>'const '+k+'='+JSON.stringify(v).replaceAll('<','\\u003c')).join(';\n')
const template=input('index.html').replace('</style>',()=>input('juice.css')+input('farm.css')+input('park.css')+input('island.css')+'</style>').replace(/([\d.]+)cqw/g,'calc($1 * var(--unit))')
assert(!template.includes('cqw'))
const page=android?template.replace('</head>','<link rel="preload" as="image" href="'+images[0]+'"></head>'):template
if(android)assert(Buffer.byteLength(page)+Buffer.byteLength(constants)+Buffer.byteLength(script)<1024*1024,'Android startup page exceeds 1 MiB')
writeFileSync(output+'/index.html',page.replace('<script src="game.js"></script>',()=>'<script>'+constants+';\n'+script+'</script>'))
console.log(letters.length,stories.length,keys.length)

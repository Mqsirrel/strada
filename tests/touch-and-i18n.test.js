import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {parseHTML} from 'linkedom'
import {setLang,getLang,isRtl,t,sectionName,savedLang} from '../src/i18n.js'
import {steeringAt,TouchDeck} from '../src/touch.js'
import {Drive} from '../src/drive.js'
import {SurfaceImages,materialImage} from '../src/surface-images.js'
import {neutralBosco} from '../src/bosco.js'
import {neutralOnda} from '../src/onda.js'

test('Arabic is default with RTL direction, complete key switching, and persistence',()=>{
  const prevDoc=globalThis.document
  const prevStore=globalThis.localStorage
  const {document}=parseHTML('<!DOCTYPE html><html lang="ar" dir="rtl"><head><title></title></head><body></body></html>')
  const store=new Map()
  globalThis.document=document
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
  try{
    assert.equal(savedLang('strada-passo-sera-1'),0)
    setLang(0)
    assert.equal(getLang(),0)
    assert.equal(isRtl(),true)
    assert.equal(document.documentElement.lang,'ar')
    assert.equal(document.documentElement.dir,'rtl')
    assert.match(document.title,/سترادا/)
    assert.equal(t('resume'),'متابعة')
    assert.equal(sectionName(0),'لاغو دي سيرا')
    assert.equal(t('finishName'),'بونتا ستيلا')

    setLang(1)
    assert.equal(getLang(),1)
    assert.equal(isRtl(),false)
    assert.equal(document.documentElement.lang,'en')
    assert.equal(document.documentElement.dir,'ltr')
    assert.equal(document.title,'STRADA — Passo Sera')
    assert.equal(t('resume'),'Resume')
    assert.equal(sectionName(0),'Lago di Sera')

    store.set('strada-passo-sera-1',JSON.stringify({lang:1}))
    assert.equal(savedLang('strada-passo-sera-1'),1)
    store.set('strada-passo-sera-1',JSON.stringify({lang:0}))
    assert.equal(savedLang('strada-passo-sera-1'),0)
    setLang(0)
  }finally{
    globalThis.document=prevDoc
    globalThis.localStorage=prevStore
  }
})

test('index.html starts in Arabic RTL with zero English flash',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8')
  assert.match(html,/<html lang="ar" dir="rtl">/)
  assert.match(html,/<title>سترادا — باسو سيرا<\/title>/)
  assert.match(html,/جارٍ فتح الطريق/)
  assert.match(html,/لاغو دي سيرا/)
})

test('Improved wheel curve is smoother and responsive with soft-center anchoring',()=>{
  // Center deadzone stays clean.
  assert.equal(steeringAt(0,1),0)
  assert.equal(steeringAt(0.01,1),0)
  // Mid-range travel reaches meaningfully more lock than the old steep curve.
  const mid=steeringAt(0.28,1)
  assert(mid>0.44&&mid<0.55,'Expected responsive mid-range turn, got '+mid)
  // Full lock reached cleanly at reach limits.
  assert.equal(steeringAt(0.42,0),1)
  assert.equal(steeringAt(-0.56,1),-1)
  assert.equal(steeringAt(0.74,2),1)

  const styles=new Map()
  const node={
    dataset:{hold:'steer'},
    classList:{toggle(){}},
    setPointerCapture(){},
    getBoundingClientRect:()=>({left:0,width:200}),
    style:{
      setProperty:(k,v)=>styles.set(k,v),
      removeProperty:k=>styles.delete(k)
    }
  }
  const deck=new TouchDeck({reach:1})
  // Touching slightly off-center (x=115 => raw=0.15 <= 0.28) anchors softly at 0 (no jerk).
  deck.begin({pointerId:1,clientX:115,clientY:50},node)
  const v={turn:0,throttle:0,brake:0,hand:0,look:0,back:0,analog:false,touch:false}
  deck.read(v)
  assert.equal(v.turn,0)
  assert.equal(v.analog,true)
  assert.equal(v.touch,true)
  // Sliding right updates sub-pixel shift, twist, and steer fill.
  deck.move({pointerId:1,clientX:165,clientY:50})
  deck.read(v)
  assert(v.turn>0.7,'Expected strong right turn from anchored drag, got '+v.turn)
  assert.match(styles.get('--shift'),/\.\d{2}px$/)
  assert(styles.get('--twist').endsWith('deg'))
  assert(Number(styles.get('--steer'))>0.7)
  // Releasing clears all CSS properties.
  deck.end(1)
  assert.equal(styles.has('--shift'),false)
  assert.equal(styles.has('--twist'),false)
  assert.equal(styles.has('--steer'),false)

  // Tapping far left (x=10 => raw=-0.9 > 0.28) steers immediately.
  deck.begin({pointerId:2,clientX:10,clientY:50},node)
  deck.read(v)
  assert.equal(v.turn,-1)
  deck.end(2)
})

test('Analog touch steering turns in faster than keyboard without altering default physics',()=>{
  const a=new Drive(),b=new Drive()
  a.select(0);b.select(0)
  a.reset(98);b.reset(98)
  a.vel=b.vel=22
  a.rpm=b.rpm=Math.max(955,a.setRatio(true))
  for(let i=0;i<15;i++){
    a.tick({throttle:0,brake:0,turn:.8,hand:0,analog:true})
    b.tick({throttle:0,brake:0,turn:.8,hand:0})
  }
  assert(a.angle>b.angle*1.35,'Analog angle should track faster: '+a.angle+' vs '+b.angle)
  assert(a.steer>b.steer*1.15,'Analog wheel lock should respond faster: '+a.steer+' vs '+b.steer)
})

test('SurfaceImages uses mobile pre-scaled files when enabled and neutralBosco creates valid 2x2x2 array',async()=>{
  const calls=[]
  const source={
    async loadAsync(url){
      calls.push(url)
      if(url.includes('/m/aretes.webp'))throw Error('404')
      return {width:512,height:512,decode:async()=>{}}
    }
  }
  const bank=new SurfaceImages(true,0,8192,null,source)
  bank.useMobileFiles=true
  const hit=await bank.load('slate.webp')
  assert.equal(calls[0],'./surface/m/slate.webp')
  assert.equal(hit.image.width,512)
  await bank.load('aretes.webp')
  assert.deepEqual(calls.slice(1),['./surface/m/aretes.webp','./surface/aretes.webp'])

  const placeholder=neutralBosco()
  assert.equal(placeholder.isDataArrayTexture,true)
  assert.equal(placeholder.image.width,2)
  assert.equal(placeholder.image.height,2)
  assert.equal(placeholder.image.depth,2)

  const ondaPlaceholder=neutralOnda()
  assert.equal(ondaPlaceholder.isDataTexture,true)
  assert.equal(ondaPlaceholder.image.width,2)
  assert.equal(ondaPlaceholder.image.height,2)

  // Verify botany, beads, chip, weather route through mobileFiles when enabled.
  const routed=[]
  const mobileSource={
    async loadAsync(url){
      routed.push(url)
      return {width:512,height:512,decode:async()=>{}}
    }
  }
  const mobileBank=new SurfaceImages(true,0,8192,null,mobileSource)
  mobileBank.useMobileFiles=true
  for(const f of ['botany.webp','beads.webp','chip.webp','weather.webp']){
    await materialImage(f,mobileBank)
  }
  assert.deepEqual(routed,[
    './surface/m/botany.webp',
    './surface/m/beads.webp',
    './surface/m/chip.webp',
    './surface/m/weather.webp'
  ])
})

test('Self-hosted IBM Plex Sans Arabic font is configured with Arabic unicode-range and zero external URLs',async()=>{
  const css=await readFile(new URL('../src/style.css',import.meta.url),'utf8')
  assert.match(css,/font-family:"IBM Plex Sans Arabic"/)
  assert.match(css,/unicode-range:U\+0600-06FF/)
  assert.match(css,/font-display:swap/)
  assert.doesNotMatch(css,/https?:\/\//)
  const woff=await readFile(new URL('../src/fonts/ibm-plex-sans-arabic-400.woff2',import.meta.url))
  assert.equal(woff.subarray(0,4).toString('ascii'),'wOF2')
})

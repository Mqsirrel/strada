// Pack dist/models/* into lossless gzipped bundles matching src/asset.js's
// packedModels() format, verify every slice round-trips identically, remove
// superseded unpacked model files, inject the manifest/preloads into
// dist/index.html, and add dist/.nojekyll for GitHub Pages.
import {createHash} from 'node:crypto'
import {mkdir,readFile,unlink,writeFile} from 'node:fs/promises'
import {gunzipSync,gzipSync} from 'node:zlib'
import path from 'node:path'
import assert from 'node:assert/strict'
import {buildPacks} from './site-packs.mjs'

const dist='dist'
const hash=data=>createHash('sha256').update(data).digest('hex')
const {manifest,content,markup}=await buildPacks(dist)

// Split lago.bin into near (starting basin, |pole| <= 6400) and far tiles so
// initial iPhone loads skip ~1.9 MB of distant shoreline geometry.
function splitLakeTiles(gzBytes){
  const raw=gunzipSync(gzBytes)
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  assert.equal(view.getUint32(0,true),0x4f47414c,'Invalid lago.bin header')
  const count=view.getUint32(4,true)
  const near=[],far=[]
  const tileHashes=[]
  let p=8
  for(let i=0;i<count;i++){
    const start=p
    const pole=view.getUint32(p,true)|0;p+=4
    const parts=view.getUint32(p,true);p+=4
    for(let j=0;j<parts;j++){
      const n=view.getUint32(p,true);p+=4
      const k=view.getUint32(p,true);p+=4
      p+=n*6+n*3+n*4+k*2
    }
    const slice=raw.subarray(start,p)
    tileHashes.push(hash(slice))
    if(pole>=-1920&&pole<=5120)near.push(slice)
    else far.push(slice)
  }
  assert.equal(p,raw.length,'Truncated lago.bin')
  const packTiles=list=>{
    const header=Buffer.alloc(8)
    header.writeUInt32LE(0x4f47414c,0)
    header.writeUInt32LE(list.length,4)
    return Buffer.concat([header,...list])
  }
  const nearRaw=packTiles(near),farRaw=packTiles(far)
  // Round-trip verify every tile hash and count.
  const verify=buf=>{
    const v=new DataView(buf.buffer,buf.byteOffset,buf.byteLength)
    assert.equal(v.getUint32(0,true),0x4f47414c)
    const c=v.getUint32(4,true)
    const out=[]
    let q=8
    for(let i=0;i<c;i++){
      const s=q
      q+=4
      const parts=v.getUint32(q,true);q+=4
      for(let j=0;j<parts;j++){
        const n=v.getUint32(q,true);q+=4
        const k=v.getUint32(q,true);q+=4
        q+=n*6+n*3+n*4+k*2
      }
      out.push(hash(buf.subarray(s,q)))
    }
    assert.equal(q,buf.length)
    return out
  }
  const check=[...verify(nearRaw),...verify(farRaw)].sort()
  assert.deepEqual(check,tileHashes.slice().sort(),'Lake tile SHA-256 mismatch')
  return {
    nearCount:near.length,farCount:far.length,
    nearGz:gzipSync(nearRaw,{level:8}),farGz:gzipSync(farRaw,{level:8})
  }
}

const lakePath=path.join(dist,'models/lago.bin')
const lakeOrig=await readFile(lakePath)
const {nearCount,farCount,nearGz,farGz}=splitLakeTiles(lakeOrig)
const nearFile='models/lago-near-'+hash(nearGz).slice(0,16)+'.bin'
const farFile='models/lago-far-'+hash(farGz).slice(0,16)+'.bin'
await writeFile(path.join(dist,nearFile),nearGz)
await writeFile(path.join(dist,farFile),farGz)
await unlink(lakePath)
manifest.lago=['./'+nearFile,'./'+farFile]
console.log(
  'Lake split:',nearCount,'near +',farCount,'far tiles;',
  `${(lakeOrig.length/1024).toFixed(0)}KB -> ${(nearGz.length/1024).toFixed(0)}KB near + ${(farGz.length/1024).toFixed(0)}KB far`
)

// Write bundles and verify every packed slice matches its source file.
const unpacked=new Map()
for(const [file,bytes] of content){
  const target=path.join(dist,file)
  await mkdir(path.dirname(target),{recursive:true})
  await writeFile(target,bytes)
  const raw=gunzipSync(bytes)
  const groupIdx=manifest.groups.findIndex(g=>g[0]==='./'+file)
  assert(groupIdx>=0,'Missing group for '+file)
  assert.equal(raw.length,manifest.groups[groupIdx][1],'Group size mismatch for '+file)
  unpacked.set(groupIdx,raw)
}

let saved=0
const names=Object.keys(manifest.files)
for(const name of names){
  const [groupIdx,start,length]=manifest.files[name]
  const srcPath=path.join(dist,name)
  const orig=await readFile(srcPath)
  assert.equal(orig.length,length,'Length mismatch for '+name)
  const slice=unpacked.get(groupIdx).subarray(start,start+length)
  assert.equal(hash(slice),hash(orig),'SHA-256 mismatch for '+name)
  saved+=orig.length
}

for(const name of names){
  await unlink(path.join(dist,name))
}

let bundleBytes=0
for(const bytes of content.values())bundleBytes+=bytes.length

const htmlPath=path.join(dist,'index.html')
let html=await readFile(htmlPath,'utf8')
assert(html.includes('</head>'),'Missing </head> in dist/index.html')
assert(!html.includes('id="strada-packs"'),'dist/index.html already packed')
// Prioritise main JS bundle over non-critical images/fetches.
html=html.replace(/<script type="module" crossorigin src="\.\/assets\/([^"]+)">/, '<script type="module" crossorigin fetchpriority="high" src="./assets/$1">')
const manifestTag='<script type="application/json" id="strada-packs">'+JSON.stringify(manifest)+'</script>'
const finalMarkup=markup.map(tag=>tag.startsWith('<script type="application/json" id="strada-packs">')?manifestTag:tag)
const page=html.replace('</head>','  '+finalMarkup.join('\n  ')+'\n</head>')
await writeFile(htmlPath,page)
await writeFile(path.join(dist,'.nojekyll'),'')

// Stamp Service Worker cache version from the packed HTML + manifest hash.
const swPath=path.join(dist,'sw.js')
const swHash=hash(page).slice(0,12)
const sw=(await readFile(swPath,'utf8')).replaceAll('__STRADA_CACHE__','strada-'+swHash)
assert(!sw.includes('__STRADA_CACHE__'),'Failed to stamp SW cache version')
await writeFile(swPath,sw)

console.log(
  'Pages pack:',
  names.length,'model files ->',
  content.size,'bundles;',
  'saved',saved-bundleBytes,'bytes',
  `(${(saved/1048576).toFixed(2)} MiB -> ${(bundleBytes/1048576).toFixed(2)} MiB)`
)

// Pack dist/models/* into lossless gzipped bundles matching src/asset.js's
// packedModels() format, verify every slice round-trips identically, remove
// superseded unpacked model files, inject the manifest/preloads into
// dist/index.html, and add dist/.nojekyll for GitHub Pages.
import {createHash} from 'node:crypto'
import {mkdir,readFile,unlink,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import path from 'node:path'
import assert from 'node:assert/strict'
import {buildPacks} from './site-packs.mjs'

const dist='dist'
const hash=data=>createHash('sha256').update(data).digest('hex')
const {manifest,content,markup}=await buildPacks(dist)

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
const html=await readFile(htmlPath,'utf8')
assert(html.includes('</head>'),'Missing </head> in dist/index.html')
assert(!html.includes('id="strada-packs"'),'dist/index.html already packed')
const page=html.replace('</head>','  '+markup.join('\n  ')+'\n</head>')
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

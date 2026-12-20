import * as T from 'three'
import {boscoData,neutralBosco} from './bosco.js'
import {handheld,SurfaceImages} from './surface-images.js'
import {prepareCoachView,beginCoachView} from './coach-lod.js'
import {collectLamps} from './lamp-field.js'
import {PhotoLens} from './lens.js'
import {orbitCamera} from './orbit.js'
import {impactView} from './incident.js'
import {BarrierMeshes} from './rail-repair.js'
import {LightRig,makeSky,common,surfaceFiles,fetchMaps,snapShadow} from './light.js'
import {loadCockpit} from './cockpit.js'
import {habitatData,Nature} from './nature.js'
import {loadCrinale} from './crinale.js'
import {loadLampGlass} from './lamp-glass.js'
import {ondaData,neutralOnda} from './onda.js'
import {Riva} from './riva.js'
import {readRiva} from './riva-records.js'
import {profiles,renderPixelCap,screenScale,effectPlan,reflectionSchedule} from './fidelity.js'
import {reflectionBand} from './reflection-band.js'
import {signage} from './signage.js'
import {surfaceMaterials} from './surface.js'
import {Landscape} from './landscape.js'
import {corridor} from './road.js'
import {RoadBands} from './road-bands.js'
import {vehicleData,Motor,lineup} from './motor.js'
import {ContactTrails} from './contact-trails.js'
import {Leaves} from './leaves.js'
import {Rainfall} from './weather.js'
import {CrashFX} from './crash-fx.js'
import {loadVillages} from './villages.js'
import {SunCache} from './sun-cache.js'
import {Optics} from './optics.js'
import {outputExtent} from './reconstruct.js'
import {loadTunnels} from './tunnels.js'
import {Rival} from './rival.js'
import {loadForte} from './forte.js'
import {loadPorto} from './porto.js'
import {fleetKey,fetchFleet} from './fleet.js'
import {loadCascata} from './cascata.js'
import {loadObservatory} from './osservatorio.js'
import {loadTiming} from './cronometro.js'
import {loadSprigs} from './sprigs.js'
import {loadIvy} from './ivy.js'
import {falesiaData} from './falesia.js'
import {pietraData} from './pietra.js'
import {argineData} from './argine.js'
import {SoilView} from './soil-view.js'
import {loadSottobosco} from './sottobosco.js'
import {setCoat} from './patina.js'
import {warmRoot,warmCrash} from './warmup.js'
import {Glance} from './glance.js'
import {loadStella} from './stella.js'
import {loadFunivia} from './funivia.js'
import {loadBridges} from './bridges.js'
import {loadBasin,loadBasinFar,loadPromontorio} from './basin.js'
import {CHUNK,roadPoint,heading,curve,grade,bank,clamp,smooth,blend,forests,mix} from './route.js'

const V=T.Vector3, M=T.Matrix4
const defaultViews=[
  {z:5.39,y:2.067,tilt:.147,fov:49.4},
  {z:7.8,y:3.34,tilt:.204,fov:54},
  {z:-.68,y:1.137,tilt:.039,fov:64},
  {z:-2.34,y:.76,tilt:.038,fov:65},
  {z:.18,y:1.105,tilt:.054,fov:64}
]
function target(width,height,depth=false,mips=false,samples=0){
  return new T.WebGLRenderTarget(width,height,{
    generateMipmaps:mips,
    minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,
    depthBuffer:true,
    depthTexture:depth?new T.DepthTexture(width,height,T.UnsignedIntType):null,
    samples
  })
}
function release(g){
  g.removeFromParent()
  g.traverse(o=>{if(o.userData.own)o.geometry.dispose()})
}
function emptyCockpit(){
  return {root:{visible:false},imperial:false,hands:false,depthEnabled:false,
    update(){},reflect(){},moveEye(){},repair(){},impact(){},sunMap:{update(){}}}
}
const deferredOrder=['bridges','tunnels','forte','villages','lagoFar','cascade','porto','funivia','observatory','promontorio','stella']
const deferredRanges={
  bridges:[180,24000],
  tunnels:[1000,24000],
  forte:[188,6492],
  villages:[596,24000],
  lagoFar:[5200,24500],
  cascade:[2700,6200],
  porto:[6880,10820],
  funivia:[15000,20000],
  observatory:[16220,20220],
  promontorio:[16500,24500],
  stella:[21700,24500]
}
const nextPaint=()=>
  typeof requestAnimationFrame==='function'&&!globalThis.document?.hidden
    ? new Promise(resolve=>{
        let done=false
        const finish=()=>{if(!done){done=true;resolve()}}
        requestAnimationFrame(finish)
        setTimeout(finish,40)
      })
    : new Promise(resolve=>setTimeout(resolve,0))
export class Renderer {
  constructor(canvas,report){
    this.canvas=canvas
    this.report=report
    this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})
    this.r.info.autoReset=false
    this.r.setClearColor(0x89949e)
    this.scene=new T.Scene()
    // Transform dynamic objects once, then reuse the results for every
    // shadow, paint, glass and asphalt pass in the same frame.
    this.scene.matrixWorldAutoUpdate=false
    this.camera=new T.PerspectiveCamera(51,1.77,.222,6600)
    this.camera.layers.enable(1)
    this.camera.layers.enable(2)
    this.camera.layers.enable(3)
    this.camera.layers.enable(4)
    this.camera.layers.enable(5)
    this.camera.layers.enable(6)
    this.camera.layers.enable(7)
    this.camera.layers.enable(9) // Opaque foreground depth, main camera only
    this.stage=new T.Group()
    this.scene.add(this.stage)
    this.chunks=new Map()
    this.bands=new RoadBands(this.stage)
    this.barriers=new BarrierMeshes()
    this.scale=1
    this.adaptive=false
    this.mirrorScale=.712
    this.frame=0
    this.roadFrame=this.paintFrame=-5
    this.probeMark=-Infinity
    this.nextFace=0
    this.lightMark=-Infinity
    this.camIndex=0
    this.look=new Glance()
    this.view=profiles[0]
    this.data={}
    this.garage=new Map()
    this.partners=new Map()
    this.models=new Map()
    this.position=0
    this.lens=new PhotoLens()
  }
  async prepare(index=0,redraw,opts={}){
    const {eager=false,cockpit:wantCockpit=false,lazyWarm=false}=opts
    this.lazyWarm=lazyWarm
    this.view=profiles[index]||profiles[0]
    const w=this.canvas.clientWidth||globalThis.innerWidth||0
    const h=this.canvas.clientHeight||globalThis.innerHeight||0
    this.handheld=handheld(globalThis.matchMedia?.('(pointer:coarse)').matches,w,h)
    const images=this.images=new SurfaceImages(this.handheld,index,this.r.capabilities.maxTextureSize,redraw)
    this.landscape=new Landscape()
    this.landscape.configure(this.view)
    this.landscape.warm(0)
    this._deferred=new Map()
    this._cockpitTask=null
    // Pre-create shared uniform slots so Phase 1 geometry builds can run in
    // parallel with texture downloads instead of waiting behind a waterfall.
    const mapNames=[...surfaceFiles,'botany.webp']
    const slots={}
    for(const n of [...mapNames,'bosco','onda'])slots[n.split('.')[0]]={value:null}
    slots.signs={value:signage()}
    this.preloadMaps=Object.keys(slots)
    this.rig=new LightRig(slots)
    this.u=this.rig.u
    this.soil=new SoilView(this.u)
    this.sky=makeSky(this.u)
    this.scene.add(this.sky)
    this.trails=new ContactTrails(this.scene,this.u)
    this.leaves=new Leaves(this.scene,this.u)
    this.precipitation=new Rainfall(this.scene,this.u)
    this.crashes=new CrashFX(this.scene,this.u)
    this.u.crashLight={value:this.crashes.heat}
    this.shadowCamera=new T.OrthographicCamera(-55,55,33,-33,1,238)
    this.sunCache=new SunCache()
    this.sunCache.maxResolution=this.handheld&&this.view!==profiles[4]&&this.view!==profiles[5]?1536:0
    this.shadowDepth=new T.MeshDepthMaterial({side:T.DoubleSide})
    this.shadowDepth.colorWrite=false
    this.mirrorTex=target(720,405,false,true)
    this.mirrorCamera=new T.PerspectiveCamera()
    this.mirrorCamera.layers.enable(3)
    this.mirrorCamera.layers.enable(4)
    this.mirrorCamera.layers.enable(5)
    this.mirrorCamera.layers.enable(8)
    // The hill silhouettes baked into the sky are sufficient in shallow puddles.
    this.u.mirrorMap.value=this.mirrorTex.texture
    const initialProbe=this.handheld&&this.view!==profiles[3]&&this.view!==profiles[4]&&this.view!==profiles[5]?192:256
    this.cubeTarget=new T.WebGLCubeRenderTarget(initialProbe,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    this.cubeCam=new T.CubeCamera(.11,1300,this.cubeTarget)
    this.u.probe.value=this.cubeTarget.texture
    this.cubeCam.layers.enable(1)
    this.cubeCam.layers.enable(3)
    const loadInterior=wantCockpit||eager
    const loadBoscoNow=eager
    const loadOndaNow=eager
    const loadBridgesNow=eager
    let count=0
    const total=mapNames.length+14+(loadOndaNow?1:0)+(loadBridgesNow?1:0)+(loadBoscoNow?1:0)+(loadInterior?1:0)
    const notify=()=>this.report?.(++count/total)
    const track=p=>Promise.resolve(p).then(v=>{notify();return v})
    const habitatP=habitatData()
    this._boscoLoaded=loadBoscoNow
    this._ondaLoaded=loadOndaNow
    if(!loadBoscoNow)this.u.bosco.value=neutralBosco()
    if(!loadOndaNow)this.u.onda.value=neutralOnda()
    const [maps,data,habitat,lite,,bridges,basin,ivy,sprigs,timing,understory,relief,strata,bankBeds,crinale,lampGlass,coast,cockpit]=await Promise.all([
      fetchMaps(mapNames,notify,images).then(m=>{for(const k in m)this.u[k].value=m[k].value;return m}),
      track(vehicleData(0)),
      habitatP,
      track(eager?fetchFleet(vehicleData):vehicleData(0,true).then(m=>[m,null,null,null,null,null])),
      Promise.all([
        loadBoscoNow?track(boscoData()).then(t=>{this.u.bosco.value=t;return t}):Promise.resolve(null),
        loadOndaNow?track(ondaData()).then(t=>{this.u.onda.value=t;return t}):Promise.resolve(null)
      ]),
      loadBridgesNow?track(loadBridges(this.u,images)):Promise.resolve(null),
      track(loadBasin(this.u,{eager})),
      track(loadIvy(this.u)),
      track(habitatP.then(h=>loadSprigs(this.u,h))),
      track(loadTiming(this.u)),
      track(loadSottobosco(this.u)),
      track(falesiaData()),
      track(pietraData()),
      track(argineData()),
      track(loadCrinale(this.u)),
      track(loadLampGlass(this.u)),
      track(readRiva()),
      loadInterior?track(loadCockpit(this.u)):Promise.resolve(null)
    ])
    this.trafficData=lite
    this.rival=new Rival(this.scene,lite)
    this.trafficPool=new Map()
    this.localCars=[]
    this.standby=lite.map(()=>[])
    this.trafficLookup=t=>this.trafficPool.get(t)
    this.crinale=crinale
    this.lampGlass=lampGlass
    this.timing=timing
    this.ivy=ivy
    this.sprigs=sprigs
    this.understory=understory
    this.bridges=bridges||null
    this.basin=basin
    if(bridges)basin.crossings=bridges.root
    if(cockpit){
      this.cockpit=cockpit
      this.cockpitLoaded=true
      this.scene.add(cockpit.root)
    }else{
      this.cockpit=emptyCockpit()
      this.cockpitLoaded=false
    }
    this.scene.add(crinale.root,lampGlass.root,timing.root,basin.root)
    if(bridges)this.scene.add(bridges.root)
    this.materials=surfaceMaterials(this.u)
    this.nature=new Nature(habitat,this.u,this.landscape,relief,strata,bankBeds)
    this.nature.view=this.view
    this.nature.density=this.view.density
    this.u.sight.value=this.view.sight
    this.landscape.configure(this.view)
    this.riva=new Riva(habitat,this.u,coast)
    this.scene.add(this.riva.root,this.nature.root,ivy.root,sprigs.root,understory.root)
    if(!eager)await nextPaint()
    this.data[0]=data
    await this.changeCar(0)
    this.setupPost()
    this.resize()
    if(!eager){
      await nextPaint()
      await this.streamAsync(0)
    }else{
      this.stream(0,true)
      await this.ensureWorld(null,null,true)
    }
    notify()
  }
  ensureLandmark(name,onReady,skipWarm=false){
    if(this._deferred.has(name))return this._deferred.get(name)
    const run=async()=>{
      let obj,parent=this.scene
      switch(name){
        case 'bridges':obj=await loadBridges(this.u,this.images);this.bridges=obj;this.basin.crossings=obj.root;break
        case 'tunnels':obj=await loadTunnels(this.u,this.images);this.tunnels=obj;break
        case 'forte':obj=await loadForte(this.u,this.images);this.forte=obj;parent=this.basin.root;break
        case 'villages':obj=await loadVillages(this.u,this.r,this.images);this.villages=obj;break
        case 'lagoFar':await loadBasinFar(this.basin);onReady?.(name,this.basin,true);return this.basin
        case 'cascade':obj=await loadCascata(this.u);this.cascade=obj;break
        case 'porto':obj=await loadPorto(this.u);this.porto=obj;parent=this.basin.root;break
        case 'funivia':obj=await loadFunivia(this.u);this.funivia=obj;break
        case 'observatory':obj=await loadObservatory(this.u);this.observatory=obj;break
        case 'promontorio':await loadPromontorio(this.basin);onReady?.(name,this.basin,true);return this.basin
        case 'stella':obj=await loadStella(this.u,this.images);this.stella=obj;break
        default:return null
      }
      parent.add(obj.root)
      if(!skipWarm)await warmRoot(this,obj.root)
      const curD=(this.index??0)*CHUNK
      const [lo,hi]=deferredRanges[name]
      const near=curD>=lo-800&&curD<=hi+800
      if(near&&name!=='bridges')this.force=true
      onReady?.(name,obj,!near)
      return obj
    }
    const task=run().catch(err=>{
      this._deferred.delete(name)
      console.warn('Deferred landmark failed:',name,err)
    })
    this._deferred.set(name,task)
    return task
  }
  ensureCockpit(onReady){
    if(this.cockpitLoaded)return Promise.resolve(this.cockpit)
    if(this._cockpitTask)return this._cockpitTask
    this._cockpitTask=loadCockpit(this.u).then(async cockpit=>{
      cockpit.imperial=this.cockpit.imperial
      cockpit.hands=this.cockpit.hands
      this.cockpit=cockpit
      this.cockpitLoaded=true
      this.scene.add(cockpit.root)
      await warmRoot(this,[cockpit.root,cockpit.sunMap?.scene])
      this.force=true
      onReady?.()
      return cockpit
    }).catch(err=>{
      this._cockpitTask=null
      console.warn('Cockpit failed to load:',err)
    })
    return this._cockpitTask
  }
  ensureWorld(d,onReady,skipWarm=false){
    const tasks=[]
    for(const name of deferredOrder){
      const [lo,hi]=deferredRanges[name]
      if(d==null||d>=lo&&d<=hi)tasks.push(this.ensureLandmark(name,onReady,skipWarm))
    }
    return Promise.all(tasks)
  }
  streamDeferred(onReady){
    if(this._streaming)return
    this._streaming=true
    this._streamReady=onReady
    const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    const nearSet=new Set(['bridges','tunnels','forte','villages'])
    ;(async()=>{
      if(this.trafficData?.some(x=>!x)){
        await pause(60)
        try{
          await Promise.all([1,2,3,4,5].map(i=>
            this.trafficData[i]?null:vehicleData(i,true).then(m=>{this.trafficData[i]=m})
          ))
          onReady?.('traffic',null,false)
        }catch(err){console.warn('Deferred traffic failed:',err)}
      }
      if(!this._ondaLoaded){
        await pause(120)
        try{
          const old=this.u.onda.value
          const tex=await ondaData()
          this.u.onda.value=tex
          this._ondaLoaded=true
          if(this.r?.initTexture&&!this.r.getContext().isContextLost())this.r.initTexture(tex)
          old?.dispose?.()
          onReady?.('onda',tex,false)
        }catch(err){console.warn('Deferred onda failed:',err)}
      }
      if(!this._boscoLoaded){
        await pause(220)
        try{
          const old=this.u.bosco.value
          const tex=await boscoData()
          this.u.bosco.value=tex
          this._boscoLoaded=true
          if(this.r?.initTexture&&!this.r.getContext().isContextLost())this.r.initTexture(tex)
          old?.dispose?.()
          onReady?.('bosco',tex,false)
        }catch(err){console.warn('Deferred bosco failed:',err)}
      }
      await pause(600)
      if(this.handheld||this.lazyWarm){
        const extra=[this.trails?.mesh,this.leaves?.mesh,this.precipitation?.mesh]
        if(this.materials?.stream)extra.push(new T.Mesh(this.sky.geometry,this.materials.stream))
        for(const item of extra.filter(Boolean)){
          await warmRoot(this,item)
          await pause(80)
        }
        await warmCrash(this)
      }
      for(const name of deferredOrder){
        if(!this._deferred.has(name)){
          await this.ensureLandmark(name,onReady)
          await pause(nearSet.has(name)?300:450)
        }
      }
    })()
  }
  model(id){
    if(this.data[id])return Promise.resolve(this.data[id])
    if(!this.models.has(id))this.models.set(id,vehicleData(id).then(model=>this.data[id]=model)
      .finally(()=>this.models.delete(id)))
    return this.models.get(id)
  }
  async changeCar(id,tint=lineup[id].tint){
    if(!this.data[id])await this.model(id)
    if(!this.trafficData[id])this.trafficData[id]=await vehicleData(id,true)
    prepareCoachView(this.data[id])
    this.crashes?.reset()
    this.cockpit?.repair?.()
    if(this.car){
      this.crashes?.prepareBodies?.([this.data[id]])
      this.car.removeFromParent()
      this.reflector.removeFromParent()
    }
    // Keep at most one pair per model. Disposing the last owner of the
    // full paint program used to make the driver relink the whole glass
    // and wheel shader during the first frame of every garage change.
    // CrashFX still owns and detaches the per-run deformed shell.
    let pair=this.garage.get(id)
    if(!pair){
      const car=new Motor(this.data[id],this.u,common,tint,this.data[0])
      car.traverse(o=>o.layers.set(2))
      car.renderOrder=-40
      // Match the exact shell projection, but run no paint, light or
      // cabin shader behind the outer skin. The bias accommodates independent
      // depth rounding in the colour program. Dented cars bypass this pass.
      const z=new T.Mesh(car.shell.geometry,new T.ShaderMaterial({
        side:T.DoubleSide,colorWrite:false,uniforms:car.params,
        polygonOffset:true,polygonOffsetFactor:.23,polygonOffsetUnits:8,
        vertexShader:car.material.vertexShader,
        fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
      }))
      z.layers.set(9);z.visible=false;z.renderOrder=-35
      z.name='Shell depth'
      car.shell.add(z)
      car.cover=z
      // The puddle pass only needs a lighter silhouette.
      const reflector=new Motor(this.trafficData[id],this.u,common,tint)
      reflector.traverse(o=>o.layers.set(8))
      reflector.renderOrder=-38
      pair={car,reflector}
      this.garage.set(id,pair)
    }
    this.car=pair.car
    this.reflector=pair.reflector
    this.car.setPaint(tint)
    this.reflector.setPaint(tint)
    this.scene.add(this.car,this.reflector)
    if(this.handheld){
      for(const [k,old] of this.garage){
        if(k===id)continue
        old.car.cover?.material?.dispose?.()
        this.garage.delete(k)
        if(k!==0)delete this.data[k]
      }
    }
    this.trails.reset()
    this.force=true
  }
  setFidelity(view,scale,mirrorScale,adaptive=false){
    if(view!==this.view){
      this.view=view
      this.nature.view=view
      this.nature.density=view.density
      this.u.sight.value=view.sight
      this.landscape.configure(view)
      this.index=undefined
      this.force=true
    }
    if(!adaptive&&this.adaptive&&this.sunCache.resolution!==view.shadow)this.force=true
    this.adaptive=adaptive
    const {paint:size,atlas}=effectPlan(view,scale,adaptive)
    this.sunCache.resolution=atlas
    this.sunCache.maxResolution=this.handheld&&view!==profiles[4]&&view!==profiles[5]?1536:0
    const probeSize=this.handheld&&view!==profiles[3]&&view!==profiles[4]&&view!==profiles[5]?Math.min(size,192):size
    if(this.cubeTarget.width!==probeSize){
      this.cubeTarget.setSize(probeSize,probeSize)
      this.probeMark=-Infinity
    }
    this.scale=scale
    this.mirrorScale=mirrorScale
    this.resize()
  }
  resize(exportPixels=0){
    this.width=Math.max(2,this.canvas.clientWidth);this.height=Math.max(2,this.canvas.clientHeight)
    const ratio=this.width/this.height
    const factor=exportPixels?Math.min(4096/Math.max(this.width,this.height),Math.sqrt(exportPixels/(this.width*this.height))):
      screenScale(this.width,this.height,devicePixelRatio,this.scale,renderPixelCap(this.view,this.handheld))
    const w=Math.max(2,Math.round(this.width*factor)),h=Math.max(2,Math.round(this.height*factor))
    this.camera.aspect=ratio
    this.camera.updateProjectionMatrix()
    const reconstruct=this.reconstruct!==false&&this.adaptive&&this.view!==profiles[1]&&!exportPixels
    const [outW,outH]=outputExtent(w,h,this.width,this.height,devicePixelRatio,reconstruct)
    if(this.canvas.width!==outW||this.canvas.height!==outH)this.r.setSize(outW,outH,false)
    this.mainTarget.setSize(w,h)
    const {detail:density}=effectPlan(this.view,this.scale,this.adaptive,exportPixels)
    this.optics.resize(w,h,density,outW,outH,this.handheld)
    // Resolve subpixel rails and wires while stopped. During a drive the
    // temporal resolve and the dynamic resolution budget share this work.
    const ms=exportPixels?Math.max(.748,this.mirrorScale):this.mirrorScale
    this.mirrorTex.setSize(Math.max(144,Math.round(ms*w)),Math.max(108,Math.round(ms*h)))
    // A resolution change needs a fresh road mirror. It leaves the actual
    // positions of the sun, probe and vehicle unchanged. Preserve those
    // maps rather than rebuilding the entire cube on the first throttle.
    this.mirrorMark=-Infinity
    this.optics.valid=false
  }
  async streamAsync(d){
    const c=Math.floor(d/CHUNK)
    this.index=c
    this.landscape.warm(c)
    const {road,rear}=this.view
    for(const [k,g] of this.chunks)if(k<c-rear||k>c+road){
      this.chunks.delete(k);release(g)
    }
    let built=0
    for(let i=c-rear;i<=c+road;i++)if(!this.chunks.has(i)){
      const g=corridor(i*CHUNK,this.materials,this.landscape.get('road',i))
      this.chunks.set(i,g)
      this.stage.add(g)
      g.updateMatrixWorld(true)
      g.traverse(node=>{node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false})
      if(++built%3===0)await nextPaint()
    }
    this.bands.sync(this.chunks,c,road)
  }
  stream(d,jump=false){
    const c=Math.floor(d/CHUNK)
    if(this.index===c&&!jump)return
    this.index=c
    this.landscape.warm(c)
    const {road,rear}=this.view
    for(const [k,g] of this.chunks)if(k<c-rear||k>c+road){
      this.chunks.delete(k);release(g)
    }
    for(let i=c-rear;i<=c+road;i++)if(!this.chunks.has(i)){
      const g=corridor(i*CHUNK,this.materials,this.landscape.get('road',i))
      this.chunks.set(i,g)
      this.stage.add(g)
      g.updateMatrixWorld(true)
      g.traverse(node=>{node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false})
    }
    this.bands.sync(this.chunks,c,road)
    if(this._streaming)this.ensureWorld(d+2200,this._streamReady)
  }
  visible(d,back,ahead){
    for(const [i,g] of this.chunks){
      const offset=i*CHUNK-d
      g.visible=offset<ahead&&offset+CHUNK> -back
      const {panel,farCount,works,worksCount,bankDepth}=g.userData
      if(bankDepth)bankDepth.visible=g.visible&&offset>=-223&&offset<203
      const far=offset>71*this.view.verge||offset< -153*this.view.verge
      if(g.visible&&panel)panel.drawRange.count=far?farCount:Infinity
      if(g.visible&&works){
        const {contour,worksFull}=g.userData
        const distant=contour&&this.adaptive&&this.longRails!==false&&Math.abs(offset)>230&&
          works.boundingSphere.distanceToPoint(this.camera.position)>Math.max(156,this.mainTarget.height*.225)
        works.drawRange.start=distant?worksFull:0
        works.drawRange.count=distant?contour:far?worksCount:worksFull
      }
    }
  }
  setupPost(){
    this.mainTarget=target(1,1,true)
    this.optics=new Optics(this.mainTarget,this.u)
    this.motion=true
  }
  updateCar(s,shutter=false){
    const {d,l,vel}=s
    const a=heading(d)+(s.yaw||0)
    this.car.position.copy(roadPoint(d,l,-.00117*l*l+.009))
    this.car.rotation.set(Math.atan(grade(d)),-a,Math.atan(bank(d)),'YXZ')
    const brake=s.brakeLight??s.brake??0,light=Math.max(this.u.under.value,s.lamps||0,this.u.dusk.value*.62,this.u.rainCloud.value*.895)
    this.car.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    setCoat(this.car.params,s)
    this.car.updateAero?.(s)
    this.car.updateMatrixWorld()
    const buddy=this.reflector
    buddy.position.copy(this.car.position)
    buddy.quaternion.copy(this.car.quaternion)
    buddy.params.paintRGB.value.copy(this.car.params.paintRGB.value)
    buddy.params.coachFinish.value.copy(this.car.params.coachFinish.value)
    buddy.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    buddy.updateMatrixWorld()
    const u=this.u
    u.playerPos.value.copy(this.car.position);u.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
    u.brakePower.value=brake;u.lampsOn.value=light
    u.forest.value=blend(d,forests,76)
  }
  // A second driver has the same bodywork and deformation mesh as the
  // local car. Both can select the same model: their paint, wheel frames,
  // glass and damage must still be independent. Reuse prepared geometry.
  partner(t){
    const id=t.id
    if(!this.data[id]){
      if(!t.requested){
        t.requested=true
        this.model(id).catch(()=>{}) // retain the small model on a failed transfer
      }
      return null
    }
    if(!this.partners.has(id)){
      const own={...this.u,playerPos:{value:new V()},playerDir:{value:new V(0,0,-1)},odometer:{value:t.d}}
      const car=new Motor(this.data[id],own,common,t.tint,this.data[0])
      car.params.surfaceTag.value=.78
      this.partners.set(id,car)
    }
    return this.partners.get(id)
  }
  updateTraffic(s,orbit,shutter=false){
    const cars=this.trafficPool,lights=this.u.cars.value,axes=this.u.axes.value
    const list=s.nearby??[]
    const back=this.look.enabled||this.incident?278:this.camIndex===4?146:26
    const visible=t=>t.active&&Math.abs(t.d-s.d)<278&&(t.d>s.d-back||orbit)
    for(const [t,car] of cars)if(!visible(t)||!list.includes(t)){
      if(car.data.lite)this.standby[car.data.variant??t.id].push(car)
      car.removeFromParent()
      cars.delete(t)
    }
    let count=0
    for(const t of list){
      if(!visible(t))continue
      let car=cars.get(t)
      const partner=t.remote?this.partner(t):null
      if(partner&&car?.data.lite&&!car.panelDamage){
        car.removeFromParent()
        this.standby[t.id].push(car)
        car=null
      }
      if(!car){
        const index=fleetKey(t)
        if(!partner&&!this.trafficData[index])continue
        car=partner||this.standby[index].pop()||new Motor(this.trafficData[index],this.u,common,t.tint)
        car.setPaint(t.tint)
        car.traverse(o=>o.layers.set(5))
        this.scene.add(car)
        cars.set(t,car)
      }
      const a=heading(t.d)+(t.sign<0?Math.PI:0)+t.yaw
      roadPoint(t.d,t.l,-.00117*t.l*t.l+.009,car.position)
      car.rotation.set(Math.atan(grade(t.d))*t.sign,-a,Math.atan(bank(t.d))*t.sign,'YXZ')
      if(!car.data.lite){
        car.params.playerPos.value.copy(car.position)
        car.params.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
        car.params.odometer.value=t.d
        setCoat(car.params,s)
        car.updateAero?.({time:t.time,vel:t.speed,brake:t.brake,ride:t.visualRide})
      }
      car.poseTraffic(t,this.u.lampsOn.value,shutter)
      car.updateMatrixWorld()
      if(count<lights.length){
        this.localCars[count]=car
        lights[count].set(car.position.x,car.position.y,car.position.z,car.params.brake.value)
        axes[count].set(Math.sin(a),0,-Math.cos(a))
        count++
      }
    }
    this.localCars.length=count
    while(count<lights.length)lights[count++].set(1e4,0,1e4,0)
  }
  positionCamera(s,orbit){
    const {d,l,vel}=s
    const cam=this.camera,aspect=cam.aspect
    const v=defaultViews[this.camIndex]
    const glance=this.look.enabled&&!orbit
    const cutaway=!orbit&&!glance&&impactView(s)
    this.incident=!!cutaway
    if(cutaway)orbit=cutaway
    const seated=orbit?.seat?orbit:null
    const driving=this.cockpitLoaded!==false&&(!!seated||this.camIndex===4&&!orbit&&!this.look.rear)
    cam.near=driving?.077:.222
    const g=grade(d)
    const a=heading(d)
    const speed=smooth(2,70,Math.abs(vel))
    const relAspect=clamp(1.57/aspect,1,2.4)
    if(cam.view?.enabled)cam.clearViewOffset()
    if(orbit&&!seated){
      orbitCamera(cam,s,this.car.position,orbit)
    }else if(glance&&!driving){
      this.look.position(cam,s,this.car.position,this.camIndex)
    }else{
      const look=this.camIndex>=2
      const lead=heading(d+12+speed*8)-a
      const rot=a+(s.camYaw??s.yaw??0)*(look?.87:.42)
      const z=v.z+(look?0:(relAspect-1)*1.13+speed*.28)
      const y=v.y+(!look?(relAspect-1)*.52:0)
      const da=rot+(look?.04:.196)*lead
      cam.position.copy(this.car.position)
      cam.position.x-=Math.sin(rot)*z
      cam.position.z+=Math.cos(rot)*z
      cam.position.y+=y-g*z+(s.shake||0)
      cam.fov=v.fov+(relAspect-1)*(look?8:14)+speed*6
      cam.rotation.set(Math.atan(g)-v.tilt+(s.pitch||0)*.32,-da,(s.camRoll||0)+bank(d)*.48,'YXZ')
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    this.u.eyePos.value.copy(cam.position)
    this.car.visible=!driving&&(!!orbit||glance||this.camIndex<3)
    this.cockpit.root.visible=driving
    if(driving)this.cockpit.update(s,cam,this.car,seated,glance?this.look.angle:0)
  }
  shadow(plan){
    const u=this.u,c=this.shadowCamera
    this.shadowTex=plan.target
    if(plan.first){
      const center=roadPoint(plan.anchor+28,0,3.8)
      const dir=u.sun.value.clone()
      dir.y=mix(.537,.354,u.dusk.value)
      c.position.copy(center).addScaledVector(dir,116)
      c.lookAt(center);c.updateMatrixWorld()
      snapShadow(c,this.shadowTex.width,this.shadowTex.height)
      plan.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    }
    const old=this.scene.overrideMaterial,now=u.clock.value
    this.scene.overrideMaterial=this.shadowDepth
    this.sky.visible=false
    u.clock.value=plan.phase
    this.r.setRenderTarget(this.shadowTex)
    this.visible(plan.anchor,77,162)
    c.layers.set(0)
    this.r.render(this.scene,c)
    c.layers.set(3)
    this.nature.selectPass(3)
    this.scene.overrideMaterial=this.nature.depth
    this.r.autoClear=false
    this.r.render(this.scene,c)
    this.r.autoClear=true
    u.clock.value=now
    this.scene.overrideMaterial=old
    this.sky.visible=true
    if(plan.complete(u))this.lightMark=plan.anchor
  }
  reflections(d){
    this.u.passId.value=2
    this.visible(d,106,144)
    const cube=this.cubeCam
    cube.position.copy(this.car.position);cube.position.y+=1.224
    this.nature.selectPass(2)
    if(this.force||Math.abs(this.probeMark-d)>10){
      cube.update(this.r,this.scene)
      this.nextFace=0
    }else{
      const k=[2,4,0,5,2,1,4,3][this.nextFace]
      cube.updateMatrixWorld()
      this.r.setRenderTarget(this.cubeTarget,k)
      this.r.render(this.scene,cube.children[k])
      this.nextFace=(this.nextFace+1)%8
    }
    this.probeMark=d
    this.u.passId.value=0
  }
  mirror(d){
    const u=this.u,cam=this.camera,c=this.mirrorCamera
    const dir=new V(Math.sin(heading(d)),0,-Math.cos(heading(d)))
    const lateral=new V(-dir.z,0,dir.x)
    const normal=new V(0,1,0).addScaledVector(dir,-grade(d)).addScaledVector(lateral,-bank(d)).normalize()
    const plane=roadPoint(d)
    const h=cam.position.clone().sub(plane).dot(normal)
    c.position.copy(cam.position).addScaledVector(normal,-2*h)
    c.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(normal)
    c.lookAt(cam.getWorldDirection(new V()).reflect(normal).add(c.position))
    c.fov=cam.fov+4;c.aspect=cam.aspect;c.near=cam.near;c.far=cam.far
    c.view=cam.view
    c.updateProjectionMatrix();c.updateMatrixWorld()
    u.mirrorVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    u.passId.value=1
    this.visible(d,this.look.enabled||this.incident?267:this.cockpit.root.visible?155:79,267)
    this.nature.selectPass(1)
    const target=this.mirrorTex
    const rows=this.adaptive&&this.reflectionCrop!==false&&!this.look.enabled&&!this.incident?
      reflectionBand(this.chunks,u.mirrorVP.value,target.height):target.height
    target.scissor.set(0,0,target.width,rows)
    target.scissorTest=rows!==target.height
    this.r.setRenderTarget(target)
    this.r.render(this.scene,c)
    u.passId.value=0
  }
  // Reuse the same simulation instant, shadow map, mirrors and world
  // transforms for subsequent samples at rest or in Photo.
  refine(s,sample){
    this.r.info.reset()
    this.lens.sample(this.camera,sample)
    if(this.cockpit.root.visible&&this.lens.radius)this.cockpit.moveEye(this.camera)
    this.u.eyePos.value.copy(this.camera.position)
    this.optics.expose(this.camera,this.car,s.time,false,true,false,sample,this.lens)
    this.r.setRenderTarget(this.mainTarget)
    this.r.render(this.scene,this.camera)
    this.optics.finish(this.r)
  }
  // Split first-frame world prep and shadow/basin rendering into its own
  // animation frame so the initial present stays responsive on iPhone.
  primeFirstFrame(s){
    const d=s.d
    this.stream(d)
    this.barriers.apply(s.rails,this.chunks,this.index)
    this.rig.update(d,0)
    this.u.timedRun.value=Number(!!(s.racing||s.competing))
    this.timing.update(s)
    this.updateCar(s,false)
    this.positionCamera(s,null)
    this.lens.set(this.camera,this.car,null,this.cockpit)
    this.updateTraffic(s,null,false)
    this.rival.update(s,null,this.look.rear)
    this.precipitation.update(s,this.camera,this.mainTarget.height)
    this.leaves.update(s,this.camera.position)
    this.trails.update(s,this.car,this.trafficPool)
    this.crashes.update(s,this.car,this.trafficLookup)
    this.lampGlass.update(this.car,s,!this.cockpit.root.visible&&!this.crashes.player?.damaged)
    collectLamps(this.u.lampOutput.value,this.car,this.localCars,this.reflector)
    this.scene.updateMatrixWorld()
    this.crinale.update(d,this.view,false)
    this.bridges?.update(d,this.view,false)
    this.tunnels?.update(d,this.view,false)
    this.nature.populate(d,true,false,this.cockpit.root.visible,this.camera)
    this.soil.update(this.landscape,d)
    this.ivy.update(this.nature,d,false)
    this.sprigs.update(this.nature,false,true)
    this.understory.update(this.nature,false,true,this.camera)
    this.riva.update(this.nature,false,true,this.camera)
    const request=this.sunCache.begin(d,this.lightMark,this.scale,this.u.clock.value,true,true)
    this.sunCache.advance(this.u,d,this.u.clock.value,!!request)
    if(request)this.shadow(request)
    this.basin.update(this.r,this.camera,true,false,this.view)
    this._primed=d
  }
  draw(s,time,orbit,still=false){
    this.r.info.reset()
    const d=s.d
    const primed=this._primed===d&&time===0&&!orbit
    this._primed=null
    this.stream(d)
    this.barriers.apply(s.rails,this.chunks,this.index)
    this.rig.update(d,time)
    this.u.timedRun.value=Number(!!(s.racing||s.competing))
    this.forte?.update(d,time)
    this.cascade?.update(d,this.nature.density)
    this.observatory?.update(d,time)
    this.timing.update(s)
    this.porto?.update(d,time)
    this.villages?.update(d)
    this.funivia?.update(d,time)
    this.stella?.update(d,time)
    const shutter=this.motion&&!still&&!orbit
    this.updateCar(s,shutter)
    this.cockpit.depthEnabled=this.cabinDepth!==false&&this.adaptive&&!still&&!orbit
    this.positionCamera(s,orbit)
    this.lens.set(this.camera,this.car,orbit,this.cockpit)
    this.updateTraffic(s,orbit,shutter)
    this.rival.update(s,orbit,this.look.rear)
    this.precipitation.update(s,this.camera,this.mainTarget.height)
    this.leaves.update(s,this.camera.position)
    this.trails.update(s,this.car,this.trafficPool)
    this.crashes.update(s,this.car,this.trafficLookup)
    this.lampGlass.update(this.car,s,!this.cockpit.root.visible&&!this.crashes.player?.damaged)
    collectLamps(this.u.lampOutput.value,this.car,this.localCars,this.reflector)
    this.scene.updateMatrixWorld()
    const around=!!orbit||this.look.enabled||this.incident
    if(!primed){
      this.crinale.update(d,this.view,around)
      this.bridges?.update(d,this.view,around)
      this.tunnels?.update(d,this.view,around)
      this.nature.populate(d,this.force,around,this.cockpit.root.visible,this.camera)
      this.soil.update(this.landscape,d)
      this.ivy.update(this.nature,d,around)
      this.sprigs.update(this.nature,around,this.force)
      this.understory.update(this.nature,around,this.force,this.camera)
      this.riva.update(this.nature,around,this.force,this.camera)
    }
    const request=primed?null:this.sunCache.begin(d,this.lightMark,this.scale,this.u.clock.value,this.force,still||!!orbit)
    if(!primed)this.sunCache.advance(this.u,d,this.u.clock.value,!!request)
    if(request)this.shadow(request)
    if(!primed)this.basin.update(this.r,this.camera,this.force||this.prevView!==this.camIndex,!!orbit,this.view)
    // Puddles keep their world-space projection between refreshes.
    // Always refresh on cuts and every time the viewpoint changes abruptly.
    const reframe=this.force||this.prevView!==this.camIndex||!!orbit!==this.hadOrbit||
      this.look.cut||this.incident!==this.wasIncident||this.camIndex>=2&&this.look.enabled!==this.wasLooking
    const skip=this.scale<.932&&!reframe&&!orbit&&time>0
    const moving=this.adaptive&&skip&&this.scale<.842&&this.interleave!==false
    const schedule=reflectionSchedule(this.frame,skip,moving,!!request,
      Math.abs(this.mirrorMark-d),Math.abs(s.yaw-this.mirrorYaw),Math.abs(this.probeMark-d),
      this.frame-this.roadFrame,this.frame-this.paintFrame)
    if(this.force||schedule&2){
      this.reflections(d)
      this.paintFrame=this.frame
    }
    if(reframe||(schedule&1)&&this.u.damp.value>.001){
      this.roadFrame=this.frame
      this.mirror(d)
      this.mirrorMark=d
      this.mirrorYaw=s.yaw
    }
    this.hadOrbit=!!orbit
    this.wasLooking=this.look.enabled
    this.wasIncident=this.incident
    if(this.cockpit.root.visible){
      this.visible(d,165,102)
      this.nature.selectPass(1)
      this.cockpit.reflect(this.r,this.scene,s,this.car,reframe)
      // Auto's zero is a request for the adaptive atlas, not unlit trim.
      const sunWidth=this.view.shadow||this.shadowTex?.width||0
      this.cockpit.sunMap.update(this.r,moving?Math.min(2048,sunWidth):sunWidth,!!orbit,reframe,moving)
    }
    this.nature.selectPass(0)
    this.optics.expose(this.camera,this.car,time,reframe,still||!!orbit||time===0,this.motion,0,this.lens)
    this.prevView=this.camIndex
    this.force=false
    this.visible(d,around?this.view.back:74,this.view.ahead)
    this.r.setRenderTarget(this.mainTarget)
    const restore=beginCoachView(this.car,this.camera,!around&&this.camIndex<2&&!still,this.crashes.player)
    const cover=this.car.cover
    if(cover){
      cover.geometry=this.car.shell.geometry
      cover.visible=!!(this.bodyDepth!==false&&restore)
    }
    const combined=this.mergeStrips!==false&&this.adaptive&&!around&&!still
    if(combined)this.bands.begin(this.camera)
    try{
      this.r.render(this.scene,this.camera)
    }finally{
      if(combined)this.bands.end()
      restore?.()
      if(cover)cover.visible=false
    }
    this.optics.finish(this.r)
    this.frame++
  }
}

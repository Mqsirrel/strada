import {icon} from './icons.js'
import {clamp} from './route.js'
import {getLang,t,settingsGroupsAr,optionLabels} from './i18n.js'

export const touchLabels={
  steering:['Slider','Buttons'],
  reach:['Short','Standard','Long'],
  controlSize:['Small','Medium','Large'],
  contrast:['Subtle','Standard','Strong']
}
export const groups=[
  ['Video',[
    ['lang','Language','Switch between Arabic and English.'],
    ['quality','Graphics','Higher detail draws more distant trees, rocks and road furniture.'],
    ['dynamic','Adaptive resolution','Adjust resolution while driving to keep the picture moving smoothly.'],
    ['frameLimit','Frame limit','Display follows your screen’s refresh rate.'],
    ['motion','Motion blur','Soften the road and scenery at speed.'],
    ['fps','Show FPS','Display the average frame rate in the corner.'],
    ['fullscreen','Fullscreen','Use the entire screen when supported by the browser.']
  ]],
  ['Driving',[
    ['assist','Handling','Tour helps you hold a line. Sport gives the rear wheels more freedom to slide.'],
    ['gearbox','Transmission','Shift manually with paddles or let the gearbox choose.'],
    ['traffic','Road traffic','Add passing cars and oncoming traffic in free drive.'],
    ['rival','Time trial rival','Follow your best run or the reference car.'],
    ['cinematic','Crash camera','Briefly slow down the view after a major collision.'],
    ['vibration','Controller vibration','Feel steering load and impacts on supported controllers.']
  ]],
  ['View',[
    ['camera','Camera','Choose where to sit. Cycle cameras while driving with C.'],
    ['hands','Driver gloves','Show the driver’s hands in the cockpit.'],
    ['sky','Lighting','Journey changes the sun as you drive the route.'],
    ['weather','Weather','Rain changes visibility, track temperature and tyre grip.'],
    ['layout','Instruments','Minimal removes the route map and tachometer.'],
    ['imperial','Speed & distance','Use miles and mph or kilometres and km/h.']
  ]],
  ['Audio',[
    ['muted','Sound','Mute or restore the entire mix.'],
    ['sfx','Engine & road','Adjust the engine, traffic, weather and impact sounds.']
  ]],
  ['Touch',[
    ['steering','Steering','Slide to steer precisely, or hold the left and right buttons.'],
    ['reach','Steering travel','Short needs less thumb movement to reach full lock.'],
    ['leftPedals','Pedal side','Swap steering and pedals for left-handed driving.'],
    ['controlSize','Control size','Choose touch targets that fit your hands.'],
    ['contrast','Visibility','Set the contrast of the controls over the road.']
  ]]
]
export function activeGroups(){
  return getLang()===0?settingsGroupsAr:groups
}
export function lockReason(app,key){
  const s=app.state,event=s.racing||s.competing
  if(s.pair&&['weather','sky'].includes(key))return t('lockHost')
  if(s.pair&&['traffic','rival','cinematic'].includes(key))return t('lockPair')
  if(event&&['traffic','cinematic'].includes(key)||s.competing&&key==='rival')return t(s.racing?'lockTrial':'lockRace')
  if(key==='cinematic'&&app.reducedMotion.matches)return t('lockMotion')
  if(key==='reach'&&app.prefs.steering===1)return t('lockSlider')
  if(key==='fullscreen'&&document.fullscreenEnabled===false)return t('lockUnavail')
  return ''
}
export function preferenceRows(app,labels,group){
  const p=app.prefs
  const list=activeGroups()
  const tabs='<div class="settingTabs" role="group" aria-label="'+t('catsAria')+'">'+
    list.map(([title],i)=>'<button data-action="tab-'+i+'" aria-pressed="'+(i===group)+'">'+title+'</button>').join('')+'</div>'
  const items=list[group][1].map(([key,title])=>{
    const action='set-'+key
    const blocked=lockReason(app,key)
    let control,extra=''
    if(blocked)control='<span class="disabledReason">'+blocked+'</span>'
    else if(key==='sfx'){
      const percent=Math.round(100*p[key])
      return '<label class="row soundLevel" data-action="'+action+'"><span>'+title+'</span><input aria-label="'+title+'" type="range" min="0" max="100" step="1" value="'+percent+'" style="--volume:'+percent+'%"><output>'+percent+'%</output></label>'
    }else if(key in labels||key==='imperial'||key==='leftPedals'){
      const opts=optionLabels(key)||labels[key]
      const value=key==='imperial'?t(p.imperial?'unitMph':'unitKmh'):key==='leftPedals'?t(p.leftPedals?'valLeft':'valRight'):opts[p[key]]
      control='<span class="end options">'+icon('minus',18)+'<b>'+value+'</b>'+icon('plus',18)+'</span>'
    }else{
      const on=key==='muted'?!p.muted:key==='fullscreen'?!!document.fullscreenElement:!!p[key]
      control='<span class="switch" aria-hidden="true"></span>'
      extra=' role="switch" aria-checked="'+on+'"'
    }
    return '<button class="row" data-action="'+action+'"'+extra+(blocked?' aria-disabled="true"':'')+'><span>'+title+'</span>'+control+'</button>'
  })
  return tabs+'<nav class="setList" aria-label="'+list[group][0]+'">'+items.join('')+'</nav><p class="optionHelp"></p>'
}
export function adjustVolume(menu,target,commit){
  const row=target.closest('.soundLevel')
  if(!row)return
  const app=menu.app,name=row.dataset.action.slice(4)
  const value=clamp(Math.round(Number(target.value)),0,100)
  target.style.setProperty('--volume',value+'%')
  row.querySelector('output').textContent=value+'%'
  app.prefs[name]=value/100
  app.prefs.muted=false
  menu.root.querySelector('[data-action="set-muted"]')?.setAttribute('aria-checked','true')
  app.audio.apply()
  if(commit){
    app.hud.updatePrefs(app.prefs)
    app.save()
  }
}

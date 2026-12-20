import {clamp} from './route.js'
import {icon} from './icons.js'
import {t} from './i18n.js'

function pedal(gas){
  const paths=gas?
    '<rect x="7" y="3" width="32" height="66" rx="8"/><path d="M16 14v44m7-44v44m7-44v44"/>':
    '<rect x="3" y="6" width="52" height="37" rx="7"/><path d="M13 17h32M13 24.5h32M13 32h32"/>'
  return '<button class="pedal" aria-label="'+t(gas?'touchGas':'touchBrake')+'" data-hold="'+(gas?'throttle':'brake')+'">'+
    '<svg viewBox="0 0 '+(gas?'46 72':'58 49')+'" fill="none" stroke="currentColor" aria-hidden="true">'+paths+'</svg></button>'
}
export function touchLayout(){
  return '<div id="touch">'+
    '<div class="touchSteer">'+
      '<button class="handSlide" data-hold="steer" aria-label="'+t('touchSlide')+'">'+
        '<span class="meter"><i></i></span><span class="slideGrip">'+icon('steer',31)+'</span>'+icon('left',20)+icon('arrow',20)+'</button>'+
      '<button data-hold="left" aria-label="'+t('touchLeft')+'">'+icon('left',30)+'</button>'+
      '<button data-hold="right" aria-label="'+t('touchRight')+'">'+icon('arrow',30)+'</button>'+
    '</div>'+
    '<div class="touchShift" id="paddles" hidden><button data-do="downshift" aria-label="'+t('touchDown')+'">−</button><button data-do="upshift" aria-label="'+t('touchUp')+'">+</button></div>'+
    '<div class="touchDrive"><button data-hold="hand" aria-label="'+t('touchHand')+'">'+icon('brake',24)+'</button>'+pedal(false)+pedal(true)+'</div>'+
    '</div>'
}
export function setTouch(root,p){
  root.classList.toggle('steerButtons',p.steering===1)
  root.classList.toggle('leftPedals',!!p.leftPedals)
  root.dataset.size=p.controlSize??1
  root.dataset.contrast=p.contrast??1
}
export function steeringAt(position,reach){
  const x=clamp(position/([.42,.56,.74][reach]??.56),-1,1)
  return Math.sign(x)*Math.pow(clamp((Math.abs(x)-.025)/.975,0,1),1.12)
}
const pedalGroup=['throttle','brake']
const steerGroup=['right','left']
function press(node,on){
  if(node)node.classList.toggle('pressed',on)
}
// Bind each finger to one control group for its lifetime. A thumb can roll
// from accelerator to brake without releasing steering, and vice versa.
export class TouchDeck{
  constructor(prefs){
    this.prefs=prefs
    this.active=new Map()
  }
  begin(e,node){
    if(this.active.has(e.pointerId))this.end(e.pointerId)
    const type=node.dataset.hold
    if(type==='steer')for(const contact of this.active.values())if(contact.type===type)return
    const keys=pedalGroup.includes(type)?pedalGroup:steerGroup.includes(type)?steerGroup:null
    const lane=keys?.map(name=>{
      const button=node.parentElement.querySelector('[data-hold="'+name+'"]')
      return {button,bounds:button.getBoundingClientRect()}
    })
    try{node.setPointerCapture(e.pointerId)}catch{}
    const bounds=node.getBoundingClientRect()
    let origin=0
    if(type==='steer'){
      const raw=(e.clientX-bounds.left)*2/Math.max(1,bounds.width)-1
      origin=Math.abs(raw)<=.28?raw:0
    }
    const control={type,node,bounds,lane,level:1,y0:e.clientY,origin}
    this.active.set(e.pointerId,control)
    press(node,true)
    this.move(e)
  }
  move(e){
    const c=this.active.get(e.pointerId)
    if(!c)return
    if(c.type==='steer'){
      const {width,left}=c.bounds
      const raw=(e.clientX-left)*2/Math.max(1,width)-1
      let x=raw
      if(c.origin){
        const shifted=raw-c.origin
        const span=shifted>=0?Math.max(.45,1-c.origin):Math.max(.45,1+c.origin)
        x=shifted/span
      }
      c.level=steeringAt(x,this.prefs.reach)
      c.node.style.setProperty('--shift',(clamp(x,-.74,.74)*width*.48).toFixed(2)+'px')
      c.node.style.setProperty('--twist',(c.level*115).toFixed(1)+'deg')
      c.node.style.setProperty('--steer',c.level.toFixed(3))
      return
    }
    if(!c.lane)return
    for(const {button,bounds:b} of c.lane){
      if(button===c.node||e.clientX<b.left+1||e.clientX>b.right-1||e.clientY<b.top-16||e.clientY>b.bottom+24)continue
      const old=c.node
      c.node=button
      c.type=button.dataset.hold
      c.y0=e.clientY
      this.lift(old)
      press(button,true)
      break
    }
    if(pedalGroup.includes(c.type)){
      // Tap for full power. Pull the pedal toward you to feather the input.
      c.level=clamp(1-Math.max(0,e.clientY-c.y0-7)/56,.08,1)
      c.node.style.setProperty('--travel',c.level.toFixed(2))
    }
  }
  lift(node){
    for(const contact of this.active.values())if(contact.node===node)return
    press(node,false)
    if(node.dataset.hold==='steer'){
      node.style.removeProperty('--shift')
      node.style.removeProperty('--twist')
      node.style.removeProperty('--steer')
    }else if(pedalGroup.includes(node.dataset.hold))node.style.removeProperty('--travel')
  }
  end(id){
    const contact=this.active.get(id)
    if(contact){
      this.active.delete(id)
      this.lift(contact.node)
    }
  }
  clear(){
    for(const id of this.active.keys())this.end(id)
  }
  read(v){
    let left=0,right=0
    for(const c of this.active.values()){
      if(c.type==='steer'){v.turn=c.level;v.analog=true;v.touch=true}
      else if(c.type==='left'){left=1;v.touch=true}
      else if(c.type==='right'){right=1;v.touch=true}
      else if(c.type in v)v[c.type]=Math.max(v[c.type],c.level)
    }
    v.turn+=right-left
  }
}

import {lineup,colours} from './motor.js'
import {raceGrid} from './race.js'
import {timeStr} from './route.js'
import {lengthLabel} from './hud.js'
import {t} from './i18n.js'

// Keep finished times separate from the live distance to the leader.
// The field freezes the instant you cross. No invented times for cars behind.
export function raceTable(s,p){
  const grid=!s.competing
  const rows=grid?[...raceGrid,{name:t('you'),player:true,carId:s.carId}]:s.race.order
  const first=rows[0]
  const gap=r=>{
    if(grid)return ''
    if(r===first)return r.finishTime==null?t('leader'):timeStr(r.finishTime)
    if(r.finishTime!=null)return '+'+(r.finishTime-first.finishTime).toFixed(3)+' '+t('unitSec')
    const d=first.d-r.d
    if(d<.05)return t('level')
    return lengthLabel(d,p.imperial)+(first.finishTime==null?'':t('left'))
  }
  return '<table class="lapChart places"><thead><tr><th>'+t('colPos')+'</th><th>'+t('colDriver')+'</th><th>'+t('colCar')+'</th>'+
    (grid?'':'<th>'+t(first.finishTime==null?'colGap':'colResult')+'</th>')+'</tr></thead><tbody>'+
    rows.map((r,i)=>{
      const tint=r.player?p.paints[s.carId]:r.tint
      const name=r.player?t('you'):r.name
      return '<tr'+(r.player?' class="playerRow"':'')+'><td>'+(i+1)+'</td><th scope="row">'+name+'</th>'+
        '<td><i style="--paint:'+colours[tint][1]+'"></i>'+lineup[r.carId].name+'</td>'+
        (grid?'':'<td>'+gap(r)+'</td>')+'</tr>'
    }).join('')+'</tbody></table>'
}
export function raceResult(s){
  const r=s.race
  const pos=[t('victory'),t('pos2'),t('pos3'),t('pos4'),t('pos5'),t('pos6')][r.place-1]
  return '<span class="raceResult">'+pos+'</span> &nbsp; '+timeStr(s.timing)
}

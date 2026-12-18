import {useId} from 'react'
import {quotes,series} from './data'

export function Ribbon(){
 const id=useId()
 return <svg className="ribbon" aria-hidden viewBox="0 0 600 140" preserveAspectRatio="none">
 <defs><linearGradient id={id}><stop stopColor="#51cffa"/><stop offset=".46" stopColor="#8573ff"/><stop offset="1" stopColor="#ed9fff"/></linearGradient></defs>
 {Array.from({length:34},(_,i)=><path key={i} d={'M -5 '+(50+i*2)+' C 126 '+(160-i*5)+' 170 '+(-60+i*6)+' 335 74 S 484 '+(120-i*4)+' 610 '+(12+i*3)} stroke={'url(#'+id+')'} fill="none" opacity=".52" strokeWidth=".85"/>)}
 </svg>
}
export function Flags({index}:{index:number}){
 return <span className="flags" aria-hidden><i className={quotes[index][3]}/><i className={quotes[index][4]}/></span>
}
export const price=(n:number,index:number)=>n.toFixed(index===2?2:4)
export function historyFor(index:number){
 if(!index)return series
 const [,last,delta]=quotes[index]
 return series.map((v,i)=>i===29?last:i===28?last/(1+delta/100):
 last*(1+(.002*Math.sin(i*.7+index)+.001*Math.sin(i*3.8+index)+.0018*Math.cos(index*i*.8))+(i-28)*delta*.0009))
}
export function Spark({index}:{index:number}){
 const id=useId(),values=historyFor(index),min=Math.min(...values),span=Math.max(...values)-min
 const path=values.map((n,i)=>i*4+','+(39-35*(n-min)/span)).join(' ')
 return <svg aria-hidden className="spark" viewBox="0 0 116 48" preserveAspectRatio="none">
 <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".24"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
 <polygon points={'0,48 '+path+' 116,48'} fill={'url(#'+id+')'}/>
 <polyline points={path} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" vectorEffect="non-scaling-stroke" fill="none"/>
 </svg>
}

import {useState,useId} from 'react'
import {date,quotes} from './data'
import {Flags,historyFor,price,Spark} from './visuals'
export function Graph({id=0,pair=0,large=false,initial=30}:{id?:number,pair?:number,large?:boolean,initial?:number}){
 const [period,set]=useState(initial),[hover,point]=useState<number>()
 const fill=useId()
 if(id!==0){
 const rows:[string,number][] = id===1?[['Cash',64],['Gov. bonds',26],['Other',10]]:id===2?[['2Y',4.36],['10Y',4.21]]:[['≤ 10 days',38],['15 days',8],['20 days',4]]
 if(id===2)return <div className="bars">{rows.map(([name,n])=><div key={name}>{name}<span><i style={{width:n*20+'%'}}/></span>{n}%</div>)}<small>2s10s spread · −15 bp</small></div>
 const [pick,unit]=id===1?['$250M','Total posted']:['24%','Above 10 days']
 const [colors,total]=[['#7557ed','#2abdb4','#f6b552'],rows.reduce((acc,r)=>acc+r[1],0)] as const
 let start=0
 return <div className="segments"><div className="donut-chart" style={{background:'conic-gradient('+rows.map((r,i)=>{let n=start;start+=r[1]/total*100;return colors[i]+' '+n+'% '+start+'%'}).join(',')+')'}}><div>{pick}<small>{unit}</small></div></div>
 <div className="legend">{rows.map(([name,n],i)=><div key={name}><i style={{background:colors[i]}}/>{name}<b>{n}{id===1?'%':''}</b></div>)}</div></div>
 }
 const a=historyFor(pair).slice(-period),x=(i:number)=>i*600/(period-1)
 const low=Math.min(...a),high=Math.max(...a),pad=(high-low)*.12
 const y=(p:number)=>(high+pad-p)*160/(high-low+2*pad)
 const line=a.map((v,i)=>x(i)+','+y(v)).join(' ')
 const h=hover??period-1
 return <div className="plot">
 <div className="between"><strong>{large?'Spot rate · ':''}{quotes[pair][0]}</strong><div className="period">{[5,10,30].map(n=><button key={n} className={period===n?'chosen':''} onClick={()=>{set(n);point(undefined)}}>{n}D</button>)}</div></div>
 <div className="canvas" onPointerLeave={()=>point(undefined)} onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect(); point(Math.max(0,Math.min(period-1,Math.round((e.clientX-r.left)/r.width*(period-1)))))}}>
 <svg viewBox="0 0 600 160" preserveAspectRatio="none" width="100%" height="100%">
 <defs><linearGradient id={fill} x2="0" y2="1"><stop stopColor="#8063f9" stopOpacity=".26"/><stop offset="1" stopColor="#8063f9" stopOpacity=".015"/></linearGradient></defs>
 <polygon fill={'url(#'+fill+')'} points={'0,160 '+line+' 600,160'}/>
 <polyline key={period} fill="none" points={line} stroke="#7355ed" strokeWidth="2.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
 </svg>
 {[0,1,2,3,4].map(i=><div key={i} className="gridline" style={{top:25*i+'%'}}><span>{price(high+pad-(high-low+pad*2)*i/4,pair)}</span></div>)}
 {hover!==undefined&&<i className="cross" style={{left:x(h)/6+'%'}}/>}
 {[0,.25,.5,.75,1].map(t=><small key={t} style={{left:100*t+'%'}}>{date(30-period+Math.round(t*(period-1)))}</small>)}
 <span className="dot" style={{left:x(h)/6+'%',top:y(a[h])/1.6+'%'}}>{hover!==undefined&&<b style={{transform:'translate('+(h===0?'0':h===period-1?'-100%':'-48%')+',-130%)'}}>{date(30-period+h)} · {price(a[h],pair)}</b>}</span>
 </div>{large&&<div className="stats">{[['Open',a[0]],['High',high],['Low',low],['Close',a.at(-1)!]].map(([label,n])=><div key={label}>{label}<strong>{price(+n,pair)}</strong></div>)}</div>}</div>
}
export function Quote({id}:{id:number}){
 const [name,value,change]=quotes[id],up=change>0
 return <div className="quote"><Flags index={id}/><strong>{name}</strong><span className={'tiny '+(up?'green':'red')}><Spark index={id}/></span><div>{value}<small className={up?'green':'red'}>{up?'+':''}{change.toFixed(2)}%</small></div></div>
}

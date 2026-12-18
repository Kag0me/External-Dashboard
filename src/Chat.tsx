import {useEffect,useState,useRef} from 'react'
import {ArrowUp,ArrowUpRight,ChartNoAxesCombined,ChartPie,ShieldCheck,Plus,Square,ChevronDown,Check,RotateCcw,Copy,Sparkles,LayoutDashboard,Database,BookOpen,Workflow,LoaderCircle,SquarePen} from 'lucide-react'
import {Graph} from './charts'
import {SignalField,type Phase} from './SignalField'
import {stories} from './data'

export type Turn={title?:string,pinned?:boolean,star?:boolean,time?:number,pair?:number,question:string,id:number,answer:string,stopped?:boolean,duration?:string,create?:boolean}
const prompts=['How has USD/CNY moved in the last 30 days?','Show me the collateral breakdown by asset class','Which agreements have an MPOR above 10 days?']
const phases=['Reading your question','Finding relevant datasets','Analyzing sample data','Preparing the response']
const delay=850
const speed=(answer:string)=>/[一-龥]/.test(answer)?45:18

export function Playback({start,answer,done}:{start:number,answer:string,done:()=>void}){
 useEffect(()=>{
   const timer=setTimeout(done,start+delay*phases.length+answer.length*speed(answer)-Date.now())
   return ()=>clearTimeout(timer)
 },[start,answer,done])
 return null
}

function Aurora(){
 return <div className="aurora" aria-hidden>
 <svg viewBox="0 0 1200 300" preserveAspectRatio="none">
 <defs><linearGradient id="wave"><stop stopColor="#549ffb"/><stop offset=".3" stopColor="#7761ff"/><stop offset=".5" stopColor="#a78afe" stopOpacity=".27"/><stop offset=".72" stopColor="#976aff"/><stop offset="1" stopColor="#cf8afb"/></linearGradient></defs>
 {Array.from({length:42},(_,k)=><path key={k} fill="none" stroke="url(#wave)" strokeWidth=".95" opacity=".35" d={'M-10 '+(85+k*3.7)+' C210 '+(250-k*5)+' 320 '+(25+k*5)+' 585 153 S930 '+(300-k*8)+' 1210 '+(40+k*4.5)}/>)}
 </svg>
 </div>
}
export function Jewel(){
 return <svg className="jewel" viewBox="0 0 100 100" aria-hidden>
 <defs><linearGradient id="light" x2=".86" y2="1"><stop stopColor="#71e5ff"/><stop offset=".45" stopColor="#7370ff"/><stop offset=".78" stopColor="#9457fe"/><stop offset="1" stopColor="#f4a9ff"/></linearGradient>
 <linearGradient id="facet" x2="1" y2=".3"><stop stopColor="white" stopOpacity=".9"/><stop offset="1" stopColor="#6250fa" stopOpacity=".1"/></linearGradient></defs>
 <path fill="url(#light)" d="M48 5Q51 1 53 6Q58 42 92 47Q101 50 92 53Q59 59 53 93Q50 101 47 93Q41 59 8 53Q0 50 8 47Q42 41 48 5"/>
 <path fill="url(#facet)" d="M50 5Q57 44 94 50L50 50 50 95Q43 56 6 50H50Z"/>
 <path fill="#a57bff" d="M79 5Q81 16 92 18Q81 20 79 31Q77 20 66 18Q77 16 79 5"/>
 </svg>
}
type Props={
 turns:Turn[],start:number,busy:boolean,input:string,
 write:(v:string)=>void,send:(q:string,id?:number,retry?:boolean)=>void,
 add:(id:number)=>void,reset:()=>void,stop:(partial:string)=>void,notify:(v:string)=>void
}

export function Chat({turns,start,busy,input,write,send,add,reset,stop,notify}:Props){
 const [now,tick]=useState(Date.now)
 const [mode,modeSet]=useState('Analyze')
 const end=useRef<HTMLDivElement>(null)
 const follow=useRef(true)
 const last=turns.at(-1)
 const elapsed=Math.max(0,now-start)
 const step=Math.floor(elapsed/delay)
 const partial=last?.answer.slice(0,Math.max(0,Math.floor((elapsed-phases.length*delay)/speed(last.answer))))??''
 useEffect(()=>{
   if(!start)return
   follow.current=true
   const t=setInterval(()=>tick(Date.now()),38)
   const scroll=(e:WheelEvent)=>{if(e.deltaY<0)follow.current=false}
   window.addEventListener('wheel',scroll)
   return ()=>{clearInterval(t);window.removeEventListener('wheel',scroll)}
 },[start])
 useEffect(()=>{
   if(follow.current)end.current?.scrollIntoView({block:'end'})
 },[step,partial,turns.length,start])
 function submit(q:string){
   if(q.trim())send(mode==='Analyze'?q:'Create a dashboard · '+q)
   modeSet('Analyze')
 }
 const composer=<form className="askbox" onSubmit={e=>{e.preventDefault();submit(input)}}>
 <textarea aria-label="Message" rows={2} value={input} onChange={e=>write(e.target.value)} placeholder={mode==='Analyze'?'Ask about market moves, collateral, or risk…':'Describe your dashboard, e.g. USD/CNY trend…'}
 onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(!busy)submit(input)}}}/>
 <div className="between"><div className="modes">{['Analyze','Build dashboard'].map((m,i)=><button type="button" key={m} aria-pressed={mode===m} onClick={()=>modeSet(m)}>{i?<LayoutDashboard/>:<Sparkles/>}{m}</button>)}</div>
 {start?<button type="button" className="send" aria-label="Stop generating" title="Stop generating" onClick={()=>stop(partial)}><Square fill="white"/></button>:<button className="send" disabled={!input.trim()||busy} aria-label="Send message"><ArrowUp/></button>}</div>
 </form>
 const phase:Phase=start?(step<1?'thinking':step<4?'query':'writing'):input.trim()?'typing':last?'reading':'idle'
 if(!last)return <div className="landing"><Aurora/><SignalField phase={phase}/><div className="intro"><Jewel/><h1>Hello, <span>Willie</span></h1><p>What would you like to explore today?</p></div>
 {composer}
 <div className="suggestions">{[ChartNoAxesCombined,ChartPie,ShieldCheck].map((Icon,i)=><button key={i} onClick={()=>submit(prompts[i])}>
 <div><span><Icon/></span>{['FX markets','Collateral','Risk analysis'][i]}<ArrowUpRight/></div>{prompts[i]}</button>)}</div>
 <small className="sample">Interactive demo · Sample data and simulated AI responses</small></div>
 return <div className="dialogue"><SignalField phase={phase}/>
 <div className="between"><h3>Chat</h3><button className="outline" onClick={reset}><SquarePen/>New chat</button></div>
 {turns.map((t,i)=>{
 const newest=i===turns.length-1,active=!!start&&newest
 const status=active?step===0?'Thinking…':step<4?'Working…':'Writing…':t.stopped?'Stopped':'Completed'
 return <section key={i}><p className="bubble">{t.question}</p>
 <div className="reply"><h3><Jewel/>XFC1 Insights</h3>
 {(active||t.duration)&&<details key={active?'active':'done'} open={active&&step<4}>
 <summary>{active?<LoaderCircle className="spin"/>:<Workflow/>}<b>{status}</b> · {active?(elapsed/1000).toFixed(1):t.duration}s · Simulation <ChevronDown/></summary>
 {!t.stopped&&phases.map((phase,j)=><div key={phase} className={active&&step<j?'future':''}>{active&&step<=j?(step===j?<LoaderCircle className="spin"/>:<i/>):<Check/>}{phase}</div>)}
 </details>}
 <p className={active&&step>=4?'streaming':''}>{active?partial:t.answer}</p>
 {!active&&<>
 {!t.stopped&&t.id>=0&&<div className="reveal"><Graph id={t.id} pair={t.pair}/><small><Database/>{stories[t.id].source} · Dec 18, 2026</small></div>}
 <div className="actions">{!t.stopped&&t.id>=0&&<button className="soft" onClick={()=>add(t.id)}><Plus/>Add to dashboard</button>}
 {t.answer&&<button aria-label="Copy" title="Copy answer" onClick={()=>navigator.clipboard.writeText(t.answer).then(()=>notify('Answer copied'),()=>notify('Clipboard unavailable'))}><Copy/></button>}
 {newest&&<button onClick={()=>send(t.question,undefined,true)}><RotateCcw/>Regenerate</button>}</div></>}
 </div></section>})}
 <div ref={end} className="anchor"/>
 <div className="stickybox">{composer}<small className="sample">Interactive demo · Sample data and simulated AI responses</small></div>
 </div>
}


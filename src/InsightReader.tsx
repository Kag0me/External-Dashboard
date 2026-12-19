import {useState} from 'react'
import {Dialog} from 'radix-ui'
import {ArrowLeft,ArrowRight,ArrowUp,Bookmark,BookOpen,ChevronDown,Database,Expand,Mail,MailOpen,Minimize2,Newspaper,Plus,Sparkles,ThumbsDown,X} from 'lucide-react'
import {Graph} from './charts'
import {stories,series,date} from './data'
import {Jewel} from './Chat'
import './reader.css'

const evidence=[
 {columns:['Session','USD/CNY close'],rows:series.map((v,i)=>[date(i),v.toFixed(4)]).reverse(),
 news:'The US 10-year yield eased by 5 bp. This is market context, not evidence that yields caused the currency move.',
 report:'The FX desk tracks closing levels against the prior 29 sessions. The latest close was 0.0121 above the previous high.'},
 {columns:['Asset class','Posted · USD','Share'],rows:[['Cash','$160M','64%'],['Government bonds','$65M','26%'],['Other','$25M','10%']],
 news:'US Treasury yields moved lower. Government bonds represent just over a quarter of this sample portfolio.',
 report:'The collateral review compares month-end asset weights. Cash increased from 58% to 64%, a change of six percentage points.'},
 {columns:['Tenor','Latest','Prior'],rows:[['2Y','4.36%','—'],['10Y','4.21%','4.26%']],
 news:'Treasuries rallied ahead of the policy announcement, with the 10-year yield moving down from 4.26% to 4.21%.',
 report:'The rates desk calculates the curve spread as the 10-year yield minus the 2-year yield. Negative 15 bp indicates an inverted curve at these two tenors.'},
 {columns:['Business days','Agreements','Share'],rows:[['10 or fewer','38','76%'],['15','8','16%'],['20','4','8%']],
 news:'No relevant external coverage is available for these internal agreements.',
 report:'Risk Research uses a strict threshold above 10 business days. The population includes 50 active agreements. The register does not identify individual counterparties in this sample.'}
]
type Props={
 id:number,order:number[],saved:boolean,read:boolean,following:boolean,
 close:()=>void,select:(id:number)=>void,save:()=>void,toggleRead:()=>void,
 dismiss:()=>void,add:()=>void,ask:(q:string)=>void
}
export function InsightReader({id,order,saved,read,following,close,select,save,toggleRead,dismiss,add,ask}:Props){
 const [full,expand]=useState(false)
 const [question,write]=useState('')
 const story=stories[id],source=evidence[id],index=order.indexOf(id)
 function navigate(n:number){
   if(n<0||n>=order.length)return
   write('');select(order[n])
 }
 return <Dialog.Root open onOpenChange={open=>{if(!open)close()}}><Dialog.Portal>
 <Dialog.Overlay className="reader-dim"/>
 <Dialog.Content aria-describedby={undefined} className={'reader'+(full?' expanded':'')} onKeyDown={e=>{
   if(e.target instanceof HTMLInputElement||e.altKey||e.metaKey||e.ctrlKey)return
   if(e.key==='ArrowRight')navigate(index+1)
   if(e.key==='ArrowLeft')navigate(index-1)
 }}>
 <div className="reader-bar">
 <button title="Previous insight" aria-label="Previous insight" disabled={index===0} onClick={()=>navigate(index-1)}><ArrowLeft/></button>
 <span aria-live="polite">{index+1} / {order.length}</span>
 <button title="Next insight" aria-label="Next insight" disabled={index===order.length-1} onClick={()=>navigate(index+1)}><ArrowRight/></button>
 <div/>
 <button title={read?'Mark unread':'Mark read'} aria-label={read?'Mark unread':'Mark read'} onClick={toggleRead}>{read?<Mail/>:<MailOpen/>}</button>
 <button title={saved?'Unsave':'Save'} aria-label={saved?'Unsave':'Save'} aria-pressed={saved} onClick={save}><Bookmark fill={saved?'currentColor':'none'}/></button>
 <button title={full?'Exit full screen':'Full screen'} aria-label={full?'Exit full screen':'Full screen'} onClick={()=>expand(!full)}>{full?<Minimize2/>:<Expand/>}</button>
 <Dialog.Close aria-label="Close insight"><X/></Dialog.Close>
 </div>
 <div key={id} className="reader-scroll">
 <div className="reader-sheet">
 <div className="reading-meta"><span>{story.type}</span>Dec 18, 2026 · {story.time}</div>
 <Dialog.Title>{story.title}</Dialog.Title>
 <p>{story.body}</p>
 <div className="reading-graph"><Graph id={id}/></div>
 <div className="reading-note"><h3><Jewel/>AI analysis</h3><p>{story.answer}</p></div>
 <h3>Sources & data</h3>
 <small>Demo data · Dec 18, 2026</small>
 <details><summary><Database/>View data · {story.source}<ChevronDown/></summary>
 <div className="widget-table"><table><thead><tr>{source.columns.map(c=><th key={c}>{c}</th>)}</tr></thead>
 <tbody>{source.rows.map(row=><tr key={row[0]}>{row.map((v,k)=><td key={k}>{v}</td>)}</tr>)}</tbody></table></div></details>
 <details><summary><Newspaper/>Related news<ChevronDown/></summary><p>{source.news}</p>{id!==3&&<small>Markets Daily · Sample news</small>}</details>
 <details><summary><BookOpen/>Internal research<ChevronDown/></summary><p>{source.report}</p><small>Research desk · Sample note</small></details>
 <details><summary><Sparkles/>Why recommended?<ChevronDown/></summary>
 <p>{following?'You follow '+story.tag+'. This insight matches that interest.':'This insight is in your saved collection.'}</p>
 {following&&<button onClick={dismiss}><ThumbsDown/>Not interested · Unfollow {story.tag}</button>}</details>
 </div></div>
 <div className="reader-bottom"><div>
 <div className="between"><button className="soft" onClick={()=>ask('Tell me more about '+story.title)}><Sparkles/>Ask AI</button>
 <button className="outline" onClick={add}><Plus/>Add to dashboard</button></div>
 <form onSubmit={e=>{e.preventDefault();if(question.trim())ask(question.trim())}}>
 <input value={question} onChange={e=>write(e.target.value)} aria-label="Ask about this insight" placeholder="Ask about this insight…"/>
 <button className="primary" disabled={!question.trim()} aria-label="Send question"><ArrowUp/></button></form>
 </div></div>
 </Dialog.Content></Dialog.Portal></Dialog.Root>
}

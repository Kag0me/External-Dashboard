import {useState,useRef,useEffect,type DragEvent} from 'react'
import {Dialog} from 'radix-ui'
import {MoveDown,GripVertical,Maximize2,Minimize2,Share2,Save,Undo2,Redo2,History,X} from 'lucide-react'
import {names,audiences,configure,publish,snapshot,move,label,propose,type Options,type Board,type Layout} from './boardModel'
import './editor.css'
import {Plus,ArrowDownRight,ArrowUpRight,MoveUp,Trash2,ChevronDown,Check,LayoutDashboard,SlidersHorizontal,ArrowRight,ChartSpline,ChartPie,ShieldCheck,Landmark} from 'lucide-react'
import {quotes,stories,date} from './data'
import {Graph} from './charts'
import {Jewel} from './Chat'
import {Flags,historyFor,price,Ribbon,Spark} from './visuals'

type Props={
 boards:Board[],board:number,select:(index:number)=>void,
 create:()=>void,change:(next:Board)=>void,notify:(s:string)=>void,ask:(i:number,pair:number)=>void
}
function FX({pair,focus,period}:{pair:number,focus:(i:number)=>void,period?:number}){
 const [name,value,change]=quotes[pair]
 const rates=historyFor(pair)
 const move=(value/rates[0]-1)*100
 return <>
 <div className="tickers">{quotes.slice(0,3).map(([label,rate,pct],i)=>
 <button key={label} aria-pressed={i===pair} onClick={()=>focus(i)}>
 <div className="asset"><Flags index={i}/>{label}</div>
 <div className="amount">{price(rate,i)}</div>
 <div className={pct>0?'green':'red'}>{pct>0?<ArrowUpRight/>:<ArrowDownRight/>}{Math.abs(pct).toFixed(2)}%<small>1D</small></div>
 <Spark index={i}/></button>)}</div>
 <div className="fxbody">
 <article><Graph key={pair} pair={pair} initial={period} large/></article>
 <div className="insight" key={name}><Ribbon/><div className="ai-label"><Jewel/>AI brief</div>
 <h2>{pair===0?'USD/CNY at a 30-day high':name+(change>0?' gains ground':' closes lower')}</h2>
 <p>{name} closed at {price(value,pair)}, {change>0?'up':'down'} {Math.abs(change).toFixed(2)}% on the day. Over 30 sessions, the pair {move>0?'gained':'lost'} {Math.abs(move).toFixed(2)}%.</p>
 <div className="brief-range">30-day range<strong>{price(Math.min(...rates),pair)} – {price(Math.max(...rates),pair)}</strong></div>
 </div></div></>
}
const icons=[ChartSpline,ChartPie,Landmark,ShieldCheck]
function Compact({id,pair,format,period=30}:{id:number,pair:number,format?:string,period?:number}){
 if(format==='KPI')return <div className="big-number"><small>{[quotes[pair][0]+' close','Cash share','US 10Y yield','MPOR > 10 days'][id]}</small>{[quotes[pair][1],'64%','4.21%','24%'][id]}</div>
 if(format==='Table'){
   const rows=[historyFor(pair).map((v,i)=>[date(i),price(v,pair)]).slice(-period).reverse(),[['Cash','64%'],['Government bonds','26%'],['Other','10%']],[['2Y','4.36%'],['10Y','4.21%']],[['≤ 10 days','38'],['15 days','8'],['20 days','4']]][id]
   return <div className="widget-table"><table><thead><tr><th>{['Session','Asset class','Tenor','MPOR'][id]}</th><th>{[quotes[pair][0],'Share','Yield','Agreements'][id]}</th></tr></thead>
   <tbody>{rows.map(([a,b])=><tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>
 }
 return <Graph key={period} id={id} pair={pair} initial={period}/>
}
export function Dashboard({boards,board,select,create,change,notify,ask}:Props){
 const active=boards[board]
 const [editing,set]=useState(false)
 const [pair,focus]=useState(0)
 const [menu,expand]=useState(false)
 const [tool,panel]=useState('AI Assistant')
 const [selected,pick]=useState(-1)
 const [past,undoStack]=useState<Layout[]>([])
 const [future,redoStack]=useState<Layout[]>([])
 const [prompt,type]=useState('')
 const [suggestion,preview]=useState<{layout?:Layout,description:string}>()
 const [modal,show]=useState('')
 const [full,maximize]=useState(false)
 const [person,invite]=useState(audiences[1])
 const [permission,permit]=useState<'View'|'Edit'>('View')
 const [drag,grab]=useState<number>()
 const [target,aim]=useState<number>()
 const [landed,highlight]=useState<number>()
 const [announcement,announce]=useState('')
 useEffect(()=>{
   if(landed===undefined)return
   const timer=setTimeout(()=>highlight(undefined),1150)
   return ()=>clearTimeout(timer)
 },[landed])
 const [version,choose]=useState<number>()
 const root=useRef<HTMLElement>(null)
 const history=active.versions??[]
 const published=snapshot(active)
 const draft=active.draft??published
 const proposal=suggestion?.layout
 const layout=editing?proposal??draft:published
 const current=layout.items.includes(selected)?selected:layout.items[0]
 const config=layout.config?.[current]??{}
 function commit(next:Layout){
   undoStack([...past.slice(-49),draft]);redoStack([]);preview(undefined)
   change({...active,draft:next})
 }
 function undo(){
   const prev=past.at(-1)
   if(!prev)return
   redoStack([...future,draft]);undoStack(past.slice(0,-1));change({...active,draft:prev})
 }
 function redo(){
   const next=future.at(-1)
   if(!next)return
   undoStack([...past,draft]);redoStack(future.slice(0,-1));change({...active,draft:next})
 }
 function reset(){
   preview(undefined);undoStack([]);redoStack([]);show('');set(false);choose(undefined)
 }
 function save(){
   change(publish(active,draft));reset();notify('Dashboard saved')
 }
 function start(mode:string){
   set(true);panel(mode);preview(undefined)
 }
 function add(id:number,index=draft.items.length){
   commit(move(draft,id,index));pick(id);panel('Properties')
 }
 const canSort=editing&&!proposal&&layout.items.length>1
 const origin=drag===undefined?-1:layout.items.indexOf(drag)
 function lift(e:DragEvent,id:number){
   e.dataTransfer.effectAllowed='move'
   e.dataTransfer.setData('text/plain',label(layout,id))
   const handle=e.currentTarget.querySelector<HTMLElement>('.drag-handle')
   if(handle)e.dataTransfer.setDragImage(handle,20,16)
   highlight(undefined);grab(id);aim(undefined)
 }
 function release(){grab(undefined);aim(undefined)}
 function position(e:DragEvent){
   const tile=(e.target as Element).closest<HTMLElement>('[data-tile]')
   if(!tile){
     const tiles=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-tile]'))
     const next=tiles.findIndex(el=>{const r=el.getBoundingClientRect();return e.clientY<r.top||e.clientY<=r.bottom&&e.clientX<r.left})
     return next<0?layout.items.length:next
   }
   const slot=Number(tile.dataset.tile)
   if(origin===slot)return undefined
   if(origin>=0)return slot>origin?slot+1:slot
   const bounds=tile.getBoundingClientRect()
   return slot+Number(e.clientY>bounds.top+bounds.height/2)
 }
 function marker(k:number){
   if(target===undefined||origin>=0&&(target===origin||target===origin+1))return
   const after=target===layout.items.length||origin>=0&&target>origin
   if(after&&k===target-1)return 'after'
   if(!after&&k===target)return 'before'
 }
 function placeWidget(id:number,index:number){
   if(layout.items.indexOf(id)===index)return
   commit(move(draft,id,index));pick(id);highlight(id)
   announce(label(layout,id)+' · Position '+(index+1))
 }
 function drop(e:DragEvent){
   if(drag===undefined||proposal)return
   e.preventDefault()
   const slot=position(e)
   if(slot!==undefined)placeWidget(drag,slot-Number(origin>=0&&origin<slot))
   release()
 }
 function changeProp(patch:Options){commit(configure(draft,current,patch))}
 function fullscreen(){
   if(full){
     if(document.fullscreenElement)document.exitFullscreen()
     maximize(false)
   }else{
     maximize(true)
     root.current?.requestFullscreen?.().catch(()=>{/* Stay in focus view if browser fullscreen is unavailable. */})
   }
 }
 useEffect(()=>{
   const sync=()=>maximize(document.fullscreenElement===root.current)
   const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){maximize(false);expand(false)}}
   document.addEventListener('fullscreenchange',sync)
   window.addEventListener('keydown',escape)
   return ()=>{document.removeEventListener('fullscreenchange',sync);window.removeEventListener('keydown',escape)}
 },[])
 const suggestions=[
  ...(draft.items.includes(1)?['Move collateral to top']:['Add collateral chart']),
  ...(draft.items.includes(3)?['Show MPOR as a table']:['Add MPOR table']),
  draft.items.includes(0)?'Show FX for 10 days':'Add FX monitor',
  'Add collateral and MPOR'
 ]
 return <section ref={root} className={'workbench '+(editing?'design ':'')+(full?'present':'')}>
 <div className="between heading"><div className="switcher">
 <button disabled={full} aria-expanded={menu} onClick={()=>expand(!menu)}><h1>{active.name}</h1>{!full&&<ChevronDown/>}</button>
 {menu&&<><button aria-label="Dismiss" className="dismiss" onClick={()=>expand(false)}/><div className="choices">{boards.map((b,i)=><button key={i} onClick={()=>{select(i);expand(false)}}>{b.name}{i===board&&<Check/>}</button>)}<button onClick={()=>{expand(false);create()}}><Plus/>New dashboard</button></div></>}
 </div>
 <div className="editor-actions">
 {editing?<><button className="outline" title="Undo" disabled={!past.length||!!proposal} onClick={undo}><Undo2/>Undo</button>
 <button className="outline" disabled={!future.length||!!proposal} onClick={redo}><Redo2/>Redo</button>
 <button className="outline" onClick={()=>{preview(undefined);set(false)}}>View</button>
 <button className="primary" disabled={!active.draft||!!proposal} onClick={save}><Save/>Save</button></>:
 <>{!full&&<>
 <button className="outline" onClick={()=>show('Version history')}><History/>History</button>
 <button className="outline" onClick={()=>show('Share dashboard')}><Share2/>Share</button>
 <button className="outline" onClick={()=>start('AI Assistant')}><SlidersHorizontal/>{active.draft?'Resume draft':'Edit'}</button>
 <button className="primary" onClick={()=>start('Widgets')}><Plus/>Add widget</button></>}
 <button className="outline" title={full?'Exit full screen':'Full screen'} onClick={fullscreen}>{full?<Minimize2/>:<Maximize2/>}</button></>}
 </div></div>
 {editing&&<div className="edit-status"><span>{proposal?'Preview · Changes not applied':active.draft?'Draft saved locally · Only Save updates the dashboard':'Editing · Changes autosave as a local draft'}</span>
 {active.draft&&!proposal&&<button onClick={()=>show('Discard draft')}>Discard draft</button>}</div>}
 <div className="studio">
 <div className={'widgets '+(drag!==undefined?'moving':'')} onDragOver={e=>{
   if(drag===undefined)return
   e.preventDefault();e.dataTransfer.dropEffect='move';aim(position(e))
 }} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))aim(undefined)}} onDrop={drop}>
 {editing&&!proposal&&<div className="sort-guide" role="status">
 <GripVertical/>
 {drag!==undefined?'Moving '+label(layout,drag)+' · Drop on another widget':landed!==undefined?announcement:canSort?'Drag a widget by its handle to reorder, or use the arrows.':'Add another widget to start rearranging.'}
 {!canSort&&drag===undefined&&<button onClick={()=>panel('Widgets')}><Plus/>Widgets</button>}
 </div>}
 {!layout.items.length&&<article className="blank"><LayoutDashboard/><h2>Start with a widget</h2><p>Add a chart here or build your dashboard from Chat.</p>{!full&&<button className="soft" onClick={()=>start('Widgets')}><Plus/>Add widget</button>}</article>}
 {layout.items.map((id,k)=>{
 const Icon=icons[id],options=layout.config?.[id]
 const wide=options?.wide??id===0
 const title=label(layout,id)
 return <div className={'widget '+(wide?'wide ':'')+(editing&&current===id?'picked ':'')+(id===0&&wide&&!editing&&(!options?.format||options.format==='Chart')?'w0':'compact')} key={id}
 data-tile={k} data-moving={drag===id} data-landed={landed===id}
 data-drop={marker(k)}
 draggable={!!canSort} onDragStart={e=>lift(e,id)} onDragEnd={release}
 onClick={()=>{if(editing&&!proposal){pick(id);panel('Properties')}}}>
 <div className="between widget-title"><h3>{canSort?<span className="drag-handle" title={'Drag to move '+title}><GripVertical/>Drag</span>:<Icon/>}{title}</h3>
 {editing&&!proposal?<div className="flex gap-2" onClick={e=>e.stopPropagation()}>
 <button title="Properties" onClick={()=>{pick(id);panel('Properties')}}><SlidersHorizontal/></button>
 <button title="Move up" disabled={!k} onClick={()=>placeWidget(id,k-1)}><MoveUp/></button>
 <button title="Move down" disabled={k===layout.items.length-1} onClick={()=>placeWidget(id,k+1)}><MoveDown/></button>
 <button aria-label={'Remove '+title} onClick={()=>commit({...draft,items:draft.items.filter(i=>i!==id)})}><Trash2/></button></div>:
 !editing&&!full&&<button className="ask" onClick={()=>ask(id,pair)}><Jewel/>Ask AI<ArrowRight/></button>}</div>
 {id===0&&wide&&!editing&&(!options?.format||options.format==='Chart')?<FX key={options?.period} period={options?.period} pair={pair} focus={focus}/>:<><Compact id={id} pair={pair} format={options?.format} period={options?.period}/><div className="note"><Jewel/>{id===0?quotes[pair][0]+' · FX spot rates':stories[id].title}</div></>}
 </div>})}</div>
 {editing&&<div className="inspector">
 <div className="tool-tabs">{['Widgets','Properties','AI Assistant'].map(t=><button key={t} disabled={!!proposal} className={tool===t?'chosen':''} onClick={()=>panel(t)}>{t}</button>)}</div>
 {tool==='Widgets'&&<><h3>Widget library</h3><p>Drag onto the canvas or select to add.</p>
 {names.map((n,i)=>{const Icon=icons[i],exists=draft.items.includes(i)
 return <button key={i} className="library" draggable={!exists} onDragStart={e=>lift(e,i)} onDragEnd={release} onClick={()=>{if(exists){pick(i);panel('Properties')}else add(i)}}>{!exists&&<GripVertical/>}<Icon/>{n}{exists?<Check/>:<Plus/>}</button>})}</>}
 {tool==='Properties'&&(current===undefined?<p>Add a widget to edit its properties.</p>:<>
 <h3>{names[current]}</h3>
 <label>Title<input value={config.title??names[current]} maxLength={60} onChange={e=>changeProp({title:e.target.value})}/></label>
 <label>Display<select value={config.format??'Chart'} onChange={e=>changeProp({format:e.target.value as Options['format']})}><option>Chart</option><option>Table</option><option>KPI</option></select></label>
 <label>Width<select value={(config.wide??current===0)?'Full':'Half'} onChange={e=>changeProp({wide:e.target.value==='Full'})}><option>Full</option><option>Half</option></select></label>
 {current===0&&config.format!=='KPI'&&<label>Default window<select value={config.period??30} onChange={e=>changeProp({period:Number(e.target.value)})}>{[5,10,30].map(n=><option key={n} value={n}>{n} sessions</option>)}</select></label>}
 </>)}
 {tool==='AI Assistant'&&<>
 <h3 className="ai-label"><Jewel/>Edit with AI</h3>
 <p>Simulated assistant · Try a suggested edit or describe a change in English or Chinese.</p>
 {suggestion&&<div className="proposal"><p>{suggestion.description}</p>
 {proposal&&<div className="editor-actions"><button className="primary" onClick={()=>{commit(proposal);type('')}}>Apply</button><button className="outline" onClick={()=>preview(undefined)}>Cancel</button></div>}</div>}
 {!proposal&&<>{suggestions.map(s=><button className="prompt" key={s} onClick={()=>{type(s);preview(propose(draft,s,current))}}>{s}<ArrowUpRight/></button>)}
 <form onSubmit={e=>{e.preventDefault();preview(propose(draft,prompt,current))}}>
 <textarea aria-label="Describe an edit" rows={3} value={prompt} placeholder="Add a collateral chart…" onChange={e=>type(e.target.value)}/>
 <button className="primary" disabled={!prompt.trim()}>Preview changes<ArrowRight/></button></form></>}
 </>}
 </div>}
 </div>
 <Dialog.Root open={!!modal} onOpenChange={v=>{if(!v){show('');choose(undefined)}}}><Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content aria-describedby={undefined} className="dialog board-dialog">
 <div className="between"><Dialog.Title>{modal}</Dialog.Title><Dialog.Close aria-label="Close"><X/></Dialog.Close></div>
 {modal==='Discard draft'&&<><p>Discard unsaved edits and return to the saved dashboard?</p><button className="primary" onClick={()=>{change({...active,draft:undefined});reset()}}>Discard draft</button></>}
 {modal==='Version history'&&<>
 <p>Current · v{history.length+1} · {active.items.length} widgets</p>
 {!history.length&&<p>Previous versions appear after you save a change.</p>}
 {history.map((v,i)=><button className="row" key={v.at} onClick={()=>choose(i)}><div>v{history.length-i} · Replaced {new Date(v.at).toLocaleString('en-US')}<small>{v.layout.items.map(id=>label(v.layout,id)).join(' · ')||'Empty dashboard'}</small></div>{i===version?<Check/>:<History/>}</button>)}
 {version!==undefined&&<><p>Restore v{history.length-version} as a new saved version. {active.draft?'Your current draft will remain separate.':''}</p>
 <button className="primary" onClick={()=>{change({...publish(active,history[version].layout),draft:active.draft});reset();notify('Version restored')}}>Restore version</button></>}
 </>}
 {modal==='Share dashboard'&&<>
 <p>Local demo · Access settings are saved only in this browser. No invitations are sent.</p>
 <div className="editor-actions">
 <select aria-label="Person or team" value={person} onChange={e=>invite(e.target.value)}>{audiences.slice(1).map(n=><option key={n}>{n}</option>)}</select>
 <select aria-label="Access level" value={permission} onChange={e=>permit(e.target.value as 'Edit'|'View')}><option>View</option><option>Edit</option></select>
 <button className="primary" onClick={()=>change({...active,access:{...active.access,[person]:permission}})}>{active.access?.[person]?'Update':'Add'}</button></div>
 <div className="row">Willie Zhang<small>Owner</small></div>
 {Object.entries(active.access??{}).map(([who,access])=><div key={who} className="row">{who}<small>{access}</small><button aria-label={'Remove '+who} onClick={()=>{const next={...active.access};delete next[who];change({...active,access:next})}}><Trash2/></button></div>)}
 <Dialog.Close className="primary">Done</Dialog.Close></>}
 </Dialog.Content></Dialog.Portal></Dialog.Root>
 </section>
}

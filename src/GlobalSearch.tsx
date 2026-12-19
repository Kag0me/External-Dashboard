import {useEffect,useRef,useState} from 'react'
import {Search,MessageSquare,LayoutDashboard,X} from 'lucide-react'
import type {Turn} from './Chat'

type Props={threads:Turn[][],boards:{name:string}[],chat:(i:number)=>void,board:(i:number)=>void}

export function GlobalSearch({threads,boards,chat,board}:Props){
 const [open,setOpen]=useState(false)
 const [query,setQuery]=useState('')
 const [index,select]=useState(0)
 const input=useRef<HTMLInputElement>(null)
 const root=useRef<HTMLDivElement>(null)
 function close(){
   setOpen(false);setQuery('');select(0);input.current?.blur()
 }
 useEffect(()=>{
   function outside(e:PointerEvent){if(!root.current?.contains(e.target as Node))close()}
   function shortcut(e:KeyboardEvent){
     if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
       e.preventDefault()
       if(!document.querySelector('[role="dialog"],[role="menu"]'))input.current?.focus()
     }
   }
   document.addEventListener('pointerdown',outside)
   window.addEventListener('keydown',shortcut)
   return ()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('keydown',shortcut)}
 },[])
 const term=query.trim().toLowerCase()
 const chats=open?threads.map((list,i)=>({
   title:list[0].title||list[0].question,i,kind:'Chats',time:list.at(-1)?.time??0
 })).filter(c=>!term||c.title.toLowerCase().includes(term)||threads[c.i].some(t=>(t.question+' '+t.answer).toLowerCase().includes(term)))
 .sort((a,b)=>b.time-a.time):[]
 const matches=boards.map((b,i)=>({title:b.name,i,kind:'Dashboards'})).filter(b=>b.title.toLowerCase().includes(term))
 const results=term?[...chats,...matches]:[...chats.slice(0,4),...matches.slice(0,3)]
 function pick(n:number){
   const item=results[n]
   if(!item)return
   close()
   if(item.kind==='Chats')chat(item.i)
   else board(item.i)
 }
 return <div ref={root} className="global-search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}
 onKeyDown={e=>{
   if(e.nativeEvent.isComposing)return
   if(e.key==='Escape')close()
   if(e.key==='Enter'&&e.target===input.current)pick(index)
   if((e.key==='ArrowDown'||e.key==='ArrowUp')&&results.length){
     e.preventDefault()
     const n=(index+(e.key==='ArrowDown'?1:-1)+results.length)%results.length
     select(n);document.getElementById('hit-'+n)?.scrollIntoView({block:'nearest'})
   }
 }}>
 <Search/>
 <input ref={input} type="text" role="combobox" aria-label="Search chats and dashboards" aria-expanded={open} aria-controls="global-results" aria-activedescendant={open&&results[index]?'hit-'+index:undefined}
 placeholder="Search chats and dashboards" value={query} onFocus={()=>setOpen(true)} onChange={e=>{setQuery(e.target.value);select(0);setOpen(true);root.current?.querySelector('[role=listbox]')?.scrollTo(0,0)}}/>
 {open?<button aria-label="Close search" onClick={close}><X/></button>:<kbd>Ctrl K</kbd>}
 {open&&<div id="global-results" role="listbox">
 {results.map(({kind,title,i},n)=><div key={kind+i}>
 {results[n-1]?.kind!==kind&&<small>{kind}</small>}
 <button type="button" role="option" aria-selected={index===n} id={'hit-'+n} tabIndex={-1} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(n)}>
 {kind==='Chats'?<MessageSquare/>:<LayoutDashboard/>}<span>{title}</span></button></div>)}
 {!results.length&&<p>No matches found.</p>}
 </div>}
 </div>
}

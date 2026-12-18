import {useEffect,useState,type ReactNode} from 'react'
import {Dialog,DropdownMenu as Menu} from 'radix-ui'
import {Bookmark,CheckCheck,ChevronDown,Copy,LayoutDashboard,MessageSquare,MoreHorizontal,Newspaper,Pencil,Pin,PinOff,Plus,Sparkles,SquarePen,Star,Trash2,TrendingUp,BookOpen,X} from 'lucide-react'
import type {Turn} from './Chat'

import type {Board} from './boardModel'
type Props={

 page:number,go:(i:number)=>void,boards:Board[],board:number,update:(v:Board[])=>void,select:(i:number)=>void,
 threads:Turn[][],thread:number,store:(v:Turn[][])=>void,chat:(i?:number)=>void,remove:(index:number)=>void,
 currentRun?:number,create:()=>void,filter:(t:string)=>void,tab:string,unread:number,read:()=>void
}
export const categories=['For you','Markets','Research','News','Saved']
const icons=[Sparkles,TrendingUp,BookOpen,Newspaper,Bookmark]
function day(t:number){
 const d=new Date(t)
 return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000
}
function group(time?:number){
 if(!time)return 'Earlier'
 const age=day(Date.now())-day(time)
 return age<=0?'Today':age===1?'Yesterday':age<=7?'Previous 7 days':'Older'
}
function Group({label,children}:{label:string,children:ReactNode}){
 const [shown,set]=useState(true)
 return <div className="nav-group"><button className="group-title" aria-expanded={shown} onClick={()=>set(!shown)}>{label}<ChevronDown/></button>{shown&&children}</div>
}

export function Sidebar({page,go,boards,board,update,select,threads,thread,store,chat,remove,currentRun,create,filter,tab,unread,read}:Props){
 const [dialog,set]=useState(''),[index,target]=useState(0),[query,type]=useState('')
 const [favorites,onlyStars]=useState(false)
 const [,refresh]=useState(0)
 useEffect(()=>{
   const timer=setInterval(()=>refresh(n=>n+1),60000)
   return ()=>clearInterval(timer)
 },[])
 const chats=threads.map((list,i)=>({i,title:list[0].title||list[0].question,pinned:list[0].pinned,star:list[0].star,time:list.at(-1)?.time}))
 .sort((a,b)=>(b.time??0)-(a.time??0))
 const filtered=chats.filter(c=>!favorites||c.star)
 const groups=[...new Set(filtered.filter(c=>!c.pinned).map(c=>group(c.time)))]
 function boardOpen(i:number){set('');select(i);go(2)}
 function openChat(i:number){set('');onlyStars(false);chat(i)}
 function meta(i:number,patch:Partial<Turn>){
   store(threads.map((list,k)=>i===k?[{...list[0],...patch},...list.slice(1)]:list))
 }
 function choose(action:string,i:number,title:string){target(i);type(title);set(action)}
 function duplicate(i:number){
   const original=boards[i]
   const base=original.name.slice(0,32)+' copy'
   let name=base,n=2
   while(boards.some(v=>v.name===name))name=base+' '+n++
   update([...boards,{name,items:[...original.items],config:original.config}]);boardOpen(boards.length)
 }
 const isBoard=dialog.endsWith('dashboard')
 const isDelete=dialog.startsWith('Delete')
 const valid=isDelete||query.trim()&&(!isBoard||!boards.some((b,i)=>i!==index&&b.name===query.trim()))
 function confirm(){
   if(!valid)return
   if(isBoard&&isDelete){
     update(boards.filter((_,i)=>i!==index))
     select(index<board?board-1:index===board?Math.max(0,board-1):board)
   }else if(isBoard)update(boards.map((b,i)=>i===index?{...b,name:query.trim()}:b))
   else if(isDelete)remove(index)
   else meta(index,{title:query.trim()})
   set('')
 }
 function entry(i:number,isDashboard:boolean){
   const item=threads[i]?.[0]
   const name=isDashboard?boards[i].name:item.title||item.question
   const kind=isDashboard?'dashboard':'chat'
   return <div key={i} className={'entry '+((isDashboard?board:thread)===i?'here':'')}>
     <button title={name} className="sub" onClick={()=>isDashboard?boardOpen(i):chat(i)}>
       {isDashboard?<i style={{background:['#866ef4','#17b3a2','#edab51'][i%3]}}/>:item.star?<Star fill="#f6b448" color="#f6b448"/>:item.pinned?<Pin/>:null}{name}
     </button>
     <Menu.Root><Menu.Trigger className="more" aria-label={'Manage '+name}><MoreHorizontal/></Menu.Trigger>
      <Menu.Portal><Menu.Content className="nav-menu" align="start" sideOffset={4}>
       {!isDashboard&&<>
         <Menu.Item onSelect={()=>meta(i,{pinned:!item.pinned})}>{item.pinned?<PinOff/>:<Pin/>}{item.pinned?'Unpin':'Pin'}</Menu.Item>
         <Menu.Item onSelect={()=>meta(i,{star:!item.star})}><Star/>{item.star?'Remove from favorites':'Add to favorites'}</Menu.Item>
       </>}
       <Menu.Item onSelect={()=>choose('Rename '+kind,i,name)}><Pencil/>Rename</Menu.Item>
       {isDashboard&&<Menu.Item onSelect={()=>duplicate(i)}><Copy/>Duplicate</Menu.Item>}
       <Menu.Item className="danger" disabled={!isDashboard&&currentRun===i} onSelect={()=>choose('Delete '+kind,i,name)}><Trash2/>Delete</Menu.Item>
      </Menu.Content></Menu.Portal>
     </Menu.Root>
   </div>
 }


 return <>
 <button className="new-chat" title="New chat" onClick={()=>openChat(-1)}><SquarePen/><span>New chat</span></button>

 <nav>{[MessageSquare,Newspaper,LayoutDashboard].map((Icon,i)=>{
   const title=['Chat','Feed','Dashboard'][i]
   return <button key={i} title={title} className={page===i?'active':''} onClick={()=>go(i)}><Icon/><span>{title}</span>{i===1&&unread>0&&<b aria-label={unread+' unread'}>{unread}</b>}</button>
 })}</nav>
 <div className="context-list" key={page}>
 {page===0&&<>
   <button className={'favorites '+(favorites?'active':'')} onClick={()=>onlyStars(!favorites)} aria-pressed={favorites}><Star/>Favorites</button>
   {filtered.some(c=>c.pinned)&&<Group label="Pinned">{filtered.filter(c=>c.pinned).map(c=>entry(c.i,false))}</Group>}
   {groups.length>0&&<Group label="Recent chats">{groups.map(label=><div key={label}><small>{label}</small>{filtered.filter(c=>!c.pinned&&group(c.time)===label).map(c=>entry(c.i,false))}</div>)}</Group>}
   {!filtered.length&&<p>{favorites?'No favorite chats yet.':'New conversations will appear here.'}</p>}
 </>}
 {page===1&&<Group label="Browse feed">
   {categories.map((label,i)=>{const Icon=icons[i];return <button key={label} className={tab===label?'here':''} onClick={()=>{filter(label);go(1)}}><Icon/>{label}</button>})}
   {unread>0&&<button onClick={read}><CheckCheck/>Mark all as read</button>}
 </Group>}
 {page===2&&<><div className="section">My dashboards</div>
 {boards.map((_,i)=>entry(i,true))}
 <button className="create-board" onClick={create}><Plus/>New dashboard</button></>}
 </div>
 <Dialog.Root open={!!dialog} onOpenChange={v=>!v&&set('')}><Dialog.Portal>
 <Dialog.Overlay className="overlay"/><Dialog.Content className="dialog nav-dialog" aria-describedby={undefined}>
 <div className="between"><Dialog.Title>{dialog}</Dialog.Title><Dialog.Close aria-label="Close"><X/></Dialog.Close></div>
 <form onSubmit={e=>{e.preventDefault();confirm()}}>
 {isDelete?<p>Delete “{query}”? This cannot be undone.</p>:<input aria-label="Name" autoFocus maxLength={isBoard?42:120} value={query} onChange={e=>type(e.target.value)}/>}
 {!valid&&query.trim()&&<p>This dashboard name already exists.</p>}
 <div className="flex gap-3 justify-end mt-4"><Dialog.Close type="button" className="outline">Cancel</Dialog.Close><button disabled={!valid} className={'primary '+(isDelete?'erase':'')}>{isDelete?'Delete':'Save'}</button></div>
 </form>
 </Dialog.Content></Dialog.Portal></Dialog.Root>
 </>
}

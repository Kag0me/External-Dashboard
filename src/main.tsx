import {lazy,Suspense,useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Dialog} from 'radix-ui'
import {MessageSquare,LayoutDashboard,Newspaper,Settings,ShieldCheck,PanelLeft,ChevronRight,Plus,CalendarDays,Bookmark,Sparkles,SlidersHorizontal,Activity,BookOpen,Globe,ChartNoAxesCombined,ArrowUp,ArrowUpRight,X,Check,MoreHorizontal,Trash2,Pencil,TrendingUp,Search,SquarePen,ChevronDown,MoveUp} from 'lucide-react'
import {stories,quotes,toggle} from './data'
import {Graph,Quote} from './charts'
import {Dashboard} from './Dashboard'
import {InsightReader} from './InsightReader'
import {append,type Board} from './boardModel'
import {Sidebar,categories} from './Sidebar'
import {GlobalSearch} from './GlobalSearch'
import {Ribbon,historyFor,price} from './visuals'
import {Jewel} from './Chat'
import {Eye,UserRound,ArrowRight} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import './style.css'
const Admin=lazy(()=>import('./Admin'))
function persist<T,>(key:string,init:T){
 const [value,set]=useState<T>(()=>JSON.parse(localStorage.getItem('xfc:'+key)??'null')??init)
 useEffect(()=>localStorage.setItem('xfc:'+key,JSON.stringify(value)),[value])
 return [value,set] as const
}
import {Chat, Playback, type Turn} from './Chat'
import './chat.css'
import './workspace.css'
import './sidebar.css'
import {Appearance,useAppearance} from './Appearance'
import './theme.css'
const nav=['Chat','Feed','Dashboard','Settings','Admin Console']
const icons=[MessageSquare,Newspaper,LayoutDashboard,Settings,ShieldCheck]
const types=[Activity,BookOpen,Globe,ChartNoAxesCombined]
import {LocalFx} from './LocalFx'

function App(){
 const appearance=useAppearance()

 const route=()=>Math.max(0,nav.indexOf(decodeURI(location.hash.slice(1)||'Feed')))
 const [page,setPage]=useState(route),[collapsed,collapse]=useState(innerWidth<900)
 const [modal,show]=useState(''),[tab,filter]=useState('For you'),[chosen,choose]=useState(0)
 const [saved,save]=persist<number[]>('saved',[]),[topics,topic]=persist('topics',stories.map(s=>s.tag))
 const [seen,mark]=persist<number[]>('seen',[])
 const available=stories.flatMap((s,i)=>topics.includes(s.tag)?[i]:[])
 const unread=available.filter(i=>!seen.includes(i))
 function read(i:number){if(!seen.includes(i))mark([...seen,i])}
 const [reading,browse]=useState<number[]>([])
 function details(i:number){read(i);choose(i);browse(visible);show('Insight details')}
 const [watch,change]=persist('watch',[0,1,2,3,4])
 const [boards,update]=persist<Board[]>('boards',[{name:'FX Overview',items:[0]},{name:'Collateral & Risk',items:[1,3]}])
 const [board,select]=useState(0),[name,rename]=useState(''),[input,write]=useState('')
 const [role,setRole]=persist('role','System Admin')
 const [threads,store]=persist<Turn[][]>('chats',[]),[thread,open]=useState(-1)
 const turns=threads[thread]??[]
 const [running,run]=useState<{index:number,start:number}|null>(null)
 function finish(index:number,partial?:string){
   const t=threads[index].at(-1)!
   const result={...t,stopped:partial!==undefined,answer:partial??t.answer,duration:((Date.now()-running!.start)/1000).toFixed(1)}
   store(threads.map((list,i)=>i===index?[...list.slice(0,-1),result]:list))
   run(null)
   if(result.create&&!result.stopped&&page===0&&thread===index)add(t.id)
 }
 const [notice,tell]=useState('')
 useEffect(()=>{const fn=()=>setPage(route());window.addEventListener('hashchange',fn);return()=>window.removeEventListener('hashchange',fn)},[])
 useEffect(()=>{const t=setTimeout(()=>tell(''),2700);return()=>clearTimeout(t)},[notice])
 function go(p:number){location.hash=nav[p];setPage(p);show('');window.scrollTo(0,0);if(innerWidth<900)collapse(true)}
 function chat(i=-1){open(i);write('');go(0)}
 function removeChat(i:number){
   if(running?.index===i)return
   store(threads.filter((_,k)=>i!==k))
   if(i===thread){open(-1);write('')}
   else if(i<thread)open(thread-1)
   if(running&&i<running.index)run({...running,index:running.index-1})
 }
 function send(q:string,source?:number,retry=false){
 if(running){open(running.index);go(0);tell('Finish or stop the current response first.');return}
 if(!q.trim())return
 const id=source??(/mpor|协议/i.test(q)?3:/collateral|抵押/i.test(q)?1:/yield|rates|利率/i.test(q)?2:/eur|gbp|aud|usd|fx|汇率/i.test(q)?0:turns.at(-1)?.id??0)
 const zh=/[一-龥]/.test(q)
 const create=/create.*dashboard|建.*看板/i.test(q)
 const known=/mpor|协议|collateral|抵押|yield|rates|利率|usd|gbp|eur|aud|fx|汇率/i.test(q)||source!==undefined||!!turns.length&&id>=0
 const answer=!known?(zh?'本地演示支持 USD/CNY、抵押品、利率和 MPOR。请选择一个主题。':'This demo covers USD/CNY, collateral, rates and MPOR. Try one of these topics.'):create?(zh?'请选择看板或新建一个看板。':'Choose a dashboard or create a new one.'):zh?['美元兑人民币收于 7.2531，日涨幅 0.32%，连续第三日上涨，创 30 个交易日新高。','现金占比从 58% 上升到 64%，总抵押品 2.5 亿美元，其中现金为 1.6 亿美元。','美国十年期国债收益率下降 5 个基点至 4.21%。','50 份协议中有 12 份的 MPOR 超过 10 个工作日，占 24%。'][id]:stories[id].answer
 const detected=quotes.findIndex(([name])=>q.toUpperCase().includes(name))
 const pair=detected>=0?detected:source===undefined?turns.at(-1)?.pair??0:0
 const [symbol,value,change]=quotes[pair]
 const values=historyFor(pair)
 const range=price(Math.min(...values),pair)+' – '+price(Math.max(...values),pair)
 const summary=zh?symbol+' 收于 '+value+'，日变化 '+change+'%，30 个交易日区间为 '+range+'。':symbol+' closed at '+value+' ('+(change>0?'+':'')+change+'% on the day). The 30-session range was '+range+'.'
 const t={...(retry?turns.at(-1):{}),time:Date.now(),question:q,id:known?id:-1,answer:id===0&&pair&&!create?summary:answer,pair,create:create&&known}
 const fresh=source!==undefined||thread<0
 const index=fresh?0:thread
 store(fresh?[[t],...threads]:threads.map((a,i)=>i===thread?[...(retry?a.slice(0,-1):a),t]:a))
 run({index,start:Date.now()});open(index);write('');go(0)

 }
 function add(i:number){choose(i);rename('');show('Add to dashboard')}
 function place(b:number){
 if(b<0&&!name.trim())return
 if(b<0)update([...boards,{name:name.trim(),items:modal==='New dashboard'?[]:[chosen]}])
 else update(boards.map((v,i)=>i===b?append(v,chosen):v))
 select(b<0?boards.length:b);go(2)
 }
 const current=boards[board]
 function changeBoard(next:Board){update(boards.map((v,i)=>i===board?next:v))}
 const visible=stories.map((_,i)=>i).filter(i=>tab==='Saved'?saved.includes(i):topics.includes(stories[i].tag)&&(tab==='For you'||(tab==='Research'?i===1:tab==='News'?i===2:i===0||i===3)))
 function link(i:number){const Icon=icons[i];return <button key={i} title={nav[i]} className={page===i?'active':''} onClick={()=>go(i)}><Icon/>{nav[i]}</button>}
 function card(i:number){
 const s=stories[i],Icon=types[i]
 return <article key={i} className={seen.includes(i)?undefined:"unread"} onClick={e=>{if(!(e.target as Element).closest('button,.plot')&&!window.getSelection()?.toString())details(i)}}><div className="between"><div className="meta"><span className={'badge b'+i}><Icon/></span><b>{s.type}</b><span>·</span>{s.time}</div>
 <div className="flex gap-3"><button aria-label={saved.includes(i)?'Unsave insight':'Save insight'} aria-pressed={saved.includes(i)} onClick={()=>save(toggle(saved,i))}><Bookmark fill={saved.includes(i)?'#7155ec':'none'}/></button><button aria-label="Insight details" onClick={()=>details(i)}><ArrowUpRight/></button></div></div>
 <h2><button className="story-title" onClick={()=>details(i)}>{s.title}</button></h2><p>{s.body}</p>
 {i===0?<Graph/>:<button className="source" onClick={()=>details(i)}><BookOpen/>{s.source}<ArrowUpRight/></button>}
 <div className="actions"><button className="soft" onClick={()=>{read(i);send('Tell me more about '+s.title,i)}}><Sparkles/>Ask AI</button><button onClick={()=>{read(i);add(i)}}><Plus/>Add to dashboard</button></div></article>
 }
 return <div className={collapsed?'collapsed':''}>
 {!collapsed&&<div className="shade" onClick={()=>collapse(true)}/>}
 <aside><div className="brand"><svg viewBox="0 0 36 36"><rect width="36" height="36" rx="10" fill="#6c50ed"/><path d="M7 10h7l15 16h-7zM7 26l8-9 4 5-4 4z" fill="white"/><path d="M20 14l3-4h7l-7 8z" fill="#c7bdff"/></svg>XFC1 <span>Insights</span></div>
 <Sidebar page={page} go={go} boards={boards} board={board} update={update} select={select}
 threads={threads} thread={thread} store={store} chat={chat} remove={removeChat} currentRun={running?.index}
 create={()=>{rename('');show('New dashboard')}} tab={tab} filter={filter} unread={unread.length}
 read={()=>mark([...seen,...unread])}/>
 <div className="bottom">{role!=='User'&&link(4)}{link(3)}
 <button className="profile" onClick={()=>show('Switch demo role')}><span>WZ</span><div>Willie Zhang<small>{role}</small></div><ChevronDown/></button></div></aside>
 <main><header><button aria-label="Toggle sidebar" onClick={()=>collapse(!collapsed)}><PanelLeft/></button><span className="crumb">Workspace <ChevronRight/></span>{nav[page]}<GlobalSearch threads={threads} boards={boards} chat={chat} board={i=>{select(i);go(2)}}/><div className="date"><span>Demo data</span><CalendarDays/>Dec 18, 2026</div></header>
 <div className={'content screen'+page}>
 {page!==0&&<div className="mist"><Ribbon/></div>}
 {page===1&&<>
 <div className="between heading"><h1>Feed</h1><button className="outline" onClick={()=>show('Personalize feed')}><SlidersHorizontal/>Personalize</button></div>
 {tab==='For you'&&visible.length>0&&<div className="digest"><div className="ai-label"><Jewel/>Daily briefing</div>
 <h2>Here’s your market pulse, Willie.</h2>
 <div className="digestLinks">{visible.map(i=><button key={i} onClick={()=>details(i)}>{['USD/CNY +0.32%','Cash share 64%','US 10Y −5 bp','12 MPOR flags'][i]}<ArrowUpRight/></button>)}</div></div>}
 <div className="tabs">{categories.map(t=><button key={t} onClick={()=>filter(t)} className={tab===t?'selected':''}>{t==='Saved'&&<Bookmark/>}{t}</button>)}</div>
 <div className="columns"><div>{visible.map(card)}{!visible.length&&<article>{tab==='Saved'?'Bookmark an insight to see it here.':'No matching insights. Adjust your interests in Personalize.'}</article>}</div>
 <div><article className="side"><div className="between"><h3>Watchlist</h3><button aria-label="Edit watchlist" onClick={()=>show('Edit watchlist')}><Plus/></button></div>
 {watch.map(i=><Quote key={i} id={i}/>)}{!watch.length&&<p>Add a currency pair with +.</p>}
 <button className="full" onClick={()=>show('Edit watchlist')}>Manage watchlist<ChevronRight/></button></article>
 <article className="side"><div className="between"><h3>Your interests</h3><button aria-label="Edit interests" onClick={()=>show('Personalize feed')}><Pencil/></button></div>
 <div className="chips">{topics.map(t=><button key={t} onClick={()=>show('Personalize feed')}>{t}</button>)}<button onClick={()=>show('Personalize feed')}><Plus/>Add</button></div></article></div></div></>}

 {page===0&&<Chat key={thread} turns={turns} start={running?.index===thread?running.start:0} busy={!!running} input={input} write={write} send={send} add={add} reset={()=>chat()} stop={partial=>finish(thread,partial)} notify={tell}/>}
 {running&&<Playback key={running.start} start={running.start} answer={threads[running.index].at(-1)!.answer} done={()=>finish(running.index)}/>}
 {page===2&&current&&<Dashboard key={board} boards={boards} board={board} select={select} change={changeBoard} notify={tell} create={()=>{rename('');show('New dashboard')}} ask={(id,pair)=>send(id===0?'Analyze '+quotes[pair][0]+' over 30 sessions':'Explain this insight: '+stories[id].title,id)}/>} 
 {page===2&&!current&&<article className="blank"><LayoutDashboard/><h2>No dashboards yet</h2><button className="primary" onClick={()=>{rename('');show('New dashboard')}}><Plus/>New dashboard</button></article>}
 {page===3&&<div className="preferences"><h1>Personal settings</h1>
 {import.meta.env.DEV&&<LocalFx/>}
 <div className="identity"><Ribbon/><div>WZ</div><h2>Willie Zhang<small>{role} · Demo workspace</small></h2></div>
 <Appearance {...appearance}/>
 <article>{['Personalize feed','Edit watchlist','Switch demo role'].map((t,i)=>{const Icon=[SlidersHorizontal,Eye,UserRound][i];return <button key={t} className="row" onClick={()=>show(t)}><span className={'badge b'+i}><Icon/></span><div>{t}<small>{[topics.join(' · ')||'No interests selected',watch.length+' currency pairs',role][i]}</small></div><ChevronRight/></button>})}</article><small>Preferences stay in this browser. Demo roles only change the workspace view.</small></div>}
 {page===4&&role!=='User'&&<Suspense fallback="Loading…"><Admin dark={appearance.dark} role={role}/></Suspense>}
 {page===4&&role==='User'&&<p>This workspace requires an admin or data steward role.</p>}
 </div></main>
 {page===1&&modal==='Insight details'&&<InsightReader id={chosen} order={reading}
 saved={saved.includes(chosen)} read={seen.includes(chosen)} following={topics.includes(stories[chosen].tag)}
 close={()=>show('')} select={i=>{read(i);choose(i)}} save={()=>save(toggle(saved,chosen))}
 toggleRead={()=>{mark(toggle(seen,chosen));tell(seen.includes(chosen)?'Marked unread':'Marked read')}}
 dismiss={()=>{topic(topics.filter(t=>t!==stories[chosen].tag));show('');tell('Interest removed')}}
 add={()=>add(chosen)} ask={q=>send(q,chosen)}/>}
 <Dialog.Root open={!!modal&&modal!=='Insight details'} onOpenChange={v=>!v&&show('')}><Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="dialog" aria-describedby={undefined}>
 <div className="between"><Dialog.Title>{modal}</Dialog.Title><Dialog.Close aria-label="Close"><X/></Dialog.Close></div>
 {modal==='Personalize feed'&&stories.map(({tag})=><button className="row" key={tag} onClick={()=>topic(toggle(topics,tag))}>{tag}{topics.includes(tag)&&<Check/>}</button>)}
 {modal==='Edit watchlist'&&quotes.map(([q],i)=><button className="row" key={q} onClick={()=>change(toggle(watch,i))}>{q}{watch.includes(i)&&<Check/>}</button>)}
 {modal==='Switch demo role'&&['User','Data Steward','System Admin'].map(t=><button className="row" key={t} onClick={()=>{setRole(t);go(1)}}>{t}{role===t&&<Check/>}</button>)}


 {modal==='Add to dashboard'&&boards.map((b,i)=><button key={i} className="row" onClick={()=>place(i)}>{b.name}{b.items.includes(chosen)?<Check/>:<Plus/>}</button>)}
 {['New dashboard','Add to dashboard'].includes(modal)?<form className="flex gap-2 mt-4" onSubmit={e=>{e.preventDefault();place(-1)}}><input maxLength={42} placeholder="New dashboard name" value={name} onChange={e=>rename(e.target.value)}/><button className="primary" disabled={!name.trim()||boards.some(b=>b.name===name.trim())}>Create</button></form>:<Dialog.Close className="primary mt-4">Done</Dialog.Close>}
 </Dialog.Content></Dialog.Portal></Dialog.Root>{notice&&<div className="notice">{notice}</div>}</div>
}
createRoot(document.getElementById('root')!).render(<App/>)

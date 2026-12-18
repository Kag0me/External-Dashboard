export const names=['FX monitor','Collateral composition','Treasury yields','MPOR distribution']
export const audiences=['Willie Zhang','Amelia Wong','Daniel Lee','Market Risk team','Treasury team']
export type Options={title?:string,wide?:boolean,format?:'Chart'|'Table'|'KPI',period?:number}
export type Layout={items:number[],config?:Record<number,Options>}
export type Board=Layout & {
 name:string
 draft?:Layout
 versions?:{at:number,layout:Layout}[]
 access?:Record<string,'View'|'Edit'>
}
export const snapshot=({items,config}:Layout):Layout=>({items,config})
export const label=(layout:Layout,id:number)=>layout.config?.[id]?.title?.trim()||names[id]
export function configure(layout:Layout,id:number,values:Options):Layout{
 return {...snapshot(layout),config:{...layout.config,[id]:{...layout.config?.[id],...values}}}
}
export function publish(b:Board,layout:Layout):Board{
 return {...b,...snapshot(layout),draft:undefined,versions:[{at:Date.now(),layout:snapshot(b)},...b.versions??[]]}
}
export function append(b:Board,id:number){
 if(b.items.includes(id))return b
 const next=publish(b,{...snapshot(b),items:[...b.items,id]})
 if(b.draft)next.draft={...b.draft,items:Array.from(new Set([...b.draft.items,id]))}
 return next
}
export function move(l:Layout,id:number,index:number){
 const items=l.items.filter(i=>i!==id)
 items.splice(index,0,id)
 return {...l,items}
}
export function propose(l:Layout,text:string,selected:number):{description:string,layout?:Layout}{
 const q=text.trim().toLowerCase()
 const ids=[/fx|usd|外汇|汇率/,/collateral|cash|抵押品|担保品/,/treasury|rates|yield|利率|收益率/,/mpor|risk|风险/].map((r,i)=>r.test(q)?i:-1).filter(i=>i>=0)
 const error=(description:string)=>({description})
 if(!ids.length&&!l.items.length)return error('Choose FX, collateral, Treasury yields or MPOR to get started.')
 const targets=ids.length?ids:[selected]
 let layout=snapshot(l)
 const steps:string[]=[]
 const days=q.match(/(\d+)\s*(?:d\b|days?|天|日)/)
 if(days&&![5,10,30].includes(Number(days[1])))return error('Sample FX history supports 5, 10 or 30 sessions.')
 if(/heatmap|scatter|volatility|波动率|热力图/.test(q))return error('This sample supports charts, tables and KPIs for the four listed datasets.')
 for(const id of targets){
   const exists=layout.items.includes(id)
   const title=label(layout,id)
   if(/remove|delete|删除|移除/.test(q)){
     if(!ids.length||!exists)return error('Name an existing widget to remove.')
     layout={...layout,items:layout.items.filter(i=>i!==id)}
     steps.push('Remove '+title)
     continue
   }
   if(!exists){
     if(!ids.length||!(/add|insert|create|show|添加|新增|增加|加入|展示/.test(q)))return error('Try “Add '+title+'”.')
     layout={...layout,items:[...layout.items,id]}
     steps.push('Add '+title)
   }
   if(/top|first|最上|置顶|第一/.test(q)){layout=move(layout,id,0);steps.push('Move '+title+' to top')}
   if(/bottom|last|底部|最后/.test(q)){layout=move(layout,id,layout.items.length);steps.push('Move '+title+' to bottom')}
   const format=/table|表格/.test(q)?'Table':/kpi|指标卡/.test(q)?'KPI':/chart|图表|饼图|折线图/.test(q)?'Chart':undefined
   if(format){layout=configure(layout,id,{format});steps.push(title+' → '+format)}
   if(/wide|full width|half|全宽|半宽/.test(q)){
     const wide=!/half|半宽/.test(q)
     layout=configure(layout,id,{wide});steps.push(title+' → '+(wide?'Full width':'Half width'))
   }
   if(days&&id===0){layout=configure(layout,id,{period:+days[1]});steps.push('FX window → '+days[1]+'D')}
 }
 if(!steps.length||JSON.stringify(layout)===JSON.stringify(snapshot(l)))return error('No changes. Try adding another widget, switching to a table, or moving a widget to the top.')
 return {description:steps.join(' · '),layout}
}

import {theme,Button,Table,Tag,Tabs,ConfigProvider} from 'antd'
import {useState} from 'react'
import {Database,Layers,FileClock} from 'lucide-react'
import {OracleCatalog} from './OracleCatalog'
export default function Admin({role,dark}:{role:string,dark:boolean}){
 const [published,set]=useState(localStorage.getItem('xfc:published')==='yes')
 const catalog=<Table pagination={false} scroll={{x:500}} dataSource={['FX_SPOT_RATE','COLLATERAL_BALANCE','AGREEMENT','MPOR_CONFIG'].map((name,key)=>({key,name,domain:['FX','Collateral','Agreement','Risk parameters'][key]}))} columns={[{title:'Entity',dataIndex:'name'},{title:'Domain',dataIndex:'domain'},{title:'Status',render:(_,r)=>r.key===3&&!published?<Button onClick={()=>{set(true);localStorage.setItem('xfc:published','yes')}}>Publish draft</Button>:<Tag color="green">Published</Tag>}]}/>
 const items=[{key:'catalog',label:'Data catalog',children:catalog}]
 if(role==='System Admin')items.push({key:'sources',label:'Data sources',children:<Table pagination={false} dataSource={['Oracle · Financial data','PostgreSQL · Workspace','Internal research','Public RSS'].map((name,key)=>({name,key}))} columns={[{title:'Source',dataIndex:'name'},{title:'Connection',render:()=><Tag>Simulated</Tag>}]}/>})
 return <ConfigProvider theme={{algorithm:dark?theme.darkAlgorithm:theme.defaultAlgorithm,token:{colorPrimary:dark?'#b39aff':'#7053e8',borderRadius:10,fontFamily:'inherit',...(dark?{colorBgContainer:'#191f32',colorText:'#eef0fc',colorBorderSecondary:'#323b54'}:{})}}}>
 <h1>Admin Console</h1><p>{role} · Demo workspace</p>
 {import.meta.env.DEV && <OracleCatalog key={role} role={role}/>}
 <section className="mt-6">
 <h2>Publishing demo · Simulated data</h2>
 <div className="adminStats">{[Layers,Database,FileClock].map((Icon,i)=><article key={i}><span className={'badge b'+i}><Icon/></span><div>{['Catalog entities','Published','Awaiting review'][i]}<strong>{[4,published?4:3,published?0:1][i]}</strong></div></article>)}</div>
 <article><Tabs items={items}/></article></section></ConfigProvider>
}

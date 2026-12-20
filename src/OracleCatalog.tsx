import {compareScans} from './catalogDiff'
import {useState,useEffect,useRef} from 'react'
import {Alert,Button,Select,Table,Tabs,Tag} from 'antd'
import type {components} from './api.generated'

type Scan = components['schemas']['Scan']
type Source = components['schemas']['Source']
type Entity = components['schemas']['Entity']

function Fields({entity}:{entity:Entity}) {
  return <Table size="small" rowKey="name" pagination={false} dataSource={entity.fields}
    columns={[
      {title:'Column',dataIndex:'name'},
      {title:'Type',dataIndex:'type'},
      {title:'Nullable',render:(_,field)=>field.nullable?'Yes':'No'},
      {title:'Constraints',render:(_,field)=>entity.constraints.filter(c=>c.field===field.name).map(c=>
        <Tag key={c.name} title={c.name}>{({P:'Primary key',R:'Foreign key',U:'Unique',C:'Check'})[c.kind]}
          {c.target && ' → '+c.target+'.'+c.targetField}</Tag>)},
      {title:'Comment',render:(_,field)=>field.description||'—'}
    ]}/>
}

type Entry = components['schemas']['Entry']
const scans='catalog/scans'
async function request<T>(path:string,method='GET'):Promise<T> {
  const response=await fetch('/api/v1/admin/'+path,{method,cache:'no-store',signal:AbortSignal.timeout(25000)})
  if(!response.ok) throw Error()
  return response.json()
}

export function OracleCatalog({role}:{role:string}) {
  const [source,setSource]=useState<Source>()
  const [scan,setScan]=useState<Scan>()
  const [entries,setEntries]=useState<Entry[]>([])
  const [baseline,setBaseline]=useState<Scan>()
  const [tab,setTab]=useState('catalog')
  const [pending,setPending]=useState('history')
  const [error,setError]=useState('')
  const sequence=useRef(0)
  async function run(action:'scan'|'check'|'history'|'view'|'compare',id?:number) {
    const seq=++sequence.current
    setPending(action)
    setError('')
    try {
      if(action==='check') {
        setSource(undefined)
        const result=await request<Source>('sources/oracle')
        if(seq===sequence.current) setSource(result)
        return
      }
      if(action==='compare') {
        const result=await request<Scan>(scans+'/'+id)
        if(seq===sequence.current) setBaseline(result)
        return
      }
      let latest:Scan|undefined
      let failed=false
      if(action==='scan') {
        try { latest=await request<Scan>(scans,'POST') }
        catch { failed=true }
      }
      const rows=await request<Entry[]>(scans)
      if(seq!==sequence.current) return
      setEntries(rows)
      if(failed) {
        setError('Scan failed. The displayed snapshot has not been replaced. Check scan history before retrying.')
        return
      }
      const available=rows.filter(row=>row.status!=='FAILED')
      const selected=latest?.id??id??available[0]?.id
      const older=available.find(row=>row.id<selected)
      const [current,previous]=await Promise.all([
        latest??(selected?request<Scan>(scans+'/'+selected):undefined),
        older?request<Scan>(scans+'/'+older.id):undefined
      ])
      if(seq!==sequence.current) return
      setScan(current)
      setBaseline(previous)
      if(action==='view') setTab('catalog')
    } catch {
      if(seq===sequence.current) setError('Unable to load catalog data. Check the local API and retry.')
    } finally {
      if(seq===sequence.current) setPending('')
    }
  }
  useEffect(()=>{void run('history');return ()=>{sequence.current++}},[])
  const changes=scan&&baseline?compareScans(baseline,scan):[]
  const items=[{key:'catalog',label:'Data catalog',children:<>
    <div className="between my-4 flex-wrap gap-3">
      <div><strong>Oracle · {scan?`Snapshot #${scan.id}`:'Metadata'}</strong>
        <small>{scan?scan.schema+' · '+new Date(scan.scannedAt).toLocaleString():'Scan approved objects without reading business rows.'}</small></div>
      <Button type="primary" loading={pending==='scan'} disabled={!!pending} onClick={()=>run('scan')}>Scan metadata</Button>
    </div>
    {entries[0]?.status==='FAILED' && !error && <Alert type="warning" message="Latest scan failed. Open Scan history for details."/>}
    {scan && <>
      {scan.missing.length>0 && <Alert type="warning" message={'Missing or inaccessible: '+scan.missing.join(', ')}/>}
      <Table rowKey="name" pagination={false} scroll={{x:660}} dataSource={scan.entities}
        expandable={{expandedRowRender:entity=><Fields entity={entity}/>}}
        columns={[
          {title:'Object',dataIndex:'name'},
          {title:'Type',render:(_,entity)=><Tag color={entity.kind==='VIEW'?'purple':'blue'}>{entity.kind}</Tag>},
          {title:'Columns',render:(_,entity)=>entity.fields.length},
          {title:'Foreign keys',render:(_,entity)=>entity.constraints.filter(c=>c.kind==='R').length},
          {title:'Comment',render:(_,entity)=>entity.description||'—'}
        ]}/>
      {baseline && <>
        <div className="between my-4 flex-wrap gap-3">
          <strong>Changes in #{scan.id} · {changes.length}</strong>
          <label>Compare with　<Select aria-label="Compare with" value={baseline.id} disabled={!!pending}
            style={{minWidth:240}} onChange={id=>run('compare',id)}
            options={entries.filter(e=>e.status!=='FAILED'&&e.id<scan.id).map(e=>({
              value:e.id,label:'#'+e.id+' · '+new Date(e.scannedAt).toLocaleString()
            }))}/></label>
        </div>
        {changes.length===0?<Alert type="success" message="No metadata changes detected."/>:
          <Table size="small" rowKey="path" scroll={{x:650}} dataSource={changes} columns={[
            {title:'Change',dataIndex:'kind'},{title:'Object / attribute',dataIndex:'path'},
            {title:'Before',dataIndex:'before'},{title:'After',dataIndex:'after'}
          ]}/>}
      </>}
    </>}
  </>},{key:'history',label:'Scan history',children:<>
    <div className="between my-4 flex-wrap gap-3">
      <strong>Current YAML scope · {entries.length} scans</strong>
      <Button disabled={!!pending} onClick={()=>run('history')}>Refresh</Button>
    </div>
    <Table rowKey="id" loading={!!pending} dataSource={entries} scroll={{x:640}} pagination={{pageSize:8,hideOnSinglePage:true}}
      columns={[
        {title:'ID',render:(_,e)=>'#'+e.id},
        {title:'Scanned at',render:(_,e)=>new Date(e.scannedAt).toLocaleString()},
        {title:'Status',render:(_,e)=><Tag color={{COMPLETE:'green',PARTIAL:'orange',FAILED:'red'}[e.status]}>{e.status}</Tag>},
        {title:'Objects',dataIndex:'objectCount'},{title:'Columns',dataIndex:'fieldCount'},
        {title:'Snapshot',render:(_,e)=>e.status==='FAILED'?'Unavailable':
          <Button size="small" disabled={!!pending} onClick={()=>run('view',e.id)}>View #{e.id}</Button>}
      ]}/>
  </>}]
  if(role==='System Admin') items.push({key:'sources',label:'Data sources',children:<>
    <div className="between my-4 flex-wrap gap-3">
      <strong>Oracle · Read only</strong>
      <Button disabled={!!pending} loading={pending==='check'} onClick={()=>run('check')}>Check connection</Button>
    </div>
    {source && <div className="mb-4"><Tag color="green">Connected</Tag>{source.schema}
      <small>Allowed objects · {source.objects.join(', ')}</small></div>}
  </>})
  return <article className="mt-5">
    {error && <Alert type="error" message={error}/>}
    <Tabs items={items} activeKey={tab} onChange={setTab}/>
  </article>
}

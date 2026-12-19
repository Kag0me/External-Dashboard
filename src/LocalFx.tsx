import {useState} from 'react'
import type {components} from './api.generated'

type Pair = components['schemas']['Pair']
type Result = components['schemas']['Result']

export function LocalFx(){
  const [pair,select] = useState<Pair>('EURUSD')
  const [data,setData] = useState<Result>()
  const [status,setStatus] = useState('')
  const busy = status === 'Loading…'
  async function query(){
    setStatus('Loading…')
    setData(undefined)
    try {
      const response = await fetch('/api/v1/queries',{
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({pair,sessions:5}),signal:AbortSignal.timeout(12000)
      })
      const result = await response.json()
      if(!response.ok){
        setStatus(result.message || 'Query failed.')
        return
      }
      setData(result)
      setStatus('')
    } catch {
      setStatus('Local API unavailable. Check the service on port 8080 and retry.')
    }
  }
  return <article className="mt-5">
    <div className="flex flex-wrap items-center gap-3 py-3">
      <div className="mr-auto"><strong>Local FX data</strong><small>Oracle · Synthetic · Last 5 sessions</small></div>
      <select aria-label="Currency pair" disabled={busy} value={pair}
        onChange={event=>{select(event.target.value as Pair);setData(undefined);setStatus('')}}>
        {['EURUSD','GBPUSD','USDJPY'].map(p=><option key={p}>{p}</option>)}
      </select>
      <button className="outline" disabled={busy} onClick={query}>Query API</button>
    </div>
    <div role="status">
      {status && <p className="pb-3">{status}</p>}
      {data && <div className="pb-3">
        <strong>{data.pair} · {data.change>0?'+':''}{data.change.toFixed(4)} {data.unit}</strong>
        {data.points.map(point=><div className="between py-1" key={point.date}>
          <span>{point.date} · Rev {point.revision}</span><b>{point.spot.toFixed(4)}</b>
        </div>)}
        <small>{data.source} · As of {data.asOf}</small>
      </div>}
    </div>
  </article>
}

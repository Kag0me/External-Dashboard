import type {components} from './api.generated'

type Scan = components['schemas']['Scan']
type Entity = components['schemas']['Entity']
export type Change = {path:string, kind:string, before:string, after:string}

function attributes(entity:Entity) {
  const attrs = new Map<string,string>()
  attrs.set('Object',entity.kind)
  if(entity.description) attrs.set('Comment',entity.description)
  for(const f of entity.fields) {
    attrs.set('Column · '+f.name, [f.type, f.nullable?'NULL':'NOT NULL',f.description].filter(Boolean).join(' · '))
  }
  for(const c of entity.constraints) {
    const key='Constraint · '+c.name+' · '+c.field
    const type={P:'Primary key',R:'Foreign key',U:'Unique',C:'Check'}[c.kind]
    attrs.set(key,c.target?type+' → '+c.target+'.'+c.targetField:type)
  }
  return attrs
}

export function compareScans(previous:Scan,current:Scan) {
  const changes:Change[]=[]
  const left=new Map(previous.entities.map(e=>[e.name,e]))
  const right=new Map(current.entities.map(e=>[e.name,e]))
  for(const name of new Set([...left.keys(),...right.keys()])) {
    const old=left.get(name), next=right.get(name)
    if(!old || !next) {
      // Loss of visibility does not prove the table was dropped.
      changes.push({path:name,kind:next?'Available':'Unavailable',
        before:old?.kind??'Not visible',after:next?.kind??'Not visible'})
      continue
    }
    const a=attributes(old), b=attributes(next)
    for(const key of new Set([...a.keys(),...b.keys()])) {
      if(a.get(key)===b.get(key)) continue
      changes.push({path:name+' / '+key,kind:!a.has(key)?'Added':!b.has(key)?'Removed':'Changed',
        before:a.get(key)??'—',after:b.get(key)??'—'})
    }
  }
  return changes
}

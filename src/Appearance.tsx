import {useLayoutEffect,useState} from 'react'
import {Sun,Moon,Monitor,Check} from 'lucide-react'

const choices={Light:Sun,Dark:Moon,System:Monitor}
type Preference=keyof typeof choices
const media=window.matchMedia('(prefers-color-scheme: dark)')

export function useAppearance(){
 const [mode,setMode]=useState<Preference>(()=>{
   const saved=localStorage.getItem('xfc:appearance')
   return saved==='Dark'||saved==='System'?saved:'Light'
 })
 const [systemDark,setSystemDark]=useState(media.matches)
 const dark=mode==='System'?systemDark:mode==='Dark'
 useLayoutEffect(()=>{
   const sync=()=>setSystemDark(media.matches)
   media.addEventListener('change',sync)
   sync()
   return ()=>media.removeEventListener('change',sync)
 },[])
 useLayoutEffect(()=>{
   document.documentElement.dataset.theme=dark?'dark':'light'
   localStorage.setItem('xfc:appearance',mode)
 },[mode,dark])
 return {mode,setMode,dark}
}

export function Appearance({mode,setMode,dark}:ReturnType<typeof useAppearance>){
 return <article className="appearance">
 <h3>Appearance</h3>
 <p>{mode==='System'?'Following your device · '+(dark?'Dark':'Light'):'Choose a theme for this browser.'}</p>
 <div role="group" aria-label="Color theme">
 {(Object.keys(choices) as Preference[]).map(key=>{
   const Icon=choices[key]
   return <button key={key} type="button" aria-pressed={mode===key} onClick={()=>setMode(key)}>
   <span className={'preview-theme '+key} aria-hidden="true"><i/><i/><i/></span>
   <span><Icon/>{key}{mode===key&&<Check/>}</span></button>
 })}
 </div></article>
}

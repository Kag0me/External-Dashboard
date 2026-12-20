import {useEffect,useRef} from 'react'
import {historyFor} from './visuals'
import {quotes} from './data'
import './signals.css'

export type Phase='idle'|'typing'|'thinking'|'query'|'writing'|'reading'

export function SignalField({phase}:{phase:Phase}){
 const surface=useRef<HTMLCanvasElement>(null)
 const live=useRef(phase)
 useEffect(()=>{live.current=phase},[phase])
 useEffect(()=>{
   const canvas=surface.current!
   const ctx=canvas.getContext('2d')
   if(!ctx)return
   const reduced=matchMedia('(prefers-reduced-motion: reduce)')
   let w=0,h=0,frame=0,previous=0,time=0
   let seed=28
   const random=()=> (seed=seed*16807%2147483647)/2147483647
   const stars=Array.from({length:215},()=>({x:random(),y:random(),phase:random()*6.28,size:.5+random()**3*2}))
   const pointer={x:-500,y:-500,power:0}
   function move(e:PointerEvent){
     if(e.pointerType==='touch'||reduced.matches)return
     const rect=canvas.getBoundingClientRect()
     pointer.x=e.clientX-rect.left
     pointer.y=e.clientY-rect.top
     pointer.power=pointer.x>=0&&pointer.y>=0?1:0
   }
   const leave=()=>{pointer.power=0}
   function resize(){
     const ratio=Math.min(devicePixelRatio,1.5)
     w=canvas.clientWidth;h=canvas.clientHeight
     canvas.width=w*ratio;canvas.height=h*ratio
     ctx!.setTransform(ratio,0,0,ratio,0,0)
     render()
   }
   function render(){
     const c=ctx!
     const mode=live.current
     const active=mode==='query'||mode==='thinking'
     const calm=mode==='idle'||mode==='reading'||mode==='typing'
     c.clearRect(0,0,w,h)
     if(pointer.power){
       const glow=c.createRadialGradient(pointer.x,pointer.y,0,pointer.x,pointer.y,185)
       glow.addColorStop(0,'#8a80ff35');glow.addColorStop(1,'#978eff00')
       c.fillStyle=glow;c.fillRect(pointer.x-185,pointer.y-185,370,370)
     }
     const points=stars.slice(0,Math.min(215,Math.max(72,Math.round(w*h/7500)))).map((s,i)=>{
       let x=s.x*w+16*Math.sin(time*.29+s.phase),y=s.y*h+12*Math.cos(time*.35+i)
       const d=Math.hypot(x-pointer.x,y-pointer.y)
       const near=Math.max(0,1-d/175)*pointer.power
       x+=(pointer.x-x)*near*.15;y+=(pointer.y-y)*near*.15
       const glow=active?Math.pow((1+Math.sin(time*6-i))/2,4):0
       const brightness=calm ? .725+.08*Math.sin(s.phase+time) : .45+.17*Math.sin(s.phase+time)
       const radius=calm ? Math.max(.85,s.size) : s.size
       return {x,y,near,r:radius+near*1.6+glow*2,light:brightness+near*.3+glow*.4}
     })
     const reach=Math.min(162,Math.max(94,Math.sqrt(w*h/points.length)*1.66))
     c.lineWidth=.85
     for(let i=0;i<points.length;i++){
       const a=points[i]
       const color=a.x<w*.47?'83,139,241':'142,101,243'
       if(i%4!==0)for(let j=i+1;j<points.length;j++){
         const b=points[j],dx=b.x-a.x,dy=b.y-a.y
         const dist=dx*dx+dy*dy
         if(dist>reach*reach)continue
         const strength=1-dist/(reach*reach)
         c.strokeStyle='rgba('+color+','+strength*(.32+a.near*.55+(active?.42:0))+')'
         c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
         if(mode==='query'&&(i+j)%3===0){
           const t=(time*.93+i*.38)%1
           c.fillStyle='#7258ff';c.beginPath();c.arc(a.x+t*dx,a.y+t*dy,2.25,0,Math.PI*2);c.fill()
         }
       }
       c.fillStyle='rgba('+color+','+a.light+')'
       c.beginPath();c.arc(a.x,a.y,a.r,0,Math.PI*2);c.fill()
       if(a.r>2){
         c.fillStyle='rgba('+color+',.1)'
         c.beginPath();c.arc(a.x,a.y,a.r*2.8,0,Math.PI*2);c.fill()
       }
     }
   }
   function draw(now:number){
     if(now-previous>=33){
       time+=Math.min(.07,(now-previous)/1000)
       previous=now;render()
     }
     frame=requestAnimationFrame(draw)
   }
   function resume(){
     cancelAnimationFrame(frame)
     if(reduced.matches){leave();render()}
     else if(!document.hidden)frame=requestAnimationFrame(draw)
   }
   const observer=new ResizeObserver(resize)
   observer.observe(canvas)
   window.addEventListener('pointermove',move)
   document.addEventListener('pointerleave',leave)
   document.addEventListener('visibilitychange',resume)
   reduced.addEventListener('change',resume)
   resume()
   return ()=>{
     cancelAnimationFrame(frame);observer.disconnect()
     window.removeEventListener('pointermove',move)
     document.removeEventListener('pointerleave',leave)
     document.removeEventListener('visibilitychange',resume)
     reduced.removeEventListener('change',resume)
   }
 },[])
 return <div className={'signals '+phase} aria-hidden="true">
   <canvas ref={surface}/>
   {[0,1].map(i=><div className={'ghost-market market'+i} key={i}>
     <span>{quotes[i][0]} &nbsp; {quotes[i][1]}</span>
     <svg viewBox="0 0 240 84">{historyFor(i).slice(-20).map((n,j,a)=>{
       const y=(p:number)=>67-(p-Math.min(...a))/(Math.max(...a)-Math.min(...a))*53
       const end=y(n),start=y(a[Math.max(0,j-1)])
       return <g key={j} transform={'translate('+(6+j*12)+' 0)'} opacity={n<a[j-1]?.55:1}>
         <path d={'M0 '+(Math.min(start,end)-7)+'V'+(Math.max(start,end)+6)} stroke="currentColor"/>
         <rect x="-3" y={Math.min(start,end)} rx="1" width="6" height={Math.max(2,Math.abs(end-start))} fill="currentColor"/>
       </g>
     })}</svg></div>)}
 </div>
}


import {energy} from './model.ts'

// Coordinates: composition x₂, coefficient A₁₂, dimensionless energy.
// The highlighted curve is the cross-section at the selected A₁₂.
export function surface(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d')!
  let angle=-.56, tilt=.76, a=2.5,b=1.5,x=.5
  function paint(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const ratio=Math.min(2,devicePixelRatio)
    if(canvas.width!==Math.round(w*ratio))canvas.width=Math.round(w*ratio)
    if(canvas.height!==Math.round(h*ratio))canvas.height=Math.round(h*ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.clearRect(0,0,w,h)
    const cos=Math.cos(angle),sin=Math.sin(angle)
    const project=(u:number,v:number)=>{
      const X=1.7*(u-.5),Z=-v*.105
      const d=Z*cos+X*sin
      return [w*(.5+.44*(X*cos-Z*sin)),h*.5+(h-32)*(.39*d*Math.sin(tilt)-.32*energy(v,b,u)*Math.cos(tilt)),d*Math.cos(tilt)+energy(v,b,u)*Math.sin(tilt)]
    }
    const size=w<390?7:9
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font=size+'px monospace'
    const points=[]
    for(let j=0;j<=26;j++){
      const v=j/26*10-5
      for(let i=0;i<=84;i++){
        const u=i/84
        const [px,py,z]=project(u,v)
        const slope=energy(v,b,u+.001)-energy(v,b,u)
        const brightness=Math.max(0,Math.min(1,.5+.38*z+Math.sin(slope*700+angle)*.22))
        points.push({px,py,z,brightness,rim:i===0||i===84||j===0||j===26})
      }
    }
    points.sort((p,q)=>p.z-q.z)
    for(const p of points){
      ctx.globalAlpha=p.rim?.9:.22+p.brightness*.58
      ctx.fillStyle='#eee'
      ctx.fillText(p.rim?'+':'.:-=+*#%'[Math.round(p.brightness*7)],p.px,p.py)
    }
    ctx.globalAlpha=1
    ctx.font='bold '+(size+2)+'px monospace'
    for(let i=0;i<=70;i++){
      const [px,py]=project(i/70,a)
      ctx.fillStyle='#090909'
      ctx.fillRect(px-4,py-6,8,12)
    }
    ctx.fillStyle='white'
    for(let i=0;i<=70;i++){
      const [px,py]=project(i/70,a)
      ctx.fillText('•',px,py)
    }
    const [px,py]=project(x,a)
    ctx.fillStyle='#fff'
    ctx.fillRect(px-7,py-7,14,14)
    ctx.fillStyle='#050505'
    ctx.fillText('+',px,py)
    ctx.font='11px monospace'
    ctx.fillStyle='#eee'
    ctx.fillText('0 ≤ x₂ ≤ 1',w-40,h-8)
    ctx.fillText('A₁₂ ±5',30,11)
  }
  function rotate(dx:number,dy:number){
    angle+=dx
    tilt=Math.min(1.3,Math.max(.13,tilt+dy))
    paint()
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    let sx=e.clientX,sy=e.clientY
    canvas.onpointermove=p=>{
      if(p.pointerId!==e.pointerId)return
      rotate((p.clientX-sx)*.012,(p.clientY-sy)*.008)
      sx=p.clientX;sy=p.clientY
    }
    canvas.onlostpointercapture=()=>canvas.onpointermove=null
  }
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    rotate(e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0,e.key==='ArrowDown'?.07:e.key==='ArrowUp'?-.07:0)
  }
  new ResizeObserver(paint).observe(canvas)
  return {
    update(A:number,B:number,X:number){a=A;b=B;x=X;paint()},
    reset(){angle=-.56;tilt=.76}
  }
}

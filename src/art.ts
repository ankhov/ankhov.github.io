import {energy} from './model.ts'
export {energy} from './model.ts'
import {surface} from './surface.ts'
export function plot(){
  const controls=Array.from(document.querySelectorAll<HTMLInputElement>('.plot input'))
  const graph=document.querySelector<HTMLElement>('#curve')!
  const canvas=document.querySelector<HTMLCanvasElement>('#surface')!
  const view=surface(canvas)
  const select=(flat:boolean)=>{
    graph.hidden=!flat
    canvas.hidden=flat
    document.getElementById('flat')!.setAttribute('aria-pressed',String(flat))
    document.getElementById('mesh')!.setAttribute('aria-pressed',String(!flat))
    document.querySelectorAll<HTMLElement>('[data-view]').forEach(node=>node.hidden=node.dataset.view!==(flat?'flat':'mesh'))
    update()
  }
  document.getElementById('flat')!.onclick=()=>select(true)
  document.getElementById('mesh')!.onclick=()=>select(false)
  const update=()=>{
    const [a,b,x]=controls.map(input=>{
      const v=input.valueAsNumber
      input.nextElementSibling!.textContent=v.toFixed(2)
      return v
    })
    if(!canvas.hidden)view.update(a,b,x)
    const width=Math.max(20,Math.floor(graph.clientWidth/6.65)-2)
    const samples=Array.from({length:width},(_,i)=>energy(a,b,i/(width-1)))
    const scale=Math.max(.6,...samples.map(Math.abs))
    const cursor=Math.round(x*(width-1))
    const mid=innerWidth<=510?6:innerHeight<720?7:10
    const heights=samples.map(v=>Math.round(mid-mid*v/scale))
    const lines=Array.from({length:mid*2+1},(_,j)=>{
      const cells=heights.map((h,i)=>{
        if(i===cursor)return j===h?'◆':'┊'
        if(j===h)return '●'
        if(j===mid)return '─'
        if((j-h)*(j-mid)<0)return '▓▒░·'[Math.min(3,Math.floor(4*Math.abs((j-h)/(mid-h))))]
        return j%4===0 && i%6===0?'·':' '
      })
      return (j===mid?'┼':'│')+cells.join('')
    })
    graph.textContent='+'+scale.toFixed(2)+'\n'+lines.join('\n')+'\n−'+scale.toFixed(2)+' '.repeat(width-9)+'1 x₂'
    for(const preset of document.querySelectorAll<HTMLElement>('[data-set]')){
      preset.setAttribute('aria-pressed',String(preset.dataset.set===[a,b].join(',')))
    }
    document.getElementById('reading')!.textContent='x₂ = '+x.toFixed(2)+'   Gᴱ/RT = '+energy(a,b,x).toFixed(4)
  }
  function inspect(e:PointerEvent){
    const rect=graph.getBoundingClientRect()
    controls[2].value=String((e.clientX-rect.left-8)/(rect.width-16))
    update()
  }
  graph.onpointerdown=inspect
  graph.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)inspect(e)}
  for(const preset of document.querySelectorAll<HTMLElement>('[data-set]')){
    preset.onclick=()=>{
      preset.dataset.set!.split(',').forEach((v,i)=>controls[i].value=v)
      update()
    }
  }
  controls.forEach(input=>input.oninput=update)
  document.getElementById('reset')!.onclick=()=>{view.reset();controls.forEach(i=>i.value=i.defaultValue);update()}
  new ResizeObserver(update).observe(graph.parentElement!)
  update()
}

export function sculpture(t:number,progress=0){
  const w=56,h=27,depth=new Float32Array(w*h).fill(-10)
  const grid=Array<string>(w*h).fill(' ')
  const angle=.6+t*.42,c=Math.cos(angle),s=Math.sin(angle)
  for(let u=0;u<6.28;u+=.044)for(let v=0;v<6.28;v+=.09){
    const r=1.4+.56*Math.cos(v),x=r*Math.cos(u),y=r*Math.sin(u)
    const z=.56*Math.sin(v)+.56*Math.sin(3*u+t*.4)
    // Unroll the torus into the same parameter domain as the research plot.
    const composition=u/(2*Math.PI),coefficient=10*v/(2*Math.PI)-5
    const ramp=progress*progress*(3-2*progress)
    const dx=(composition-.5)*3.1
    const dz=-coefficient*.2
    const dy=energy(coefficient,1.5,composition)
    const d=(y*s+z*c)*(1-ramp)+dz*ramp
    const px=x*(1-ramp)+(.85*dx+.53*dz)*ramp
    const py=(y*c-z*s)*(1-ramp)+(.67*dz-.43*dx-1.1*dy)*ramp
    const i=Math.round(27+px*13)+w*Math.round(13+py*5.5)
    if(i>=0 && i<grid.length && d>depth[i]){
      grid[i]='.:-=+*#%@'[Math.round(4+4*Math.cos(u+t)*Math.cos(v))]
      depth[i]=d
    }
  }
  return grid.map((g,i)=>i%w===w-1?g+'\n':g).join('')
}

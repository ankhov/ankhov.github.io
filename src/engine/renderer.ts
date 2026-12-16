import {logo,ridge,noise} from './geometry.ts'

const glyphs=' .:-=+*#%@'
function brush(frame:ImageData, step:number, ratio:number) {
  const atlas=document.createElement('canvas')
  const w=Math.ceil(step*ratio),h=Math.ceil(step*1.55*ratio)
  atlas.width=w*64
  atlas.height=h
  const ink=atlas.getContext('2d')!
  ink.font=Math.floor(w*1.55)+'px monospace'
  ink.textAlign='center'
  ink.textBaseline='middle'
  for(let i=0;i<64;i++){
    const c=Math.min(255,40+i*4.4)
    ink.fillStyle='rgb('+c+','+c+','+c+')'
    ink.fillText(glyphs[Math.ceil(i/7)],(i+.5)*w,Math.round(h*.48))
  }
  // Cache only inked pixels, with the glyph's coverage baked into the grey.
  const source=ink.getImageData(0,0,atlas.width,h).data
  const buffer=new Uint32Array(frame.data.buffer)
  const tiles=Array.from({length:64},(_,level)=>{
    const offsets:number[]=[],colors:number[]=[]
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=(j*atlas.width+level*w+i)*4
      const alpha=source[k+3]/255
      if(!alpha)continue
      const grey=Math.round(5+(source[k]-5)*alpha)
      offsets.push(j*frame.width+i)
      colors.push(0xff000000+grey*0x10101)
    }
    return {offsets,colors}
  })
  return (x:number,y:number,b:number)=>{
    if(b<=.02)return
    const col=Math.round(x*ratio),row=Math.round(y*ratio)
    if(col<0||col+w>frame.width||row<0||row>=frame.height)return
    const start=row*frame.width+col
    const tile=tiles[Math.min(63,Math.floor(b*63))]
    for(let i=0;i<tile.offsets.length;i++)buffer[start+tile.offsets[i]]=tile.colors[i]
  }
}

export function scene(canvas:HTMLCanvasElement) {
  const W=innerWidth,H=innerHeight,r=Math.min(devicePixelRatio,2,Math.sqrt(2200000/(W*H)))
  canvas.width=W*r
  canvas.height=H*r
  const ctx=canvas.getContext('2d')!
  ctx.scale(r,r)
  ctx.imageSmoothingEnabled=false
  const sky=document.createElement('canvas')
  sky.width=canvas.width
  sky.height=canvas.height
  const bg=sky.getContext('2d')!
  bg.scale(r,r)
  bg.fillStyle='#050505'
  bg.fillRect(0,0,W,H)
  let seed=17
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<W*H/3300;i++){
    bg.fillStyle='rgba(255,255,255,'+(.1+rand()*.55)+')'
    bg.font=(8+rand()*8)+'px monospace'
    bg.fillText(rand()>.94?'+':'.',rand()*W,rand()*H)
  }

  const frame=bg.getImageData(0,0,sky.width,sky.height)
  const pixels=new Uint32Array(frame.data.buffer)
  const stars=pixels.slice()
  const baseline=document.querySelector<HTMLElement>('.identity')!.offsetTop
  const available=baseline-document.querySelector('header')!.offsetHeight-H*.065
  const span=Math.max(80,Math.min(W*.94,available/.214))
  const step=Math.max(Math.ceil(3.2*r),Math.round(span*r/154))/r
  const line=Math.ceil(step*r*1.55)/r
  const cols=Math.floor(span/step), width=cols*step
  const rows=Math.max(10,Math.round(width*(W<680?.29:.215)/line))
  const depth=logo(cols,rows)
  const stamp=brush(frame,step,r)
  const left=(W-width)/2,top=baseline-rows*line-Math.min(H*.061,60)
  const cell=Math.round(Math.max(4,W/258)*r)/r
  const rock=brush(frame,cell,r)
  const layers=Array.from({length:3},(_,n)=>{
    const points=[]
    const z=n/2
    for(let i=-4;i<W/cell+4;i++){
      const u=i*cell/W
      const lift=W<680?.065*(1-z):0
      const crest=ridge(u,z)+lift

      const end=n===2?1.02:ridge(u,z+.5)+.04+lift
      for(let v=crest;v<end;v+=cell*1.6/H){
        const h=v-crest
        const q=u+(v-.7)*.24*Math.cos(u*23+n)+.014*noise(u*15,v*26)
        const facet=noise(q*46,n+v*4)
        const normal=(facet-.5)*3+(noise(q*130,v*18)-.5)*.9
        const snow=Math.max(0,1-h*8)
        points.push({u,v,normal,snow,edge:h===0,grain:rand()*.26})
      }
    }
    const crestMap=Array.from({length:canvas.width},(_,i)=>ridge(i/canvas.width,z)*H+H*(W<680?.065*(1-z):0))
    return {points,crestMap}
  })
  return (t:number,lx:number,ly:number,progress:number,mode='ridge')=>{
    pixels.set(stars)
    if(mode==='tide'){
      const sun=W*(.18+.64*lx), horizon=H*(.73+.14*progress)
      for(let j=0;j<16;j++)for(let i=-8;i<=8;i++){
        const d=Math.hypot(i,j-8)
        if(d<8)rock(sun+i*cell,horizon+(j-16)*cell,.55+.42*Math.cos(d*.78))
      }
      for(let j=0;j*cell<H-horizon;j++){
        const z=j*cell/H
        for(let i=0;i*cell<W;i++){
          const u=i*cell/W
          const swell=Math.sin(u*16+t+j*.38)+Math.cos(32*u-t*1.4+j*.24)
          const crest=Math.sin(j*.91+t*1.7+swell+Math.sin(58*u-t))
          const reflection=1/(1+((i*cell-sun)/(cell*6+z*W*.52))**2)
          rock(i*cell,horizon+j*cell+swell*H*(.006+z*.09),
            (.18+.82*reflection)*(.65+.35*crest)+.42*Math.max(0,crest)**10)
        }
      }
    }else if(mode==='nova'){
      const tilt=(lx-.5)*.27
      for(let i=5400;i>0;i--){
        const radius=i/5400
        const phase=i%3*2.0944+radius*6-t*.18+Math.sin(i*736.27)*.31
        const dx=radius*Math.cos(phase)
        const dy=radius*Math.sin(phase)*(.11+.09*ly)+dx*tilt
        const dust=Math.sin(i*27.17)
        rock(W*(.5+.58*dx),H*(.819+dy+.16*progress+.033*dust),
          (1-radius*.84)*(.74+.26*Math.cos(i*71))+.19*dust)
      }
    }else{
      const shifts=layers.map((_,n)=>(lx-.5)*cell*(n+1)*1.4+Math.sin(t*.45+n)*cell)
      const lift=layers.map((_,n)=>H*progress*(.22-.1*n))
      function hidden(x:number,y:number,first:number){
        for(let k=first;k<layers.length;k++){
          const col=Math.max(0,Math.min(frame.width-1,Math.round((x-shifts[k])*r)))
          if(y>=layers[k].crestMap[col]+lift[k])return true
        }
        return false
      }
      layers.forEach(({points},n)=>{
        // Sparse drifting strata visible through gaps in the foreground.
        if(n>0){
          for(let i=0;i<130;i++){
            const u=((i*0.618+t*.009*n)%1)
            const v=.65+n*.09+.039*Math.sin(13*u+t*.25)+.027*Math.sin(i*59)
            if(!hidden(u*W,v*H,n))rock(u*W,v*H,.24+.1*Math.cos(u*22-t*.6))
          }
        }
        for(const p of points){
            const px=p.u*W+shifts[n],py=p.v*H+lift[n]
            if(hidden(px,py,n+1))continue
            const dx=lx-p.u,dy=ly-p.v
            const light=1/(1+17*dx*dx+2*dy*dy)
            const face=Math.max(0,.35+p.normal*(dx*2.6+.38))
            const value=(p.edge?1:.06+p.grain+face*.6+p.snow*.36)*(1-.13*n)
            rock(px,py,value*(.38+1.15*light))
        }
      })
    }
    for(let i=0;i<depth.length;i++){
      const d=depth[i]
      if(!d) continue
      const x=left+i%cols*step,y=top+Math.floor(i/cols)*line
      const dx=(lx-x/W)*2,dy=ly-y/H
      const nx=((depth[i-1]||0)-(depth[i+1]||0))/(d+1)
      const ny=((depth[i-cols]||0)-(depth[i+cols]||0))/(d+1)
      const diffuse=(.65+nx*(dx-.45)+ny*(dy-.7))/Math.sqrt((1+nx*nx+ny*ny)*(1+dx*dx+dy*dy))
      const shine=1/(1+20*(dx+nx*.4)**2+9*(dy+ny*.5)**2)
      const grain=Math.sin(i*345.13)*.08
      const spot=1/(1+6*dx*dx+15*dy*dy)
      if(!depth[i+cols]){
        stamp(x-dx*step,y+step*1.48,.27)
        stamp(x-dx*step*2,y+step*2.96,.13)
      }
      stamp(x,y,Math.max(W<680?.48:.33,.32+.29*diffuse+.64*spot+.32*shine+grain))
    }
    ctx.putImageData(frame,0,0)
  }
}

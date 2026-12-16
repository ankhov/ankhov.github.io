import {energy} from './model.ts'
import {ridge} from './engine/geometry.ts'

function grid(w:number,h:number){
  const cells=Array.from({length:h},()=>Array<string>(w).fill(' '))
  return {
    mark(x:number,y:number,s:string){
      const row=cells[Math.round(y)]
      if(row)for(const [i,c] of Array.from(s).entries()){
        const col=Math.round(x)+i
        if(col>=0 && col<w)row[col]=c
      }
    },
    text:()=>cells.map(row=>row.join('')).join('\n')
  }
}

// Synthetic observations. Solve the two-column least squares problem once.
const points=Array.from({length:13},(_,i)=>{
  const x=(i+1)/14
  return {x,y:energy(3.8,.7,x)+.045*Math.sin(i*2.3)}
})
function fit(){
  let aa=0,ab=0,bb=0,ay=0,by=0
  for(const {x,y} of points){
    const a=energy(1,0,x),b=energy(0,1,x)
    aa+=a*a;ab+=a*b;bb+=b*b;ay+=a*y;by+=b*y
  }
  const det=aa*bb-ab*ab
  return [(ay*bb-by*ab)/det,(by*aa-ay*ab)/det]
}
const [A,B]=fit()
function fitDemo(t:number,residual:boolean){
  const g=grid(52,15)
  const progress=residual||t===0?1:Math.min(1,(t%8)/4)
  const eased=1-(1-progress)**3
  const a=A*eased,b=1.2+(B-1.2)*eased
  const predict=(x:number)=>energy(a,b,x)
  const base=residual?7:12
  g.mark(1,base,'─'.repeat(50))
  if(!residual){
    for(let i=0;i<50;i++){
      const y=12-16*predict(i/49)
      g.mark(i+1,y,'•')
      for(let j=Math.round(y)+1;j<12;j+=2)g.mark(i+1,j,'·')
    }
  }
  let sum=0
  for(const {x,y} of points){
    const diff=y-predict(x)
    sum+=diff*diff
    const col=x*49+1
    if(residual){
      const height=Math.round(diff*98)
      for(let j=0;j<Math.abs(height);j++)g.mark(col,base-Math.sign(height)*j,'│')
      g.mark(col,base-height,'◆')
    }else g.mark(col,12-16*y,'×')
  }
  g.mark(1,0,residual?'Δ Gᴱ/RT':'Gᴱ/RT')
  g.mark(36,0,'RMSE '+Math.sqrt(sum/points.length).toFixed(4))
  g.mark(1,14,'A₁₂ '+a.toFixed(2)+'    A₂₁ '+b.toFixed(2))
  g.mark(46,14,'x₂ →')
  return g.text()
}
function network(t:number,delay:boolean){
  const g=grid(52,15)
  const elapsed=Math.floor(t*6)
  const sample=(n:number)=>Math.round(21+4*Math.sin(n*1.2)+2*Math.sin(n*.46)+34*Math.max(0,Math.cos(n*.32))**18)
  g.mark(1,0,'RTT '+sample(elapsed)+' ms')
  g.mark(39,0,'04 / HOPS')
  if(delay){
    for(let i=0;i<50;i++){
      const y=Math.round(13-sample(elapsed+i-49)*.18)
      g.mark(i+1,y,'●')
      for(let j=y+1;j<=13;j++)g.mark(i+1,j,j<10?'▒':'░')
    }
    g.mark(1,14,'−49                                        now →')
  }else{
    const nodes=[[3,8],[14,4],[25,10],[37,5],[48,8]]
    const pulse=t*1.5%4
    for(let i=0;i<4;i++){
      const [x,y]=nodes[i],[r,s]=nodes[i+1]
      for(let j=x;j<r;j++){
        const f=(j-x)/(r-x)
        g.mark(j,y+(s-y)*f,Math.abs(i+f-pulse)<.1?'◆':'·')
      }
    }
    nodes.forEach(([x,y],i)=>{
      g.mark(x-1,y,'[+]')
      g.mark(x-1,y+2,'0'+i)
    })
    g.mark(1,14,'LOCAL                                      HOST')
  }
  return g.text()
}
export function demo(node:HTMLElement,t:number){
  const article=node.parentElement!
  const alt=article.dataset.alt==='1'
  return article.dataset.id==='NDE'?network(t,alt):fitDemo(t,alt)
}

export function horizon(t:number){
  const g=grid(144,21)
  for(let x=0;x<144;x++){
    const u=x/143
    const crest=Math.round(2+(ridge(u,0)-.48)*34)
    for(let y=0;y<21;y++){
      const r=Math.hypot((x-83)*.56,y-6)
      if(y<crest){
        if(r<4.9)g.mark(x,y,r<4?'@':'%')
        else if((x*43+y*27)%137===0)g.mark(x,y,'+')
      }else{
        const light=.5+.5*Math.cos(x*.19+y*.5+Math.sin(t*.52))
        const shade=Math.max(0,1-(y-crest)/11)*(.42+.58*light)
        g.mark(x,y,' .:-+*#%@'[Math.round(shade*8)])
      }
    }
  }
  return g.text()
}

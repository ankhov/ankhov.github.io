export function noise(x:number,y:number) {
  const hash=(a:number,b:number)=>{
    const v=Math.sin(a*127.1+b*311.7)*43758.5453
    return v-Math.floor(v)
  }
  const i=Math.floor(x),j=Math.floor(y)
  let u=x-i,v=y-j
  u*=u*(3-2*u)
  v*=v*(3-2*v)
  return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
}


const ranges = [
  [[0,.57],[.065,.62],[.15,.54],[.28,.71],[.34,.67],[.46,.77],[.56,.71],[.65,.75],[.8,.58],[.84,.62],[.91,.53],[1,.65]],
  [[0,.71],[.08,.69],[.2,.59],[.32,.76],[.51,.87],[.6,.81],[.69,.83],[.84,.65],[.91,.72],[1,.61]],
  [[0,.73],[.12,.79],[.25,.75],[.34,.85],[.58,.99],[.78,.81],[.89,.85],[1,.73]]
]

export function ridge(x:number,z:number) {
  const layer=Math.round(2*z)
  const points=ranges[layer]
  const u=Math.max(0,Math.min(1,x))
  const i=points.findIndex(([a],i)=>i>0 && a>=u)
  const [a,b]=points[i-1], [c,d]=points[i]
  return b+(d-b)*(u-a)/(c-a)+(noise(39*u,layer)-.5)*.046+(noise(110*u,layer)-.5)*.023
}

export function logo(width:number,height:number) {
  const mask=document.createElement('canvas')
  mask.width=width
  mask.height=height
  const ctx=mask.getContext('2d')!
  ctx.scale(width/610,height/126)
  const paths=[
    'M4 62 Q6 34 48 34 Q91 34 91 69 V124 H62 V116 Q55 126 32 126 Q0 126 0 99 Q0 72 36 72 H61 V67 Q61 55 47 55 Q34 55 33 62 Z M61 89 H43 Q30 89 30 98 Q30 105 42 105 Q61 105 61 89Z',
    'M102 36 H131 V46 Q140 34 161 34 Q193 34 193 70 V124 H162 V76 Q162 59 149 59 Q133 59 133 78 V124 H102Z',
    'M205 0 H236 V68 L263 36 H299 L264 76 L301 124 H264 L241 93 L236 98 V124 H205Z',
    'M308 0 H339 V45 Q348 34 367 34 Q399 34 399 70 V124 H368 V76 Q368 59 354 59 Q339 59 339 78 V124 H308Z',
    'M410 80 Q410 34 459 34 Q508 34 508 80 Q508 126 459 126 Q410 126 410 80Z M442 80 Q442 103 459 103 Q476 103 476 80 Q476 57 459 57 Q442 57 442 80Z',
    'M510 36 H544 L560 93 L577 36 H610 L577 124 H542Z'
  ]
  for(const path of paths) ctx.fill(new Path2D(path),'evenodd')
  const rgba=ctx.getImageData(0,0,width,height).data
  const depth=new Float32Array(width*height)
  // Two sweeps approximate distance to the nearest edge for the bevel.
  for(let i=0;i<depth.length;i++) if(rgba[i*4+3]>105)
    depth[i]=1+Math.min(i%width?depth[i-1]:0,depth[i-width]||0)
  for(let i=depth.length-1;i>=0;i--)
    depth[i]=Math.min(depth[i],1+Math.min((i+1)%width?depth[i+1]:0,depth[i+width]||0))
  return depth
}

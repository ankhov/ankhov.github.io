const words={
  ru:{start:'Старт',pause:'Пауза',resume:'Продолжить',again:'Заново',best:'Рекорд',hint:'Собирай ✦ и обходи [#]',lost:'Столкновение',back:'Выход'},
  en:{start:'Start',pause:'Pause',resume:'Resume',again:'Retry',best:'Best',hint:'Collect ✦ and dodge [#]',lost:'Collision',back:'Exit'}
}

export function orbitGame(win:HTMLDialogElement,beep:()=>void){
  const game=document.createElement('div')
  game.id='game'
  game.hidden=true
  game.innerHTML='<div class="hud"></div><pre></pre><small></small><div class="pad"><button>◀</button><button></button><button>▶</button><button></button></div>'
  win.append(game)
  const [left,action,right,back]=game.querySelectorAll('button')
  const field=game.querySelector('pre')!
  const hint=game.querySelector('small')!
  const hud=game.querySelector('.hud')!
  let state:'ready'|'play'|'paused'|'dead'='ready'
  let player=3,ticks=0,stars=0,best=Number(localStorage.orbitBest)||0
  let items:{x:number,y:number,star:boolean}[]=[]
  let timer=0
  const score=()=>ticks+stars*25
  function paint(){
    const w=document.documentElement.lang==='ru'?words.ru:words.en
    hud.textContent='ORBIT   '+String(score()).padStart(5,'0')+'   '+w.best+' '+best
    action.textContent=state==='play'?w.pause:state==='dead'?w.again:state==='paused'?w.resume:w.start
    back.textContent=w.back
    hint.textContent=state==='dead'?w.lost+'  /  ✦ × '+stars:w.hint
    const grid=Array.from({length:11},(_,y)=>Array.from({length:7},(_,x):string=>
      ((x*31+y*13-ticks)%17===0)?'  ·  ':'     '))
    for(const item of items) grid[item.y][item.x]=item.star?'  ✦  ':' [#] '
    grid[9][player]=state==='dead'?' *Ж* ':' /▲\\ '
    grid[10][player]=state==='dead'?'     ':ticks%2?'  :  ':'  !  '
    field.textContent=grid.map((row,i)=>(i===9?'›':'│')+row.join('')+(i===9?'‹':'│')).join('\n')
  }
  function collide(){
    const hit=items.find(i=>i.x===player && i.y===9)
    if(hit?.star){
      stars++
      items=items.filter(i=>i!==hit)
      beep()
    }else if(hit){
      state='dead'
      clearTimeout(timer)
      best=Math.max(best,score())
      localStorage.orbitBest=String(best)
    }
  }
  function tick(){
    if(state!=='play')return
    ticks++
    items=items.filter(i=>++i.y<=9)
    if(ticks%3===0){
      const lanes=[0,1,2,3,4,5,6]
      const take=()=>lanes.splice(Math.floor(Math.random()*lanes.length),1)[0]
      for(let i=0;i<Math.min(4,1+Math.floor(ticks/40));i++)
        items.push({x:take(),y:0,star:false})
      items.push({x:take(),y:0,star:true})
    }
    collide()
    paint()
    if(state==='play') timer=window.setTimeout(tick,Math.max(115,320-ticks*1.3))
  }
  function pause(){
    if(state!=='play')return
    clearTimeout(timer)
    state='paused'
    paint()
  }
  function reset(){
    ticks=stars=0
    player=3
    items=[{x:3,y:3,star:true},{x:1,y:3,star:false},{x:4,y:6,star:false},{x:6,y:6,star:true}]
    state='ready'
    paint()
  }
  function toggle(){
    if(state==='play')return pause()
    if(state==='dead')reset()
    state='play'
    tick()
  }
  function steer(step:number){
    if(state!=='play')return
    player=Math.max(0,Math.min(6,player+step))
    collide()
    paint()
  }
  function leave(){
    clearTimeout(timer)
    game.hidden=true
    win.classList.remove('playing')
    if(win.open)win.querySelector('input')!.focus()
  }
  action.onclick=toggle
  left.onclick=()=>steer(-1)
  right.onclick=()=>steer(1)
  back.onclick=leave
  win.addEventListener('close',leave)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  window.addEventListener('blur',pause)
  win.querySelector('#mini')!.addEventListener('click',pause)
  window.addEventListener('keydown',e=>{
    if(game.hidden||win.classList.contains('mini'))return
    if(!['ArrowLeft','ArrowRight','Space','Escape','Enter'].includes(e.code))return
    if(e.code==='Enter' && e.target instanceof HTMLButtonElement)return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(e.code==='Escape')leave()
    else if(e.code.startsWith('Arrow'))steer(e.code==='ArrowLeft'?-1:1)
    else if(!e.repeat)toggle()
  },true)
  return ()=>{
    reset()
    game.hidden=false
    win.classList.add('playing')
    action.focus()
  }
}

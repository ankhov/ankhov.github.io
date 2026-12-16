import {navigation} from './navigation.ts'
import {orbitGame} from './orbit.ts'
import {scene} from './engine/renderer.ts'
import {demo,horizon} from './demos.ts'
import {plot,sculpture} from './art.ts'
import copy from '../content/ui.json'

const el=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!
const all=(s:string)=>Array.from(document.querySelectorAll<HTMLElement>(s))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let lang:'ru'|'en'=(localStorage.lang||navigator.language).startsWith('ru')?'ru':'en'
let enabled=!reduced.matches && localStorage.fx!=='off'
let auto=true,locked=false,x=.45,y=.3,sound=false,crt=false
const travel=navigation(()=>enabled)
const terminal=el<HTMLDialogElement>('#terminal')
const cmd=el<HTMLInputElement>('#cmd')
const log=el('#log')
const screenPane=el('#screen')
const projects=all('article')
const art=all('#orbit,article pre,#horizon')
// Each separator uses two independently moving contour lines.
if(CSS.supports('animation-timeline: view()')){
  all('section').forEach((section,index)=>{
    const band=document.createElement('div')
    band.setAttribute('aria-hidden','true')
    band.className='contours'
    for(let layer=0;layer<2;layer++){
      const line=document.createElement('pre')
      const rows=Array.from({length:12},()=>Array<string>(220).fill(' '))
      for(let i=0;i<220;i++){
        const u=i/220
        const phase=index*2+layer*3
        const h=5+Math.sin(13*u+phase)*2.5+Math.cos(31*u+phase)*1.4
        const y=Math.round(h)
        rows[y][i]='.:=-+*#'[Math.round(3+3*Math.cos(24*u+phase))]
        rows[y+1][i]=i%2?'·':'.'
        if(i%5===0)rows[y+2][i]='.'
      }
      line.textContent=rows.map(row=>row.join('')).join('\n')
      band.append(line)
    }
    section.append(band)
  })
}
const hero=el('#home')
const scenes=['ridge','tide','nova']
let mode=scenes.includes(localStorage.scene)?localStorage.scene:'ridge'
function labelScene(){
  const i=scenes.indexOf(mode)
  el('#scene').textContent='0'+(i+1)+' / '+(lang==='ru'?['Горы','Прилив','Галактика'][i]:mode.toUpperCase())+'  ›'
  el('#scene').title=lang==='ru'?'Следующая сцена':'Next scene'
}
function switchScene(next:string){
  localStorage.scene=mode=next
  labelScene()
  restart()
  if(enabled)el('canvas').animate([{opacity:.15},{opacity:1}],{duration:650,easing:'ease-out'})
}
el('#scene').onclick=()=>switchScene(scenes[(scenes.indexOf(mode)+1)%scenes.length])
const visible=new Set<Element>([hero])
let draw=scene(el<HTMLCanvasElement>('canvas')),frame=0,last=0,lastArt=0
const coords=el('output')
function render(now:number){
  const t=enabled?now/1000:0
  if(enabled && !document.hidden && visible.size) frame=requestAnimationFrame(render)
  if(!now || now-last>=15){
    last=now
    if(visible.has(hero) && !terminal.classList.contains('playing')){
      if(auto){x=.5+.38*Math.sin(t*.47); y=.32+.18*Math.cos(t*.39)}
      draw(t,enabled?x:.35,enabled?y:.23,enabled?Math.min(1,Math.max(0,scrollY/innerHeight)):0,mode)
      const value='+ X '+String(Math.round(x*innerWidth)).padStart(4,'0')+'   Y '+String(Math.round(y*innerHeight)).padStart(4,'0')
      if(coords.textContent!==value) coords.textContent=value
    }
  }
  if(!now || now-lastArt>70){
    lastArt=now
    for(const node of art) if(visible.has(node)){
      if(node.id==='orbit'){
        const top=node.getBoundingClientRect().top
        const progress=enabled?Math.min(1,Math.max(0,(innerHeight*.26-top)/(innerHeight*.38))):0
        node.textContent=sculpture(t,progress)
      }else node.textContent=node.id==='horizon'?horizon(t):demo(node,t)
    }
  }
}
function restart(){
  cancelAnimationFrame(frame)
  if(!document.hidden)render(enabled?performance.now()+16:0)
}
const observer=new IntersectionObserver(entries=>{
  for(const e of entries) if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)
  lastArt=0
  restart()
})
for(const node of [hero,...art])observer.observe(node)
function update(){
  labelScene()
  el('#study').textContent=lang==='ru'?'[ Разбор эксперимента ↗ ]':'[ Explore a real fit ↗ ]'
  const text=copy[lang]
  if(!enabled)travel.cancel()
  document.documentElement.lang=lang
  document.title='ankhov — '+text.name
  for(const [selector,label] of Object.entries({
    '#shell':text.terminal,'#terminal':text.terminal,'#cmd':text.command,'#exit':text.close,
    '#mini':text.mini,'#zoom':text.zoom,'#lang':text.switchLang,'.down':text.next,
    '#fx':text.effects,'#terminal form button':text.send
  }))el(selector).setAttribute('aria-label',label)
  el('#surface').setAttribute('aria-label',text.rotate)
  el('#mini').title=text.mini
  el('#zoom').title=text.zoom
  document.body.classList.toggle('effects',enabled)
  document.body.classList.toggle('crt',crt && enabled)
  for(const node of all('[data-t]'))node.textContent=text[node.dataset.t as keyof typeof text]
  el('#lang').textContent=lang==='ru'?'EN':'RU'
  el('#fx').setAttribute('aria-pressed',String(enabled))
  el('#fx').title=text.effects
  el('footer').hidden=!enabled
  el('#light').textContent=text[auto?'auto':'manual']
  el('#audio').textContent=text.sound+' ['+(sound?'on':'off')+']'
  el('#crt').textContent='CRT ['+(crt && enabled?'on':'off')+']'
  el('#crt').hidden=!enabled
  restart()
}
function language(next:typeof lang){
  localStorage.lang=lang=next
  update()
  if(enabled)el('main').animate([{opacity:.62},{opacity:1}],{duration:220})
}
function effects(on:boolean){
  localStorage.fx=on?'on':'off'
  enabled=on && !reduced.matches
  update()
}
el('#lang').onclick=()=>language(lang==='ru'?'en':'ru')
el('#fx').onclick=()=>effects(!enabled)
reduced.onchange=()=>{enabled=!reduced.matches && localStorage.fx!=='off';update()}
el('#light').onclick=()=>{locked=auto=!auto;update()}
function aim(e:PointerEvent){
  if(!enabled || (e.target as Element).closest('button,a'))return
  if(auto)el('#light').textContent=copy[lang].manual
  auto=false
  x=e.clientX/innerWidth
  y=(e.clientY+scrollY)/innerHeight
}
hero.onpointermove=e=>{if(!locked && e.pointerType==='mouse')aim(e)}
hero.onpointerdown=e=>{locked=false;aim(e)}
window.onresize=()=>{
  draw=scene(el<HTMLCanvasElement>('canvas'))
  terminal.classList.remove('moved')
  for(const size of ['width','height'])terminal.style.removeProperty('--'+size)
  restart()
}
document.onvisibilitychange=restart
el('#copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText('udaloina@gmail.com')
    el('#copy').textContent=copy[lang].done
  }catch{
    const range=document.createRange()
    range.selectNodeContents(el('.email a'))
    getSelection()?.removeAllRanges()
    getSelection()?.addRange(range)
    el('#copy').textContent=copy[lang].select
  }
  setTimeout(()=>el('#copy').textContent=copy[lang].copy,2000)
}
let audio:AudioContext|undefined
function beep(){
  if(!sound)return
  audio??=new AudioContext()
  const tone=audio.createOscillator(),gain=audio.createGain()
  tone.frequency.value=660
  gain.gain.value=.025
  gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.06)
  tone.connect(gain).connect(audio.destination)
  tone.start()
  tone.stop(audio.currentTime+.06)
}
el('#audio').onclick=()=>{sound=!sound;beep();update()}
el('#crt').onclick=()=>{crt=!crt;update()}
function print(line:string){
  const entry=document.createElement('span')
  if(line.startsWith('$ '))entry.className='echo'
  entry.textContent=line+'\n'
  log.append(entry)
  screenPane.scrollTop=screenPane.scrollHeight
}
function focusTerminal(){
  const target=!el('#pulse').hidden?el('#pulse button'):terminal.classList.contains('playing')?el('#game .pad button:nth-child(2)'):cmd
  target.focus({preventScroll:true})
}
function toggle(){
  if(terminal.open && !terminal.classList.contains('mini')){terminal.close();return}
  terminal.classList.remove("mini")
  if(!terminal.open)terminal.show()
  focusTerminal()
}
for(const id of ['#shell','#hint'])el(id).onclick=toggle
el('#exit').onclick=()=>terminal.close()
el('#mini').onclick=()=>{
  terminal.classList.remove('zoom')
  terminal.classList.toggle('mini')
  if(!terminal.classList.contains('mini'))focusTerminal()
}
el('#zoom').onclick=()=>{
  terminal.classList.remove('mini')
  terminal.classList.toggle('zoom')
  focusTerminal()
}
for(const item of all('#shortcuts button'))item.onclick=()=>{
  cmd.value=item.textContent!
  el<HTMLFormElement>('form').requestSubmit()
}
const sections=all('section,#education').map(node=>node.id)
const repos=projects.map(p=>p.dataset.id!)
const commands=['help',...sections,'ls','open','lang','fx','light','clear','exit','neofetch','whoami','tree','history','theme','sound','graph','reset']
const historyList:string[]=[]
let position=0
const startGame=orbitGame(terminal,beep)
const pulse=el('#pulse')
function leavePulse(){
  if(pulse.hidden)return
  pulse.hidden=true
  terminal.classList.remove('playing')
  if(terminal.open)focusTerminal()
}
terminal.addEventListener('close',leavePulse)
el('#pulse > button').onclick=leavePulse
function startPulse(){
  pulse.hidden=false
  terminal.classList.add('playing')
  const board=el('#pulse div:nth-child(2)')
  board.replaceChildren()
  let moves=0,bits=0
  const masks=[3,7,14,28,56,112,96]
  while(!bits)for(const mask of masks)if(Math.random()<.5)bits^=mask
  const keys=masks.map((mask,i)=>{
    const key=document.createElement('button')
    key.onclick=()=>{
      if(!bits)return startPulse()
      bits^=mask
      moves++
      beep()
      paint()
    }
    key.title=String(i+1)
    board.append(key)
    return key
  })
  function paint(){
    keys.forEach((key,i)=>{
      const active=!!(bits & (1<<i))
      key.textContent=active?'◆':'·'
      key.setAttribute('aria-pressed',String(active))
    })
    el('#pulse div').textContent=moves+' / '+(bits?
      (lang==='ru'?'Погаси все сигналы. Клавиши 1–7 меняют и соседние.':'Silence all signals. Keys 1–7 flip adjacent cells too.'):
      (lang==='ru'?'Тишина. Ещё раунд?':'Silent. Again?'))
  }
  paint()
  focusTerminal()
}
window.addEventListener('keydown',e=>{
  if(pulse.hidden||terminal.classList.contains('mini'))return
  if(e.key==='Escape'){e.stopImmediatePropagation();leavePulse()}
  else if(/^[1-7]$/.test(e.key)&&!e.repeat)all('#pulse div button')[Number(e.key)-1].click()
},true)
function run(line:string){
  if(line.toLowerCase()==='pulse')return startPulse()
  if(line.toLowerCase()==='orbit')return startGame()
  const [op,arg,b]=line.toLowerCase().split(/\s+/)
  if(op==='scene'||op==='supernova'){
    const next=op==='supernova'?'nova':arg
    if(!scenes.includes(next))return print('scene ridge | tide | nova')
    terminal.close()
    switchScene(next)
    return travel.go(hero,true)
  }
  const text=copy[lang]
  const dest=op==='graph'?'research':op==='contact'?'contacts':op
  if(sections.includes(dest)){
    terminal.close()
    const target=el('#'+dest)
    const anchor=innerWidth>780?target.closest('section')!:target
    travel.go(anchor,true)
    return
  }
  if(op==='help')return print([
    '01  '+sections.join('  ')+'  graph',
    '02  ls   open <repo>   tree   whoami   neofetch',
    '03  lang ru|en   fx on|off   sound on|off',
    '04  light <x> <y> | auto   theme crt|mono',
    '05  history   clear   reset   exit   scene'
  ].join('\n'))
  if(op==='ls')return print(repos.join('\n'))
  if(op==='open'){
    const target=projects.find(p=>p.dataset.id!.toLowerCase()===arg)
    if(target){target.querySelector('a')!.click();return}
    return print('open '+repos.join(' | '))
  }
  if(op==='clear'){log.textContent='';el('.welcome').hidden=true;return}
  if(op==='exit')return terminal.close()
  if(op==='history')return print(historyList.join('\n'))
  if(op==='tree')return print(sections.map(s=>'├─ '+s).join('\n'))
  if(op==='whoami')return print(text.name+' / ankhov')
  if(op==='neofetch')return print(' /\\   ankhov@portfolio\n/  \\  '+text.name+'\n'+text.uni+'\nPython · Go · TypeScript')
  if(op==='42')return print('Gᴱ/RT = 0  →  ideal')
  if(op==='moon')return print('    .    _..._\n   +   .:    .\n       :.   *\n         ‾‾‾')
  if(op==='lang' && (arg==='ru'||arg==='en')){language(arg);return print(copy[lang].help)}
  if(op==='fx' && ['on','off'].includes(arg)){effects(arg==='on');return print('FX '+(enabled?'on':'off'))}
  if(op==='sound' && ['on','off'].includes(arg)){sound=arg==='on';beep();update();return print(el('#audio').textContent!)}
  if(op==='theme' && ['crt','mono'].includes(arg)){crt=arg==='crt';update();return print(el('#crt').textContent!)}
  if(op==='light'){
    if(arg==='auto')auto=locked=true
    else if(+arg>=0 && +arg<=innerWidth && +b>=0 && +b<=innerHeight){
      auto=locked=false
      x=+arg/innerWidth;y=+b/innerHeight
    }else return print('light 0..'+innerWidth+' 0..'+innerHeight+' | auto')
    update()
    return print(el('#light').textContent!)
  }
  if(op==='reset'){crt=sound=locked=false;auto=true;effects(true);el('#reset').click();return}
  print(text.unknown)
}
el('form').onsubmit=e=>{
  e.preventDefault()
  const line=cmd.value.trim()
  if(!line)return
  historyList.push(line)
  position=historyList.length
  print('$ '+line)
  cmd.value=''
  run(line)
  if(terminal.open)focusTerminal()
}
cmd.onkeydown=e=>{
  if(e.key.length===1)beep()
  if(e.key==='Tab' && !e.shiftKey && cmd.value){
    const matches=[...commands,...repos.map(r=>'open '+r)].filter(c=>c.toLowerCase().startsWith(cmd.value.toLowerCase()))
    if(matches.length && !matches.includes(cmd.value)){
      e.preventDefault()
      if(matches.length===1)cmd.value=matches[0];else print(matches.join('  '))
    }
  }
  if(['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault()
    position=Math.max(0,Math.min(historyList.length,position+(e.key==='ArrowUp'?-1:1)))
    cmd.value=historyList[position]||''
  }
}
function windowDrag(handle:HTMLElement,edge=''){
  handle.onpointerdown=e=>{
    if(e.button!==0 || (e.target as Element).closest('button') || terminal.matches('.zoom,.mini'))return
    e.preventDefault()
    const rect=terminal.getBoundingClientRect()
    const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
    const minW=Math.min(330,rect.width),minH=Math.min(240,rect.height)
    handle.setPointerCapture(e.pointerId)
    handle.onpointermove=p=>{
      if(p.pointerId!==e.pointerId)return
      const dx=p.clientX-e.clientX,dy=p.clientY-e.clientY
      let {left,top,right,bottom}=rect
      if(!edge){
        left=clamp(left+dx,0,innerWidth-rect.width)
        top=clamp(top+dy,0,innerHeight-rect.height)
      }else{
        if(edge.includes('w'))left=clamp(left+dx,0,right-minW)
        if(edge.includes('e'))right=clamp(right+dx,left+minW,innerWidth)
        if(edge.includes('n'))top=clamp(top+dy,0,bottom-minH)
        if(edge.includes('s'))bottom=clamp(bottom+dy,top+minH,innerHeight)
        terminal.style.setProperty('--width',right-left+'px')
        terminal.style.setProperty('--height',bottom-top+'px')
      }
      terminal.style.setProperty('--left',left+'px')
      terminal.style.setProperty('--top',top+'px')
      terminal.classList.add('moved')
    }
    handle.onlostpointercapture=()=>handle.onpointermove=null
  }
}
windowDrag(el('.bar'))
for(const edge of ['n','s','e','w','nw','ne','sw','se']){
  const grip=document.createElement('div')
  grip.className='grip '+edge
  grip.setAttribute('aria-hidden','true')
  terminal.append(grip)
  windowDrag(grip,edge)
}
const boot=el('#boot')
function skip(){boot.hidden=true}
if(enabled && !localStorage.boot){
  localStorage.boot='1'
  boot.hidden=false
  setTimeout(skip,580)
  window.addEventListener('pointerdown',skip,{once:true})
}
window.addEventListener('keydown',e=>{
  skip()
  if(study.open)return
  if(e.key==='Escape' && terminal.open)terminal.close()
  if(e.code==='Backquote'||['~','ё','Ё'].includes(e.key)){e.preventDefault();toggle()}
})
for(const article of projects){
  const modes=Array.from(article.querySelectorAll('button'))
  modes.forEach((button,index)=>button.onclick=()=>{
    article.dataset.alt=String(index)
    modes.forEach(mode=>mode.setAttribute('aria-pressed',String(button===mode)))
    const art=article.querySelector('pre')!
    art.textContent=demo(art,enabled?performance.now()/1000:0)
    if(enabled)art.animate([{opacity:.25},{opacity:1}],{duration:270})
  })
}
const study=el<HTMLDialogElement>('#case')
function chapter(i:number){
  const ru=lang==='ru'
  const pages=ru?[
    ['Данные','1116 J/mol','Для смеси 1-хлорбутана с этанолом избыточную энергию Гиббса рассчитали по данным о давлении. Здесь мольная доля этанола равна 0,4069.'],
    ['Подгонка','1165.22 J/mol','По всем 16 точкам подобрали параметры модели. Для того же состава расчёт даёт на 49,22 Дж/моль больше табличного значения.'],
    ['Ошибка подгонки','RMSE 32.59 J/mol','Это среднеквадратичная ошибка по всем 16 точкам, на которых подбирали параметры. Точность на новых данных нужно проверять отдельно.']
  ]:[
    ['Data','1116 J/mol','The authors derived excess Gibbs energy from pressure data. This value corresponds to an ethanol mole fraction of 0.4069 in 1-chlorobutane.'],
    ['Fit','1165.22 J/mol','The model uses all 16 observations to estimate its parameters. At this composition it overshoots the tabulated value by 49.22 J/mol.'],
    ['Fit error','RMSE 32.59 J/mol','The root mean square error covers the same 16 points used to fit the model. Predictive accuracy on new data requires a separate test.']
  ]
  const [title,value,body]=pages[i]
  el('#caseTitle').textContent='0'+(i+1)+' / '+title
  el('#case strong').textContent=value
  el('#case p').textContent=body
  const next=el('#case div:last-child button')
  next.textContent=i===2?(ru?'Готово':'Done'):(ru?'Далее →':'Next →')
  next.onclick=()=>i===2?study.close():chapter(i+1)
  if(enabled)el('#case strong').animate([{opacity:.1},{opacity:1}],{duration:360})
}
el('#case button').onclick=()=>study.close()
el('#study').onclick=()=>{chapter(0);study.showModal()}
plot()
document.body.classList.add('ready')
update()
const headings=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue
    headings.unobserve(entry.target)
    if(!enabled)continue
    const node=entry.target as HTMLElement
    const original=node.textContent!,current=lang
    const alphabet='+-/01%@#'
    node.setAttribute('aria-label',original)
    const start=performance.now()
    const timer=setInterval(()=>{
      const fraction=(performance.now()-start)/400
      if(!enabled || document.hidden || current!==lang || fraction>=1){
        clearInterval(timer)
        node.removeAttribute('aria-label')
        if(current===lang)node.textContent=original
        return
      }
      node.textContent=Array.from(original,(letter,i)=>i<original.length*fraction?letter:alphabet[Math.floor(Math.random()*alphabet.length)]).join('')
    },42)
  }
})
for(const title of all('h2'))headings.observe(title)

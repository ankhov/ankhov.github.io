// Keep regular document scrolling and hash links, even without animation support.
export function navigation(enabled:()=>boolean){
  const root=document.documentElement
  const header=document.querySelector('header')!
  let active:ViewTransition|undefined
  let fallback:Animation|undefined
  let serial=0
  function cancel(){
    serial++
    active?.skipTransition()
    active=undefined
    fallback?.cancel()
    root.classList.remove('passing','backward')
  }
  function go(target:HTMLElement,replace=false){
    cancel()
    const ticket=serial
    const delta=target.getBoundingClientRect().top-(target.id==='home'?0:header.offsetHeight)
    const land=()=>{
      if(ticket!==serial)return
      const hash='#'+target.id
      if(location.hash!==hash){
        if(replace) history.replaceState(null,'',hash)
        else history.pushState(null,'',hash)
      }
      target.scrollIntoView({block:'start',behavior:'instant'})
      target.tabIndex=-1
      target.focus({preventScroll:true})
    }
    if(!enabled() || Math.abs(delta)<4){land();return}
    if(!document.startViewTransition){
      land()
      fallback=target.animate([{opacity:.35,transform:'translateY('+Math.sign(delta)*36+'px)'},{opacity:1,transform:'none'}],
        {duration:550,easing:'cubic-bezier(.18,.78,.22,1)'})
      return
    }
    root.classList.toggle('backward',delta<0)
    root.classList.add('passing')
    active=document.startViewTransition(land)
    active.finished.then(()=>{
      if(ticket===serial)cancel()
    })
  }
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(link=>{
    link.onclick=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return
      const target=document.getElementById(link.hash.slice(1))
      if(!target)return
      e.preventDefault()
      go(target)
    }
  })
  for(const event of ['wheel','touchmove','popstate','resize']){
    window.addEventListener(event,cancel,{passive:true})
  }
  window.addEventListener('keydown',e=>{
    if(['PageDown','PageUp','Home','End','ArrowDown','ArrowUp','Escape','Tab'].includes(e.key))cancel()
  })
  return {go,cancel}
}

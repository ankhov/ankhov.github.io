import {test,expect} from '@playwright/test'

test('terminal, history, tab, language and section navigation',async({page})=>{
  await page.goto('')
  await page.keyboard.press('Backquote')
  const field=page.locator('#cmd')
  await expect(field).toBeFocused()
  await field.fill('open Cur')
  await field.press('Tab')
  await expect(field).toHaveValue('open CurvativeParameter')
  for(const line of ['ls','sound off','lang ru','unknown']){
    await field.fill(line)
    await field.press('Enter')
  }
  await expect(page.locator('#log')).toContainText('Неизвестная команда')
  await field.press('ArrowUp')
  await expect(field).toHaveValue('unknown')
  await field.fill('graph')
  await field.press('Enter')
  await expect(page.locator('#terminal')).toBeHidden()
  await expect(page.locator('#research')).toBeInViewport()
})
test('Margules curve changes, resets and reaches zero at endpoint',async({page})=>{
  await page.goto('')
  const inputs=page.locator('.plot input')
  const value=page.locator('#reading')
  await expect(value).toContainText('0.5000')
  await inputs.first().fill('-5')
  await expect(value).toContainText('-0.4375')
  await inputs.last().fill('1')
  await expect(value).toContainText('0.0000')
  await page.locator('#reset').click()
  await expect(value).toContainText('0.5000')
})
test('static portfolio',async({browser,baseURL})=>{
  const context=await browser.newContext({javaScriptEnabled:false})
  const page=await context.newPage()
  await page.goto(baseURL!)
  await expect(page.locator('#projects article')).toHaveCount(2)
  await expect(page.locator('.email a')).toBeVisible()
  await expect(page.locator('#about p').first()).toContainText('MEPhI')
  await context.close()
})
for(const width of [360,1280]){
  test('section bounds '+width,async({page})=>{
    await page.setViewportSize({width,height:800})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto('')
    await page.evaluate(()=>document.fonts.ready)
    await page.locator('#lang').click()
    for(const id of ['about','research','projects','stack','contacts']){
      const link=page.locator('nav a[href="#'+id+'"]')
      if(await link.isVisible())await link.click()
      else {
        await page.keyboard.press('Backquote')
        await page.locator('#cmd').fill(id)
        await page.keyboard.press('Enter')
      }
      const bounds=await page.locator('#'+id).evaluate(node=>{
        const rect=node.getBoundingClientRect()
        return [rect.top-document.querySelector('header')!.offsetHeight,rect.bottom-innerHeight]
      })
      expect.soft(Math.abs(bounds[0]),id+' top').toBeLessThanOrEqual(1)
      expect.soft(bounds[1],id+' bottom').toBeLessThanOrEqual(1)
    }
  })
}
test('terminal window and curve presets',async({page})=>{
  await page.goto('')
  await page.locator('#shell').click()
  await page.locator('#zoom').click()
  await expect(page.locator('#terminal')).toHaveClass(/zoom/)
  await page.locator('#mini').click()
  await expect(page.locator('#cmd')).toBeHidden()
  await page.locator('#shell').click()
  await page.locator('#shortcuts button').getByText('graph').click()
  await page.locator('[data-set="0,0"]').click()
  await expect(page.locator('#reading')).toContainText('0.0000')
})
test('resize from every edge, preserve size after restore',async({page})=>{
  await page.goto('')
  await page.locator('#shell').click()
  test.setTimeout(60000)
  const win=page.locator('#terminal')
  await expect(win.locator('.summit')).toBeVisible()
  for(const edge of ['se','nw','e','s','ne','sw','w','n']){
    const before=(await win.boundingBox())!
    const grip=(await win.locator('.grip.'+edge).boundingBox())!
    const x=grip.x+grip.width/2,y=grip.y+grip.height/2
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+(edge.includes('w')?20:-20),y+(edge.includes('n')?20:-20))
    await page.mouse.up()
    const after=(await win.boundingBox())!
    expect(after.width).toBe(before.width-(/[ew]/.test(edge)?20:0))
    expect(after.height).toBe(before.height-(/[ns]/.test(edge)?20:0))
  }
  const saved=await win.boundingBox()
  for(const id of ['#zoom','#zoom','#mini','#mini'])await page.locator(id).click()
  expect(await win.boundingBox()).toEqual(saved)
})
test('orbit launch, steering, pause and return',async({page})=>{
  await page.goto('')
  await page.locator('#shell').click()
  await page.locator('#cmd').fill('orbit')
  await page.keyboard.press('Enter')
  const field=page.locator('#game pre')
  await expect(field).toBeVisible()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  expect((await field.innerText()).split('\n')[9].indexOf('▲')).toBe(13)
  await expect(page.locator('.pad')).toContainText('Resume')
  await page.keyboard.press('Escape')
  await expect(page.locator('#cmd')).toBeFocused()
})
test('animated navigation respects direction, interruptions and effects',async({page})=>{
  await page.goto('')
  await page.locator('#boot').waitFor({state:'hidden'})
  const root=page.locator('html')
  await page.locator('nav a[href="#contacts"]').click()
  await expect(root).toHaveClass(/passing/)
  await expect(root).not.toHaveClass(/passing/)
  await expect(page.locator('#contacts')).toBeInViewport()
  await page.locator('nav a[href="#about"]').click()
  await expect(root).toHaveClass(/backward/)
  await page.locator('nav a[href="#projects"]').click()
  await expect(root).not.toHaveClass(/passing/)
  await expect(page.locator('#projects')).toBeInViewport()
  await page.locator('#fx').click()
  await page.locator('nav a[href="#research"]').click()
  await expect(root).not.toHaveClass(/passing/)
  await expect(page.locator('#research')).toBeInViewport()
})
test('scroll motion reverses and respects the FX switch',async({page})=>{
  await page.goto('')
  await page.locator('#boot').waitFor({state:'hidden'})
  const samples=await page.evaluate(async()=>{
    const section=document.querySelector<HTMLElement>('#research')!
    const line=section.querySelector('.contours pre')!
    const result=[]
    for(const progress of [.68,.36,.68]){
      window.scrollTo(0,Math.round(section.offsetTop-innerHeight*progress))
      await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
      result.push(new DOMMatrix(getComputedStyle(line).transform).m41)
    }
    return result
  })
  expect(Math.abs(samples[1]-samples[0])).toBeGreaterThan(10)
  expect(samples[0]).toBeCloseTo(samples[2],0)
  await page.locator('#fx').click()
  await expect(page.locator('#research .contours')).toBeHidden()
  await expect(page.locator('#curve')).toHaveCSS('clip-path','none')
})
test('3D rotation, section and project demos work without automatic motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('')
  await page.locator('nav a[href="#research"]').click()
  const canvas=page.locator('#surface')
  const image=()=>canvas.evaluate(node=>(node as HTMLCanvasElement).toDataURL())
  const sliders=page.locator('.plot input')
  for(const value of ['5','-5']){
    await sliders.nth(0).fill(value)
    await sliders.nth(1).fill(value)
    await expect(page.locator('#reading')).toContainText((Number(value)/4).toFixed(4))
    await sliders.nth(2).fill('0')
    await expect(page.locator('#reading')).toContainText('0.0000')
    await sliders.nth(2).fill('0.5')
  }
  await page.locator('#reset').click()
  const initial=await image()
  await canvas.press('ArrowRight')
  expect(await image()===initial).toBe(false)
  await page.locator('#flat').click()
  await expect(page.locator('#curve')).toBeVisible()
  await page.locator('[data-set="4,-4"]').click()
  await page.locator('#mesh').click()
  await expect(canvas).toBeVisible()
  await expect(page.locator('#reading')).toContainText('0.0000')
  await page.locator('nav a[href="#projects"]').click()
  for(const article of await page.locator('article').all()){
    const art=article.locator('pre')
    await expect(art).not.toBeEmpty()
    const previous=await art.textContent()
    await article.locator('button').last().click()
    expect(await art.textContent()).not.toEqual(previous)
  }
})

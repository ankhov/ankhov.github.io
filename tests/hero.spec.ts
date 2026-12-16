import {test,expect} from '@playwright/test'
for(const [width,height] of [[1280,800],[360,780]]){
  test('hero '+width,async({page})=>{
    await page.setViewportSize({width,height})
    await page.goto('')
    await expect(page.locator('body')).toHaveClass(/ready/)
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:'test-results/hero-'+width+'.png'})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
    await page.locator('#lang').click()
    await page.getByText('Проекты',{exact:true}).first().click()
    await expect(page.locator('#projects')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.locator('#fx').click()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang','ru')
    await expect(page.locator('footer')).toBeHidden()
  })
}
test('reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('')
  await expect(page.locator('#fx')).toHaveAttribute('aria-pressed','false')
})

test('native cursor and direct light tracking',async({page})=>{
  await page.goto('')
  await expect(page.locator('body')).toHaveClass(/ready/)
  await expect(page.locator('body')).toHaveCSS('cursor',/crosshair/)
  await page.mouse.move(100,300)
  await page.mouse.move(960,420)
  await expect(page.locator('footer output')).toContainText('0960 Y 0420')
})

import {test,expect} from '@playwright/test'
test('landscapes, study and signal puzzle',async({page})=>{
  await page.goto('')
  await page.locator('#scene').click()
  await page.reload()
  await expect(page.locator('#scene')).toContainText('02')
  await page.locator('#scene').click()
  await expect(page.locator('#scene')).toContainText('03')
  await page.locator('#study').click()
  for(const value of ['1116','1165.22','32.59']){
    await expect(page.locator('#case strong')).toContainText(value)
    await page.locator('#case button').last().click()
  }
  await page.locator('#shell').click()
  await page.locator('#cmd').fill('pulse')
  await page.locator('#cmd').press('Enter')
  const key=page.locator('#pulse div button').first()
  const before=await key.getAttribute('aria-pressed')
  await page.keyboard.press('1')
  await expect(key).not.toHaveAttribute('aria-pressed',before!)
  await page.keyboard.press('Escape')
  await expect(page.locator('#cmd')).toBeFocused()
})

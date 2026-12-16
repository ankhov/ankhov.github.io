import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {copyFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1200,height:630},locale:'en-US',reducedMotion:'reduce'})
  await page.goto(pathToFileURL('preview/ankhov.html').href)
  await page.waitForSelector('.ready')
  await page.addStyleTag({content:'header,footer,.down {visibility:hidden} .identity p{font-size:34px} .identity small{font-size:17px}'})
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:'public/preview.png'})
  await copyFile('public/preview.png','dist/preview.png')
}finally{await browser.close()}

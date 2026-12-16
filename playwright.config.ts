import {defineConfig} from '@playwright/test'
import {pathToFileURL} from 'node:url'
const local=pathToFileURL('preview/ankhov.html').href
export default defineConfig({
  testMatch:'**/*.spec.ts',
  outputDir:'test-results/run',
  workers:1,
  use:{channel:'chrome',baseURL:local,locale:'en-US'}
})

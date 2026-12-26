import { readFileSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'

const directory = resolve(process.argv[2] || 'dist')
const expected = process.argv[3] || 'production'
assert(['production', 'staging'].includes(expected), 'Expected production or staging')

function files(root) {
  return readdirSync(root, { withFileTypes: true }).flatMap((item) => {
    const path = join(root, item.name)
    return item.isDirectory() ? files(path) : [path]
  })
}

const assets = files(directory).filter((path) => /\.(js|css)$/.test(path))
assert(assets.length > 0, 'No built assets found')
const previewAssets = assets.filter((path) => /pricing-preview|PricingPreviewView/.test(readFileSync(path, 'utf8')))
assert(expected === 'staging' ? previewAssets.length > 0 : previewAssets.length === 0,
  `${expected} bundle violated pricing preview isolation`)
const content = assets.map((path) => readFileSync(path, 'utf8')).join('\n')
for (const marker of ['pricing-preview/home', 'INFORMATIONAL_PREVIEW_ONLY']) {
  assert(expected === 'staging' ? content.includes(marker) : !content.includes(marker),
    `${expected} bundle violated Home preview isolation`)
}
console.log(`Pricing preview ${expected} bundle boundary: PASS`)

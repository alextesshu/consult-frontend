import { describe, expect, it } from 'vitest'
import { includePricingPreview } from './pricingPreview'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

describe('pricing preview build boundary', () => {
  it.each(['https://staging-api.proconsult.space/api', 'https://staging-api.proconsult.space/api/'])('includes preview only in staging with %s', (api) => {
    expect(includePricingPreview('staging', api)).toBe(true)
    expect(includePricingPreview('production', api)).toBe(false)
    expect(includePricingPreview('development', api)).toBe(false)
    expect(includePricingPreview('test', api)).toBe(false)
  })
  it.each([
    '', '/api', 'http://localhost:8000/api', 'https://proconsult.space/api',
    'http://staging-api.proconsult.space/api', 'https://staging-api.proconsult.space.evil.test/api',
    'https://staging-api.proconsult.space/api?preview=true', 'https://staging-api.proconsult.space/api#preview',
    'https://user@staging-api.proconsult.space/api', 'https://staging-api.proconsult.space:8443/api',
  ])('fails closed for noncanonical API input %s', (api) => {
    expect(includePricingPreview('staging', api)).toBe(false)
  })
  it.each([
    ['https://staging-api.proconsult.space/api', 'staging'],
    ['https://staging-api.proconsult.space/api/', 'staging'],
    ['https://proconsult.space/api', 'production'],
    ['/api', 'production'],
    ['', 'production'],
    ['https://staging-api.proconsult.space.evil.test/api', 'production'],
  ])('selects Docker build mode for %s without executing a build', (api, mode) => {
    const dockerfile = readFileSync('Dockerfile', 'utf8')
    const command = dockerfile.match(/RUN case[\s\S]*?npm run build -- --mode "\$BUILD_MODE"/)![0]
      .replace(/^RUN /, '').replace(/\\\r?\n/g, '\n')
    const shell = process.platform === 'win32' ? 'C:/Program Files/Git/usr/bin/sh.exe' : '/bin/sh'
    const result = spawnSync(shell, ['-c', `npm() { printf '%s\\n' "$*"; }; ${command}`], {
      encoding: 'utf8', env: { ...process.env, VITE_API_BASE_URL: api },
    })
    expect(result.status).toBe(0)
    expect(result.stdout.trim()).toBe(`run build -- --mode ${mode}`)
  })
})

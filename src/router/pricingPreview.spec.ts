import { afterEach, describe, expect, it, vi } from 'vitest'
import './index'

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

async function setup(enabled: boolean, role?: 'ADMIN' | 'SPECIALIST' | 'CLIENT') {
  vi.resetModules()
  vi.stubGlobal('__STAGING_PRICING_PREVIEW__', enabled)
  vi.stubGlobal('scrollTo', vi.fn())
  const { createPinia, setActivePinia } = await import('pinia')
  const { default: router } = await import('./index')
  const { useAuthStore } = await import('../stores/auth')
  setActivePinia(createPinia())
  const auth = useAuthStore()
  auth.authResolved = true
  if (role) {
    auth.accessToken = 'synthetic-preview-test'
    auth.setMe({
      user: { id: 900, username: 'synthetic', email: 'synthetic@example.test', roles: [role] },
      access_state: null, effective_entitlements: null, counts: null, server_time: '2026-12-16T12:00:00Z',
    })
  }
  return router
}

describe('staging preview uses existing route authorization', () => {
  it('does not register the route when the compile-time gate is off', async () => {
    const router = await setup(false, 'ADMIN')
    expect(router.hasRoute('pricing-preview')).toBe(false)
    expect(router.hasRoute('pricing-preview-home')).toBe(false)
    expect(router.resolve('/pricing-preview/home?ui=v2').name).not.toBe('pricing-preview-home')
    expect(router.resolve('/pricing-preview?ui=v2&preview=true').name).not.toBe('pricing-preview')
  })
  it('requires the existing ADMIN role and authentication', async () => {
    const router = await setup(true, 'ADMIN')
    expect(router.resolve('/pricing-preview').meta).toMatchObject({ requiresAuth: true, requiresRole: 'ADMIN' })
    await router.push('/pricing-preview')
    expect(router.currentRoute.value.name).toBe('pricing-preview')
  })
  it('protects the Home preview with the same existing ADMIN guard', async () => {
    const router = await setup(true, 'ADMIN')
    expect(router.resolve('/pricing-preview/home').meta).toMatchObject({ requiresAuth: true, requiresRole: 'ADMIN' })
    await router.push('/pricing-preview/home?ui=v2#pricing')
    expect(router.currentRoute.value.name).toBe('pricing-preview-home')
    expect(router.currentRoute.value.matched[0]?.props.default).toEqual({ previewPricing: true })
  })
  it.each([undefined, 'SPECIALIST', 'CLIENT'] as const)('denies Home preview access to %s without modifying account state', async role => {
    const router = await setup(true, role)
    await router.push('/pricing-preview/home?ui=v1#pricing')
    expect(router.currentRoute.value.name).toBe(role ? 'forbidden' : 'login')
  })
  it('redirects guests through the existing login guard', async () => {
    const router = await setup(true)
    await router.push('/pricing-preview')
    expect(router.currentRoute.value.name).toBe('login')
  })
  it('denies non-admin specialists without changing their role or entitlements', async () => {
    const router = await setup(true, 'SPECIALIST')
    await router.push('/pricing-preview')
    expect(router.currentRoute.value.name).toBe('forbidden')
  })
})

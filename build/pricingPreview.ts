/** Only an explicit staging build connected to the canonical staging API may include preview code. */
export function includePricingPreview(mode: string, apiBaseUrl: string): boolean {
  return mode === 'staging' && [
    'https://staging-api.proconsult.space/api',
    'https://staging-api.proconsult.space/api/',
  ].includes(apiBaseUrl)
}

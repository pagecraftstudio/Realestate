import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Demo builds ignore PreviewOnly, so a connected screen left inside it only looks broken in production.
describe('connected marketplace screens', () => {
  it.each([
    'components/modules/marketplace/marketplace-settings-section.tsx',
    'components/modules/marketplace/unit-publishing-panel.tsx',
    'components/modules/marketplace/public-unit-preview-dialog.tsx',
    'app/(app)/marketplace-listings/marketplace-listings-client.tsx',
  ])('%s is not locked as a preview and shows no stock photo', (file) => {
    const source = readFileSync(join(__dirname, '../..', file), 'utf8')
    expect(source).not.toMatch(/PreviewOnly|unsplash/)
  })
})

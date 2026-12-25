#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const webRoot = path.resolve(import.meta.dirname, '..')
const enPath = path.join(webRoot, 'i18n', 'en.json')
const arPath = path.join(webRoot, 'i18n', 'ar.json')

function findDuplicateJsonKeys(raw, fileLabel) {
  const duplicates = []
  let i = 0
  const n = raw.length

  function skipWs() {
    while (i < n && /\s/.test(raw[i])) i++
  }

  function readString() {
    i++ // opening "
    let out = ''
    while (i < n) {
      const ch = raw[i++]
      if (ch === '\\') {
        const esc = raw[i++] ?? ''
        out += esc
      } else if (ch === '"') {
        return out
      } else {
        out += ch
      }
    }
    throw new Error(`Unterminated string in ${fileLabel}`)
  }

  function parseValue(prefix) {
    skipWs()
    const ch = raw[i]
    if (ch === '{') {
      i++
      skipWs()
      const seen = new Set()
      if (raw[i] === '}') {
        i++
        return
      }
      while (i < n) {
        skipWs()
        if (raw[i] !== '"') throw new Error(`Expected key in ${fileLabel} near index ${i}`)
        const key = readString()
        const fullKey = prefix ? `${prefix}.${key}` : key
        if (seen.has(key)) duplicates.push(fullKey)
        seen.add(key)
        skipWs()
        if (raw[i] !== ':') throw new Error(`Expected ':' after ${fullKey} in ${fileLabel}`)
        i++
        parseValue(fullKey)
        skipWs()
        if (raw[i] === ',') {
          i++
          continue
        }
        if (raw[i] === '}') {
          i++
          return
        }
        throw new Error(`Expected ',' or '}' after ${fullKey} in ${fileLabel}`)
      }
    } else if (ch === '[') {
      i++
      skipWs()
      if (raw[i] === ']') {
        i++
        return
      }
      while (i < n) {
        parseValue(prefix)
        skipWs()
        if (raw[i] === ',') {
          i++
          continue
        }
        if (raw[i] === ']') {
          i++
          return
        }
        throw new Error(`Expected ',' or ']' in ${fileLabel} near index ${i}`)
      }
    } else if (ch === '"') {
      readString()
    } else {
      while (i < n && !/[\s,}\]]/.test(raw[i])) i++
    }
  }

  parseValue('')
  return duplicates
}

function collectShapeAndLeaves(obj, prefix = '', leaves = {}, branches = new Set()) {
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      branches.add(full)
      collectShapeAndLeaves(v, full, leaves, branches)
    } else {
      leaves[full] = v
    }
  }
  return { leaves, branches }
}

function extractPlaceholders(str) {
  return [...str.matchAll(/\{([a-zA-Z0-9_]+)(?:[,}])/g)]
    .map((m) => m[1])
    .sort()
}

const enRaw = fs.readFileSync(enPath, 'utf8')
const arRaw = fs.readFileSync(arPath, 'utf8')

const enDupes = findDuplicateJsonKeys(enRaw, 'en.json')
const arDupes = findDuplicateJsonKeys(arRaw, 'ar.json')

const enJson = JSON.parse(enRaw)
const arJson = JSON.parse(arRaw)

const requiredNamespaces = [
  'auth',
  'nav',
  'shell',
  'common',
  'validation',
  'errors',
  'notifications',
  'pagination',
  'dialogs',
  'formatting',
  'accessibility',
  'leads',
  'customers',
  'pipeline',
  'projects',
  'buildings',
  'units',
  'propertyMatching',
  'viewings',
  'offers',
  'reservations',
  'deals',
  'contracts',
  'payments',
  'installments',
  'commissions',
  'tasks',
  'team',
  'communication',
  'marketing',
  'settings',
  'dashboard',
  'analytics',
  'reports',
  'calendar',
  'marketingSite',
  'publishing',
  'customerPortal',
  'superadmin',
  'marketplace',
]

const missingNamespaces = requiredNamespaces.filter(
  (ns) => !(ns in enJson) || !(ns in arJson),
)

const enData = collectShapeAndLeaves(enJson)
const arData = collectShapeAndLeaves(arJson)

const enKeys = Object.keys(enData.leaves)
const arKeys = Object.keys(arData.leaves)

const missingInAr = enKeys.filter((k) => !(k in arData.leaves))
const missingInEn = arKeys.filter((k) => !(k in enData.leaves))
const branchMismatches = [
  ...[...enData.branches].filter((b) => !arData.branches.has(b)),
  ...[...arData.branches].filter((b) => !enData.branches.has(b)),
]

const emptyValues = []
const placeholderMismatches = []

for (const key of enKeys) {
  const ev = enData.leaves[key]
  const av = arData.leaves[key]
  if (typeof ev !== 'string' || !ev.trim()) emptyValues.push(`en:${key}`)
  if (typeof av !== 'string' || !av.trim()) emptyValues.push(`ar:${key}`)
  if (typeof ev === 'string' && typeof av === 'string') {
    const eVars = extractPlaceholders(ev)
    const aVars = extractPlaceholders(av)
    if (JSON.stringify(eVars) !== JSON.stringify(aVars)) {
      placeholderMismatches.push({ key, en: eVars, ar: aVars })
    }
  }
}

const currencyErrors = []
if (/\b(AED|EGP|SAR|USD)\b/.test(enData.leaves['units.price'] ?? '')) {
  currencyErrors.push(`en:units.price=${enData.leaves['units.price']}`)
}
if (/\b(AED|EGP|SAR|USD)\b/.test(arData.leaves['units.price'] ?? '')) {
  currencyErrors.push(`ar:units.price=${arData.leaves['units.price']}`)
}

const issues = [
  ...enDupes.map((d) => `Duplicate key in en.json: ${d}`),
  ...arDupes.map((d) => `Duplicate key in ar.json: ${d}`),
  ...missingNamespaces.map((ns) => `Missing required namespace: ${ns}`),
  ...missingInAr.map((k) => `Missing in ar.json: ${k}`),
  ...missingInEn.map((k) => `Missing in en.json: ${k}`),
  ...branchMismatches.map((b) => `Nested structure mismatch: ${b}`),
  ...emptyValues.map((e) => `Empty translation value: ${e}`),
  ...placeholderMismatches.map((p) => `Interpolation mismatch on ${p.key}: ${p.en.join(',')} vs ${p.ar.join(',')}`),
  ...currencyErrors.map((c) => `Hardcoded currency in units.price: ${c}`),
]

console.log(`I18N_NAMESPACES: ${Object.keys(enJson).length}`)
console.log(`I18N_EN_KEYS: ${enKeys.length}`)
console.log(`I18N_AR_KEYS: ${arKeys.length}`)
console.log(`I18N_DUPLICATES: ${enDupes.length + arDupes.length}`)
console.log(`I18N_ISSUES: ${issues.length}`)

if (issues.length > 0) {
  console.error(issues.join('\n'))
  process.exit(1)
}

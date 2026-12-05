import { useSyncExternalStore } from 'react'
import { en, type Messages, type StringKey } from './strings/en'

export type { StringKey }

const registry = new Map<string, Messages>([['en', en]])
let active = 'en'
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

export function registerLocale(code: string, messages: Messages) {
  registry.set(code, messages)
}

export function availableLocales() {
  return [...registry.keys()]
}

export function setLocale(code: string) {
  if (!registry.has(code) || code === active) return
  active = code
  emit()
}

export function currentLocale() {
  return active
}

function translate(key: string, params?: Record<string, string | number>): string {
  const table = registry.get(active) ?? en
  const raw = (table as Record<string, string>)[key] ?? (en as Record<string, string>)[key] ?? key
  if (!params) return raw
  return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
    params[name] === undefined ? `{${name}}` : String(params[name]),
  )
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useI18n() {
  useSyncExternalStore(subscribe, currentLocale, currentLocale)
  return {
    t: translate,
    locale: active,
    setLocale,
    locales: availableLocales(),
  }
}

/** Locale-aware number formatting; falls back to a stable mono string. */
export function formatNumber(value: number, digits = 3): string {
  if (!Number.isFinite(value)) return value > 0 ? '∞' : Number.isNaN(value) ? 'NaN' : '-∞'
  return value.toLocaleString(active, {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  })
}

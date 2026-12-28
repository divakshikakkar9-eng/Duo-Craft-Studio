import { useCallback, useEffect, useState } from 'react'
import { services as fallbackServices } from '../data/services.js'
import { apiRequest } from '../lib/api.js'
import { getServiceIcon } from '../lib/serviceIcons.js'

export const serviceCategories = ['All', 'Development', 'Design', 'Growth', 'Support', 'Operations', 'Strategy']

function normalizeApiService(service) {
  return {
    ...service,
    id: service.slug || service.id,
    icon: getServiceIcon(service.iconName),
  }
}

function normalizeFallbackService(service) {
  return {
    ...service,
    slug: service.id,
    features: service.features || [],
    deliveryEstimate: service.deliveryEstimate || '',
    startingPrice: service.startingPrice ?? null,
    currency: service.currency || 'INR',
  }
}

export function useServices({ category = 'All', search = '', featured = false } = {}) {
  const [rawItems, setRawItems] = useState(() => fallbackServices.map(normalizeFallbackService))
  const [source, setSource] = useState('fallback')
  const [error, setError] = useState('')
  const [loadedKey, setLoadedKey] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  const params = new URLSearchParams()
  if (category && category !== 'All') params.set('category', category)
  if (search.trim()) params.set('search', search.trim())
  if (featured) params.set('featured', 'true')
  const queryKey = `${params.toString()}#${reloadTick}`

  useEffect(() => {
    let active = true
    const qs = queryKey.split('#')[0]

    apiRequest(`/api/services${qs ? `?${qs}` : ''}`, { skipAuth: true })
      .then((result) => {
        if (!active) return
        if (Array.isArray(result.services)) {
          setRawItems(result.services.map(normalizeApiService))
          setSource('api')
          setError('')
        }
      })
      .catch(() => {
        if (!active) return
        let local = fallbackServices.map(normalizeFallbackService)
        if (category && category !== 'All') local = local.filter((s) => s.category === category)
        if (search.trim()) {
          const needle = search.trim().toLowerCase()
          local = local.filter(
            (s) =>
              s.title.toLowerCase().includes(needle) ||
              s.description.toLowerCase().includes(needle) ||
              s.category.toLowerCase().includes(needle),
          )
        }
        if (featured) local = local.slice(0, 6)
        setRawItems(local)
        setSource('fallback')
        setError('Live service catalog is unavailable. Showing the built-in catalog; prices and availability may not reflect the backend.')
      })
      .finally(() => {
        if (active) setLoadedKey(queryKey)
      })

    return () => {
      active = false
    }
  }, [category, featured, queryKey, search])

  const loading = loadedKey !== queryKey
  const reload = useCallback(() => setReloadTick((tick) => tick + 1), [setReloadTick])

  return { services: rawItems, loading, source, error, reload }
}

export function formatMoney(amount, currency = 'USD') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return ''
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(amount))
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`
  }
}

export function formatCurrencyTotals(entries = []) {
  const valid = entries.filter((entry) => entry && entry.amount !== undefined && entry.amount !== null)
  if (!valid.length) return formatMoney(0, 'USD')
  return valid.map((entry) => formatMoney(entry.amount, entry.currency || 'USD')).join(' · ')
}

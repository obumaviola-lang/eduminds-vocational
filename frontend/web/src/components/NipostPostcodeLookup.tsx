import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'
import axios from 'axios'
import { AlertCircle, CheckCircle2, Loader2, MapPin, Search, X } from 'lucide-react'
import { BASE_URL as API_BASE_URL } from '../api/config'

export interface NipostLocation {
  postcode: string
  lga: string
  state: string
  town?: string
  district?: string
  area?: string
  formatted_address?: string
}

export interface NipostLookupResponse {
  query: string
  verified: boolean
  count: number
  results: NipostLocation[]
  postcode?: string | null
  lga?: string | null
  state?: string | null
  town?: string | null
  district?: string | null
  area?: string | null
  provider: string
}

const OFFLINE_NIPOST_DIRECTORY: NipostLocation[] = [
  {
    postcode: '560101',
    lga: 'Yenagoa',
    state: 'Bayelsa',
    town: 'Yenagoa',
    district: 'Epie-Atissa',
    area: 'Ovom / Onopa / Amarata / Ekeki / Biogbolo',
    formatted_address: 'Ovom / Onopa / Amarata / Ekeki / Biogbolo, Yenagoa LGA, Bayelsa (560101)',
  },
  {
    postcode: '560211',
    lga: 'Yenagoa',
    state: 'Bayelsa',
    town: 'Yenagoa Urban',
    district: 'Swali / Kpansia',
    area: 'Swali Market Road / Kpansia / Okaka',
    formatted_address: 'Swali Market Road / Kpansia / Okaka, Yenagoa LGA, Bayelsa (560211)',
  },
  {
    postcode: '562101',
    lga: 'Ogbia',
    state: 'Bayelsa',
    town: 'Ogbia',
    district: 'Ogbia',
    area: 'Ogbia Town / Oloibiri / Kolo / Otuoke',
    formatted_address: 'Ogbia Town / Oloibiri / Kolo / Otuoke, Ogbia LGA, Bayelsa (562101)',
  },
  {
    postcode: '561101',
    lga: 'Sagbama',
    state: 'Bayelsa',
    town: 'Sagbama',
    district: 'Sagbama',
    area: 'Sagbama Town / Adagbabiri / Toru-Orua',
    formatted_address: 'Sagbama Town / Adagbabiri / Toru-Orua, Sagbama LGA, Bayelsa (561101)',
  },
  {
    postcode: '563101',
    lga: 'Brass',
    state: 'Bayelsa',
    town: 'Twon-Brass',
    district: 'Brass',
    area: 'Twon-Brass / Okpoama',
    formatted_address: 'Twon-Brass / Okpoama, Brass LGA, Bayelsa (563101)',
  },
  {
    postcode: '500101',
    lga: 'Port Harcourt',
    state: 'Rivers',
    town: 'Port Harcourt',
    district: 'Diobu / Old GRA',
    area: 'Old GRA / Mile 1 / Mile 2 / Town',
    formatted_address: 'Old GRA / Mile 1 / Mile 2 / Town, Port Harcourt LGA, Rivers (500101)',
  },
  {
    postcode: '100001',
    lga: 'Ikeja',
    state: 'Lagos',
    town: 'Ikeja',
    district: 'Ikeja Central',
    area: 'Alausa / Allen Avenue / Ikeja GRA',
    formatted_address: 'Alausa / Allen Avenue / Ikeja GRA, Ikeja LGA, Lagos (100001)',
  },
  {
    postcode: '900101',
    lga: 'Abuja Municipal Area Council (AMAC)',
    state: 'FCT - Abuja',
    town: 'Abuja',
    district: 'Garki / Wuse',
    area: 'Garki / Wuse / Central Business District',
    formatted_address: 'Garki / Wuse / Central Business District, AMAC LGA, FCT - Abuja (900101)',
  },
]

const lookupCache = new Map<string, NipostLookupResponse>()

export async function lookupNipostPostcode(query: string): Promise<NipostLookupResponse> {
  const trimmed = query.trim()
  if (!trimmed) {
    return { query: '', verified: false, count: 0, results: [], provider: 'NIPOST' }
  }

  const cacheKey = trimmed.toLowerCase()
  const cached = lookupCache.get(cacheKey)
  if (cached) {
    return cached
  }

  try {
    const response = await axios.get<NipostLookupResponse>(`${API_BASE_URL}/postcode/lookup`, {
      params: { q: trimmed },
      timeout: 8000,
    })
    lookupCache.set(cacheKey, response.data)
    return response.data
  } catch (err) {
    console.warn('NIPOST backend lookup fallback triggered:', err)
    const matches = OFFLINE_NIPOST_DIRECTORY.filter((item) =>
      `${item.postcode} ${item.lga} ${item.state} ${item.town || ''} ${item.area || ''}`
        .toLowerCase()
        .includes(cacheKey)
    )
    const first = matches[0]
    return {
      query: trimmed,
      verified: matches.length > 0,
      count: matches.length,
      results: matches,
      postcode: first?.postcode ?? null,
      lga: first?.lga ?? null,
      state: first?.state ?? null,
      town: first?.town ?? null,
      district: first?.district ?? null,
      area: first?.area ?? null,
      provider: 'NIPOST (Offline Directory)',
    }
  }
}

export interface NipostPostcodeLookupProps {
  value?: string
  onChange?: (postcode: string) => void
  onSelectLocation?: (location: NipostLocation | null) => void
  initialQuery?: string
  required?: boolean
  label?: string
}

export default function NipostPostcodeLookup({
  value,
  onChange,
  onSelectLocation,
  initialQuery = '',
  required = false,
  label = 'NIPOST Postcode / LGA Verification',
}: NipostPostcodeLookupProps) {
  const [internalQuery, setInternalQuery] = useState(initialQuery)
  const query = value === undefined ? internalQuery : value
  const [results, setResults] = useState<NipostLocation[]>([])
  const [verifiedLocation, setVerifiedLocation] = useState<NipostLocation | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [lookupError, setLookupError] = useState('')

  function updateValue(nextValue: string) {
    if (value === undefined) {
      setInternalQuery(nextValue)
    }
    onChange?.(nextValue)
  }

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 3 || verifiedLocation) {
      if (trimmed.length === 0) {
        setResults([])
        setHasSearched(false)
        setLookupError('')
      }
      return
    }

    const timer = setTimeout(() => {
      void handleLookup(trimmed)
    }, 350)

    return () => clearTimeout(timer)
  }, [query, verifiedLocation])

  async function handleLookup(overrideQuery?: string) {
    const target = (overrideQuery ?? query).trim()
    if (!target) {
      setLookupError('Please enter a Nigerian postcode (e.g. 560101) or town/address.')
      return
    }

    setIsLoading(true)
    setLookupError('')
    try {
      const response = await lookupNipostPostcode(target)
      setResults(response.results || [])
      setHasSearched(true)

      if (response.results?.length === 1 && /^\d{6}$/.test(target)) {
        handleSelect(response.results[0])
      } else if (!response.results || response.results.length === 0) {
        setLookupError(`No LGA found for "${target}". Try 560101, Yenagoa, Ogbia, or Ikeja.`)
      }
    } catch {
      setLookupError('Unable to verify postcode right now. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  function handleSelect(location: NipostLocation) {
    setVerifiedLocation(location)
    updateValue(location.postcode)
    setResults([])
    setLookupError('')
    onSelectLocation?.(location)
  }

  function handleClear() {
    setVerifiedLocation(null)
    updateValue('')
    setResults([])
    setHasSearched(false)
    setLookupError('')
    onSelectLocation?.(null)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      void handleLookup()
    }
  }

  return (
    <div className="nipost-lookup-container" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <span>{label}</span>
          <span
            style={{
              fontSize: '0.7rem',
              padding: '2px 8px',
              borderRadius: '999px',
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#6ee7b7',
              fontWeight: 600,
            }}
          >
            🇳🇬 NIPOST API
          </span>
        </span>

        <div style={{ position: 'relative', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              id="postcode"
              type="text"
              name="postcode"
              autoComplete="postal-code"
              aria-label="NIPOST Postcode"
              placeholder="e.g. 560101 (Yenagoa) or town/LGA"
              value={query}
              required={required}
              onChange={(event) => {
                if (verifiedLocation) {
                  setVerifiedLocation(null)
                  onSelectLocation?.(null)
                }
                updateValue(event.target.value)
              }}
              onKeyDown={handleKeyDown}
              style={{ width: '100%', paddingRight: verifiedLocation ? '36px' : '12px' }}
            />
            {verifiedLocation && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear verified location"
                title="Change location"
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleLookup()}
            disabled={isLoading || !query.trim()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(242, 137, 37, 0.18)',
              border: '1px solid rgba(242, 137, 37, 0.45)',
              color: '#f28925',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: isLoading || !query.trim() ? 'not-allowed' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {isLoading ? (
              <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Search size={15} />
            )}
            <span>Verify LGA</span>
          </button>
        </div>
      </div>

      {verifiedLocation && (
        <div
          data-testid="verified-lga-card"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: '12px',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            color: '#d1fae5',
            fontSize: '0.8rem',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <CheckCircle2 size={16} style={{ color: '#34d399', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontWeight: 700, color: '#6ee7b7' }}>
                Verified LGA: {verifiedLocation.lga} ({verifiedLocation.state} State)
              </div>
              <div style={{ color: 'rgba(209, 250, 229, 0.8)', fontSize: '0.75rem', marginTop: '2px' }}>
                Postcode: <strong>{verifiedLocation.postcode}</strong>
                {verifiedLocation.area ? ` • ${verifiedLocation.area}` : ''}
              </div>
            </div>
          </div>
        </div>
      )}

      {!verifiedLocation && results.length > 0 && (
        <div
          role="listbox"
          aria-label="NIPOST matching locations"
          style={{
            borderRadius: '12px',
            background: 'rgba(15, 23, 42, 0.96)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            overflow: 'hidden',
            maxHeight: '210px',
            overflowY: 'auto',
          }}
        >
          {results.map((item, idx) => (
            <button
              key={`${item.postcode}-${item.lga}-${idx}`}
              type="button"
              onClick={() => handleSelect(item)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '9px 12px',
                background: 'transparent',
                border: 'none',
                borderBottom: idx < results.length - 1 ? '1px solid rgba(148, 163, 184, 0.12)' : 'none',
                color: '#f1f5f9',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                fontSize: '0.8rem',
              }}
            >
              <MapPin size={15} style={{ color: '#f28925', flexShrink: 0, marginTop: '2px' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>
                  {item.lga} LGA, {item.state}{' '}
                  <span
                    style={{
                      fontFamily: 'monospace',
                      fontSize: '0.74rem',
                      padding: '1px 6px',
                      borderRadius: '6px',
                      background: 'rgba(242, 137, 37, 0.16)',
                      color: '#fdba74',
                      marginLeft: '4px',
                    }}
                  >
                    {item.postcode}
                  </span>
                </div>
                {(item.area || item.town) && (
                  <div style={{ fontSize: '0.73rem', color: '#94a3b8', marginTop: '2px' }}>
                    {item.area || item.town}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {!verifiedLocation && hasSearched && lookupError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: '#fca5a5',
            fontSize: '0.76rem',
            padding: '6px 10px',
            borderRadius: '8px',
            background: 'rgba(239, 68, 68, 0.1)',
          }}
        >
          <AlertCircle size={14} />
          <span>{lookupError}</span>
        </div>
      )}
    </div>
  )
}

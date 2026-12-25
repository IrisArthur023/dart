import { lazy, Suspense, useRef, useState } from 'react'
import { CloudSun, Search } from 'lucide-react'

const GlobePopup = lazy(() => import('./3DGlobeModel'))

const WEATHER_LABELS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Heavy thunderstorm with hail',
}

function weatherLabel(code) {
  if (code == null) return 'Condition unavailable'
  return WEATHER_LABELS[code] || `Weather code ${code}`
}

export default function WeatherVital() {
  const [location, setLocation] = useState(null)
  const [weather, setWeather] = useState(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searchBusy, setSearchBusy] = useState(false)
  const [weatherBusy, setWeatherBusy] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [weatherError, setWeatherError] = useState('')
  const [popupOpen, setPopupOpen] = useState(false)
  const lastQueryRef = useRef('')
  const cardTriggerRef = useRef(null)

  async function runSearch(rawQuery) {
    const trimmed = rawQuery.trim()
    if (!trimmed) {
      setSearchError('Enter a city or place name.')
      return
    }
    if (trimmed.length > 100) {
      setSearchError('Search must be 100 characters or fewer.')
      return
    }

    lastQueryRef.current = trimmed
    setSearchBusy(true)
    setSearchError('')
    setResults([])

    try {
      const response = await fetch(
        `/api/geocode?q=${encodeURIComponent(trimmed)}`,
        { headers: { Accept: 'application/json' } },
      )
      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(payload?.error || 'Weather service unavailable')
      }
      const list = Array.isArray(payload?.results) ? payload.results : []
      setResults(
        list.map((item) => ({
          name: [item.name, item.country].filter(Boolean).join(', '),
          lat: Number(item.latitude),
          lon: Number(item.longitude),
        })),
      )
      if (list.length === 0) {
        setSearchError(`No locations found for "${trimmed}".`)
      }
    } catch {
      setSearchError('Location search failed. Weather service may be offline.')
    } finally {
      setSearchBusy(false)
    }
  }

  async function fetchWeather(place) {
    setWeatherBusy(true)
    setWeatherError('')
    setWeather(null)
    try {
      const response = await fetch(
        `/api/weather?lat=${encodeURIComponent(place.lat)}&lon=${encodeURIComponent(place.lon)}`,
        { headers: { Accept: 'application/json' } },
      )
      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(payload?.error || 'Weather service unavailable')
      }
      setWeather({
        temperature: payload.temperature,
        apparentTemperature: payload.apparentTemperature,
        humidity: payload.humidity,
        windSpeed: payload.windSpeed,
        precipitation: payload.precipitation,
        weatherCode: payload.weatherCode,
        condition: weatherLabel(payload.weatherCode),
      })
    } catch {
      setWeatherError('Could not load weather for this location.')
    } finally {
      setWeatherBusy(false)
    }
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    runSearch(query)
  }

  function handleChoose(place) {
    setLocation(place)
    setResults([])
    setSearchError('')
    setPopupOpen(true)
    fetchWeather(place)
  }

  function handleClosePopup() {
    setPopupOpen(false)
    // Return focus to the card trigger after the lazy modal unmounts.
    requestAnimationFrame(() => cardTriggerRef.current?.focus())
  }

  const hasTemp =
    weather?.temperature != null && Number.isFinite(Number(weather.temperature))

  return (
    <>
      <article className="prism-card rounded-2xl p-4 text-[var(--text)]">
        <div className="mb-3 flex items-center gap-2 text-[var(--accent-text)]">
          <CloudSun size={17} aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Weather
          </span>
        </div>

        <button
          ref={cardTriggerRef}
          type="button"
          onClick={() => {
            if (location) setPopupOpen(true)
          }}
          disabled={!location}
          className="w-full rounded-xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:cursor-default"
          aria-label={
            location
              ? `Open weather globe for ${location.name}`
              : 'Search a location to view weather'
          }
        >
          <div className="text-3xl font-semibold text-[var(--text)]">
            {hasTemp
              ? `${Math.round(Number(weather.temperature))}°C`
              : weatherBusy
                ? '…'
                : '—'}
          </div>
          <p className="mt-1 text-sm text-[var(--text)]">
            {weather?.condition ||
              (weatherBusy
                ? 'Loading weather…'
                : weatherError
                  ? 'Weather unavailable'
                  : 'Search a location')}
          </p>
          {location && (
            <p className="mt-1 text-xs text-[var(--muted)]">{location.name}</p>
          )}
        </button>

        <form onSubmit={handleSearchSubmit} className="mt-3 flex gap-2">
          <label htmlFor="weather-search-input" className="sr-only">
            Search location
          </label>
          <input
            id="weather-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search location"
            className="input-recessed min-w-0 flex-1 rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={searchBusy}
            className="btn-3d rounded-lg px-3 disabled:opacity-50"
            aria-label="Search location"
          >
            <Search size={16} aria-hidden="true" />
          </button>
        </form>

        {searchBusy && (
          <p className="mt-2 text-xs text-[var(--muted)]" role="status">
            Searching…
          </p>
        )}

        {results.length > 0 && (
          <ul className="mt-2 space-y-1" aria-label="Location results">
            {results.map((r) => (
              <li key={`${r.lat}:${r.lon}`}>
                <button
                  type="button"
                  className="w-full rounded-lg p-2 text-left text-sm text-[var(--text)] transition hover:bg-[var(--surface-contrast)] hover:text-[var(--surface-contrast-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
                  onClick={() => handleChoose(r)}
                >
                  {r.name}
                </button>
              </li>
            ))}
          </ul>
        )}

        {searchError && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text)]" role="alert">
            <span>{searchError}</span>
            {lastQueryRef.current && (
              <button
                type="button"
                className="font-semibold underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
                onClick={() => runSearch(lastQueryRef.current)}
              >
                Retry
              </button>
            )}
          </div>
        )}

        {weatherError && location && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text)]" role="alert">
            <span>{weatherError}</span>
            <button
              type="button"
              className="font-semibold underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
              onClick={() => fetchWeather(location)}
            >
              Retry
            </button>
          </div>
        )}
      </article>

      {popupOpen && location && (
        <Suspense fallback={null}>
          <GlobePopup
            location={location}
            weather={weather}
            weatherError={weatherError}
            weatherLoading={weatherBusy}
            onRetryWeather={() => fetchWeather(location)}
            onClose={handleClosePopup}
            textureUrl={`${import.meta.env.BASE_URL}earth.jpg`}
          />
        </Suspense>
      )}
    </>
  )
}

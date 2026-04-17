import { useEffect, useState } from 'react'
import axios from 'axios'
import { CloudSun, Search, Loader2, MapPin, AlertCircle } from 'lucide-react'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://eduminds-backend-b3emb3dsd5defebz.azurewebsites.net'
const WEATHER_API = `${API_BASE_URL}/api/v1/weather/bayelsa`

export default function RoadmapDashboard() {
  const [weather, setWeather] = useState(null)
  const [weatherLoading, setWeatherLoading] = useState(true)
  const [weatherError, setWeatherError] = useState(null)

  const [skill, setSkill] = useState('')
  const [roadmapLoading, setRoadmapLoading] = useState(false)
  const [roadmapResult, setRoadmapResult] = useState(null)
  const [roadmapError, setRoadmapError] = useState(null)

  useEffect(() => {
    axios
      .get(WEATHER_API)
      .then((res) => setWeather(res.data))
      .catch((err) => setWeatherError(err.message || 'Unable to load weather'))
      .finally(() => setWeatherLoading(false))
  }, [])

  function handleSearch(e) {
    e.preventDefault()
    const trimmed = skill.trim()
    if (!trimmed) return

    setRoadmapLoading(true)
    setRoadmapResult(null)
    setRoadmapError(null)

    axios
      .post(`${API_BASE_URL}/api/v1/architect/generate`, { skill_name: trimmed })
      .then((res) => setRoadmapResult(res.data))
      .catch((err) => setRoadmapError(err.message || 'Roadmap generation failed'))
      .finally(() => setRoadmapLoading(false))
  }

  return (
    <div className="min-h-screen px-4 py-10 md:px-12">
      {/* Weather Widget */}
      <div className="mb-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 backdrop-blur-sm w-fit">
        <CloudSun className="text-amber-400 shrink-0" size={22} />
        <div className="flex items-center gap-2 text-sm">
          <MapPin size={14} className="text-cyan-400 shrink-0" />
          <span className="font-medium tracking-wide">Bayelsa</span>
          {weatherLoading && (
            <Loader2 size={14} className="animate-spin text-white/50 ml-1" />
          )}
          {!weatherLoading && weatherError && (
            <span className="flex items-center gap-1 text-red-400">
              <AlertCircle size={14} />
              {weatherError}
            </span>
          )}
          {!weatherLoading && weather && (
            <span className="text-white/80">
              {weather.temperature != null ? `${weather.temperature}°C` : ''}
              {weather.condition ? ` · ${weather.condition}` : ''}
              {weather.humidity != null ? ` · ${weather.humidity}% humidity` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Hero Section */}
      <section className="mb-10">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-amber-400">
          EduMinds Dashboard
        </p>
        <h1 className="text-5xl font-extrabold leading-tight tracking-tight md:text-6xl lg:text-7xl">
          Welcome,{' '}
          <span className="bg-gradient-to-r from-amber-400 to-cyan-400 bg-clip-text text-transparent">
            Learning Architect.
          </span>
        </h1>
        <p className="mt-4 max-w-prose text-white/60 text-lg">
          Enter a skill below and let AI generate your personalised learning
          roadmap — step by step.
        </p>
      </section>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="mb-8 flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[260px]">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/40"
          />
          <input
            type="text"
            placeholder="e.g. Tailoring, Web Development, Carpentry…"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            className="w-full rounded-2xl border border-white/15 bg-white/5 py-4 pl-11 pr-4 text-white placeholder-white/30 outline-none backdrop-blur-sm transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
          />
        </div>
        <button
          type="submit"
          disabled={roadmapLoading || !skill.trim()}
          className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-7 py-4 font-bold text-[#101820] shadow-lg transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
        >
          {roadmapLoading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Search size={18} />
              Generate Roadmap
            </>
          )}
        </button>
      </form>

      {/* Roadmap Result */}
      {roadmapError && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-red-300">
          <AlertCircle size={16} className="shrink-0" />
          {roadmapError}
        </div>
      )}

      {roadmapResult && (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <h2 className="mb-4 text-xl font-bold tracking-tight">
            Your Roadmap:{' '}
            <span className="text-cyan-400">{roadmapResult.skill_name ?? skill}</span>
          </h2>
          {Array.isArray(roadmapResult.roadmap?.stages) && roadmapResult.roadmap?.stages.length > 0 ? (
            <ol className="space-y-3">
              {roadmapResult.roadmap?.stages.map((step, i) => (
                <li
                  key={i}
                  className="flex gap-4 rounded-xl border border-white/8 bg-white/3 px-4 py-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-sm font-bold text-[#101820]">
                    {i + 1}
                  </span>
                  <span className="text-white/85">{typeof step === 'string' ? step : step.title ?? JSON.stringify(step)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <pre className="overflow-x-auto rounded-xl bg-black/30 p-4 text-sm text-white/70">
              {JSON.stringify(roadmapResult, null, 2)}
            </pre>
          )}
        </section>
      )}
    </div>
  )
}

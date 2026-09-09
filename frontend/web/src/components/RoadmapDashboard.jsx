import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { CloudSun, Search, Loader2, MapPin, AlertCircle, Wrench, Star, ChevronRight, Users, Upload, Sun } from 'lucide-react'
import CurriculumPanel from './CurriculumPanel'
import MentorCard from './MentorCard'
import RoadmapView from './RoadmapView'
import { BASE_URL, normalizeSkillOption } from '../api/config'

const WEATHER_API = `${BASE_URL}/weather/bayelsa`
const SKILLS_API = `${BASE_URL}/skills`
const MENTORS_API = `${BASE_URL}/mentors`

const SOLAR_IMAGE_URL =
  'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&q=80&w=800'

const BARBING_IMAGE_URL =
  'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&q=80&w=800'

function isSolarTrack(title) {
  return title?.toLowerCase().includes('solar')
}

function isBarbingTrack(title) {
  return title?.toLowerCase().includes('barb')
}

const CATEGORY_COLOURS = {
  Agriculture: 'bg-green-500/20 text-green-300 border-green-500/30',
  'Creative Arts': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  Construction: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  Healthcare: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  Hospitality: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  Fashion: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  Trades: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  Energy: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  'Personal Services': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
}

function categoryColour(category) {
  return CATEGORY_COLOURS[category] ?? 'bg-white/10 text-white/60 border-white/15'
}

const TRACK_LAB_ROUTES = {
  solar: '/solar',
  barb: '/barbing',
  tailor: '/tailoring',
  fashion: '/tailoring',
  cater: '/catering',
  hospit: '/catering',
}

function getLabRoute(title) {
  const lower = (title || '').toLowerCase()
  for (const [keyword, route] of Object.entries(TRACK_LAB_ROUTES)) {
    if (lower.includes(keyword)) return route
  }
  return '/upload-practical'
}

export default function RoadmapDashboard({ role }) {
  const isAdmin = role === 'Learning Architect'
  const navigate = useNavigate()

  const token = localStorage.getItem('access_token')
  const isGuest = !token

  const [weather, setWeather] = useState(null)
  const [weatherLoading, setWeatherLoading] = useState(true)
  const [weatherError, setWeatherError] = useState(null)

  const [skill, setSkill] = useState('')
  const [roadmapLoading, setRoadmapLoading] = useState(false)
  const [roadmapResult, setRoadmapResult] = useState(null)
  const [roadmapError, setRoadmapError] = useState(null)
  const [lastSearchedSkill, setLastSearchedSkill] = useState('')

  // Recommended mentors — fetched when a roadmap is generated
  const [recommendedMentors, setRecommendedMentors] = useState([])
  const [recommendedMentorsLoading, setRecommendedMentorsLoading] = useState(false)

  const [tracks, setTracks] = useState([])
  const [tracksLoading, setTracksLoading] = useState(true)
  const [tracksError, setTracksError] = useState(null)

  const [activeTrack, setActiveTrack] = useState(null)

  const GUEST_TRACKS = [
    {
      id: 1,
      title: 'Marine',
      category: 'Trades',
      bayelsa_focus: true,
    },
    {
      id: 2,
      title: 'Aquaculture',
      category: 'Agriculture',
      bayelsa_focus: true,
    },
    {
      id: 3,
      title: 'Welding',
      category: 'Construction',
      bayelsa_focus: false,
    },
  ]

  const GUEST_WEATHER = {
    temperature: 30,
    condition: 'Humid & Sunny',
    humidity: 78,
  }

  useEffect(() => {
    axios
      .get(WEATHER_API)
      .then((res) => setWeather(res.data))
      .catch((err) => {
        if (isGuest) {
          setWeather(GUEST_WEATHER)
          setWeatherError(null)
          return
        }
        setWeatherError(err.message || 'Unable to load weather')
      })
      .finally(() => setWeatherLoading(false))

    axios
      .get(SKILLS_API, { timeout: 15000 })
      .then((res) => setTracks((res.data ?? []).map(normalizeSkillOption).filter((track) => track.title).slice(0, 10)))
      .catch((err) => {
        if (isGuest) {
          setTracks(GUEST_TRACKS)
          setTracksError(null)
          return
        }
        const msg = err.code === 'ECONNABORTED'
          ? 'Request timed out — please check your connection and try again.'
          : (err.message || 'Unable to load vocational tracks')
        setTracksError(msg)
      })
      .finally(() => setTracksLoading(false))
  }, [])


  function handleSearch(e) {
    e.preventDefault()
    const trimmed = skill.trim()
    if (!trimmed) return

    setRoadmapLoading(true)
    setRoadmapResult(null)
    setRoadmapError(null)
    setRecommendedMentors([])
    setLastSearchedSkill(trimmed)

    axios
      .post(`${BASE_URL}/architect/generate`, { skill_name: trimmed })
      .then((res) => {
        setRoadmapResult(res.data)
        // Fetch recommended mentors filtered by the searched skill
        setRecommendedMentorsLoading(true)
        axios
          .get(MENTORS_API, { params: { expertise: trimmed }, timeout: 15000 })
          .then((mRes) => setRecommendedMentors(mRes.data ?? []))
          .catch(() => setRecommendedMentors([]))
          .finally(() => setRecommendedMentorsLoading(false))
      })
      .catch((err) => setRoadmapError(err.message || 'Roadmap generation failed'))
      .finally(() => setRoadmapLoading(false))
  }

  return (
    <div className="min-h-screen p-3 md:p-8 lg:p-12">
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
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
          {/* Left: hero image */}
          <div className="shrink-0 w-full md:w-[45%]">
            <img
              src="https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&q=80&w=800"
              alt="Vocational learner in a practical session"
              className="w-full max-w-full h-auto rounded-[20px] object-cover"
              style={{ maxHeight: '320px' }}
            />
          </div>

          {/* Right: headline + feature cards */}
          <div className="flex flex-1 flex-col gap-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-amber-400">
                EduMinds Dashboard
              </p>
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">
                Welcome,{' '}
                <span className="bg-gradient-to-r from-amber-400 to-cyan-400 bg-clip-text text-transparent">
                  Learning Architect.
                </span>
              </h1>
              <p className="mt-3 max-w-prose text-white/60">
                Skill mastery for the global workforce — enter a skill below
                and let AI generate your personalised learning roadmap, step
                by step.
              </p>
            </div>

            {/* Interactive Success cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                onClick={() => navigate('/classroom')}
                className="flex items-start gap-3 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 backdrop-blur-sm text-left transition hover:border-cyan-400/40 hover:bg-cyan-500/10 w-full"
              >
                <span className="text-2xl leading-none" aria-hidden="true">📺</span>
                <div>
                  <p className="font-bold text-cyan-300 text-sm">Watch</p>
                  <p className="mt-0.5 text-xs text-white/55">Expert-led vocational videos.</p>
                </div>
              </button>
              <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                <span className="text-2xl leading-none" aria-hidden="true">📸</span>
                <div>
                  <p className="font-bold text-white/90 text-sm">Record</p>
                  <p className="mt-0.5 text-xs text-white/55">Film your practical sessions.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                <span className="text-2xl leading-none" aria-hidden="true">🤖</span>
                <div>
                  <p className="font-bold text-white/90 text-sm">Grade</p>
                  <p className="mt-0.5 text-xs text-white/55">Instant AI feedback.</p>
                </div>
              </div>
              <button
                onClick={() => navigate('/upload-practical')}
                className="flex items-start gap-3 rounded-2xl border border-cyan-500/20 bg-cyan-500/10 p-4 backdrop-blur-sm text-left transition hover:border-cyan-400/40 hover:bg-cyan-500/15 w-full"
              >
                <Upload size={22} className="text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-cyan-300 text-sm">Upload Practical</p>
                  <p className="mt-0.5 text-xs text-white/55">Submit video for AI grading.</p>
                </div>
              </button>
            </div>
          </div>
        </div>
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
            placeholder="e.g. Tailoring, Carpentry, Solar Installation…"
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
        <RoadmapView
          skillName={skill}
          roadmap={roadmapResult.roadmap ?? roadmapResult}
          roadmapId={roadmapResult.id}
        />
      )}

      {/* Recommended Mentors (shown after a roadmap is generated) */}
      {(recommendedMentorsLoading || recommendedMentors.length > 0) && (
        <section className="mt-8">
          <div className="mb-4 flex items-center gap-3">
            <Users size={20} className="text-amber-400 shrink-0" />
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Recommended Mentors for{' '}
                <span className="text-cyan-400">{lastSearchedSkill}</span>
              </h2>
              <p className="mt-0.5 text-sm text-white/50">
                World-class mentors who can help you complete this roadmap
              </p>
            </div>
          </div>

          {recommendedMentorsLoading && (
            <div className="flex items-center gap-2 text-white/50">
              <Loader2 size={16} className="animate-spin" />
              <span className="text-sm">Finding world-class mentors…</span>
            </div>
          )}

          {!recommendedMentorsLoading && recommendedMentors.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {recommendedMentors.map((mentor) => (
                <MentorCard key={mentor.id} mentor={mentor} />
              ))}
            </div>
          )}

          {!recommendedMentorsLoading && recommendedMentors.length === 0 && (
            <p className="text-sm text-white/40">
              No specialist mentors found for this skill yet — check the full mentor list below.
            </p>
          )}
        </section>
      )}

      {/* Vocational Tracks */}
      <section className="mt-12">
        <div className="mb-5 flex items-center gap-3">
          <Wrench size={22} className="text-amber-400 shrink-0" />
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Vocational Tracks
            </h2>
            <p className="text-sm text-white/50 mt-0.5">
              {tracks.length} in-demand skills available on the EduMinds platform
            </p>
          </div>
        </div>

        {tracksLoading && (
          <div className="flex items-center gap-2 text-white/50">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-sm">Loading tracks…</span>
          </div>
        )}

        {!tracksLoading && tracksError && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-red-300">
            <AlertCircle size={16} className="shrink-0" />
            {tracksError}
          </div>
        )}

        {!tracksLoading && !tracksError && tracks.length === 0 && (
          <p className="text-white/40 text-sm">No vocational tracks found. Add some via the admin panel.</p>
        )}

        {!tracksLoading && tracks.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {tracks.map((track) => {
              const solar = isSolarTrack(track.title)
              const barbing = isBarbingTrack(track.title)
              return (
                <div
                  key={track.id}
                  className={`group flex flex-col gap-3 rounded-2xl border p-5 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-white/20 ${solar ? 'border-yellow-500/30 bg-yellow-500/5 hover:bg-yellow-500/8' : barbing ? 'border-cyan-500/30 bg-cyan-500/5 hover:bg-cyan-500/8' : 'border-white/10 bg-white/5 hover:bg-white/8'}`}
                >
                  {/* Solar Power spotlight image */}
                  {solar && (
                    <img
                      src={SOLAR_IMAGE_URL}
                      alt="Solar Power Installation"
                      className="w-full max-w-full h-auto rounded-xl object-cover"
                      style={{ maxHeight: '120px' }}
                      loading="lazy"
                    />
                  )}
                  {/* Professional Barbing spotlight image */}
                  {barbing && (
                    <img
                      src={BARBING_IMAGE_URL}
                      alt="Professional Barbing"
                      className="w-full max-w-full h-auto rounded-xl object-cover"
                      style={{ maxHeight: '120px' }}
                      loading="lazy"
                    />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${categoryColour(track.category)}`}
                    >
                      {track.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {solar && (
                        <span
                          title="High Demand"
                          className="flex items-center gap-1 rounded-full border border-yellow-400/40 bg-yellow-400/15 px-2 py-0.5 text-xs font-semibold text-yellow-300"
                        >
                          <Sun size={11} className="shrink-0" />
                          High Demand
                        </span>
                      )}
                      {track.bayelsa_focus && (
                        <span
                          title="Global Focus"
                          className="flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300"
                        >
                          <Star size={11} className="shrink-0" />
                          Global Focus
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="flex-1 text-base font-semibold leading-snug tracking-tight text-white/90 group-hover:text-white transition">
                    {track.title}
                  </p>
                  <button
                    onClick={() => navigate(`/classroom/${track.id}`)}
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 py-2 text-xs font-semibold text-cyan-300 transition hover:border-cyan-400/60 hover:bg-cyan-500/20 hover:text-cyan-200"
                  >
                    Watch / View Roadmap
                    <ChevronRight size={13} className="shrink-0" />
                  </button>
                  {isAdmin ? (
                    <button
                      onClick={() => navigate(getLabRoute(track.title))}
                      className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-green-500/30 bg-green-500/10 py-2 text-xs font-semibold text-green-300 transition hover:border-green-400/60 hover:bg-green-500/20 hover:text-green-200"
                    >
                      Enter Lab
                      <ChevronRight size={13} className="shrink-0" />
                    </button>
                  ) : (
                    <button
                      onClick={() => navigate('/signup')}
                      className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 py-2 text-xs font-semibold text-amber-300 transition hover:border-amber-400/60 hover:bg-amber-500/20 hover:text-amber-200"
                    >
                      Enroll Now
                      <ChevronRight size={13} className="shrink-0" />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Curriculum Side Panel */}
      {activeTrack && (
        <CurriculumPanel
          track={activeTrack}
          onClose={() => setActiveTrack(null)}
        />
      )}

      {/* ── Mentors ──────────────────────────────────────────── */}
      <section className="mt-16">
        <div className="mb-5 flex items-center gap-3">
          <Users size={22} className="text-amber-400 shrink-0" />
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Connect with a Mentor</h2>
            <p className="mt-0.5 text-sm text-white/50">
              World-class vocational mentors from around the globe
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 px-8 py-10 text-center backdrop-blur-sm">
          <span className="text-4xl" aria-hidden="true">🧑‍🏫</span>
          <h3 className="text-xl font-bold text-white/90">Mentors Coming Soon</h3>
          <p className="max-w-md text-sm text-white/60">
            We are onboarding world-class vocational mentors from around the globe. Stay tuned!
          </p>
          <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
            Coming Soon
          </span>
        </div>
      </section>
    </div>
  )
}

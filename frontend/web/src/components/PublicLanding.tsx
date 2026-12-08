import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Wrench, Star } from 'lucide-react'

type Track = {
  id: number
  title: string
  category: string
}

const TRACKS: Track[] = [
  { id: 1, title: 'Barbing & Modern Grooming', category: 'Beauty & Styling' },
  { id: 2, title: 'Catering & Culinary Arts', category: 'Hospitality' },
  { id: 3, title: 'Hairdressing & Cosmetology', category: 'Beauty & Styling' },
  { id: 4, title: 'Solar Energy Installation', category: 'Energy' },
]

function categoryClass(category: string) {
  switch (category) {
    case 'Beauty & Styling':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-300'
    case 'Hospitality':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-300'
    case 'Construction':
      return 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
    default:
      return 'border-white/10 bg-white/5 text-white/60'
  }
}

export default function PublicLanding() {
  const navigate = useNavigate()

  const tracks = useMemo(() => TRACKS, [])

  return (
    <main className="min-h-screen p-3 md:p-8 lg:p-12">
      <div className="mx-auto max-w-6xl">
        <section className="mb-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
            <div className="shrink-0 w-full md:w-[45%]">
              <img
                src="https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&q=80&w=800"
                alt="Vocational learner in a practical session"
                className="w-full max-w-full h-auto rounded-[20px] object-cover"
                style={{ maxHeight: '320px' }}
              />
            </div>

            <div className="flex flex-1 flex-col gap-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-amber-400">EduMinds</p>
                <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">
                  Build your
                  <span className="bg-gradient-to-r from-amber-400 to-cyan-400 bg-clip-text text-transparent">{' '}vocational mastery</span>
                  {' '}with AI guidance.
                </h1>
                <p className="mt-3 max-w-prose text-white/60">
                  Explore vocational tracks, learn step-by-step, and track your progress — from first practical to certified mastery.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                  <span className="text-2xl leading-none" aria-hidden="true">
                    🧠
                  </span>
                  <div>
                    <p className="font-bold text-white/90 text-sm">AI Roadmaps</p>
                    <p className="mt-0.5 text-xs text-white/55">Personalised learning steps.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                  <span className="text-2xl leading-none" aria-hidden="true">
                    🎥
                  </span>
                  <div>
                    <p className="font-bold text-white/90 text-sm">Practical Learning</p>
                    <p className="mt-0.5 text-xs text-white/55">Watch and apply techniques.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                  <span className="text-2xl leading-none" aria-hidden="true">
                    🛡️
                  </span>
                  <div>
                    <p className="font-bold text-white/90 text-sm">Secure Sign-In</p>
                    <p className="mt-0.5 text-xs text-white/55">LocalStorage-backed auth.</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                <button
                  onClick={() => navigate('/signup')}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-7 py-4 font-bold text-[#101820] shadow-lg transition hover:-translate-y-0.5 min-h-[48px]"
                >
                  <span>Pre-Register / Choose Course</span>
                  <ArrowRight size={18} />
                </button>

                <button
                  onClick={() => navigate('/login')}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-6 py-4 font-bold text-white shadow-lg backdrop-blur-sm transition hover:bg-white/10 hover:-translate-y-0.5 min-h-[48px]"
                >
                  <span>Sign In</span>
                </button>

                <button
                  onClick={() => navigate('/recruiter')}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-cyan-400/40 bg-cyan-500/10 px-6 py-4 font-bold text-cyan-300 shadow-lg backdrop-blur-sm transition hover:bg-cyan-500/20 hover:-translate-y-0.5 min-h-[48px]"
                >
                  <ShieldCheck size={18} className="text-cyan-400" />
                  <span>Employer & Recruiter Portal</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-6 flex items-center gap-3">
            <Wrench size={22} className="text-amber-400 shrink-0" />
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Vocational Tracks</h2>
              <p className="text-sm text-white/50 mt-0.5">Featured skills — available once you sign in</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tracks.map((t) => (
              <div
                key={t.id}
                className={`group flex flex-col gap-3 rounded-2xl border p-5 backdrop-blur-sm transition hover:-translate-y-0.5 ${categoryClass(t.category)}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium">{t.category}</span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                    <Star size={11} className="shrink-0" />
                    Featured
                  </span>
                </div>

                <p className="flex-1 text-base font-semibold leading-snug tracking-tight text-white/90 group-hover:text-white transition">{t.title}</p>

                <button
                  onClick={() => navigate(`/signup?course=${encodeURIComponent(t.title)}`)}
                  className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 py-2 text-xs font-semibold text-cyan-300 transition hover:border-cyan-400/60 hover:bg-cyan-500/20 hover:text-cyan-200"
                >
                  Pre-register for this track
                  <ArrowRight size={13} className="shrink-0" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}



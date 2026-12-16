import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  ClipboardCheck,
  Compass,
  Globe,
  MapPin,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react'

type Track = {
  id: number
  title: string
  category: string
  summary: string
}

const TRACKS: Track[] = [
  {
    id: 1,
    title: 'Barbing & Modern Grooming',
    category: 'Personal Services',
    summary: 'Clipper setup, sanitation, precision fades, and salon client standards.',
  },
  {
    id: 2,
    title: 'Fashion Design & Tailoring',
    category: 'Creative',
    summary: 'Garment measurement, pattern drafting, stitching, and commercial finishing.',
  },
  {
    id: 3,
    title: 'Catering & Culinary Arts',
    category: 'Hospitality',
    summary: 'Food safety, commercial kitchen prep, menu costing, and event catering.',
  },
  {
    id: 4,
    title: 'Hairdressing & Cosmetology',
    category: 'Personal Services',
    summary: 'Scalp care, protective styling, chemical safety, and salon workflow.',
  },
  {
    id: 5,
    title: 'Solar Energy Installation',
    category: 'Energy',
    summary: 'Load sizing, inverter wiring, battery bank safety, and off-grid maintenance.',
  },
  {
    id: 6,
    title: 'Welding & Fabrication',
    category: 'Technical',
    summary: 'Workshop safety, joint preparation, arc welding, and structural fabrication.',
  },
]

function categoryClass(category: string) {
  switch (category) {
    case 'Personal Services':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-300'
    case 'Hospitality':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-300'
    case 'Energy':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
    case 'Creative':
      return 'border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300'
    case 'Technical':
      return 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
    default:
      return 'border-white/10 bg-white/5 text-white/60'
  }
}

export default function PublicLanding() {
  const navigate = useNavigate()
  const tracks = useMemo(() => TRACKS, [])
  const currentYear = new Date().getFullYear()

  function scrollToSection(id: string) {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-white/10 bg-slate-950/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-8">
          <a href="https://learneduminds.com/" className="flex flex-col">
            <span className="text-lg font-extrabold tracking-tight text-white">
              EduMinds Vocational
            </span>
            <span className="text-[11px] font-medium text-amber-300/90">
              Yenagoa, Bayelsa State, Nigeria
            </span>
          </a>

          <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-3 sm:gap-5 text-sm">
            <button
              type="button"
              onClick={() => scrollToSection('vocational-courses')}
              className="font-medium text-white/75 transition hover:text-amber-300"
            >
              Vocational Courses
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="font-medium text-white/75 transition hover:text-amber-300"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="rounded-xl border border-white/20 bg-white/5 px-4 py-2 font-semibold text-white transition hover:bg-white/10"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2 font-bold text-[#101820] transition hover:brightness-110"
            >
              Get Started
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-8 lg:p-12">
        <div className="mx-auto max-w-6xl space-y-14">
          {/* Hero Section — Clear Plain-Language Business Description */}
          <section aria-labelledby="hero-heading">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
              <div className="w-full shrink-0 md:w-[44%]">
                <img
                  src="https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&q=80&w=800"
                  alt="Vocational learner completing a practical training session on EduMinds Vocational"
                  className="h-auto w-full max-w-full rounded-[20px] border border-white/10 object-cover shadow-2xl"
                  style={{ maxHeight: '340px' }}
                />
              </div>

              <div className="flex flex-1 flex-col gap-5">
                <div>
                  <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
                    <MapPin size={13} className="shrink-0" />
                    <span>EduMinds Vocational · Yenagoa, Bayelsa State, Nigeria</span>
                  </p>
                  <h1
                    id="hero-heading"
                    className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl"
                  >
                    Practical Vocational Training &amp;{' '}
                    <span className="bg-gradient-to-r from-amber-400 to-cyan-400 bg-clip-text text-transparent">
                      Skills Development
                    </span>
                  </h1>
                  <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80">
                    <strong className="font-semibold text-white">EduMinds Vocational</strong> is a
                    skill-based learning platform based in Bayelsa State, Nigeria, providing
                    practical vocational training, AI-guided learning roadmaps, hands-on
                    assessments, and professional certificates to help learners build practical
                    skills and sustainable careers.
                  </p>
                </div>

                {/* Core Platform Pillars */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                    <Compass size={20} className="mt-0.5 shrink-0 text-amber-400" />
                    <div>
                      <p className="text-sm font-bold text-white/95">AI-Guided Roadmaps</p>
                      <p className="mt-0.5 text-xs text-white/60">
                        Structured, step-by-step vocational learning plans.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                    <ClipboardCheck size={20} className="mt-0.5 shrink-0 text-cyan-400" />
                    <div>
                      <p className="text-sm font-bold text-white/95">Practical Assessments</p>
                      <p className="mt-0.5 text-xs text-white/60">
                        Hands-on workshop tasks and guided evaluations.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                    <Award size={20} className="mt-0.5 shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-sm font-bold text-white/95">Professional Certificates</p>
                      <p className="mt-0.5 text-xs text-white/60">
                        Verifiable credentials for sustainable careers.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary Calls-to-Action */}
                <div className="flex flex-col flex-wrap items-stretch gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <button
                    type="button"
                    onClick={() => navigate('/signup')}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-7 py-3.5 font-bold text-[#101820] shadow-lg transition hover:-translate-y-0.5"
                  >
                    <span>Sign Up / Get Started</span>
                    <ArrowRight size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('vocational-courses')}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-6 py-3.5 font-bold text-white shadow-lg backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white/10"
                  >
                    <BookOpen size={17} className="text-amber-300" />
                    <span>Explore Vocational Courses</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/recruiter')}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-cyan-400/40 bg-cyan-500/10 px-6 py-3.5 font-bold text-cyan-300 shadow-lg backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-cyan-500/20"
                  >
                    <ShieldCheck size={18} className="text-cyan-400" />
                    <span>Employer &amp; Recruiter Portal</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Vocational Courses Section */}
          <section id="vocational-courses" aria-labelledby="courses-heading">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Wrench size={22} className="shrink-0 text-amber-400" />
                <div>
                  <h2 id="courses-heading" className="text-2xl font-bold tracking-tight text-white">
                    Vocational Courses
                  </h2>
                  <p className="mt-0.5 text-sm text-white/60">
                    Choose a practical trade track to start training and pre-register on EduMinds Vocational
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tracks.map((t) => (
                <article
                  key={t.id}
                  className={`group flex flex-col gap-3 rounded-2xl border p-5 backdrop-blur-sm transition hover:-translate-y-0.5 ${categoryClass(t.category)}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium">
                      {t.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                      <Star size={11} className="shrink-0" />
                      Practical Track
                    </span>
                  </div>

                  <h3 className="text-base font-bold leading-snug tracking-tight text-white/95 transition group-hover:text-white">
                    {t.title}
                  </h3>
                  <p className="flex-1 text-xs leading-relaxed text-white/70">{t.summary}</p>

                  <button
                    type="button"
                    onClick={() => navigate(`/signup?course=${encodeURIComponent(t.title)}`)}
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 py-2.5 text-xs font-semibold text-cyan-200 transition hover:border-cyan-400/60 hover:bg-cyan-500/20 hover:text-white"
                  >
                    <span>Start this vocational course</span>
                    <ArrowRight size={13} className="shrink-0" />
                  </button>
                </article>
              ))}
            </div>
          </section>

          {/* About Section */}
          <section
            id="about"
            aria-labelledby="about-heading"
            className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur-md md:p-8"
          >
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              <div className="space-y-3 lg:col-span-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                  <Building2 size={14} />
                  <span>About EduMinds Vocational</span>
                </p>
                <h2 id="about-heading" className="text-2xl font-bold tracking-tight text-white">
                  Built in Yenagoa, Bayelsa State, Nigeria for Practical Skills &amp; Careers
                </h2>
                <p className="text-sm leading-relaxed text-white/75">
                  <strong className="font-semibold text-white">EduMinds Vocational</strong> is a
                  vocational education and skills development product of{' '}
                  <strong className="font-semibold text-white">EduMinds Vocational Venture</strong>,
                  headquartered in{' '}
                  <strong className="font-semibold text-white">
                    Yenagoa, Bayelsa State, Nigeria
                  </strong>
                  .
                </p>
                <p className="text-sm leading-relaxed text-white/70">
                  We combine practical workshop instruction, AI-guided learning roadmaps, hands-on
                  skill assessments, and verifiable professional certificates so learners across
                  Bayelsa State and Nigeria can acquire employable trades, launch independent
                  businesses, and connect with employers through{' '}
                  <a
                    href="https://learneduminds.com"
                    className="font-semibold text-amber-300 underline decoration-amber-400/50 underline-offset-4 hover:text-amber-200"
                  >
                    learneduminds.com
                  </a>
                  .
                </p>
              </div>

              <dl className="flex flex-col justify-center gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-5 text-xs">
                <div className="flex flex-col gap-0.5 border-b border-white/10 pb-2.5">
                  <dt className="font-semibold uppercase tracking-wider text-white/45">Platform</dt>
                  <dd className="text-sm font-bold text-white">EduMinds Vocational</dd>
                </div>
                <div className="flex flex-col gap-0.5 border-b border-white/10 pb-2.5">
                  <dt className="font-semibold uppercase tracking-wider text-white/45">
                    Operating Entity
                  </dt>
                  <dd className="text-sm font-semibold text-white/90">
                    EduMinds Vocational Venture
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 border-b border-white/10 pb-2.5">
                  <dt className="font-semibold uppercase tracking-wider text-white/45">Location</dt>
                  <dd className="text-sm font-semibold text-white/90">
                    Yenagoa, Bayelsa State, Nigeria
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 border-b border-white/10 pb-2.5">
                  <dt className="font-semibold uppercase tracking-wider text-white/45">Category</dt>
                  <dd className="text-sm font-semibold text-white/90">
                    Vocational education and skills development
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="font-semibold uppercase tracking-wider text-white/45">Website</dt>
                  <dd>
                    <a
                      href="https://learneduminds.com"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-cyan-300 hover:text-cyan-200"
                    >
                      <Globe size={13} />
                      <span>https://learneduminds.com</span>
                    </a>
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        </div>
      </main>

      {/* Site Footer */}
      <footer className="mt-12 border-t border-white/10 bg-slate-950/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:flex-row md:items-center md:justify-between md:px-8">
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-white">
              EduMinds Vocational{' '}
              <span className="font-normal text-white/60">
                — a product of EduMinds Vocational Venture
              </span>
            </p>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/60">
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} className="text-amber-400" />
                Yenagoa, Bayelsa State, Nigeria
              </span>
              <span aria-hidden="true">·</span>
              <span>Vocational education and skills development</span>
              <span aria-hidden="true">·</span>
              <a
                href="https://learneduminds.com"
                className="font-medium text-cyan-300 hover:text-cyan-200"
              >
                learneduminds.com
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-white/70">
            <button
              type="button"
              onClick={() => scrollToSection('vocational-courses')}
              className="transition hover:text-white"
            >
              Courses
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="transition hover:text-white"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="transition hover:text-white"
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="transition hover:text-white"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('/recruiter')}
              className="transition hover:text-white"
            >
              Recruiters
            </button>
          </div>
        </div>

        <div className="border-t border-white/5 px-4 py-3 text-center text-[11px] text-white/45">
          &copy; {currentYear} EduMinds Vocational Venture · Yenagoa, Bayelsa State, Nigeria ·{' '}
          <a href="https://learneduminds.com" className="hover:text-white/75">
            https://learneduminds.com
          </a>
        </div>
      </footer>
    </div>
  )
}

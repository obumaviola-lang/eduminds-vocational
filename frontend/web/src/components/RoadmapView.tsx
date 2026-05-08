import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { CheckCircle2, Lightbulb, Loader2 } from 'lucide-react'
import { getStoredToken } from '../lib/auth'

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  'https://eduminds-backend-b3emb3dsd5defebz.canadacentral-01.azurewebsites.net'

type RoadmapStage = {
  step?: number
  stage?: number
  title: string
  description?: string
  duration?: string
  topics?: string[]
  outcome?: string
}

type RoadmapData = {
  skill_name?: string
  description?: string
  stages?: RoadmapStage[]
  total_duration?: string
  certification?: string
  local_tip?: string
}

type RoadmapViewProps = {
  skillName: string
  roadmap: RoadmapData
  /** The persisted SkillRoadmap.id — required to save progress. */
  roadmapId?: number
}

/** Completion state keyed by stage_index (0-based). */
type ProgressMap = Record<number, { id: number; is_completed: boolean }>

export default function RoadmapView({ skillName, roadmap, roadmapId }: RoadmapViewProps) {
  const stages: RoadmapStage[] = Array.isArray(roadmap?.stages) ? roadmap.stages : []

  const [progressMap, setProgressMap] = useState<ProgressMap>({})
  const [togglingIndex, setTogglingIndex] = useState<number | null>(null)

  // Load existing progress on mount / roadmapId change
  useEffect(() => {
    if (!roadmapId) return
    const token = getStoredToken()
    if (!token) return

    axios
      .get(`${API_BASE}/api/v1/progress/${roadmapId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        const map: ProgressMap = {}
        for (const row of res.data as { id: number; stage_index: number; is_completed: boolean }[]) {
          map[row.stage_index] = { id: row.id, is_completed: row.is_completed }
        }
        setProgressMap(map)
      })
      .catch(() => {
        // Non-critical — progress will just appear unchecked
      })
  }, [roadmapId])

  const handleToggle = useCallback(
    async (stageIndex: number) => {
      if (!roadmapId) return
      const token = getStoredToken()
      if (!token) return
      if (togglingIndex !== null) return

      setTogglingIndex(stageIndex)
      try {
        const existing = progressMap[stageIndex]
        if (existing) {
          // Toggle existing record via PUT /api/v1/progress/{id}
          const res = await axios.put(
            `${API_BASE}/api/v1/progress/${existing.id}`,
            {},
            { headers: { Authorization: `Bearer ${token}` } },
          )
          setProgressMap((prev) => ({
            ...prev,
            [stageIndex]: { id: res.data.id, is_completed: res.data.is_completed },
          }))
        } else {
          // Create via POST /api/v1/progress/
          const res = await axios.post(
            `${API_BASE}/api/v1/progress/`,
            { roadmap_id: roadmapId, stage_index: stageIndex },
            { headers: { Authorization: `Bearer ${token}` } },
          )
          setProgressMap((prev) => ({
            ...prev,
            [stageIndex]: { id: res.data.id, is_completed: res.data.is_completed },
          }))
        }
      } catch {
        // Silently ignore — next page load will re-fetch authoritative state
      } finally {
        setTogglingIndex(null)
      }
    },
    [roadmapId, progressMap, togglingIndex],
  )

  const completedCount = Object.values(progressMap).filter((v) => v.is_completed).length

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
      <div className="mb-1 flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-xl font-bold tracking-tight">
          Your Roadmap:{' '}
          <span className="text-cyan-400">{roadmap?.skill_name ?? skillName}</span>
        </h2>
        {stages.length > 0 && (
          <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
            {completedCount}/{stages.length} completed
          </span>
        )}
      </div>

      {roadmap?.description && (
        <p className="mb-6 text-sm text-white/50">{roadmap.description}</p>
      )}

      {/* Local Tip callout */}
      {roadmap?.local_tip && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
          <Lightbulb size={18} className="mt-0.5 shrink-0 text-amber-400" />
          <div>
            <p className="mb-0.5 text-xs font-bold uppercase tracking-wider text-amber-400">
              Industry Insight
            </p>
            <p className="text-sm leading-relaxed text-amber-100/80">{roadmap.local_tip}</p>
          </div>
        </div>
      )}

      {stages.length > 0 ? (
        <ol className="relative ml-3 border-l border-white/15">
          {stages.map((stage, i) => {
            const stepNum = stage.step ?? stage.stage ?? i + 1
            const prog = progressMap[i]
            const isCompleted = prog?.is_completed ?? false
            const isToggling = togglingIndex === i

            return (
              <li key={i} className="mb-8 ml-6 last:mb-0">
                {/* Timeline dot */}
                <span
                  className={`absolute -left-3.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-[#101820] ring-4 ring-[#101820] transition-colors ${
                    isCompleted
                      ? 'bg-green-400'
                      : 'bg-gradient-to-br from-amber-400 to-orange-500'
                  }`}
                >
                  {stepNum}
                </span>

                <div
                  className={`rounded-xl border px-4 py-3 transition-colors ${
                    isCompleted
                      ? 'border-green-500/30 bg-green-500/5'
                      : 'border-white/8 bg-white/3'
                  }`}
                >
                  {/* Stage header with checkbox */}
                  <div className="flex items-start justify-between gap-3">
                    <p
                      className={`font-semibold leading-snug transition-colors ${
                        isCompleted ? 'text-green-300 line-through decoration-green-500/50' : 'text-white/90'
                      }`}
                    >
                      {stage.title}
                    </p>

                    {/* Completion checkbox */}
                    <button
                      onClick={() => handleToggle(i)}
                      disabled={!roadmapId || isToggling}
                      title={
                        !roadmapId
                          ? 'Log in to track progress'
                          : isCompleted
                            ? 'Mark as incomplete'
                            : 'Mark as complete'
                      }
                      className={`flex shrink-0 items-center justify-center rounded-full transition focus:outline-none focus:ring-2 focus:ring-cyan-400/60 disabled:cursor-not-allowed ${
                        isCompleted
                          ? 'text-green-400 hover:text-green-300'
                          : 'text-white/30 hover:text-cyan-400'
                      }`}
                    >
                      {isToggling ? (
                        <Loader2 size={20} className="animate-spin text-cyan-400" />
                      ) : (
                        <CheckCircle2 size={20} />
                      )}
                    </button>
                  </div>

                  {stage.description && (
                    <p className="mt-1 text-sm text-white/55">{stage.description}</p>
                  )}

                  {stage.duration && (
                    <p className="mt-1 text-xs text-amber-400/80">⏱ {stage.duration}</p>
                  )}

                  {Array.isArray(stage.topics) && stage.topics.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {stage.topics.map((topic, j) => (
                        <li key={j} className="flex items-center gap-2 text-xs text-white/60">
                          <CheckCircle2 size={12} className="shrink-0 text-cyan-400" />
                          {topic}
                        </li>
                      ))}
                    </ul>
                  )}

                  {stage.outcome && (
                    <p className="mt-2 text-xs font-medium text-cyan-300">
                      🎯 {stage.outcome}
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      ) : (
        <pre className="overflow-x-auto rounded-xl bg-black/30 p-4 text-sm text-white/70">
          {JSON.stringify(roadmap, null, 2)}
        </pre>
      )}

      {(roadmap?.total_duration || roadmap?.certification) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {roadmap.total_duration && (
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/60">
              ⏳ Total: {roadmap.total_duration}
            </span>
          )}
          {roadmap.certification && (
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
              🎓 {roadmap.certification}
            </span>
          )}
        </div>
      )}
    </section>
  )
}

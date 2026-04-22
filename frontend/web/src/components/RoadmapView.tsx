import { CheckCircle2, Lightbulb } from 'lucide-react'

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
}

export default function RoadmapView({ skillName, roadmap }: RoadmapViewProps) {
  const stages: RoadmapStage[] = Array.isArray(roadmap?.stages) ? roadmap.stages : []

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
      <h2 className="mb-1 text-xl font-bold tracking-tight">
        Your Roadmap:{' '}
        <span className="text-cyan-400">{roadmap?.skill_name ?? skillName}</span>
      </h2>

      {roadmap?.description && (
        <p className="mb-6 text-sm text-white/50">{roadmap.description}</p>
      )}

      {/* Local Tip callout */}
      {roadmap?.local_tip && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
          <Lightbulb size={18} className="mt-0.5 shrink-0 text-amber-400" />
          <div>
            <p className="mb-0.5 text-xs font-bold uppercase tracking-wider text-amber-400">
              Local Tip for Nigeria / Bayelsa
            </p>
            <p className="text-sm leading-relaxed text-amber-100/80">{roadmap.local_tip}</p>
          </div>
        </div>
      )}

      {stages.length > 0 ? (
        <ol className="relative ml-3 border-l border-white/15">
          {stages.map((stage, i) => {
            const stepNum = stage.step ?? stage.stage ?? i + 1
            return (
              <li key={i} className="mb-8 ml-6 last:mb-0">
                {/* Timeline dot */}
                <span className="absolute -left-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-sm font-bold text-[#101820] ring-4 ring-[#101820]">
                  {stepNum}
                </span>

                <div className="rounded-xl border border-white/8 bg-white/3 px-4 py-3">
                  <p className="font-semibold text-white/90 leading-snug">{stage.title}</p>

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

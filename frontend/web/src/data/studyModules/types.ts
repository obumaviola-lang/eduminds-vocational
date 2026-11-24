export interface VocabularyTerm {
  term: string
  phonetic?: string
  definition: string
  localContext?: string
}

export interface TechnicalSOP {
  stepNumber: number
  title: string
  action: string
  caution?: string
  standardMetric?: string
  imageUrl?: string
  imageCaption?: string
  thumbnailBadge?: string
}

export interface DiagramAnnotation {
  label: string
  description: string
  badge?: string
}

export interface EquipmentDiagram {
  id: string
  title: string
  category: string
  description: string
  diagramUrl: string
  caption?: string
  annotations?: DiagramAnnotation[]
}

export interface BayelsaIndustrySpotlight {
  locationFocus: string
  marketInsight: string
  equipmentSourcingTip: string
  pricingGuidelineNgn?: string
}

export interface VideoChapterTimestamp {
  timestamp: string // e.g. "02:15"
  title: string
  seconds: number
  description?: string
}

export interface ReadingSection {
  id: string
  readingNumber: number
  title: string
  estimatedTimeMinutes: number
  imageUrl?: string
  imageCaption?: string
  paragraphs: string[]
  keyTakeaway?: string
}

export interface StudyModuleData {
  id: string
  trackSlug: string
  skillId: number
  weekNumber: number
  title: string
  subtitle: string
  estimatedReadTimeMinutes: number
  heroImageUrl?: string
  heroImageCaption?: string
  videoStreamUrl?: string
  videoDuration?: string
  videoTimestamps?: VideoChapterTimestamp[]
  overview: string
  keyTakeaways: string[]
  readings?: ReadingSection[]
  equipmentDiagrams?: EquipmentDiagram[]
  technicalSops: TechnicalSOP[]
  safetyAndSanitation: string[]
  bayelsaIndustrySpotlight: BayelsaIndustrySpotlight
  vocabulary: VocabularyTerm[]
  markdownBody: string
}


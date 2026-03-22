export type DrillAction = 'raise' | 'fold'

export interface DrillCard {
  id: string
  hand: string
  seat: string
}

export interface DrillAttempt {
  card: DrillCard
  action: DrillAction
  correct: boolean
  timeTaken: number
  score: number
}

export interface DrillSession {
  seat: string
  startTime: number
  attempts: DrillAttempt[]
  score: number
  streak: number
}

import type { DrillAction } from '../../types/drill'

export const scoreAttempt = (
  _action: DrillAction,
  correct: boolean,
  timeTakenSeconds: number,
  currentStreak: number
): number => {
  if (!correct) return 0

  let score = 10
  if (timeTakenSeconds < 2) score += 5
  else if (timeTakenSeconds < 4) score += 2

  const streakForBonus = Math.floor((currentStreak + 1) / 5)
  score += streakForBonus * 10

  return score
}

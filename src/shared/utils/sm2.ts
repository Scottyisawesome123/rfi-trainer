export interface Sm2CardState {
  interval: number
  repetitions: number
  easeFactor: number
  nextReview: number
}

export const initialSm2State = (): Sm2CardState => ({
  interval: 1,
  repetitions: 0,
  easeFactor: 2.5,
  nextReview: Date.now(),
})

export const sm2Review = (state: Sm2CardState, quality: number): Sm2CardState => {
  const MIN_EASE = 1.3
  if (quality < 3) {
    return {
      ...state,
      repetitions: 0,
      interval: 1,
      nextReview: Date.now() + 24 * 60 * 60 * 1000,
    }
  }

  const newEase = Math.max(MIN_EASE, state.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))
  const newReps = state.repetitions + 1
  const newInterval =
    newReps === 1 ? 1 : newReps === 2 ? 6 : Math.round(state.interval * newEase)

  return {
    interval: newInterval,
    repetitions: newReps,
    easeFactor: newEase,
    nextReview: Date.now() + newInterval * 24 * 60 * 60 * 1000,
  }
}

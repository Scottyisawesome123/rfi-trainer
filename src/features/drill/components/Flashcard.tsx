import { useEffect, useMemo, useState } from 'react'
import type { DrillAction, DrillCard } from '../../../types/drill'
import { scoreAttempt } from '../../../shared/utils/scoring'

interface FlashcardProps {
  seat: string
  range: string[]
  allSeatRanges: Record<string, string[]>
  onExit?: () => void
}

const seats = ['UTG', 'UTG+1', 'UTG+2', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB']

const shuffle = <T,>(arr: T[]): T[] => {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const buildHands = (): string[] => {
  const ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']
  const hands: string[] = []
  for (let i = 0; i < ranks.length; i++) {
    for (let j = 0; j < ranks.length; j++) {
      if (i === j) hands.push(`${ranks[i]}${ranks[j]}`)
      else if (i < j) hands.push(`${ranks[i]}${ranks[j]}s`)
      else hands.push(`${ranks[i]}${ranks[j]}o`)
    }
  }
  return hands
}

type PlayingCard = {
  rank: string
  suit: string
  color: 'red' | 'black'
}

const parseHandCards = (hand: string): PlayingCard[] => {
  const rankA = hand[0]
  const rankB = hand[1]
  const suited = hand[2] === 's'
  const offsuit = hand[2] === 'o'
  const pair = hand.length === 2

  // Define all suits with their colors
  const redSuits = [
    { suit: '♥', color: 'red' as const },
    { suit: '♦', color: 'red' as const }
  ]
  const blackSuits = [
    { suit: '♠', color: 'black' as const },
    { suit: '♣', color: 'black' as const }
  ]
  const allSuits = [...redSuits, ...blackSuits]

  if (pair) {
    // For pairs: two different suits, one red and one black
    const redSuit = redSuits[Math.floor(Math.random() * redSuits.length)]
    const blackSuit = blackSuits[Math.floor(Math.random() * blackSuits.length)]
    return [
      { rank: rankA, ...redSuit },
      { rank: rankB, ...blackSuit },
    ]
  }

  if (suited) {
    // For suited hands: both cards get the same randomly chosen suit
    const chosenSuit = allSuits[Math.floor(Math.random() * allSuits.length)]
    return [
      { rank: rankA, ...chosenSuit },
      { rank: rankB, ...chosenSuit },
    ]
  }

  if (offsuit) {
    // For offsuit hands: two different suits, one red and one black
    const redSuit = redSuits[Math.floor(Math.random() * redSuits.length)]
    const blackSuit = blackSuits[Math.floor(Math.random() * blackSuits.length)]
    return [
      { rank: rankA, ...redSuit },
      { rank: rankB, ...blackSuit },
    ]
  }

  // Fallback for nonstandard format
  const redSuit = redSuits[Math.floor(Math.random() * redSuits.length)]
  const blackSuit = blackSuits[Math.floor(Math.random() * blackSuits.length)]
  return [
    { rank: rankA, ...redSuit },
    { rank: rankB, ...blackSuit },
  ]
}

const createDeck = (seat: string): DrillCard[] => {
  const hands = buildHands()
  if (seat === 'All') {
    const cards = hands.map((hand) => {
      const chosenSeat = seats[Math.floor(Math.random() * seats.length)]
      return { id: `${chosenSeat}-${hand}-${Date.now()}-${Math.random()}`, hand, seat: chosenSeat }
    })
    return shuffle(cards)
  }

  const cards = hands.map((hand) => ({ id: `${seat}-${hand}-${Date.now()}-${Math.random()}`, hand, seat }))
  return shuffle(cards)
}

const Flashcard = ({ seat, range, allSeatRanges, onExit }: FlashcardProps) => {
  const [deck, setDeck] = useState<DrillCard[]>(() => createDeck(seat))
  const [currentIndex, setCurrentIndex] = useState(0)
  const [timeLeft, setTimeLeft] = useState(6)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState<number>(() => {
    if (typeof window === 'undefined') return 0
    return Number(window.localStorage.getItem('bestStreak') ?? '0')
  })
  const [feedback, setFeedback] = useState<string | null>(null)
  const [answered, setAnswered] = useState(false)
  const [lastAction, setLastAction] = useState<DrillAction | null>(null)
  const [completionToast, setCompletionToast] = useState<string | null>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [totalCorrect, setTotalCorrect] = useState(0)
  const [totalAnswered, setTotalAnswered] = useState(0)
  const [sessionBestStreak, setSessionBestStreak] = useState(0)
  const [showSummary, setShowSummary] = useState(false)

  const card = deck[currentIndex]

  // Memoize the playing cards so suits only change when the hand changes
  const playingCards = useMemo(() => {
    return card ? parseHandCards(card.hand) : []
  }, [card?.hand])

  const getCorrectText = (card: DrillCard): { correctAction: 'Raise' | 'Fold'; isRaise: boolean } => {
    const effectiveRange = allSeatRanges[card.seat] ?? []
    const isRaise = effectiveRange.includes(card.hand)
    return { correctAction: isRaise ? 'Raise' : 'Fold', isRaise }
  }

  const showCompletionToast = () => {
    setCompletionToast('Deck complete! Nice work — exercise will reshuffle.')
    setTimeout(() => setCompletionToast(null), 2200)
  }

  const resetAfterAttempt = () => {
    setTimeLeft(6)
    setFeedback(null)
    setAnswered(false)
    setLastAction(null)
  }

  const advanceCard = () => {
    setCurrentIndex((current) => {
      const next = current + 1
      if (next >= deck.length) {
        const newDeck = createDeck(seat)
        setDeck(newDeck)
        return 0
      }
      return next
    })
    resetAfterAttempt()
  }

  useEffect(() => {
    setDeck(createDeck(seat))
    setCurrentIndex(0)
    setTimeLeft(6)
    setFeedback(null)
    setAnswered(false)
    setLastAction(null)
    setScore(0)
    setStreak(0)
    setCompletionToast(null)
  }, [seat, allSeatRanges])

  useEffect(() => {
    if (!deck.length) return
    if (currentIndex === deck.length - 1) {
      showCompletionToast()
    }
  }, [currentIndex, deck.length])

  useEffect(() => {
    if (streak > bestStreak) {
      setBestStreak(streak)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('bestStreak', String(streak))
      }
    }
  }, [streak, bestStreak])

  useEffect(() => {
    if (answered || !card || isPaused) return

    if (timeLeft <= 0) {
      const { correctAction } = getCorrectText(card)
      setFeedback(`Time expired: ${card.hand} is ${correctAction} from ${card.seat}.`)
      setStreak(0)
      setAnswered(true)
      setLastAction(null)
      setTotalAnswered((t) => t + 1)
      setTimeout(advanceCard, 2500)
      return
    }

    const interval = setInterval(() => setTimeLeft((t) => Math.max(0, t - 0.1)), 100)
    return () => clearInterval(interval)
  }, [timeLeft, answered, card, allSeatRanges, isPaused])

  const choose = (action: DrillAction) => {
    if (answered || !card) return

    const chosenRange = seat === 'All' ? allSeatRanges[card.seat] ?? [] : range
    const cardIsRaise = chosenRange.includes(card.hand)
    const selectedRaise = action === 'raise'
    const correct = selectedRaise === cardIsRaise
    const timeTaken = 6 - timeLeft
    const gained = scoreAttempt(action, correct, timeTaken, streak)

    const correctAction = cardIsRaise ? 'Raise' : 'Fold'
    const actionLabel = action === 'raise' ? 'Raise' : 'Fold'

    setScore((s) => s + gained)
    setStreak((s) => (correct ? s + 1 : 0))
    setSessionBestStreak((s) => Math.max(s, correct ? streak + 1 : 0))
    setTotalAnswered((t) => t + 1)
    setTotalCorrect((t) => t + (correct ? 1 : 0))
    setFeedback(
      correct
        ? `Correct! ${card.hand} is ${correctAction} from ${card.seat}. +${gained} points.`
        : `Incorrect. ${card.hand} is ${correctAction} from ${card.seat}. You selected ${actionLabel}.`
    )
    setAnswered(true)
    setLastAction(action)

    setTimeout(advanceCard, 2500)
  }

  const handleExit = () => {
    if (onExit) {
      // Save session
      const session = {
        date: new Date().toISOString(),
        seat,
        accuracy: totalAnswered > 0 ? (totalCorrect / totalAnswered) * 100 : 0,
        score,
      }
      const sessions = JSON.parse(localStorage.getItem('drillSessions') || '[]')
      sessions.push(session)
      localStorage.setItem('drillSessions', JSON.stringify(sessions))
      setShowSummary(true)
    }
  }

  const drillAgain = () => {
    setDeck(createDeck(seat))
    setCurrentIndex(0)
    setTimeLeft(6)
    setFeedback(null)
    setAnswered(false)
    setLastAction(null)
    setScore(0)
    setStreak(0)
    setCompletionToast(null)
    setIsPaused(false)
    setTotalCorrect(0)
    setTotalAnswered(0)
    setSessionBestStreak(0)
    setShowSummary(false)
  }

  const changeSeat = () => {
    if (onExit) onExit()
  }

  const percent = Math.max(0, Math.min(100, (timeLeft / 6) * 100))
  const { correctAction } = card ? getCorrectText(card) : { correctAction: 'Fold' }
  const expected = card ? `${correctAction} from ${card.seat}` : 'N/A'
  const progress = `${currentIndex + 1}/${deck.length}`
  const deckPercent = deck.length > 0 ? ((currentIndex + 1) / deck.length) * 100 : 0

  if (showSummary) {
    const accuracy = totalAnswered > 0 ? ((totalCorrect / totalAnswered) * 100).toFixed(1) : '0.0'
    return (
      <div className="border rounded-lg p-4 bg-surface shadow-lg max-w-lg mx-auto">
        <h2 className="text-2xl font-bold mb-4">Session Summary</h2>
        <div className="space-y-2 mb-6">
          <p><strong>Total Score:</strong> {score}</p>
          <p><strong>Accuracy:</strong> {accuracy}%</p>
          <p><strong>Best Streak:</strong> {sessionBestStreak}</p>
          <p><strong>Correct:</strong> {totalCorrect} / {totalAnswered}</p>
        </div>
        <div className="flex gap-4">
          <button onClick={drillAgain} className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-bold">
            Drill Again
          </button>
          <button onClick={changeSeat} className="flex-1 py-3 bg-gray-600 text-white rounded-lg font-bold">
            Change Seat
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="border rounded-lg p-4 bg-surface shadow-lg max-w-lg mx-auto relative">
      {completionToast && <div className="toast">{completionToast}</div>}
      {isPaused && (
        <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center z-10 rounded-lg">
          <div className="text-center">
            <h3 className="text-2xl font-bold text-white mb-4">Paused</h3>
            <button onClick={() => setIsPaused(false)} className="py-3 px-6 bg-green-600 text-white rounded-lg font-bold">
              Resume
            </button>
          </div>
        </div>
      )}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-2xl font-bold">Drill: {seat === 'All' ? 'Random Seats' : seat}</h2>
          <div className="text-sm text-gray-500">Position: {seat === 'All' ? card.seat : seat}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setIsPaused(!isPaused)} className="text-sm text-blue-600 hover:underline">
            {isPaused ? 'Resume' : 'Pause'}
          </button>
          <button onClick={handleExit} className="text-sm text-blue-600 hover:underline">
            Back
          </button>
        </div>
      </div>
      <div className="text-right text-sm mb-2">
        <span className="score-chip">Score {score}</span>
        <span className="streak-chip">Streak {streak}</span>
        <span className="streak-chip">Best {bestStreak}</span>
      </div>
      <div className="text-sm text-gray-300 mb-1">Expected: {expected}</div>
      <div className="text-sm text-gray-300 mb-3">Progress: {progress}</div>
      <div className="h-2 rounded-full bg-gray-900 overflow-hidden mb-4">
        <div style={{ width: `${deckPercent}%` }} className="h-full bg-gradient-to-r from-blue-500 via-cyan-500 to-indigo-500" />
      </div>

      <div className="card-face mb-4">
        <div className="card-deck">
          {playingCards.map((c, index) => (
            <div key={`${card?.id}-${index}`} className="playing-card" style={{ color: c.color }}>
              {c.rank}{c.suit}
            </div>
          ))}
        </div>
        <div className="timer-number">{Math.max(0, Math.ceil(timeLeft))}</div>
      </div>

      <div className="h-2 rounded-full bg-gray-900 overflow-hidden mb-4">
        <div style={{ width: `${percent}%` }} className="h-full bg-gradient-to-r from-green-400 to-yellow-500" />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4 action-group">
        <button
          className="py-3 raise-btn rounded-lg text-lg font-bold disabled:opacity-60"
          onClick={() => choose('raise')}
          disabled={answered}
        >
          RAISE
        </button>
        <button
          className="py-3 fold-btn rounded-lg text-lg font-bold disabled:opacity-60"
          onClick={() => choose('fold')}
          disabled={answered}
        >
          FOLD
        </button>
      </div>

      {feedback && (
        <div className={`text-center py-2 ${lastAction === 'raise' ? 'text-green-700' : 'text-red-700'}`}>
          {feedback}
        </div>
      )}

      <div className="text-xs text-gray-500">Auto selects wrong when timer hits zero.</div>
    </div>
  )
}

export default Flashcard

import { useState } from 'react'
import './App.css'
import RangeGrid from './features/ranges/components/RangeGrid'
import Flashcard from './features/drill/components/Flashcard'
import rangeData from './data/ranges/gto-4bb-200bb.json'

type Seat = 'UTG' | 'UTG+1' | 'UTG+2' | 'MP' | 'LJ' | 'HJ' | 'CO' | 'BTN' | 'SB'

const seats: Seat[] = ['UTG', 'UTG+1', 'UTG+2', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB']

const seatPercentMap: Record<Seat, string> = {
  UTG: '13%',
  'UTG+1': '15%',
  'UTG+2': '17.5%',
  MP: '20%',
  LJ: '24.5%',
  HJ: '27.5%',
  CO: '35%',
  BTN: '47%',
  SB: '40%',
}

type Mode = 'range' | 'drill-select' | 'drill' | 'stats'

type DrillSeat = Seat | 'All'

function App() {
  const [seat, setSeat] = useState<Seat>('UTG')
  const [mode, setMode] = useState<Mode>('range')
  const [drillSeat, setDrillSeat] = useState<DrillSeat>('UTG')

  const openPercent = seatPercentMap[seat]

  const openPercentFor = (seatName: Seat): string => seatPercentMap[seatName]

  const allSeatsHands = Array.from(new Set(seats.flatMap((s) => rangeData[s])))

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🎯 RFI Trainer</h1>
        <p>Professional preflop open-range drills for serious players.</p>
      </header>

      <nav className="mode-nav">
        <button
          className={mode === 'range' ? 'active' : ''}
          onClick={() => setMode('range')}
        >
          🗺 Range Viewer
        </button>
        <button
          className={mode === 'drill-select' || mode === 'drill' ? 'active' : ''}
          onClick={() => setMode('drill-select')}
        >
          🧠 Drill
        </button>
        <button
          className={mode === 'stats' ? 'active' : ''}
          onClick={() => setMode('stats')}
        >
          📊 Stats
        </button>
      </nav>

      {mode === 'range' && (
        <section className="range-panel">
          <h2>Range Viewer</h2>
          <div className="seat-grid">
            {seats.map((s) => (
              <button
                key={s}
                className={`seat-btn ${seat === s ? 'selected' : ''}`}
                onClick={() => setSeat(s)}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="mt-3">
            <strong>Seat:</strong> {seat} • <strong>Open rate:</strong> {openPercent} •{' '}
            <strong>Hands:</strong> {rangeData[seat].length}
          </div>

          <div className="mt-4">
            <RangeGrid raisedHands={rangeData[seat]} />
          </div>
        </section>
      )}

      {mode === 'drill-select' && (
        <section className="drill-panel">
          <h2>Select Seat for Drill</h2>
          <div className="seat-grid">
            <button
              className={`seat-btn ${drillSeat === 'All' ? 'selected' : ''}`}
              onClick={() => {
                setDrillSeat('All')
                setMode('drill')
              }}
            >
              🎲 Random Seats
            </button>
            {seats.map((s) => (
              <button
                key={s}
                className={`seat-btn ${drillSeat === s ? 'selected' : ''}`}
                onClick={() => {
                  setDrillSeat(s)
                  setMode('drill')
                }}
              >
                {s} ({openPercentFor(s)})
              </button>
            ))}
          </div>
        </section>
      )}

      {mode === 'drill' && (
        <section className="drill-panel">
          <h2>Drill Mode ({drillSeat})</h2>
          <Flashcard
            seat={drillSeat}
            range={drillSeat === 'All' ? allSeatsHands : rangeData[drillSeat as Seat]}
            allSeatRanges={rangeData}
            onExit={() => setMode('drill-select')}
          />
        </section>
      )}

      {mode === 'stats' && (
        <section className="range-panel">
          <h2>Position Statistics</h2>
          {(() => {
            const sessions = JSON.parse(localStorage.getItem('drillSessions') || '[]')
            const seatStats: Record<string, { sessions: number; accuracies: number[]; avgAccuracy: number; trend: 'improving' | 'declining' | 'stable' }> = {}
            seats.forEach(s => {
              const seatSessions = sessions.filter((sess: any) => sess.seat === s)
              if (seatSessions.length > 0) {
                const accuracies = seatSessions.map((sess: any) => sess.accuracy)
                const avgAccuracy = accuracies.reduce((a: number, b: number) => a + b, 0) / accuracies.length
                let trend: 'improving' | 'declining' | 'stable' = 'stable'
                if (accuracies.length > 1) {
                  const firstHalf = accuracies.slice(0, Math.floor(accuracies.length / 2))
                  const secondHalf = accuracies.slice(Math.floor(accuracies.length / 2))
                  const firstAvg = firstHalf.reduce((a: number, b: number) => a + b, 0) / firstHalf.length
                  const secondAvg = secondHalf.reduce((a: number, b: number) => a + b, 0) / secondHalf.length
                  if (secondAvg > firstAvg + 5) trend = 'improving'
                  else if (firstAvg > secondAvg + 5) trend = 'declining'
                }
                seatStats[s] = { sessions: seatSessions.length, accuracies, avgAccuracy, trend }
              }
            })
            const sortedSeats = Object.entries(seatStats).sort(([, a], [, b]) => a.avgAccuracy - b.avgAccuracy)
            return (
              <div className="space-y-4">
                {sortedSeats.map(([seatName, stats]) => (
                  <div key={seatName} className={`p-4 border rounded ${stats.avgAccuracy < 70 ? 'border-red-500' : stats.avgAccuracy > 90 ? 'border-green-500' : 'border-gray-500'}`}>
                    <div className="flex justify-between items-center">
                      <strong>{seatName}</strong>
                      <span className={`px-2 py-1 rounded text-sm ${stats.trend === 'improving' ? 'bg-green-200' : stats.trend === 'declining' ? 'bg-red-200' : 'bg-gray-200'}`}>
                        {stats.trend}
                      </span>
                    </div>
                    <p>Sessions: {stats.sessions} | Avg Accuracy: {stats.avgAccuracy.toFixed(1)}%</p>
                  </div>
                ))}
                <button onClick={() => { localStorage.removeItem('drillSessions'); window.location.reload() }} className="w-full py-3 bg-red-600 text-white rounded-lg font-bold">
                  Clear Stats
                </button>
              </div>
            )
          })()}
        </section>
      )}
    </div>
  )
}

export default App

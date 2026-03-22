import React from 'react'

interface RangeGridProps {
  raisedHands: string[]
}

const RangeGrid: React.FC<RangeGridProps> = ({ raisedHands }) => {
  const ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']

  const getHand = (i: number, j: number): string => {
    if (i === j) return ranks[i] + ranks[i]
    if (i < j) return ranks[i] + ranks[j] + 's'
    return ranks[i] + ranks[j] + 'o'
  }

  const isRaise = (hand: string): boolean => raisedHands.includes(hand)

  return (
    <div className="range-grid-wrapper p-1">
      <table className="range-grid-table">
        <tbody>
          {ranks.map((_, i) => (
            <tr key={i}>
              {ranks.map((_, j) => {
                const hand = getHand(i, j)
                const actionClass = isRaise(hand) ? 'raise' : 'fold'
                return (
                  <td key={j} className={actionClass} title={hand}>
                    {hand}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default RangeGrid

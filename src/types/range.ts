export type Seat = 'UTG' | 'UTG+1' | 'UTG+2' | 'MP' | 'LJ' | 'HJ' | 'CO' | 'BTN' | 'SB';

export type Action = 'raise' | 'fold';

export interface HandEntry {
  hand: string;
  action: Action;
}

export interface SeatRange {
  seat: Seat;
  hands: HandEntry[];
}

export interface MatrixCell {
  row: number;
  col: number;
  hand: string;
  action: Action;
}
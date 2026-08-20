export interface Participant {
  id: string;
  name: string;
  category: string;
  hasWon: boolean;
}

export interface PrizeWinner {
  id: string;
  name: string;
  drawnAt: number;
}

export interface Prize {
  id: string;
  name: string;
  targetCategory: string; // "Any" or specific category
  isDrawn: boolean;
  winnerId: string | null;
  winnerName: string | null;
  drawnAt: number | null;
  winners?: PrizeWinner[];
}

export interface Level {
  id: string;
  name: string;
  description: string;
  monthlyFee: number;
  minimumContribution: number;
}

export type LevelValues = Omit<Level, "id">;

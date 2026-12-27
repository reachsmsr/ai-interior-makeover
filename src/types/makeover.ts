export type BudgetTier = "student" | "mid" | "luxury";

export type RoomStyleId =
  | "warm-minimal"
  | "japandi"
  | "boho-cozy"
  | "modern-industrial"
  | "cyber-lofi";

export interface RoomAuditScore {
  label: string;
  score: number;
  note: string;
}

export interface ActionItem {
  id: string;
  category: "keep" | "move" | "buy";
  title: string;
  reason: string;
  estimatedCost: string;
  renterSafe: boolean;
  pinterestQuery: string;
}

export interface MakeoverResult {
  id: string;
  roomName: string;
  beforeImage: string;
  afterImage: string;
  styleLabel: string;
  renterMode: boolean;
  budgetTier: BudgetTier;
  summary: string;
  overallScoreBefore: number;
  overallScoreAfter: number;
  auditScores: RoomAuditScore[];
  diagnosis: string[];
  currentPalette: string[];
  recommendedPalette: string[];
  actionPlan: ActionItem[];
  imageGenerationPrompt?: string;
  createdAt: string;
}

export interface SampleRoom {
  id: string;
  name: string;
  tag: string;
  beforeImage: string;
  afterImage: string;
  defaultStyle: RoomStyleId;
  defaultBudget: BudgetTier;
  result?: Omit<MakeoverResult, "id" | "createdAt">;
}

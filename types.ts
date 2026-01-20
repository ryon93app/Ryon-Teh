
export enum AppTab {
  DASHBOARD = 'dashboard',
  INVENTORY = 'inventory',
  CALENDAR = 'calendar',
  CLOSINGS = 'closings',
  ASSISTANT = 'assistant'
}

export type ContactRole = 'Owner' | 'Buyer' | 'Tenant';

export interface DailyActions {
  calls: number;
  viewings: number;
  ads: number;
  newListings: number;
}

export interface Listing {
  id: string;
  refCode: string;
  owner: string; 
  role: ContactRole;
  property: string;
  address: string;
  askPrice: number;
  value: number;
  type: 'Sale' | 'Rent';
  createdAt: string;
  // Technical Specs
  buildUp?: string;
  landSize?: string;
  amp?: string;
}

export interface Closing extends Listing {
  closingDate: string;
}

export interface DailyRecord {
  date: string; 
  score: number;
  actions: DailyActions;
}

export interface MissionSnapshot {
  id: string;
  name: string;
  timestamp: string;
  data: {
    pipeline: Listing[];
    closings: Closing[];
    history: Record<string, DailyRecord>;
  };
}

export interface AppState {
  dailyActions: DailyActions;
  history: Record<string, DailyRecord>;
  pipeline: Listing[];
  closings: Closing[];
  targetGoal: number;
}

export interface AiNextStep {
  priorityListingName: string;
  reason: string;
  suggestedAction: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  text: string;
}

export interface AiPerformanceInsight {
  summary: string;
  tips: {
    title: string;
    description: string;
    impact: 'High' | 'Medium' | 'Low';
  }[];
  marketOutlook: string;
  nextAction?: AiNextStep;
}

export type TaskType = 'auto' | 'personal' | 'software' | 'business' | 'marketing' | 'financial';

export interface Risk {
  risk: string;
  mitigation: string;
}

export interface FormattedResult {
  detectedType: TaskType;
  taskName: string;
  summary: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW';
  estimatedComplexity?: 'Simple' | 'Moderate' | 'Complex';
  // New realism indicators
  vaguenessLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  confidenceLevelOfRequirements?: 'HIGH' | 'MEDIUM' | 'LOW';
  executiveSummary?: {
    problemStatement: string;
    immediateActions: string[];
    timeline: string;
    owners: string[];
  };
  timePhasedPlan?: {
    phase1: { name: string; description: string; timeline: string; owners: string[] };
    phase2: { name: string; description: string; timeline: string; owners: string[] };
    phase3: { name: string; description: string; timeline: string; owners: string[] };
  };
  functionalRequirements?: { 
    id: string; 
    title: string; 
    description: string; 
    acceptanceCriteria: string[]; 
    acceptanceCriteriaConfidence?: 'HIGH' | 'MEDIUM' | 'LOW' | 'UNDEFINED';
  }[];
  technicalRequirements?: { id: string; title: string; description: string }[];
  userStories?: { id: string; persona: string; action: string; benefit: string }[];
  questionsForStakeholder?: { id: string; question: string; context: string; options: string[] }[];
  assumptions?: string[];
  outOfScope?: string[];
  dependencies?: string[];
  // Personal plan fields
  budget?: { 
    total: number; 
    currency: string; 
    categories: any[]; 
    remaining?: number;
  };
  executionSteps?: { 
    id: string; 
    action: string; 
    details: string; 
    location?: string; 
    tips?: string[]; 
    completed: boolean;
  }[];
  constraints?: string[];
  checkpoints?: string[];
  timeline?: string;
  unclearPoints?: { id: string; issue: string; impact: string; suggestedResolution: string }[];
  risks?: Risk[];
  resources?: {
    time: {
      available: 'HIGH' | 'MEDIUM' | 'LOW';
      dailyCommitment: 'HIGH' | 'MEDIUM' | 'LOW';
      weeklyHours: number;
    };
    support?: {
      accountability: 'HIGH' | 'MEDIUM' | 'LOW';
      professionalHelp: 'HIGH' | 'MEDIUM' | 'LOW';
      tools: string[];
    };
    environment?: {
      home: 'HOME_GYM' | 'OUTDOOR' | 'GYM' | 'MIXED';
      equipment: 'FULL_GYM' | 'BASIC' | 'MINIMAL' | 'BODYWEIGHT_ONLY';
    };
    budgetFlexibility?: {
      canAdjust: boolean;
      emergencyFund: number;
      monthlyBuffer: number;
    };
  };
  motivation?: {
    primaryDriver: 'HEALTH' | 'APPEARANCE' | 'PERFORMANCE' | 'SOCIAL' | 'STRESS_RELIEF';
    intrinsicVsExtrinsic: 'INTRINSIC' | 'EXTRINSIC' | 'MIXED';
    rewardSystem: ['MILESTONES', 'MONETARY', 'SOCIAL_RECOGNITION', 'HABIT_TRACKING'];
  };
  lifestyle?: {
    currentActivity: 'SEDENTARY' | 'LIGHTLY_ACTIVE' | 'MODERATELY_ACTIVE' | 'VERY_ACTIVE' | 'ATHLETIC' | 'PROFESSIONAL_DEMANDING';
    sleepPattern: 'EARLY_BIRD' | 'NIGHT_OWL' | 'INTERMITTENT' | 'CONSISTENT';
    workSchedule: 'FLEXIBLE' | 'FIXED' | 'IRREGULAR' | 'SHIFT_WORK' | 'REMOTE';
    dietaryRestrictions: ['NONE', 'VEGETARIAN', 'VEGAN', 'KETO', 'PALEO', 'GLUTEN_FREE', 'DAIRY_FREE', 'HALAL', 'KOSHER'];
  };
  barriers?: {
    time: 'HIGH' | 'MEDIUM' | 'LOW';
    energy: 'HIGH' | 'MEDIUM' | 'LOW';
    motivation: 'HIGH' | 'MEDIUM' | 'LOW';
    knowledge: 'HIGH' | 'MEDIUM' | 'LOW';
    social: 'HIGH' | 'MEDIUM' | 'LOW';
    financial: 'HIGH' | 'MEDIUM' | 'LOW';
    physical: 'HIGH' | 'MEDIUM' | 'LOW';
  };
  adaptability?: {
    planType: 'RIGID' | 'FLEXIBLE' | 'ADAPTIVE';
    adjustmentFrequency: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'QUARTERLY';
    contingencyPlans: ['HOME_WORKOUTS', 'GYM_ALTERNATIVES', 'OUTDOOR_ACTIVITIES'];
  };
  successMetrics?: {
    healthMarkers: ['WEIGHT', 'BODY_FAT', 'MUSCLE_GAIN', 'ENDURANCE', 'FLEXIBILITY', 'BLOOD_PRESSURE'];
    performanceIndicators: ['CONSISTENCY', 'PROGRESS_RATE', 'STRENGTH_GAINS', 'SKILL_ACQUISITION'];
    qualityOfLife: ['ENERGY_LEVELS', 'SLEEP_QUALITY', 'STRESS_LEVELS', 'SOCIAL_CONNECTION', 'WORK_LIFE_BALANCE'];
  };
  review?: {
    frequency: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'QUARTERLY';
    adjustmentTriggers: ['PLATEAU', 'INJURY', 'LIFE_CHANGES', 'SEASONAL_CHANGES'];
    supportSystem: ['COACH', 'APP_TRACKING', 'COMMUNITY', 'ACCOUNTABILITY_PARTNER'];
  };
  implicitExpectations?: string[];
}

export interface SavedNote {
  id: string;
  detectedType: TaskType;
  taskName: string;
  summary: string;
  rawInput: string;
  createdAt: string;
  result: FormattedResult;
}

export interface SOPStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  owner?: string; // Responsible role/person (optional, not displayed in UI to match web)
  estimatedDuration: number;
  tips: string[];
  completed: boolean;
}

export interface SOP {
  id: string;
  name: string;
  summary: string;
  totalDuration: number;
  steps: SOPStep[];
  createdAt: string;
}

export type SOPStatus = 'scheduled' | 'in-progress' | 'completed' | 'archived';

export interface SOPReminder {
  stepId: string;
  scheduledTime: string;
  triggered: boolean;
  snoozedUntil?: string;
  notificationId?: string;
}

export interface SavedSOP extends SOP {
  startTime: string;
  status: SOPStatus;
  currentStepIndex: number;
  reminders: SOPReminder[];
}

export interface BlameProofDocs {
  paperTrailEmail: string;
  actionPlan: {
    immediateActions: string[];
    shortTermActions: string[];
    longTermActions: string[];
    blockers?: { blocker: string; mitigation: string }[];
  };
  timelineTracker: { timestamp: string; event: string; actor: string }[];
  meetingAgenda?: {
    title: string;
    duration: string;
    items: { topic: string; duration: string; owner: string }[];
    preparation: string[];
  };
  context?: {
    issue: string;
    urgency: 'low' | 'medium' | 'high' | 'critical';
    stakeholders: string[];
    timeline: string;
  };
}

export interface MeetingMinutes {
  title: string;
  date: string;
  attendees: string[];
  actionItems: {
    id: string;
    task: string;
    owner: string;
    deadline: string;
    priority: 'high' | 'medium' | 'low';
  }[];
  decisions: string[];
  discussionPoints: {
    topic: string;
    summary: string;
    participants?: string[];
  }[];
  nextSteps: string[];
}

export interface Usage {
  isPro: boolean;
  used: number;
  limit: number;
  remaining: number;
}

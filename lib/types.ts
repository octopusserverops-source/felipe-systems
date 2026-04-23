export type AgentStatus = "online" | "idle" | "running" | "done" | "error";
export type CronStatus = "ok" | "failed" | "paused" | "running";

export interface Agent {
  id: string;
  name: string;
  description: string;
  status: AgentStatus;
  currentTask: string;
  lastAction?: string;
  updatedAt: string;
}

export interface CronJob {
  id: string;
  name: string;
  schedule: string;
  lastRun: string;
  status: CronStatus;
  result?: string;
}

export interface SurfSession {
  date: string;
  time: string;
  location: string;
  duration?: string;
  notes: string;
  type: "training" | "free_surf" | "lesson";
  intensity?: "low" | "medium" | "high";
  boardUsed?: string;
}

export interface SurfTraining {
  sessions: SurfSession[];
  nextSession: string;
  goals: string[];
  samuelNotes?: string;
}

export interface MadalenaRecord {
  date: string;
  time: string;
  type: "ida" | "volta";
  transport?: string;
  notes?: string;
}

export interface MoneyMetrics {
  openrouterCostToday: number;
  openrouterCostMonth: number;
  openrouterLimit: number;
  youtubeSubs?: number;
  youtubeViews?: number;
  youtubeRevenue?: number;
  templatesSold?: number;
  templatesRevenue?: number;
}

export interface YoutubePipeline {
  currentAction: string;
  niche: string;
  channelName: string;
  pendingTasks: string[];
  lastVideoDate?: string;
  nextAction: string;
}

export interface UpcomingEvent {
  date: string;
  title: string;
  type: "family" | "surf" | "youtube" | "personal";
}

export interface SystemState {
  updatedAt: string;
  agents: Agent[];
  cronJobs: CronJob[];
  surf: SurfTraining;
  madalena: MadalenaRecord[];
  money: MoneyMetrics;
  youtube: YoutubePipeline;
  upcomingEvents: UpcomingEvent[];
}

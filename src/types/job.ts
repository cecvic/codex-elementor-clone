export type JobStatus = "queued" | "running" | "completed" | "failed";

export interface JobState {
  id: string;
  url: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  error?: string;
  artifacts: {
    screenshot?: string;
    elementorJson?: string;
    styles?: string;
    layout?: string;
    blocks?: string;
    publish?: string;
  };
}

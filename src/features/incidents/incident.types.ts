export type Priority = "low" | "medium" | "high";
export type Status = "open" | "in_progress" | "resolved";

export type Incident = {
  id: string;
  title: string;
  description?: string | undefined;
  priority: Priority;
  status: Status;
  createdAt: string;
};

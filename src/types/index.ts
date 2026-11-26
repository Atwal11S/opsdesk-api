export type Incident = {
  id: string;
  title: string;
  description?: string;
  priority: "low" | "medium" | "high";
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
};
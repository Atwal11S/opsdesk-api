export type Incident = {
  id: string;
  title: string;
  description?: string | undefined;
  priority: "low" | "medium" | "high";
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
};
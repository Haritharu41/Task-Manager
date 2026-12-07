// the three statuses Java accepts
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

// BEST PRACTICE: one shared list and one shared label map, not a copy in each component
export const TASK_STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done'
};

export interface Subtask {
  id?: number; // optional: a new subtask has no id yet
  title: string;
  isDone: boolean;
}

// what Java returns
export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  assignee: string;
  subtasks: Subtask[];
}

// what we send to Java when we create or update (no id: the id comes from the URL or the database)
export interface TaskPayload {
  title: string;
  description: string;
  assignee: string;
  status: TaskStatus;
  subtasks: Subtask[];
}

// the three statuses Java accepts
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface Subtask {
  id?: number; // optional: a new subtask has no id yet
  title: string;
  isDone: boolean;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  assignee: string;
  subtasks: Subtask[];
}

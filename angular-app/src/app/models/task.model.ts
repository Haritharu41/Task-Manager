// the three statuses Java accepts
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export const TASK_STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done'
};

export interface Subtask {
  id?: number;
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
  createdBy?: string;
  subtasks: Subtask[];
}

export interface TaskPayload {
  title: string;
  description: string;
  assignee: string;
  status: TaskStatus;
  subtasks: Subtask[];
}

import { Component, OnInit } from '@angular/core';

import { Task } from '../../models/task.model';
import { TaskService } from '../../services/task.service';

@Component({
  selector: 'app-task-list',
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.css']
})
export class TaskListComponent implements OnInit {
  tasks: Task[] = [];
  loading = true;
  errorMessage = '';
  selectedTask: Task | null = null; // used in the next step
  deletingTaskId: number | null = null;
  taskPendingDeletion: Task | null = null;

  constructor(private taskService: TaskService) {}

  // runs once when the component is shown, like a controller method for the page
  ngOnInit(): void {
    this.loadTasks();
  }

  loadTasks(): void {
    this.loading = true;
    this.errorMessage = '';

    this.taskService.getTasks().subscribe({
      next: (tasks) => {
        this.tasks = tasks;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Could not load tasks. Is the Java API running?';
        this.loading = false;
      }
    });

  }

  // used in the next step
  onTaskSelected(task: Task): void {
    this.selectedTask = task;
  }

  onTaskDeleteRequested(task: Task): void {
    if (this.deletingTaskId !== null) {
      return;
    }

    this.taskPendingDeletion = task;
  }

  cancelDelete(): void {
    this.taskPendingDeletion = null;
  }

  confirmDelete(): void {
    const task = this.taskPendingDeletion;
    if (!task) {
      return;
    }

    this.deletingTaskId = task.id;
    this.errorMessage = '';

    this.taskService.deleteTask(task.id).subscribe({
      next: () => {
        this.tasks = this.tasks.filter(currentTask => currentTask.id !== task.id);
        if (this.selectedTask?.id === task.id) {
          this.selectedTask = null;
        }
        this.taskPendingDeletion = null;
        this.deletingTaskId = null;
      },
      error: () => {
        this.errorMessage = `Could not delete "${task.title}". Please try again.`;
        this.taskPendingDeletion = null;
        this.deletingTaskId = null;
      }
    });
  }


  trackById(index: number, task: Task): number {
    return task.id;
  }
}

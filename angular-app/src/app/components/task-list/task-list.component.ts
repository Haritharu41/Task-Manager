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
    // NOT BEST PRACTICE: we subscribe by hand because it is easy to follow. Many Angular
    // projects use the async pipe in the template instead (tasks$ | async). HttpClient
    // completes after one answer, so we do not need to unsubscribe here.
  }

  // used in the next step
  onTaskSelected(task: Task): void {
    this.selectedTask = task;
  }

  // BEST PRACTICE: trackBy lets Angular update only the changed items when the list reloads
  trackById(index: number, task: Task): number {
    return task.id;
  }
}

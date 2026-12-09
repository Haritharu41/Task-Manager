import { Component, OnInit,OnDestroy } from '@angular/core';

import { Task } from '../../models/task.model';
import { TaskService } from '../../services/task.service';
import { FormControl } from '@angular/forms';
import { EMPTY, of, Subject } from 'rxjs';
import {
  catchError, debounceTime, distinctUntilChanged, map,
  startWith, switchMap, takeUntil, tap
} from 'rxjs/operators';

@Component({
  selector: 'app-task-list',
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.css']
})
export class TaskListComponent implements OnInit, OnDestroy {
  tasks: Task[] = [];
  loading = true;
  errorMessage = '';
  selectedTask: Task | null = null; // used in the next step
  deletingTaskId: number | null = null;
  taskPendingDeletion: Task | null = null;
  searchControl = new FormControl('');
  private destroy$ = new Subject<void>()

  constructor(private taskService: TaskService) {
      console.log('TaskList constructor');
  }

  // runs once when the component is shown, like a controller method for the page
  ngOnInit(): void {
    console.log('TaskListComponent.ngOnInit()');
  this.searchControl.valueChanges.pipe(
    startWith(''),                       // first load, empty search
    map(q => (q ?? '').trim()),
    debounceTime(300),
    distinctUntilChanged(),
    tap(() => {
      this.loading = true;
      this.errorMessage = '';
    }),
    switchMap(q =>
      this.taskService.getTasks(q).pipe(
        catchError(() => {
          this.errorMessage = 'Could not load tasks. Is the Java API running?';
          this.loading = false;
          return EMPTY;                  // keep the stream alive, keep old list
        })
      )
    ),
    takeUntil(this.destroy$)             // stops the stream when the page is left
  ).subscribe(tasks => {
    this.tasks = tasks;
    this.loading = false;
  });
}

ngOnDestroy(): void {
  this.destroy$.next();
  this.destroy$.complete();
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

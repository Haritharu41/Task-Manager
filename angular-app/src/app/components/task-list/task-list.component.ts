import { Component, OnInit, OnDestroy } from '@angular/core';

import { STATUS_LABELS, TASK_STATUSES, Task, TaskStatus } from '../../models/task.model';
import { TaskService } from '../../services/task.service';
import { FormControl } from '@angular/forms';
import { EMPTY, Subject } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, map, startWith, switchMap, takeUntil, tap } from 'rxjs/operators';
import { AuthService } from 'src/app/services/auth.service';

@Component({
  selector: 'app-task-list',
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.css']
})
export class TaskListComponent implements OnInit, OnDestroy {
  tasks: Task[] = [];
  loading = true;
  errorMessage = '';
  selectedTask: Task | null = null;
  deletingTaskId: number | null = null;
  taskPendingDeletion: Task | null = null;
  searchControl = new FormControl('');
  statusControl = new FormControl('ALL');
  statuses = TASK_STATUSES;
  statusLabels = STATUS_LABELS;
  private destroy$ = new Subject<void>();

  constructor(private taskService: TaskService, private auth: AuthService) {}

  ngOnInit(): void {
    this.searchControl.valueChanges.pipe(
      startWith(''),
      map(query => (query ?? '').trim()),
      debounceTime(300),
      distinctUntilChanged(),
      tap(() => {
        this.loading = true;
        this.errorMessage = '';
      }),
      switchMap(query => this.taskService.getTasks(query).pipe(
        catchError(() => {
          this.errorMessage = 'Could not load tasks. Is the Java API running?';
          this.loading = false;
          return EMPTY;
        })
      )),
      takeUntil(this.destroy$)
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

    this.taskService.getTasks((this.searchControl.value ?? '').trim()).subscribe({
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

  get filteredTasks(): Task[] {
    const status = this.statusControl.value as 'ALL' | TaskStatus;

    if (status === 'ALL') {
      return this.tasks;
    }

    return this.tasks.filter(task => task.status === status);
  }

  clearFilters(): void {
    this.searchControl.setValue('');
    this.statusControl.setValue('ALL');
  }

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


get canDelete(): boolean {
  return this.auth.hasRole(['admin']);
}
  trackById(index: number, task: Task): number {
    return task.id;
  }
}

import { Component, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import {
  STATUS_LABELS,
  Subtask,
  TASK_STATUSES,
  TaskPayload,
} from '../../models/task.model';
import { TaskService } from '../../services/task.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-task-form',
  templateUrl: './task-form.component.html',
  styleUrls: ['./task-form.component.css'],
})
export class TaskFormComponent implements OnInit {
  form: FormGroup;
  taskId: number | null = null; // null = create mode, a number = edit mode

  loading = false;
  loadFailed = false;
  saving = false;
  errorMessage = '';

  statuses = TASK_STATUSES;
  statusLabels = STATUS_LABELS;
  isViewMode = false; // true if the user is only viewing the task, not editing it

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private taskService: TaskService,
    private auth: AuthService
  ) {
    // The limits match the database columns and the Java validation.
    // Validators.pattern(/\S/) means: at least one character that is not a space.
    this.form = this.fb.group({
      title: [
        '',
        [
          Validators.required,
          Validators.pattern(/\S/),
          Validators.maxLength(200),
        ],
      ],
      description: ['', Validators.maxLength(2000)],
      assignee: ['', Validators.maxLength(100)],
      status: ['TODO'],
      subtasks: this.fb.array([]), // the dynamic rows, empty at the start
    });
  }

  // shortcuts used by the template
  get title() {
    return this.form.get('title');
  }

  get subtasks(): FormArray {
    return this.form.get('subtasks') as FormArray;
  }

  ngOnInit(): void {
    // the URL /tasks/5/edit has an id, the URL /tasks/new has none
    const id = this.route.snapshot.paramMap.get('id');
    const mode = this.route.snapshot.data['mode'];
    this.isViewMode = mode === 'view';

    if (id !== null) {
      this.taskId = Number(id);
      this.loadTask(this.taskId);
    }
  }

  // ---- subtask rows ----

  addSubtask(): void {
    this.subtasks.push(this.createSubtaskGroup());
  }

  removeSubtask(index: number): void {
    this.subtasks.removeAt(index);
  }

  // one row = one small form group. It is filled when we edit an existing subtask.
  private createSubtaskGroup(subtask?: Subtask): FormGroup {
    return this.fb.group({
      title: [
        subtask ? subtask.title : '',
        [
          Validators.required,
          Validators.pattern(/\S/),
          Validators.maxLength(200),
        ],
      ],
      isDone: [subtask ? subtask.isDone : false],
    });
  }

  // ---- edit mode: load the task and fill the form ----

  private loadTask(id: number): void {
    this.loading = true;

    this.taskService.getTask(id).subscribe({
      next: (task) => {
        if (!this.auth.canViewTask(task)) {
          this.router.navigate(['/unauthorized'], { replaceUrl: true });
          return;
        }

        // patchValue fills the simple fields
        this.form.patchValue({
          title: task.title,
          description: task.description,
          assignee: task.assignee,
          status: task.status,
        });
        // the FormArray needs one group per subtask
        task.subtasks.forEach((subtask) =>
          this.subtasks.push(this.createSubtaskGroup(subtask))
        );

        if (this.isViewMode) {
          this.form.disable(); // all controls become read-only
        }
        this.loading = false;
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage = this.getErrorMessage(err);
        this.loadFailed = true; // hide the form: saving a task that did not load makes no sense
        this.loading = false;
      },
    });
  }

  // ---- save ----

  save(): void {
    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched(); // shows the messages under every wrong field
      return; // BEST PRACTICE: do not call the API with data we already know is wrong
    }

    this.saving = true;
    const payload: TaskPayload = this.form.value; // in Angular 13 forms are untyped, so this is any

    const request$ =
      this.taskId === null
        ? this.taskService.createTask(payload)
        : this.taskService.updateTask(this.taskId, payload);

    request$.subscribe({
      next: (task) => {
        if (this.taskId === null) {
          const user = this.auth.getUser();
          if (user) {
            this.auth.setTaskOwner(task.id, user.email);
          }
        }
        this.router.navigate(['/tasks']); // back to the list
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage = this.getErrorMessage(err);
        this.saving = false;
      },
    });
  }

  // Java sends errors as {"error": "..."}, and Angular puts that body in err.error
  private getErrorMessage(err: HttpErrorResponse): string {
    return (
      err.error?.error ??
      'Could not reach the API. Is the Java service running?'
    );
  }
}

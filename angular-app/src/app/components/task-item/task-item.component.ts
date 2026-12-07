import { Component, EventEmitter, Input, Output } from '@angular/core';

import { Task, TaskStatus } from '../../models/task.model';

@Component({
  selector: 'app-task-item',
  templateUrl: './task-item.component.html',
  styleUrls: ['./task-item.component.css']
})
export class TaskItemComponent {
  // data comes IN from the parent. The ! tells TypeScript: the parent always sets it.
  @Input() task!: Task;

  // events go OUT to the parent
  @Output() selected = new EventEmitter<Task>();

  statusLabels: Record<TaskStatus, string> = {
    TODO: 'To Do',
    IN_PROGRESS: 'In Progress',
    DONE: 'Done'
  };

  onClick(): void {
    this.selected.emit(this.task); // tell the parent which task was clicked
  }
}

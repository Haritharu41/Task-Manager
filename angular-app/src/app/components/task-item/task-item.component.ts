import { Component, EventEmitter, Input, Output } from '@angular/core';

import { STATUS_LABELS, Task } from '../../models/task.model';

@Component({
  selector: 'app-task-item',
  templateUrl: './task-item.component.html',
  styleUrls: ['./task-item.component.css']
})
export class TaskItemComponent {
  @Input() task!: Task;
  @Output() selected = new EventEmitter<Task>();

  statusLabels = STATUS_LABELS;

  onClick(): void {
    this.selected.emit(this.task);
  }
}

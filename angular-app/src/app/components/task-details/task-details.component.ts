import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TaskService } from 'src/app/services/task.service';
import { Task } from '../../models/task.model';

@Component({
  selector: 'app-task-details',
  templateUrl: './task-details.component.html',
  styleUrls: ['./task-details.component.css']
})
export class TaskDetailsComponent implements OnInit {
   task?: Task;

  constructor(
    private route: ActivatedRoute,
    private taskService: TaskService
  ) {}

  ngOnInit() {
    this.route.queryParamMap.subscribe(params => {
      const id = params.get('id');
      console.log('TaskDetailsComponent: id =', id);
     if (id) {
      this.taskService.getTask(+id).subscribe(t => this.task = t);
    }

    });
  }

  get doneCount(): number {
    return this.task?.subtasks?.filter(s => s.isDone).length ?? 0;
  }

}

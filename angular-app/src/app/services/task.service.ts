import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Task, TaskPayload } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly apiUrl = '/api/tasks';

  constructor(private http: HttpClient) {}

  // GET /api/tasks
  getTasks(q:string=''): Observable<Task[]> {
    let params = new HttpParams();
  if (q.trim()) {
    params = params.set('q', q.trim());
  }

    return this.http.get<Task[]>(this.apiUrl, { params});
  }

  // GET /api/tasks/{id}
  getTask(id: number): Observable<Task> {
    return this.http.get<Task>(`${this.apiUrl}/${id}`);
  }

  // POST /api/tasks
  createTask(task: TaskPayload): Observable<Task> {
    return this.http.post<Task>(this.apiUrl, task);
  }

  // PUT /api/tasks/{id}: Go replaces the task and all its subtasks
  updateTask(id: number, task: TaskPayload): Observable<Task> {
    return this.http.put<Task>(`${this.apiUrl}/${id}`, task);
  }

  // DELETE /api/tasks/{id}
  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Task } from '../models/task.model';

@Injectable({ providedIn: 'root' }) // one shared instance for the whole app
export class TaskService {
  private readonly apiUrl = '/api/tasks'; // relative URL, the dev proxy sends it to Java

  // Angular gives us HttpClient automatically. This is dependency injection,
  // the same idea as Laravel's service container.
  constructor(private http: HttpClient) {}

  // GET /api/tasks
  getTasks(): Observable<Task[]> {
    return this.http.get<Task[]>(this.apiUrl);
  }
}

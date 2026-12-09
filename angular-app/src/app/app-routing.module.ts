import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { TaskListComponent } from './components/task-list/task-list.component';
import { TaskFormComponent } from './components/task-form/task-form.component';
import { TaskDetailsComponent } from './components/task-details/task-details.component';
import { AuthGuard } from './guards/auth.guard';
import { LoginComponent } from './pages/login/login.component';

const routes: Routes = [
  { path: '', redirectTo: 'tasks', pathMatch: 'full' },
  {
    path: 'tasks',
    canActivate: [AuthGuard],                 // prefix('tasks')
    children: [
      { path: '', component: TaskListComponent },              // /tasks
      { path: 'new', component: TaskFormComponent },           // /tasks/new
      { path: 'edit/:id', component: TaskFormComponent },      // /tasks/edit/5
      { path: 'view/:id', component: TaskFormComponent , data: { mode: 'view' }},   // /tasks/view/5
      { path: 'delete/:id', component: TaskDetailsComponent ,}, // /tasks/delete/5
    ],
  },
  { path: 'login', component: LoginComponent },
  { path: '**', redirectTo: 'tasks' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}

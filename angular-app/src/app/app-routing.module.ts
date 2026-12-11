import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { TaskListComponent } from './components/task-list/task-list.component';
import { TaskFormComponent } from './components/task-form/task-form.component';
import { TaskDetailsComponent } from './components/task-details/task-details.component';
import { AuthGuard } from './guards/auth.guard';
import { LoginComponent } from './pages/login/login.component';
import { RoleGuard } from './guards/role.guard';
import { UnauthorizeComponent } from './components/unauthorize/unauthorize.component';

const routes: Routes = [
  { path: '', redirectTo: 'tasks', pathMatch: 'full' },
  {
    path: 'tasks',
    canActivate: [AuthGuard],
    canActivateChild: [RoleGuard],
    data:{roles: ['admin', 'user']}  ,  // prefix('tasks')

    children: [
      { path: '', component: TaskListComponent },              // /tasks
      { path: 'new', component: TaskFormComponent },           // /tasks/new
      { path: 'edit/:id', component: TaskFormComponent, data: { roles: 'admin' } },      // /tasks/edit/5
      { path: 'view/:id', component: TaskFormComponent , data: { mode: 'view' }},   // /tasks/view/5
      // { path: 'delete/:id', component: TaskDetailsComponent , data: { roles: 'admin' }}, // /tasks/delete/5
    ],
  },
  { path: 'login', component: LoginComponent },
  { path: 'unauthorized', component: UnauthorizeComponent },
  { path: '**', redirectTo: 'tasks' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}

import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { TaskListComponent } from './components/task-list/task-list.component';
import { TaskItemComponent } from './components/task-item/task-item.component';
import { TaskFormComponent } from './components/task-form/task-form.component';
import { TaskDetailsComponent } from './components/task-details/task-details.component';
import { DeleteConfirmationModalComponent } from './components/delete-confirmation-modal/delete-confirmation-modal.component';
import { LoginComponent } from './pages/login/login.component';
import { UnauthorizeComponent } from './components/unauthorize/unauthorize.component';

@NgModule({
  declarations: [AppComponent, TaskListComponent, TaskItemComponent, TaskFormComponent, TaskDetailsComponent, DeleteConfirmationModalComponent, LoginComponent, UnauthorizeComponent],
  imports: [BrowserModule, HttpClientModule, ReactiveFormsModule, AppRoutingModule, FormsModule],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule {}

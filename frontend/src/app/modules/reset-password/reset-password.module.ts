import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ResetPasswordComponent } from './reset-password.component';
import { ResetPasswordRoutingModule } from './reset-password-routing.module';
import { ReactiveFormsModule } from '@angular/forms';
import { WidgetsModule } from "../../proqcure/partials/content/widgets/widgets.module";
import { ModalsModule } from "../../proqcure/partials/layout/modals/modals.module";



@NgModule({
  declarations: [
    ResetPasswordComponent
  ],
  imports: [
    CommonModule,
    ResetPasswordRoutingModule,
    ReactiveFormsModule,
    WidgetsModule,
    ModalsModule
  ]
})
export class ResetPasswordModule { }

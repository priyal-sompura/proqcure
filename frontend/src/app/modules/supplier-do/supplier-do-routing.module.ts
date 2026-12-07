import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { SupplierDoComponent } from './supplier-do.component';
import { SupplierDoFormComponent } from './supplier-do-form/supplier-do-form.component';

const routes: Routes = [
  { path: ':id/delivery-form', component: SupplierDoFormComponent },
  { path: '', component: SupplierDoComponent },

];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
  })
export class SupplierDoRoutingModule { }  
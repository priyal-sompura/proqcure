import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MaterialrequisitionComponent } from './materialrequisition.component';
import { AddMaterialrequisitionComponent } from './add-materialrequisition/add-materialrequisition.component';

const routes: Routes = [
  {
    path: '',
    component: MaterialrequisitionComponent,
  },
  {
    path: 'add',
    component: AddMaterialrequisitionComponent,
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MaterialrequisitionRoutingModule { }
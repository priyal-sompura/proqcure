import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BoqComponent } from './boq.component';
import { AddBoqComponent } from './add-boq/add-boq.component';


const routes: Routes = [
  {
    path: '',
    component: BoqComponent,

  },
  {
    path: 'add',
    component: AddBoqComponent,
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BoqRoutingModule { }

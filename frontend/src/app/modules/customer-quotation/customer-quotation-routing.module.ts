import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CustomerQuotationComponent } from './customer-quotation.component';


const routes: Routes = [
  {
    path: '',
    component: CustomerQuotationComponent,
  },
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CustomerQuotationRoutingModule { }

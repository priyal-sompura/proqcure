import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DeliveryInvoiceComponent } from './delivery-invoice.component';

const routes: Routes = [
  {
    path: '',
    component: DeliveryInvoiceComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DeliveryInvoiceRoutingModule { }

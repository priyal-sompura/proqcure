import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SupplierInvoiceComponent } from './supplier-invoice.component';
import { CreateInvoiceComponent } from './create-invoice/create-invoice.component';


const routes: Routes = [
  
  { path: ':id/create-invoice', component: CreateInvoiceComponent },
  {
    path: '',
    component: SupplierInvoiceComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SupplierInvoiceRoutingModule { }

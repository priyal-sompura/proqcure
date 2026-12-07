import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CustomerInvoiceComponent } from './customer-invoice.component';
import { InvoicePrintComponent } from './invoice-print/invoice-print.component';
import { ArtifactGuard } from '../auth/services/artifact.guard';

const routes: Routes = [
  {
    path: '',
    component: CustomerInvoiceComponent,
    data: { parent: 'delivery-invoice', childern: 'invoice-approval' },
    canActivate: [ArtifactGuard],
  },
  {
    path: 'invoice-print/:id',
    component: InvoicePrintComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CustomerInvoiceRoutingModule { }

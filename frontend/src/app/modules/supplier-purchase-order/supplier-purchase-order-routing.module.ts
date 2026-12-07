import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SupplierPurchaseOrderComponent } from './supplier-purchase-order.component';
import { SupplierDoFormComponent } from '../supplier-do/supplier-do-form/supplier-do-form.component';
import { CreateInvoiceComponent } from '../supplier-invoice/create-invoice/create-invoice.component';

const routes: Routes = [
  {
    path: '',
    component: SupplierPurchaseOrderComponent,
  },
  {
    path: ':id/delivery-form',
    component: SupplierDoFormComponent,
    data: {
      title: 'Create Delivery Order',
      slug: 'Delivery Order',
      Breadcrumbs:'Home',
      url:`/purchase-Orders`
    }
  },
  {
    path: ':id/create-invocie',
    component: CreateInvoiceComponent,
    data: {
      title: 'Create Invocie',
      slug: 'Create Invocie',
      Breadcrumbs:'Home',
      url:`/purchase-Orders`
    }
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SupplierPurchaseOrderRoutingModule { }

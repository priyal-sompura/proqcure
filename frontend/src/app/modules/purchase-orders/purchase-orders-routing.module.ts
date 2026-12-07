import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PurchaseOrdersComponent } from './purchase-orders.component'; 
import { AddPurchaseOrdersComponent } from './add-purchase-orders/add-purchase-orders.component';


const routes: Routes = [
  {
    path: '',
    component: PurchaseOrdersComponent,
  },
  {
    path: 'add',
    component: AddPurchaseOrdersComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class PurchaseOrdersRoutingModule { }

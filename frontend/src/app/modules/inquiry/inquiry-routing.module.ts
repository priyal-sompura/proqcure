import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InquiryComponent } from './inquiry.component';
import { AddInquiryComponent } from './add-inquiry/add-inquiry.component';
import { QuotationComponent } from './quotation/quotation.component';
import { PriceComparisionComponent } from './price-comparision/price-comparision.component';
import { CustomerPoComponent } from './customer-po/customer-po.component';


const routes: Routes = [
  {
    path: '',
    component: InquiryComponent,
  },
  {
    path: 'add',
    component: AddInquiryComponent,
  },
  {
    path: ':id/add',
    component: AddInquiryComponent,
  },
  {
    path: ':id/quotation',
    component: QuotationComponent,
  },
  {
    path: ':id/PriceComparison',
    component: PriceComparisionComponent,
    data: {
      title: 'Price Comparison',
      slug: 'inquiry',
      Breadcrumbs:'inquiry',
      url:`/inquiry`
    }
  },
  {
    path: 'po',
    component: CustomerPoComponent,
  },
  {
    path: ':id/Purchase-order',
    component: CustomerPoComponent,
  },
  {
    path: 'Purchase-order/:id',
    component: CustomerPoComponent,
  },
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class InquiryRoutingModule { }
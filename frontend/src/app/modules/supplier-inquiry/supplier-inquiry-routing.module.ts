import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SupplierInquiryComponent } from './supplier-inquiry.component';
import { AddInquiryComponent } from './add-inquiry/add-inquiry.component';
import { QuotationComponent } from './quotation/quotation.component';
import { ArtifactGuard } from '../auth/services/artifact.guard';

const routes: Routes = [
  {
    path: '',
    component: SupplierInquiryComponent,
    data: {childern:'supplier-inquiry'},
    canActivate: [ArtifactGuard],
  },
  {
    path: 'quotation',
    component: AddInquiryComponent,
    data: {childern:'quotation'},
    canActivate: [ArtifactGuard],
  },
  {
    path: ':id/quotation',
    component: QuotationComponent,
    canActivate: [ArtifactGuard],
    data: {
      title: 'Quotation',
      slug: 'Home',
      Breadcrumbs:'Home',
      url:`/supplier-inquiry`,
      childern:'quotation'
    }
  },
  {
    path: 'revised-quotation/:id',
    component: QuotationComponent,
    canActivate: [ArtifactGuard],
    data: {
      title: 'Revised Quotation',
      slug: 'Home',
      Breadcrumbs:'Home',
      url:`/supplier-inquiry/quotation`,
      childern:'quotation'
    }
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SupplierInquiryRoutingModule { }

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupplierInvoiceComponent } from './supplier-invoice.component';
import { SupplierInvoiceRoutingModule } from './supplier-invoice-routing.module';
import { CreateInvoiceComponent } from './create-invoice/create-invoice.component';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { NgxPaginationModule } from 'ngx-pagination';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { ReactiveFormsModule } from '@angular/forms';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { Select2Module } from 'ng-select2-component';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";



@NgModule({
  declarations: [
    SupplierInvoiceComponent,
    CreateInvoiceComponent
  ],
  imports: [
    SupplierInvoiceRoutingModule,
    CommonModule,
    NgxPaginationModule,
    PaginationModule,
    SharedModule,
    ReactiveFormsModule,
    NgbTooltipModule,
    Select2Module,
    SearchComponent
]
})
export class SupplierInvoiceModule { }

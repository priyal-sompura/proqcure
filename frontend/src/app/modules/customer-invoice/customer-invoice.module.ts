import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomerInvoiceComponent } from './customer-invoice.component';
import { CustomerInvoiceRoutingModule } from './customer-invoice-routing.module';
import { ReactiveFormsModule } from '@angular/forms';
import { ModalsModule } from 'src/app/proqcure/partials';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { NgxPaginationModule } from 'ngx-pagination';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { InvoicePrintComponent } from './invoice-print/invoice-print.component';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";


@NgModule({
  declarations: [
    CustomerInvoiceComponent,
    InvoicePrintComponent
  ],
  imports: [
    CommonModule,
    CustomerInvoiceRoutingModule,
    ReactiveFormsModule,
    ModalsModule,
    PaginationModule,
    NgxPaginationModule,
    NgbTooltipModule,
    SharedModule,
    SearchComponent
]
})
export class CustomerInvoiceModule { }

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DeliveryInvoiceRoutingModule } from './delivery-invoice-routing.module';
import { ReactiveFormsModule } from '@angular/forms';
import { ModalsModule } from 'src/app/proqcure/partials';
import { DeliveryInvoiceComponent } from './delivery-invoice.component';
import { PaginationModule } from "../../proqcure/kt/components/pagination/pagination.module";
import { NgxPaginationModule } from 'ngx-pagination';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { Select2Module } from 'ng-select2-component';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";



@NgModule({
    declarations: [DeliveryInvoiceComponent],
    imports: [
    CommonModule,
    DeliveryInvoiceRoutingModule,
    ReactiveFormsModule,
    ModalsModule,
    PaginationModule,
    NgxPaginationModule,
    NgbTooltipModule,
    Select2Module,
    SharedModule,
    SearchComponent
]
})
export class DeliveryInvoiceModule { }

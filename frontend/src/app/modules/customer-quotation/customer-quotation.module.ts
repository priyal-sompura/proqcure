import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomerQuotationRoutingModule } from './customer-quotation-routing.module';
import { CustomerQuotationComponent } from './customer-quotation.component';
import { NgxPaginationModule } from 'ngx-pagination';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { ModalsModule } from 'src/app/proqcure/partials';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { FilterModalComponent } from 'src/app/proqcure/partials/layout/modals/filter-modal/filter-modal.component';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Select2Module } from 'ng-select2-component';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";


@NgModule({
  declarations: [CustomerQuotationComponent],
  imports: [
    CommonModule,
    CustomerQuotationRoutingModule,
    NgxPaginationModule,
    PaginationModule,
    ModalsModule,
    FilterModalComponent,
    ReactiveFormsModule,
    FormsModule,
    InlineSVGModule,
    NgbTooltip,
    Select2Module,
    SearchComponent
]
})
export class CustomerQuotationModule { }

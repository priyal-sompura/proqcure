import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InquiryRoutingModule } from './inquiry-routing.module';
import { InquiryComponent } from './inquiry.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AddInquiryComponent } from './add-inquiry/add-inquiry.component';
import { Select2Module } from 'ng-select2-component';
import { NgxPaginationModule } from 'ngx-pagination';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { ModalsModule } from 'src/app/proqcure/partials';
import { QuotationComponent } from './quotation/quotation.component';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { PriceComparisionComponent } from './price-comparision/price-comparision.component';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { CustomerPoComponent } from './customer-po/customer-po.component';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";


@NgModule({
  declarations: [
    InquiryComponent,
    AddInquiryComponent,
    QuotationComponent,
    PriceComparisionComponent,
    CustomerPoComponent
  ],
  imports: [
    CommonModule,
    InquiryRoutingModule,
    FormsModule,
    Select2Module,
    PaginationModule,
    NgxPaginationModule,
    ModalsModule,
    ReactiveFormsModule,
    CKEditorModule,
    NgbTooltipModule,
    SharedModule,
    SearchComponent
],
})
export class InquiryModule { }

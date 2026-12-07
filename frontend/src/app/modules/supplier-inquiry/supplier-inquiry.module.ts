import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupplierInquiryComponent } from './supplier-inquiry.component';
import { SupplierInquiryRoutingModule } from './supplier-inquiry-routing.module';
import { AddInquiryComponent } from './add-inquiry/add-inquiry.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { NgxPaginationModule } from 'ngx-pagination';
import { QuotationComponent } from './quotation/quotation.component';
import { ModalsModule } from 'src/app/proqcure/partials';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import { Select2Module } from 'ng-select2-component';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";



@NgModule({
  declarations: [
    SupplierInquiryComponent,
    AddInquiryComponent,
    QuotationComponent,
  ],
  imports: [
    CommonModule,
    SupplierInquiryRoutingModule,
    ReactiveFormsModule,
    FormsModule,
    PaginationModule,
    NgbTooltipModule,
    Select2Module,
    ModalsModule,
    NgxPaginationModule,
    CKEditorModule,
    SharedModule,
    SearchComponent
]
})
export class SupplierInquiryModule { }

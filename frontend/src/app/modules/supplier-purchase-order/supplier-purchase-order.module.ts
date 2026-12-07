import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupplierPurchaseOrderComponent } from './supplier-purchase-order.component';
import { SupplierPurchaseOrderRoutingModule } from './supplier-purchase-order-routing.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Select2Module } from 'ng-select2-component';
import { ModalsModule } from 'src/app/proqcure/partials';
import { NgxPaginationModule } from 'ngx-pagination';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";



@NgModule({
  declarations: [
    SupplierPurchaseOrderComponent,
  ],
  imports: [
    CommonModule,
    SupplierPurchaseOrderRoutingModule,
    ReactiveFormsModule,
    FormsModule,
    NgbTooltipModule,
    Select2Module,
    ModalsModule,
    NgxPaginationModule,
    PaginationModule,
    CKEditorModule,
    SharedModule,
    SearchComponent
]
})
export class SupplierPurchaseOrderModule { }

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PurchaseOrdersRoutingModule } from './purchase-orders-routing.module';
import { PurchaseOrdersComponent } from './purchase-orders.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ModalsModule } from 'src/app/proqcure/partials';
import { Select2Module } from 'ng-select2-component';
import { AddPurchaseOrdersComponent } from './add-purchase-orders/add-purchase-orders.component';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { NgxPaginationModule } from 'ngx-pagination';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { FilterModalComponent } from 'src/app/proqcure/partials/layout/modals/filter-modal/filter-modal.component';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";


@NgModule({
    declarations: [
        PurchaseOrdersComponent,
        AddPurchaseOrdersComponent,
    ],
    imports: [
    CommonModule,
    PurchaseOrdersRoutingModule,
    FormsModule,
    Select2Module,
    ReactiveFormsModule,
    ModalsModule,
    PaginationModule,
    NgxPaginationModule,
    NgbTooltipModule,
    FilterModalComponent,
    ReactiveFormsModule,
    FormsModule,
    InlineSVGModule,
    SearchComponent
]
})
export class PurchaseOrdersModule { }

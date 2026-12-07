import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupplierDoComponent } from './supplier-do.component';
import { SupplierDoRoutingModule } from './supplier-do-routing.module';
import { PaginationModule } from "../../proqcure/kt/components/pagination/pagination.module";
import { NgxPaginationModule } from 'ngx-pagination';
import { SupplierDoFormComponent } from './supplier-do-form/supplier-do-form.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";


@NgModule({
    declarations: [
        SupplierDoComponent,
        SupplierDoFormComponent
    ],
    imports: [
    CommonModule,
    SharedModule,
    SupplierDoRoutingModule,
    PaginationModule,
    NgxPaginationModule,
    ReactiveFormsModule,
    NgbTooltipModule,
    FormsModule,
    SearchComponent
]
})
export class SupplierDoModule { }

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { AddSupplierRoutingModule } from './add-supplier-routing.module';
import { PaginationModule } from "../../proqcure/kt/components/pagination/pagination.module";
import {ModalsModule,} from'src/app/proqcure/partials';
import { Select2Module } from 'ng-select2-component';
import { AddSupplierComponent } from './add-supplier.component';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";
import { NgxPaginationModule } from 'ngx-pagination';

@NgModule({
  declarations: [AddSupplierComponent],
  imports: [
    CommonModule,
    AddSupplierRoutingModule,
    ReactiveFormsModule,
    ModalsModule,
    Select2Module,
    PaginationModule,
    NgxPaginationModule,
    ModalsModule,
    SearchComponent
]
})
export class AddSupplierModule { }

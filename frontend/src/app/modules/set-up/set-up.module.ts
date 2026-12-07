import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DropdownMenusModule, ModalsModule, WidgetsModule } from '../../proqcure/partials';
import { SetUpRoutingModule } from './set-up-routing.module';
import { SetUpComponent } from './set-up.component';
import { DesignationComponent } from './designation/designation.component';
import { DepartmentComponent } from './department/department.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { WorkAddressComponent } from './work-address/work-address.component';
import { MemberTypeComponent } from './member-type/member-type.component';
import { NgxPaginationModule } from 'ngx-pagination';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { TaxClassComponent } from './tax-class/tax-class.component';
import { ProductSpecificationComponent } from './product-specification/product-specification.component';
import { Select2Module } from 'ng-select2-component';
import { CurrencyConvertorComponent } from './currency-convertor/currency-convertor.component';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';

@NgModule({
  declarations: [
    SetUpComponent,
    DesignationComponent,
    DepartmentComponent,
    WorkAddressComponent,
    MemberTypeComponent,
    TaxClassComponent,
    ProductSpecificationComponent,
    CurrencyConvertorComponent
  ],
  imports: [
    CommonModule,
    SetUpRoutingModule,
    InlineSVGModule,
    FormsModule,
    ReactiveFormsModule,
    DropdownMenusModule,
    WidgetsModule,
    ModalsModule,
    PaginationModule,
    NgxPaginationModule,
    Select2Module,
    NgbModule,
    SearchComponent
  ],
})
export class SetUpModule { }

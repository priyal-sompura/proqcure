import { NgModule } from '@angular/core';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { OrganizationComponent } from './organization.component';
import { OrganizationRoutingModule } from './organization-routing.module';
import { CommonModule, DatePipe } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { CardsModule, ModalsModule } from 'src/app/proqcure/partials';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { Select2Module } from 'ng-select2-component';
import { NgxPaginationModule } from 'ngx-pagination';
import { SupplierOverviewComponent } from './supplier-overview/supplier-overview.component';
import { CustomerOverviewComponent } from './customer-overview/customer-overview.component';
import { DocumentsComponent } from './documents/documents.component';


@NgModule({
  declarations: [
    OrganizationComponent,
    SupplierOverviewComponent,
    CustomerOverviewComponent,
    DocumentsComponent

  ],
  imports: [
    CommonModule,
    OrganizationRoutingModule,
    InlineSVGModule,
    ModalsModule,
    NgxPaginationModule,
    ReactiveFormsModule,
    PaginationModule,
    Select2Module,
    CardsModule
  ],
  providers: [DatePipe],
})
export class OrganizationModule { }

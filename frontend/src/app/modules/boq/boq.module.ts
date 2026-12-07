import { NO_ERRORS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BoqRoutingModule } from './boq-routing.module';
import { BoqComponent } from './boq.component';
import { ModalsModule } from 'src/app/proqcure/partials';
import { AddBoqComponent } from './add-boq/add-boq.component';
import { Select2Module } from 'ng-select2-component';
import { NgxPaginationModule } from 'ngx-pagination';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';

@NgModule({
  schemas: [NO_ERRORS_SCHEMA],
  declarations: [
    BoqComponent,
    AddBoqComponent,
  ],
  imports: [
    CommonModule,
    BoqRoutingModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    Select2Module,
    PaginationModule,
    ModalsModule,
    NgxPaginationModule,
    NgbTooltipModule,
    SharedModule,
    SearchComponent
  ],
})
export class BoqModule { }



import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MemberRoutingModule } from './member-routing.module';
import { MemberComponent } from './member.component';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { CardsModule, DropdownMenusModule, ModalsModule, WidgetsModule } from 'src/app/proqcure/partials';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';
import { WorkComponent } from './work/work.component';
import { PersonalComponent } from './personal/personal.component';
import { DetailsComponent } from './details/details.component';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { Select2Module } from 'ng-select2-component';
import { FilterModalComponent } from 'src/app/proqcure/partials/layout/modals/filter-modal/filter-modal.component';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';

@NgModule({
  declarations: [
    MemberComponent,
    WorkComponent,
    PersonalComponent,
    DetailsComponent,
  ],
  imports: [
    CommonModule,
    MemberRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    InlineSVGModule,
    ModalsModule,
    NgxPaginationModule,
    DropdownMenusModule,
    WidgetsModule,
    CardsModule,
    PaginationModule,
    FilterModalComponent,
    Select2Module,
    NgbTooltipModule
  ]
})
export class MemberModule { }

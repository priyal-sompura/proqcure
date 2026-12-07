import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { ModalsModule } from 'src/app/proqcure/partials';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';
import { AccessibilityComponent } from './accessibility.component';
import { AccessibilityRoutingModule } from './accessibility-routing.module';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';


@NgModule({
  declarations: [
    AccessibilityComponent
  ],
  imports: [
    CommonModule,
    AccessibilityRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    InlineSVGModule,
    ModalsModule,
    NgxPaginationModule,
    NgbTooltipModule,
    PaginationModule,
    SearchComponent
  ]
})
export class AccessibilityModule { }

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProjectsRoutingModule } from './projects-routing.module';
import { ProjectsComponent } from './projects.component';
import { ReactiveFormsModule } from '@angular/forms';
import { ModalsModule } from 'src/app/proqcure/partials';
import { Select2Module } from 'ng-select2-component';
import { NgxPaginationModule } from 'ngx-pagination';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";

@NgModule({
  declarations: [
    ProjectsComponent,
  ],
  imports: [
    CommonModule,
    ProjectsRoutingModule,
    ReactiveFormsModule,
    ModalsModule,
    Select2Module,
    PaginationModule,
    NgxPaginationModule,
    NgbTooltipModule,
    SearchComponent
]
})
export class ProjectsModule { }

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialrequisitionRoutingModule } from './materialrequisition-routing.module';
import { MaterialrequisitionComponent } from './materialrequisition.component';
import { ReactiveFormsModule } from '@angular/forms';
import { ModalsModule } from 'src/app/proqcure/partials';
import { Select2, Select2Module } from 'ng-select2-component';
import { AddMaterialrequisitionComponent } from './add-materialrequisition/add-materialrequisition.component';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { NgxPaginationModule } from 'ngx-pagination';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";
@NgModule({
    declarations: [
        MaterialrequisitionComponent,
        AddMaterialrequisitionComponent
    ],
    imports: [
    CommonModule,
    MaterialrequisitionRoutingModule,
    ReactiveFormsModule,
    ModalsModule,
    Select2Module,
    PaginationModule,
    NgxPaginationModule,
    NgbTooltipModule,
    SharedModule,
    SearchComponent
]
})
export class MaterialrequisitionModule { }

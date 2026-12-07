import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CatlogRoutingModule } from './catlog-routing.module';
import { ProductComponent } from './product/product.component';
import { AddProductComponent } from './add-product/add-product.component';
import { CategoriesComponent } from './categories/categories.component';
import { NgxPaginationModule } from 'ngx-pagination';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Select2Module } from 'ng-select2-component';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import { ModalsModule } from 'src/app/proqcure/partials';
import { SharedModule } from 'src/app/proqcure/shared/shared.module';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { SearchComponent } from "../../proqcure/kt/components/search/search.component";

@NgModule({
  declarations: [
    ProductComponent,
    AddProductComponent,
    CategoriesComponent
  ],
  imports: [
    CommonModule,
    CatlogRoutingModule,
    NgxPaginationModule,
    PaginationModule,
    ReactiveFormsModule,
    FormsModule,
    Select2Module,
    CKEditorModule,
    NgbTooltipModule,
    SharedModule,
    ModalsModule,
    SearchComponent
]
})
export class CatlogModule { }

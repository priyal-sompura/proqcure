import { NgModule } from '@angular/core';
import { SuggestionsComponent } from './suggestions.component';
import { SuggestionsRoutingModule } from './suggestions-routing.module';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import { NgxPaginationModule } from 'ngx-pagination';
import { PaginationModule } from 'src/app/proqcure/kt/components/pagination/pagination.module';


@NgModule({
  declarations: [
    SuggestionsComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SuggestionsRoutingModule,
    NgxPaginationModule,
    FormsModule,
    CKEditorModule,
    PaginationModule
  ]
})
export class SuggestionsModule { }  

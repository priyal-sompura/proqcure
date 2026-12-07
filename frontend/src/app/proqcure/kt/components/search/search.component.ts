import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OrganizationService } from 'src/app/modules/common/services/organization.service';
@Component({
  selector: 'app-search',
  templateUrl: './search.component.html',
  styleUrls: ['./search.component.scss'],
  standalone: true,
  imports:[CommonModule,SearchComponent,FormsModule,ReactiveFormsModule]
})
export class SearchComponent  implements OnInit {
  @Output() buttonClicked = new EventEmitter<SearchComponent>();
  @Input()name: string = '';
  searchText: string = '';
  TextContant:any = 'Search'
  placeholderText: string = 'Search';
  removesearch: any;
  constructor(
    private organizationService: OrganizationService,
  ) {
    this.organizationService.getSearchText().subscribe({
      next: (value:any) => {
        if (value = `reset`){
          this.clearSearch()
        }
      }
    });
  }
  ngOnInit() {
    if(this.name){
      this.placeholderText = this.name ? `Search ${this.name}` : 'Search';
    }
  }
  onButtonClick() {
    this.buttonClicked.emit(this);
  }
  search() {
  }
  clearSearch(){
    this.searchText = ''
  }
}

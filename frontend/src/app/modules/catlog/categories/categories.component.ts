import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CategoriesService } from '../../common/services/categories.service';
import { OrganizationService } from '../../common/services/organization.service';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { Router } from '@angular/router';
import { PaginationService } from '../../common/services/pagination.service';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';

@Component({
  selector: 'app-category',
  templateUrl: './categories.component.html',
})
export class CategoriesComponent implements OnInit {
  categories: any;
  offset: any;
  nextPage: any;
  previousPage: any;
  page: any = 1;
  userAccess: any;
  userSubscribe: any;
  limit: any;
  itemsPerPage: any = 20;
  isDescending: boolean = false;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.categories?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.categories?.count)
  }
  categoriesForm: any;
  searchText: any | undefined;
  newstatus: any[] = [
    { value: 1, label: 'Published' },
    { value: 2, label: 'Scheduled' },
    { value: 3, label: 'Unpublished' }
  ];
  orgSubscribe: any;
  clickedItems: any= [{
    id:0,
    name:'Categories'
  }] ;


  constructor(
    private alert: AlertService,
    private categoriesservice: CategoriesService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private paginationService: PaginationService,
    private organizationService: OrganizationService,
  ) {
    this.updateData = this.updateData.bind(this);
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.ngOnInit();
    });
  }

  ngOnInit() {
    this.getcategories();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  getcategories(params?:any) {
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    let item
    if(params){
      item = `parent_id=${params}`
    }else{
      item = undefined
    }
    this.categoriesservice.getCategories(undefined,undefined,undefined,undefined,item).subscribe({
      next: (value) => {
      this.page = 1;
      const queryString = value?.next?.split('?')[1];
      const queryParams = new URLSearchParams(queryString);
      this.limit = queryParams.get('limit') ?? 20;
      this.offset = queryParams.get('offset');
      this.nextPage = value.next;
      this.previousPage = value.previous;
      this.categories = value;
      this.cdr.detectChanges();
    },
    error(err) {
    },
  })
  }

  async onItemClick(item: any, index?: any) {
    const exists = this.clickedItems?.some((clickedItem: any) => clickedItem.id === item.id);
    if (!exists) {
      this.clickedItems.push({ id: item.id, name: item.name });
    }
    if (index !== undefined && this.clickedItems.length > 1) {
      this.clickedItems.splice(index + 1);
      this.cdr.detectChanges();
    }
    if (this.clickedItems.length > 0) {
      this.getcategories(this.clickedItems[this.clickedItems.length - 1].id);
    }
  }

  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText
    this.paginationService.resetPagination()
    let item
    if(this.clickedItems.length > 1){
      item = `parent_id=${this.clickedItems[this.clickedItems.length - 1].id}`
    }else{
      item = undefined
    }
    this.categoriesservice.getCategories(this.searchText,undefined,undefined,undefined,item).subscribe(
      (response) => {
        this.page = 1;
        const queryString = response?.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? 20;
        this.offset = queryParams.get('offset');
        this.nextPage = response.next;
        this.previousPage = response.previous;
        this.categories = response;
        this.cdr.detectChanges();
      },
      (error) => {
      }
    );
  }

  sortCandidate(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`;
    this.paginationService.resetPagination()
     let item;
     if (this.clickedItems.length > 1) {
       item = `parent_id=${this.clickedItems[this.clickedItems.length - 1].id}`;
     } else {
       item = undefined;
     }

    this.categoriesservice.getCategories(this.searchText, params, undefined, undefined, item).subscribe({
      next: (response: any) => {
        this.categories = response;
        this.page = 1;
        if (response?.next) {
          const queryString = response.next?.split('?')[1];
          const queryParams = new URLSearchParams(queryString);
          this.limit = queryParams.get('limit') ?? (response.count < 20 ? response.count : 20);
          this.nextPage = response.next;
          this.previousPage = response.previous;
        } else {
        this.limit = (response.count < 20 ? response.count : 20);
        this.nextPage = null;
        this.previousPage = null;
      }
      this.cdr.detectChanges();
  }
});

}


  updateData(value: any): void {
    this.categories = value;
    if (value) {
      this.nextPage = value.next;
      this.previousPage = value.previous;
      this.page = value.page;
      this.limit = value.limit;
      this.offset = value.offset;
    }
    this.cdr.detectChanges();
  }

}

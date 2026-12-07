import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { ProductService } from '../../common/services/product.service';
import { OrganizationService } from '../../common/services/organization.service';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ModalComponent } from 'src/app/proqcure/partials';
import { Router } from '@angular/router';
import { CategoriesService } from '../../common/services/categories.service';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../../common/services/pagination.service';

@Component({
  selector: 'app-product',
  templateUrl: './product.component.html',
  styleUrls: ['./product.component.scss'],
})
export class ProductComponent implements OnInit {
  overlay: any;
  newdrop: any = [
    { value: 1, label: 'All' },
    { value: 2, label: 'Draft' },
    { value: 3, label: 'Scheduled' },
    { value: 4, label: 'Active' },
    { value: 5, label: 'Inactive' }
  ]
  product: any;
  userAccess: any;
  userSubscribe: any;
  offset: any;
  nextPage: any;
  previousPage: any;
  page: any = 1;
  success: boolean = true;
  limit: any;
  organizations: any;
  edit = false;
  ProductviewForm: FormGroup;
  buttonpopvalue: boolean = false;
  currentCompanyData = localStorage.getItem('organization');
  compnay_Data = JSON.parse(this.currentCompanyData ? this.currentCompanyData : "");
  p: any = 1;
  searchText: any;
  itemsPerPage: any = 20;
  isDescending: boolean = false;
  selectedQuestions: any[] = [];
  @ViewChild('modal') private quemodalComponent: ModalComponent;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.product?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.product?.count)
  }
  categories: any;

  constructor(
    private fb: FormBuilder,
    private productservice: ProductService,
    private categoriesservice: CategoriesService,
    private cdr: ChangeDetectorRef,
    private organizationService: OrganizationService,
    private alert: AlertService,
    private router: Router,
    private paginationService: PaginationService

  ) {
    this.updateData = this.updateData.bind(this);
  }

  ngOnInit() {
    this.getproduct();
    this.getOrganizations();
    this.getcategories();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  getproduct(categoriesId?: any) {
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    let customParams: any
    if (this.compnay_Data.type == 2 && categoriesId) {
      customParams = `type=${this.compnay_Data.type}&category_id=${categoriesId}`
    } else {
      customParams = `type=${this.compnay_Data.type}`
    }
    this.productservice.getProduct(undefined, undefined, customParams).subscribe((data) => {
      this.product = data;
      this.page = 1;
      if (data?.next) {
        this.page = 1;
        const queryString = data.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? (data.count < 20 ? data.count : 20);
        this.offset = queryParams.get('offset');
        this.nextPage = data.next;
        this.previousPage = data.previous;
      } else {
        this.limit = (data.count < 20 ? data.count : 20)
      }
      this.cdr.detectChanges();
    })
  }
  catlist(item: any) {
    return item.join('\n');
  }

  getOrganizations() {
    const organizations: any = localStorage.getItem('organization');
    this.organizations = JSON.parse(organizations);
    this.buttonpopvalue = this.organizations.show_products_in_proqcure_mart;
    this.cdr.detectChanges();
  }

  updateorganizationview(body: any, id: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.organizationService.updateOrganizations(id, body).subscribe({
        next: (value) => {
          this.trigger();
          this.success = true;
          this.getOrganizations();
          resolve();
        },
        error: (err) => {
          this.success = false;
          reject(err);
        },
      });
    });
  }

  trigger() {
    this.organizationService.triggerEventOrg();
  }

  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText
    this.paginationService.resetPagination()
    let customParams: any = undefined
    if (this.compnay_Data.type == 2) {
      customParams = `type=2`
    } else {
      customParams = `type=1`
    }
    this.productservice.getProduct(this.searchText, undefined, customParams).subscribe({
      next: (response) => {
        this.product = response;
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
      }, error(err) {

      },
    })
  }

  convertToValueLabelArray(inputArray: any[], idKey: string, nameKey: string): any[] {
    const result: any = [];

    const processItem = (item: any, parentLabel: string = ''): void => {
      const label = `${parentLabel}${item[nameKey]} `;
      result.push({
        value: item[idKey],
        label: label.trim(),
      });

      if (item.children && item.children.length > 0) {
        item.children.forEach((child: any) => processItem(child, label));
      }
    };

    inputArray.forEach(item => processItem(item));
    return result;
  }

  getDiscount(item: any) {
    let adjustedUnitPrice = 0;
    if (item?.discount_type == 2) {
      const discount = (item?.price * item?.discount_value) / 100;
      adjustedUnitPrice = discount;
    } else if (item?.discount_type == 3) {
      adjustedUnitPrice = item?.discount_value;
    }
    return adjustedUnitPrice
  }

  getcategories() {
    this.categoriesservice.getCategories().subscribe((data: any) => {
      this.categories = this.convertToValueLabelArray(data.results, 'id', 'name');
      this.categories.splice(0, 0, {
        "value": "all",
        "label": "Select All"
      })

      this.cdr.detectChanges();
    });
  }

  getfilterProduct(projectId?: any) {
    if (projectId?.value === "all") {
      this.getproduct()
    } else {
      this.getproduct(projectId.value)
    }
  }
  openQue() {
    this.router.navigate(['/catlog/products/add']);
  }

  sortCandidate(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    let customParams: any = undefined
    if (this.compnay_Data.type == 2) {
      customParams = `type=2`
    } else {
      customParams = `type=1`
    }
    this.productservice.getProduct(undefined, params, customParams).subscribe({
      next: (response: any) => {
        this.product = response;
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
      },
      error: (error) => {
      }
    });
  }

  updateData(value: any): void {
    this.product = value;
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

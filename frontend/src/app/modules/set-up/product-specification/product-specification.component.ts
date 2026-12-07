import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SetUpService } from '../../common/services/set-up.service';
import { OrganizationService } from '../../common/services/organization.service';
import { AlertService } from '../../common/services/alert.service';
import { SweetAlertOptions } from 'sweetalert2';
import { ActivatedRoute } from '@angular/router';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../../common/services/pagination.service';

@Component({
  selector: 'app-product-specification',
  templateUrl: './product-specification.component.html',
})
export class ProductSpecificationComponent implements OnInit, OnDestroy {
  productAttributesForm: FormGroup;
  modalConfig: ModalConfig = {
    modalTitle: 'Product Specification',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.isHideSubmitButton(),
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.productattributes?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.productattributes?.count)
  }
  productattributes: any;
  isEdit: boolean = false;
  isView: boolean = false;
  productAttributesId: Number;
  p: any = 1;
  itemPerPage: any = 20;
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  orgSubscribe: any;
  searchText: any;
  userAccess: any;
  userSubscribe: any;
  isDescending: boolean = false;
  success: boolean = false;
  loginFormError: any;
  nextPage: any;
  offset: any;
  page: any = 1;
  limit: any;
  previousPage: any;

  constructor(
    private setupservice: SetUpService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private organizationService: OrganizationService,
    private alert: AlertService,
    private route: ActivatedRoute,
    private paginationService:PaginationService
  ) {
    this.updateData = this.updateData.bind(this);
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.ngOnInit();
    });
  }

  ngOnInit() {
    this.initForm();
    this.getproductattributes();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  initForm() {
    this.productAttributesForm = this.fb.group({
      organization: [this.currentOrgId, [Validators.required]],
      name: ['', [Validators.required]],
    });
    this.productAttributesForm.get('name')?.valueChanges.subscribe({
      next:(value:any)=> {
        this.loginFormError = false;
      },
  });
  }

  getproductattributes() {
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    this.setupservice.getProductSpecification().subscribe((data: any) => {
      this.productattributes = data;
      this.page = 1;
      this.offset = 0;
      if (data?.next) {
        const queryString = data.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? (data.count < 20 ? data.count : 20);
        this.nextPage = data.next;
        this.previousPage = data.previous;
      } else {
        this.limit = (data.count < 20 ? data.count : 20);
        this.nextPage = null;
        this.previousPage = null;
      }
      this.cdr.detectChanges();
    });
  }

  createproductattributes(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.createproductspecification(body).subscribe({
        next: (value) => {
          this.getproductattributes();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Product Specification created successfully'
          };
          this.alert.showAlert(options)
          resolve();
        },
        error: (err) => {
          this.success = false;
          this.loginFormError = err.error;
          reject(err); // Reject the promise if an error occurs
        },
      });
    });
  }

  updateproductattributes(body: any, id: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.updateproductspecification(body, id).subscribe({
        next: (value) => {
          this.getproductattributes();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Product Specification updated successfully'
          };
          this.alert.showAlert(options)
          resolve();
        },
        error: (err) => {
          this.success = false;
          this.loginFormError = err.error;
          reject(err); // Reject the promise if an error occurs
        },
      })
    });
  }

  isHideSubmitButton() {
    return this.isView;
  }

  async openModal(productAttributes: any = null, isViewOnly: boolean = false) {
    this.productAttributesForm.reset();
    this.loginFormError = null;
    this.isEdit = false;
    this.isView = isViewOnly;
    if (productAttributes) {
      this.productAttributesForm.patchValue(productAttributes);
      this.isEdit = true;
      this.productAttributesId = productAttributes.id;
    }
    await this.modalComponent.open();
  }

  search(searchComponent : SearchComponent) {
    this.searchText = searchComponent.searchText
    this.paginationService.resetPagination()
    this.setupservice.getProductSpecification(this.searchText).subscribe(
      (response) => {
        this.productattributes = response;
        this.page = 1;
        this.offset = 0;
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
      (error) => {
        console.error(error);
      }
    );
  }

  sortProductAttributes(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : ''; // Add a hyphen for descending order// Join the fields with commas
    let params = `${ordering}${fields}`
    this.setupservice.getProductSpecification(undefined, params).subscribe({
      next: (response) => {
        this.productattributes = response;
        this.page = 1;
        this.offset = 0;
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
        this.cdr.detectChanges()
      },
      error: (error) => {
      }
    });
  }

  delete(role: any, id?: any) {
    const options: SweetAlertOptions = {
      title: `Are you sure you want to delete ${role}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    };
    this.alert.showAlert(options).then(result => {
      if (result.isConfirmed) {
        this.setupservice.deleteProductSpecification(id).subscribe({
          next: (value) => {
            this.getproductattributes();
            const options: SweetAlertOptions = {
              toast: true,
              position: 'top',
              showConfirmButton: false,
              icon: 'success',
              timer: 5000,
              title: `Product Specification ${role} deleted successfully`
            };
            this.alert.showAlert(options)
          }, error: (err) => {
          },
        });
      }
    });
  }

  async submit() {
    this.success = false;
    this.productAttributesForm.get('organization')?.setValue(this.currentOrgId);
    if (this.productAttributesForm.status == "VALID") {
      if (this.isEdit) {
        try {
          await this.updateproductattributes(this.productAttributesForm.value, this.productAttributesId);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      } else {
        try {
          await this.createproductattributes(this.productAttributesForm.value);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      }
    }
    return false;
  }

  ngOnDestroy(): void {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }

  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.productattributes.count ? this.limit * event : this.productattributes.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.productattributes.count ? this.limit * (event - 1) : this.productattributes.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.productattributes.count ? this.limit * (event - 1) : this.productattributes.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.productattributes.count ? this.limit * (event) : this.productattributes.count;
    }
    this.page = event;
    return true;
  }

  getPaginationText(): string {
    const totalEntries = this.productattributes?.count;
    let startEntry: number;
    let endEntry: number;
    if (this.offset) {
      startEntry = parseInt(this.offset, 10) - parseInt(this.limit, 10) + 1;
      endEntry = parseInt(this.offset, 10);
      if (endEntry >= totalEntries) {
        if (startEntry < 1) {
          startEntry = 1;
          endEntry = Math.min(this.limit, totalEntries);
        } else {
          const offset: any = (parseInt(this.page) - 1) * parseInt(this.limit)
          startEntry = parseInt(offset) + 1;
        }
      }
    } else {
      startEntry = 1;
      endEntry = Math.min(this.limit, totalEntries);
    }
    return `Showing ${startEntry} to ${endEntry} of ${totalEntries} entries`;
  }

  getPagination(url: any) {
    this.organizationService.getPagination(url).subscribe({
      next: (value) => {
        this.productattributes = value;
        this.nextPage = value.next;
        this.previousPage = value.previous;
        this.cdr.detectChanges();
      },
    })
  }
  updateData(value: any): void {
    this.productattributes = value;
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


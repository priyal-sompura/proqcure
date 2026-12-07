import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SetUpService } from '../../common/services/set-up.service';
import { OrganizationService } from '../../common/services/organization.service';
import { AlertService } from '../../common/services/alert.service';
import { SweetAlertOptions } from 'sweetalert2';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../../common/services/pagination.service';


@Component({
  selector: 'app-tax-class',
  templateUrl: './tax-class.component.html',
})
export class TaxClassComponent implements OnInit {
  taxclassForm: FormGroup;
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  modalConfig: ModalConfig = {
    modalTitle: 'Tax Class',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.isHideSubmitButton(),
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.taxclass?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.taxclass?.count)
  }
  isView: boolean = false;
  taxclass: any;
  userAccess: any;
  loginFormError: any;
  orgSubscribe: any;
  isEdit: boolean;
  taxclassId: Number;
  page: any = 1;
  limit: any;
  isDescending: boolean = false;
  offset: any;
  nextPage: any;
  previousPage: any;
  sortingParams: any;
  searchText: any;
  p: any = 1;
  userSubscribe: any;
  success: boolean;
  overlay = false;
  newTaxClass: any[] = [
    { value: 1, label: 'Percentage' },
    { value: 2, label: 'Fixed' }
  ];
  taxclassValue: any;

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private setupservice: SetUpService,
    private organizationService: OrganizationService,
    private alert: AlertService,
    private paginationService:PaginationService
  ) {
    this.updateData = this.updateData.bind(this);
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.ngOnInit();
    });
  }

  ngOnInit() {
    this.initForm();
    this.gettaxclass();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  initForm() {
    this.taxclassForm = this.fb.group({
      organization: [this.currentOrgId, [Validators.required]],
      name: ['', [Validators.required]],
      type: ['', [Validators.required]],
      value: ['', [Validators.required]],
    });
    this.taxclassForm.get('name')?.valueChanges.subscribe({
      next: (value: any) => {
        this.loginFormError = false;
      },
    });
    this.taxclassForm.get('value')?.valueChanges.subscribe({
      next: (value: any) => {
        if(value < 0){
          this.taxclassForm.get('value')?.setValue('')
        }
      },
    });
  }

  async openModal(taxclass: any = null, isViewOnly: boolean = false) {
    this.taxclassForm.reset();
    this.cdr.detectChanges()
    this.loginFormError = null;
    this.isEdit = false;
    this.isView = isViewOnly;
    if (taxclass) {
      this.taxclassForm.patchValue(taxclass);
      this.isEdit = true;
      this.taxclassId = taxclass.id;
    }
    await this.modalComponent.open();
  }

  sortTaxClass(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    this.setupservice.gettaxclass(undefined, params).subscribe({
      next: (response) => {
        this.taxclass = response;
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
      error: (error) => {
      }
    });
  }

  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText
    this.paginationService.resetPagination()
    this.setupservice.gettaxclass(this.searchText).subscribe(
      (response) => {
        this.taxclass = response;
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

  gettaxclass() {
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    this.setupservice.gettaxclass().subscribe((data: any) => {
      this.taxclass = data;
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

  createtaxclass(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.createtaxclass(body).subscribe({
        next: (value) => {
          this.gettaxclass();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Tax Class created successfully'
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

  updatetaxclass(body: any, id: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.updatetaxclass(body, id).subscribe({
        next: (value) => {
          this.gettaxclass();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Tax Class updated successfully'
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
        this.setupservice.deletetaxclass(id).subscribe({
          next: (value) => {
            this.gettaxclass();
            const options: SweetAlertOptions = {
              toast: true,
              position: 'top',
              showConfirmButton: false,
              icon: 'success',
              timer: 5000,
              title: `Tax Class ${role} deleted successfully`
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
    this.taxclassForm.get('organization')?.setValue(this.currentOrgId);
    if (this.taxclassForm.status == "VALID") {
      if (this.isEdit) {
        try {
          await this.updatetaxclass(this.taxclassForm.value, this.taxclassId);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      } else {
        try {
          await this.createtaxclass(this.taxclassForm.value);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      }
    }
    this.cdr.detectChanges();
    this.taxclassForm.markAllAsTouched();
    return false;
  }

  isHideSubmitButton() {
    return this.isView;
  }

  ngOnDestroy(): void {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }

  updateData(value: any): void {
    this.taxclass = value;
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

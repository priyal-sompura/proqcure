import { ChangeDetectorRef, Component, OnDestroy, ViewChild } from '@angular/core';
import { SetUpService } from '../../common/services/set-up.service';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { OrganizationService } from '../../common/services/organization.service';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { PaginationComponent } from 'src/app/proqcure/kt/components/pagination/pagination.component';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../../common/services/pagination.service';


@Component({
  selector: 'app-work-address',
  templateUrl: './work-address.component.html',
})
export class WorkAddressComponent implements OnDestroy {
  addressForm: FormGroup;
  workAddressForm: FormGroup;
  modalConfig: ModalConfig = {
    modalTitle: 'Work-Address',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.isHideSubmitButton(),
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.workAddresses?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.workAddresses?.count)
  }
  workAddresses: any;
  isView: boolean = false;
  isEdit: boolean = false;
  workAddressId: Number;
  p: any = 1;
  itemsPerPage: any = 10;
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
    this.getworkaddress();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  initForm() {
    this.addressForm = this.fb.group({
      id: [],
      country: ['', Validators.required],
      state: ['', Validators.required],
      city: ['', Validators.required],
      postal_code: ['', Validators.required],
      address_line_1: ['', Validators.required],
      address_line_2: ['' , Validators.required]
    });

    this.workAddressForm = this.fb.group({
      organization: [this.currentOrgId, [Validators.required]],
      title: ['', [Validators.required]],
      address: this.addressForm
    });
    this.workAddressForm.get('title')?.valueChanges.subscribe({
      next:(value:any)=> {
        this.loginFormError = false;
      },
  });
  }

  getworkaddress() {
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    this.setupservice.getWorkAddress().subscribe((data: any) => {
      this.workAddresses = data;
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

  createWorkaddress(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.createworkaddress(body).subscribe({
        next: (value) => {
          this.getworkaddress();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Work Address created successfully'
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

  updateWorkaddress(body: any, id: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.updateworkaddress(body, id).subscribe({
        next: (value) => {
          this.getworkaddress();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Work Address updated successfully'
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
    })
  }

  isHideSubmitButton() {
    return this.isView;
  }

  async openModal(workAddress: any = null, isViewOnly: boolean = false) {
    this.workAddressForm.reset();
    this.loginFormError = null;
    this.isEdit = false;
    this.isView = isViewOnly;
    if (workAddress) {
      this.workAddressForm.patchValue(workAddress);
      this.isEdit = true;
      this.workAddressId = workAddress?.id;
    }
    await this.modalComponent.open();
  }

  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText
    this.paginationService.resetPagination()
    this.setupservice.getWorkAddress(this.searchText).subscribe(
      (response: any) => {
        this.workAddresses = response;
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

  sortWorkAddress(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : ''; // Add a hyphen for descending order// Join the fields with commas
    let params = `${ordering}${fields}`
    this.setupservice.getWorkAddress(undefined, params).subscribe({
      next: (response) => {
        this.workAddresses = response;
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
        console.log('Error:', error);
      }
    });
  }

  delete(role: any,id:any) {
    const options: SweetAlertOptions = {
      title: `Are you sure you want to delete ${role}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    };
    this.alert.showAlert(options).then(result => {
      if (result.isConfirmed) {
        this.setupservice.deleteworkaddress(id).subscribe({
          next: (value) => {
            this.getworkaddress();
            const options: SweetAlertOptions = {
              toast: true,
              position: 'top',
              showConfirmButton: false,
              icon: 'success',
              timer: 5000,
              title: `Work Address ${role} deleted successfully`
            };
            this.alert.showAlert(options)
          },
        });
      }
    })
  }

  async submit() {
    this.success = false;
    this.workAddressForm.get('organization')?.setValue(this.currentOrgId);
    if (this.workAddressForm.status == "VALID") {
      if (this.isEdit) {
        try {
          await this.updateWorkaddress(this.workAddressForm.value, this.workAddressId);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      } else {
        try {
          delete this.workAddressForm.value.address['id'];
          await this.createWorkaddress(this.workAddressForm.value);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      }
    }
    this.cdr.detectChanges();
    this.workAddressForm.markAllAsTouched();
    return false;
  }

  ngOnDestroy(): void {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }
  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.workAddresses.count ? this.limit * event : this.workAddresses.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.workAddresses.count ? this.limit * (event - 1) : this.workAddresses.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.workAddresses.count ? this.limit * (event - 1) : this.workAddresses.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.workAddresses.count ? this.limit * (event) : this.workAddresses.count;
    }
    this.page = event;
    return true;
  }
  getPaginationText(): string {
    const totalEntries = this.workAddresses?.count;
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
        this.workAddresses = value;
        this.nextPage = value.next;
        this.previousPage = value.previous;
        this.cdr.detectChanges();
      },
    })
  }

  updateData(value: any): void {
    this.workAddresses = value;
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

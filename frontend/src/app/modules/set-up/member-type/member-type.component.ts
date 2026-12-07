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
  selector: 'app-member-type',
  templateUrl: './member-type.component.html',
})
export class MemberTypeComponent implements OnInit, OnDestroy {
  memberTypeForm: FormGroup;
  modalConfig: ModalConfig = {
    modalTitle: 'Member-Type',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.isHideSubmitButton(),
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.membertypes?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.membertypes?.count)
  }
  membertypes: any;
  isEdit: boolean = false;
  isView: boolean = false;
  memberTypeId: Number;
  p: any = 1;
  itemPerPage: any = 10;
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
    this.getmembertypes();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  initForm() {
    this.memberTypeForm = this.fb.group({
      organization: [this.currentOrgId, [Validators.required]],
      name: ['', [Validators.required]],
    });
    this.memberTypeForm.get('name')?.valueChanges.subscribe({
      next:(value:any)=> {
        this.loginFormError = false;
      },
  });
  }

  getmembertypes() {
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    this.setupservice.getMemberType().subscribe((data) => {
      this.membertypes = data;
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

  createmembertype(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.createmembertype(body).subscribe({
        next: (value) => {
          this.getmembertypes();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Member Type created successfully  '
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

  updatemembertype(body: any, id: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.updatemembertype(body, id).subscribe({
        next: (value) => {
          this.getmembertypes();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Member Type updated successfully  '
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

  async openModal(memberType: any = null, isViewOnly: boolean = false) {
    this.memberTypeForm.reset();
    this.loginFormError = null;
    this.isEdit = false;
    this.isView = isViewOnly;
    if (memberType) {
      this.memberTypeForm.patchValue(memberType);
      this.isEdit = true;
      this.memberTypeId = memberType.id;
    }
    await this.modalComponent.open();
  }

  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText
    this.paginationService.resetPagination()
    this.setupservice.getMemberType(this.searchText).subscribe(
      (response) => {
        this.membertypes = response;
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

  sortMemberType(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : ''; // Add a hyphen for descending order// Join the fields with commas
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    this.setupservice.getMemberType(undefined, params).subscribe({
      next: (response) => {
        this.membertypes = response;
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
        this.setupservice.deleteMemberType(id).subscribe({
          next: (value) => {
            this.getmembertypes();
            const options: SweetAlertOptions = {
              toast: true,
              position: 'top',
              showConfirmButton: false,
              icon: 'success',
              timer: 5000,
              title: `Member Type ${role} deleted successfully`
            };
            this.alert.showAlert(options)
          }, error: (err) => {
          },
        });
      }
    })
  }

  async submit() {
    this.success = false;
    this.memberTypeForm.get('organization')?.setValue(this.currentOrgId);
    if (this.memberTypeForm.status == "VALID") {
      if (this.isEdit) {
        try {
          await this.updatemembertype(this.memberTypeForm.value, this.memberTypeId);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      } else {
        try {
          await this.createmembertype(this.memberTypeForm.value);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      }
    }
    this.cdr.detectChanges();
    return false;
  }

  ngOnDestroy(): void {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }

  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.membertypes.count ? this.limit * event : this.membertypes.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.membertypes.count ? this.limit * (event - 1) : this.membertypes.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.membertypes.count ? this.limit * (event - 1) : this.membertypes.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.membertypes.count ? this.limit * (event) : this.membertypes.count;
    }
    this.page = event;
    return true;
  }

  getPaginationText(): string {
    const totalEntries = this.membertypes?.count;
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
        this.membertypes = value;
        this.nextPage = value.next;
        this.previousPage = value.previous;
        this.cdr.detectChanges();
      },
    })
  }
  updateData(value: any): void {
    this.membertypes = value;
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

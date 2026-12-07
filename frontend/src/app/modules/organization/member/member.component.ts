import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Form, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { OrganizationService } from '../../common/services/organization.service';
import { SetUpService } from '../../common/services/set-up.service';
import { Router } from '@angular/router';
import { FilterModalComponent } from 'src/app/proqcure/partials/layout/modals/filter-modal/filter-modal.component';
import { HttpParams } from '@angular/common/http';
import { RoleService } from 'src/app/modules/common/services/role.service';
import { Select2Data, Select2SearchEvent, Select2UpdateEvent } from 'ng-select2-component';
import * as countryCodes from 'country-codes-list';
import { limitYear } from 'src/app/proqcure/kt/_utils/limityear';
import { PaginationService } from '../../common/services/pagination.service';

@Component({
  selector: 'app-member',
  templateUrl: './member.component.html',
  styleUrls: ['./member.component.scss']
})
export class MemberComponent implements OnInit, OnDestroy {
  @ViewChild('modal') private modalComponent: ModalComponent;
  @ViewChild('filterModal') private filtermodalcomponent: FilterModalComponent;
  modalConfig: ModalConfig = {
    modalTitle: 'Member',
    dismissButtonLabel: 'Submit',
    dynamicMaxWidth: '40vh',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.isHideSubmitButton(),
    onDismiss: () => this.submit()
  };

  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.members?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.members?.count)
  }

  filter: ModalConfig = {
    modalTitle: 'Member Filter',
    dismissButtonLabel: 'Apply',
    closeButtonLabel: 'Reset',
    onDismiss: () => this.filterSubmit(),
    onClose: () => this.resetFilter()
  };

  currentOrgId = Number(localStorage.getItem('Org_Id'));
  isEdit: boolean = false;
  isView: boolean = false;
  emailReadonly: boolean = false;
  memberId: Number;
  userForm: FormGroup;
  memberForm: FormGroup;
  filterForm: FormGroup;
  members: any;
  departments: any;
  designations: any;
  memberTypes: any;
  p: any = 1;
  itemsPerPage: any = 20;
  orgSubscribe: any;
  userAccess: any;
  userSubscribe: any;
  isDescending: boolean = false;
  memberTypesFilterData: any;
  userId: any;
  success: boolean = false;
  Filter: any = [
    { name: 'Name', id: 1 },
    { name: 'Email', id: 2 },
    { name: 'Status', id: 3 },
  ]
  selectedFilter: any = this.Filter[0];
  letters = '0123456789ABCDEF';
  filtercolor: boolean = false;
  loginFormError: any;
  roleList: any;
  roleId: any;
  geColor: any;
  limit: any;
  page: any = 1;
  offset: any;
  nextPage: any;
  previousPage: any;
  overlay = false;
  data2: Select2Data = []
  newMemberTypes: any[];
  newDesignations: any[];
  newDepartments: any[];
  newRolelist: any[];
  newReporting_person: any[];
  isAccessFromMyProfile: boolean = false;
  candidateId: any;
  memberDetail: any;
  newWork_address: any[];
  workAddress: any;
  newStatus: any[] = [
    { value: 1, label: 'Active' },
    { value: 2, label: 'Inactive' }
  ];
  memberValue: any;
  listMember: any;
  country: any[];
  newCountryCodeList: any;

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    private organizationService: OrganizationService,
    private setUpService: SetUpService,
    private roleService: RoleService,
    private router: Router,
    private paginationService:PaginationService
  ) {
    this.updateData = this.updateData.bind(this);
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.initForm();
      this.getOrganizationMembers();
      this.getDepartments();
      this.getDesignations();
      this.getMemberTypes();
      this.getRoleList();
      this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
        this.userAccess = data?.artifact
      })
    });
  }

  ngOnInit() {
    this.country = Object.values(countryCodes.all());
    this.newCountryCodeList = this.organizationService.convertToCountryList(this.country, 'countryCallingCode');
    this.initForm();
    this.getOrganizationMembers();
    this.getDepartments();
    this.getDesignations();
    this.getMemberTypes();
    this.getRoleList();
    this.getWorkAddress();
    this.getMember();
    this.geColor = this.getRandomColor();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    })
  }

  genPassword() {
    var chars = "0123456789abcdefghijklmnopqrstuvwxyz!@#$%^&*()ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    var passwordLength = 12;
    var password = "";
    for (var i = 0; i <= passwordLength; i++) {
      var randomNumber = Math.floor(Math.random() * chars.length);
      password += chars.substring(randomNumber, randomNumber + 1);
    }
    return password;
  }

  initForm() {
    this.userForm = this.fb.group({
      first_name: new FormControl(null, [Validators.required, Validators.pattern('^[a-zA-Z]*$')]),
      last_name: new FormControl(null, [Validators.required, Validators.pattern('^[a-zA-Z]*$')]),
      email: new FormControl(null, Validators.required),
      username: new FormControl(null, Validators.required),
      password: new FormControl(null, Validators.required)
    });

    this.filterForm = this.fb.group({
      name: new FormControl(''),
      email: new FormControl(''),
      Status: new FormControl(null),
    });

    this.memberForm = this.fb.group({
      id: [''],
      organization: new FormControl(this.currentOrgId, Validators.required),
      first_name: new FormControl(null, Validators.required),
      last_name: new FormControl(null, Validators.required),
      birthday: new FormControl(null, [Validators.required]),
      email: new FormControl(null, [Validators.required, Validators.email]),
      phone_number: new FormControl(null, Validators.required),
      country_code: new FormControl('91', Validators.required),
      department: new FormControl(null, Validators.required),
      designation: new FormControl(null, Validators.required),
      gender: new FormControl(null, Validators.required),
      org_member_id: new FormControl(null, Validators.required),
      member_type: new FormControl(null, Validators.required),
      date_of_joining: new FormControl(null, Validators.required),
      password: new FormControl(null, Validators.required),
      user: this.userForm,
      role: new FormControl(null, Validators.required),
      status: new FormControl(null, Validators.required),
      reporting_person: new FormControl(null, Validators.required),
      // work_address: new FormControl(null, Validators.required),
    });
    this.memberForm.get('org_member_id')?.valueChanges.subscribe({
      next:(value:any)=> {
        this.loginFormError = false;
      },
    });
    this.memberForm.get('phone_number')?.valueChanges.subscribe({
      next:(value:any)=> {
        this.loginFormError = false;
      },
    });
    this.memberForm.get('email')?.valueChanges.subscribe({
      next:(value:any)=> {
        this.loginFormError = false;
      },
    });
  }

  LimitYearHandler(event: any) {
    limitYear(event,false,true);
  }

  isHideSubmitButton() {
    return this.isView;
  }

  updateFilter(selected: any) {
    this.selectedFilter = selected;
  }

  getWorkAddress() {
    this.organizationService.getWorkAddress().subscribe({
      next: (val) => {
        this.workAddress = val;
        this.newWork_address = this.organizationService.convertToValueLabelArray(this.workAddress.results, 'id', 'title');
        this.cdr.detectChanges();
      }, error(err) {
      }, complete: () => {
        if (this.memberDetail?.work_address) {
          this.memberForm.get('work_address')?.setValue(this.memberDetail?.work_address);
        }
      },
    })
  }

  getMember() {
    this.organizationService.getMembers(undefined, undefined, true).subscribe({
      next: (val) => {
        this.listMember = val.results;
        this.newReporting_person = this.organizationService.convertToValueLabelArray(this.listMember, 'id', 'first_name,last_name');
        this.cdr.detectChanges();
      }, error(err) {
      }, complete: () => {
        if (this.memberDetail?.reporting_person) {
          this.memberForm.get('reporting_person')?.setValue(this.memberDetail.reporting_person);
        }
      },
    })
  }

  getOrganizationMembers() {
    this.organizationService.getMembers().subscribe((data) => {
      this.members = data;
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
    });
  }

  getRoleList() {
    this.roleService.getRoleList(true).subscribe({
      next: (value: any) => {
        this.roleList = value;
        this.newRolelist = this.organizationService.convertToValueLabelArray(this.roleList.results, 'id', 'name')
        this.cdr.detectChanges();
      }, error: err => { },
      complete: () => {
        if (this.memberValue?.role) {
          this.memberForm.get('role')?.setValue(this.memberValue?.role);
        }
      }
    })
  }

  redirect() {
    this.modalComponent.close();
    this.router.navigateByUrl('/access-management');
    setTimeout(() => {
      location.reload();
    }, 100)
  }

  sortMember(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    this.organizationService.getMembers(undefined, params).subscribe({
      next: (response: any) => {
      this.members = response;
      this.page = 1;
      if (response?.next) {
        this.page = 1;
        const queryString = response.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? (response.count < 20 ? response.count : 20);
        this.offset = queryParams.get('offset');
        this.nextPage = response.next;
        this.previousPage = response.previous;
      } else {
        this.limit = (response.count < 20 ? response.count : 20)
      }
      this.cdr.detectChanges();
      },
      error: (error) => {
        console.log('Error:', error);
      }
    });
  }

  getDepartments() {
    this.organizationService.getDepartments(true).subscribe({
      next: (data) => {
        this.departments = data;
        this.newDepartments = this.organizationService.convertToValueLabelArray(this.departments.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error: err => { },
      complete: () => {
        if (this.memberValue?.department) {
          this.memberForm.get('department')?.setValue(this.memberValue?.department);
        }
      }
    });
  }

  getDesignations() {
    this.organizationService.getDesignations(true).subscribe({
      next: (data) => {
        this.designations = data;
        this.newDesignations = this.organizationService.convertToValueLabelArray(this.designations.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error: err => { },
      complete: () => {
        if (this.memberValue?.designation) {
          this.memberForm.get('designation')?.setValue(this.memberValue?.designation);
        }
      }
    });
  }

  getMemberTypes() {
    this.setUpService.getMemberType(undefined, undefined, true).subscribe({
      next: (data) => {
        this.memberTypes = data;
        this.newMemberTypes = this.organizationService.convertToValueLabelArray(this.memberTypes.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error: err => { },
      complete: () => {
        if (this.memberValue?.member_type) {
          this.memberForm.get('member_type')?.setValue(this.memberValue?.member_type);
        }
      }
    });
  }

  update(key: any, event: Select2UpdateEvent<any>, type: any) {
    key = event.value;
    if (type === 'member_type') {
      this.memberForm.get('member_type')?.setValue(key);
    } else if (type === 'department') {
      this.memberForm.get('department')?.setValue(key);
    } else if (type === 'designation') {
      this.memberForm.get('designation')?.setValue(key);
    } else if (type === 'role') {
      this.memberForm.get('role')?.setValue(key);
    }
  }

  getShortName(firstName: any, lastName: any) {
    return `${firstName?.[0]}${lastName?.[0]}`;
  }

  getRandomColor() {
    let color = '#';
    for (var i = 0; i < 6; i++) {
      color += this.letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  routerId(id: any) {
    let organization: any = localStorage.getItem('organization');
    organization = JSON.parse(organization);
    this.roleId = organization?.user_role;
    // if (this.roleId == 'ADMIN' || this.userAccess?.is_read || this.userAccess?.is_update) {
    this.router.navigateByUrl(`organization/${this.currentOrgId}/member/${id}/personal`)
    // }
  }

  async openModal(member: any = null, isViewOnly: boolean = false) {
    this.loginFormError = null;
    if (this.designations?.results?.length == 0 || this.departments?.results?.length == 0 || this.memberTypes?.results?.length == 0) {
      const options: SweetAlertOptions = {
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
        title: "Department, Designation and Member Type doesn't set yet.Please go to Organizaion --> Set-up and set-up require Fields"
      };
      this.alert.showAlert(options).then(result => {
        if (result.isConfirmed) {
          this.router.navigateByUrl(`organization/${this.currentOrgId}/set-up/department`);
        }
      })
    } else {
      this.memberForm.reset();
      this.memberForm.markAsPristine();
      this.memberForm.markAsUntouched();
      this.isEdit = false;
      this.isView = isViewOnly;
      this.modalConfig.modalTitle = isViewOnly ? 'Member Details' : 'Member';
      this.emailReadonly = isViewOnly;
      if (member) {
        this.memberForm.patchValue(member);
        this.memberForm.get('gender')?.setValue(String(member.gender))
        this.memberValue = member;
        this.isEdit = true;
        this.memberId = member.id;
        this.emailReadonly = true;
        this.userId = member.user;
      }
      await this.modalComponent.open();
    }
  }

  async openFilter() {
    this.memberForm.patchValue(this.filterForm.value);
    await this.filtermodalcomponent.open();
  }

  createMember(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.organizationService.createMember(body).subscribe({
        next: (value) => {
          this.success = true;
          this.getOrganizationMembers();
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Member created successfully'
          };
          this.alert.showAlert(options)
          resolve();
          this.loginFormError = null;
        }, error: (err) => {
          this.success = false;
          this.loginFormError = err.error
          reject(err);
        },
      });
    });
  }

  updateMember(body: any, memberId: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.organizationService.updateMember(body, memberId).subscribe({
        next: (value) => {
          this.success = true;
          this.getOrganizationMembers();
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Member updated successfully'
          };
          this.alert.showAlert(options)
          resolve(); // Resolve the promise when the request is successful
        },
        error: (err) => {
          this.success = false;
          reject(err); // Reject the promise if an error occurs
        },
      });
    });
  }

  filterSubmit() {
    const params: { [key: string]: any } = {}; // Define params as an object with string keys and any values
    if (this.filterForm.value.name) {
      params['name'] = this.filterForm.value.name;
    }
    if (this.filterForm.value.email) {
      params['email'] = this.filterForm.value.email;
    }
    if (this.filterForm.value.Status !== null) {
      params['status'] = this.filterForm.value.Status ? this.filterForm.value.Status : '';
    }
    const queryParams = new HttpParams({ fromObject: params });
    if (Object.keys(params).length > 0) {
      this.organizationService.getMembers(queryParams.toString(), undefined).subscribe((data) => {
        this.members = data;
        this.filtercolor = true;
        this.cdr.detectChanges();
      });
    }
    return true;
  }

  resetFilter() {
    this.filterForm.reset();
    this.getOrganizationMembers();
    this.filtercolor = false;
    return false;
  }

  async submit() {
    this.memberForm.get('organization')?.setValue(this.currentOrgId);
    const password = this.genPassword();
    this.memberForm.patchValue({
      password: password,
      user: {
        first_name: this.memberForm.value.first_name,
        last_name: this.memberForm.value.last_name,
        email: this.memberForm.value.email,
        username: this.memberForm.value.email,
        password: password
      }
    });
    if (this.memberForm.status == "VALID") {
      if (this.isEdit) {
        try {
          const updateBody = {
            ...this.memberForm.value,
            id: this.memberId
          };
          updateBody.user.id = this.userId;
          await this.updateMember(updateBody, this.memberId);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      } else {
        try {
          await this.createMember(this.memberForm.value);
          return this.success;
        } catch (error) {
          console.error(error);
          this.cdr.detectChanges();
        }
      }
    }
    this.cdr.detectChanges();
    this.memberForm.markAllAsTouched();
    return false;
  }

  ngOnDestroy() {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }

  updateData(value: any): void {
    this.members = value;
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

import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertService } from 'src/app/modules/common/services/alert.service';
import { OrganizationService } from 'src/app/modules/common/services/organization.service';
import { SweetAlertOptions } from 'sweetalert2';
import { Select2Data, Select2SearchEvent, Select2UpdateEvent } from 'ng-select2-component';
import { RoleService } from 'src/app/modules/common/services/role.service';
@Component({
  selector: 'app-work',
  templateUrl: './work.component.html',
})
export class WorkComponent implements OnInit, OnDestroy {
  departments: any
  designations: any
  addressForm: FormGroup;
  candidateForm: FormGroup;
  userForm: FormGroup;
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  isLoading: boolean;
  workAddress: any;
  candidateId: any;
  addressId: any;
  orgSubscribe: any;
  userAccess: any;
  userSubscribe: any;
  listMember: any;
  memberDetail: any;
  newWorkadress: any[];
  overlay = false;
  data2: Select2Data = [];
  newIndustries: any[];
  form: any;
  newListMember: any[];
  newReporting_person: any[];
  newDesignation: any[];
  newDepartment: any[];
  newWork_address: any[];
  newStatus: any[] = [
    { value: 1, label: 'Active' },
    { value: 2, label: 'Inactive' }
  ];
  isAccessFromMyProfile: boolean = false;
  roleList: any;
  newRole: any[];
  isView:any 
  reporting_person: any;
  selectedRole: any;

  constructor(
    private fb: FormBuilder,
    private alert: AlertService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private organizationService: OrganizationService,
    private roleService: RoleService,
  ) {
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.ngOnInit();
    });
  }

  ngOnInit() {
    this.initForm();
    this.getDepartments();
    this.getDesignations();
    this.getRoleList()
    this.getWorkAddress();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    })
    const userProfileId = Number(this.router.url?.split('userProfile/')[1]?.split('/')[0]);

    if (userProfileId) {
      this.candidateId = Number(this.router.url.split('userProfile/')[1].split('/')[0]);
      this.userProfile();
      this.getMember();
      this.isAccessFromMyProfile = true;
    } else {
      // if (this.userAccess?.is_read || this.userAccess?.is_update) {
      this.candidateId = Number(this.router.url.split('member/')[1].split('/')[0]);
      this.retrieveCandidate()
      this.getMember();
      this.isAccessFromMyProfile = false;
      // }
      // else {
      //   this.router.navigate(['dashboard'])
      // }
    }
  }

  initForm() {
    this.userForm = this.fb.group({
      first_name: new FormControl(null),
      last_name: new FormControl(null),
      email: new FormControl(null),
      username: new FormControl(null),
      id: [''],
      password: ['']
    });

    this.addressForm = this.fb.group({
      id: [],
      country: [''],
      state: [''],
      city: [''],
      postal_code: [''],
      address_line_1: [''],
      address_line_2: ['']
    });

    this.candidateForm = this.fb.group({
      id: [''],
      organization: new FormControl(this.currentOrgId),
      first_name: new FormControl(null),
      last_name: new FormControl(null),
      email: new FormControl(null),
      phone_number: new FormControl(null),
      member_type: new FormControl(null),
      org_member_id: new FormControl(null),
      birthday: new FormControl(null),
      department: new FormControl(null, Validators.required),
      designation: new FormControl(null, Validators.required),
      gender: new FormControl(null),
      status: new FormControl(null, Validators.required),
      role:new FormControl(null, Validators.required),
      address: this.addressForm,
      is_pf_applicable: true,
      is_esi_applicable: false,
      is_lwf_applicable: false,
      is_pt_applicable: false,
      bank_account_number: new FormControl(null,),
      branch_name: new FormControl(null,),
      ifsc_code: new FormControl(null,),
      bank_name: new FormControl(null,),
      date_of_joining: new FormControl(null, Validators.required),
      work_address: new FormControl(null),
      reporting_person: new FormControl(null),
      user: new FormControl(null)
    });
  }

  userProfile() {
    this.organizationService.getProfile().subscribe({
      next: val => {
        this.memberDetail = val;
        this.candidateForm.patchValue(val);
        this.addressId = this.memberDetail.address;
        this.reporting_person = this.memberDetail?.reporting_person;
        this.cdr.detectChanges();
      }, error(err) {
      },
    })
  }

  retrieveCandidate() {
    this.candidateId = Number(this.router.url.split('member/')[1].split('/')[0]);
    this.organizationService.retrieveMember(this.candidateId).subscribe({
      next: val => {
        this.memberDetail = val;
        this.candidateForm.patchValue(val);
        this.addressId = this.memberDetail.address;
        this.reporting_person = this.memberDetail?.reporting_person;
        this.cdr.detectChanges();
      }, error: err => {
        this.Cancel();
      }
    });
  }

  createWorkAddress() {
    this.router.navigate([`/organization/${this.currentOrgId}/set-up/work-address`]);
  }

  getDepartments() {
    this.organizationService.getDepartments(true).subscribe({
      next: (data) => {
        this.departments = data;
        this.newDepartment = this.organizationService.convertToValueLabelArray(this.departments.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error(err) {
      }, complete: () => {
        if (this.memberDetail?.department) {
          this.candidateForm.get('department')?.setValue(this.memberDetail?.department);
        }
      },
    });
  }

  getDesignations() {
    this.organizationService.getDesignations(true).subscribe({
      next: (data) => {
        this.designations = data;
        this.newDesignation = this.organizationService.convertToValueLabelArray(this.designations.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error(err) {
      }, complete: () => {
        if (this.memberDetail?.designation) {
          this.candidateForm.get('designation')?.setValue(this.memberDetail?.designation);
        }
      },
    });
  }

  getWorkAddress() {
    this.organizationService.getWorkAddress(true).subscribe({
      next: (val) => {
        this.workAddress = val;
        this.newWork_address = this.organizationService.convertToValueLabelArray(this.workAddress.results, 'id', 'title');
        this.cdr.detectChanges();
      }, error(err) {
      }, complete: () => {
        if (this.memberDetail?.work_address) {
          this.candidateForm.get('work_address')?.setValue(this.memberDetail?.work_address);
        }
      },
    })
  }

  getRoleList() {
    this.roleService.getRoleList().subscribe({
      next: (value) => {
        this.roleList = value;
        this.newRole = this.organizationService.convertToValueLabelArray(this.roleList.results, 'id', 'name');
        if (this.memberDetail?.role) {
          this.selectedRole = this.roleList.results.find((role: any) => role.id === this.memberDetail.role);
          this.candidateForm.get('role')?.setValue(this.selectedRole?.name);
        }
        this.cdr.detectChanges();
      }, error(err) {
      }, complete: () => {
        if (this.memberDetail?.role) {
          const selectedRole = this.roleList.results.find((role: any) => role.id === this.memberDetail.role);
          if (selectedRole) {
            this.candidateForm.get('role')?.setValue(selectedRole.name);
          }
        }
      },
    })
  }
  update(key: any, event: Select2UpdateEvent<any>, type: any) {
    key = event.value;
    if (type === 'work_address') {
      this.candidateForm.get('work_address')?.setValue(key);
    } else if (type === 'designation') {
      this.candidateForm.get('designation')?.setValue(key);
    } else if (type === 'department') {
      this.candidateForm.get('department')?.setValue(key);
    } else if (type === 'reporting_person') {
      this.candidateForm.get('reporting_person')?.setValue(key);
    }
  }

  getMember() {
    this.organizationService.getMembers(`member_id=${this.candidateId}`, undefined, true).subscribe({
      next: (val) => {
        this.listMember = val.results;
        this.newReporting_person = this.organizationService.convertToValueLabelArray(this.listMember, 'id', 'first_name,last_name');
        if (this.memberDetail?.reporting_person) {
          const reportingPerson = this.listMember.find((member: any) => member.id === this.memberDetail.reporting_person);
          if (reportingPerson) {
            this.reporting_person = `${reportingPerson.first_name} ${reportingPerson.last_name}`;
            this.candidateForm.get('reporting_person')?.setValue(this.reporting_person);
          }
        }
        this.cdr.detectChanges();
      }, error(err) {
      }, complete: () => {
        if (this.memberDetail?.reporting_person) {
          this.candidateForm.get('reporting_person')?.setValue(this.memberDetail.reporting_person);
        }
      },
    })
  }

  Cancel() {
    this.router.navigate([`/organization/${this.currentOrgId}/member/${this.candidateId}/personal`]);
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

 async saveCandidateDetails() {
   
    const candidateFormValue = this.candidateForm.value;
    let payload = {
      ...candidateFormValue,
      user: {
        first_name: this.candidateForm.value.first_name,
        last_name: this.candidateForm.value.last_name,
        email: this.candidateForm.value.email,
        username: this.candidateForm.value.email,
        id: this.memberDetail.user,
        password: this.genPassword()
      }
    };
    const selectedWorkAddress = this.workAddress.results.find((item: any) => item.id === this.candidateForm.value.work_address);
    if (selectedWorkAddress && selectedWorkAddress.address) {
      payload = {
        ...payload,
        address: selectedWorkAddress.address
      };
    }
    if (this.candidateForm.valid) {
      this.organizationService.updateMember(payload, this.candidateForm.value['id']).subscribe((data) => {
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'success',
          timer: 5000,
          title: 'Member Update successfully'
        };
        this.alert.showAlert(options)
        this.router.navigate([`/organization/${this.currentOrgId}/member/${this.candidateId}/work`]);
      })
    } else {
      this.candidateForm.markAllAsTouched();
    }
  }

  ngOnDestroy(): void {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }
}

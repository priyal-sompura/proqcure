import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { OrganizationService } from '../../../common/services/organization.service';
import { RoleService } from 'src/app/modules/common/services/role.service';
import { AlertService } from 'src/app/modules/common/services/alert.service';
import { Select2Data, Select2UpdateEvent } from 'ng-select2-component';
import { SweetAlertOptions } from 'sweetalert2';
import * as countryCodes from 'country-codes-list';
import { limitYear } from 'src/app/proqcure/kt/_utils/limityear';

export function dateBeforeTodayValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const enteredDate = new Date(control.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0); 
    if (enteredDate >= today) {
      return { 'dateInvalid': true };
    }
    return null;
  };
}

@Component({
  selector: 'app-personal',
  templateUrl: './personal.component.html',
  styleUrls: ['./personal.component.scss']
})
export class PersonalComponent implements OnInit, OnDestroy {
  candidate: Observable<object>;
  isLoading: boolean;
  candidateForm: FormGroup;
  candidateId: any;
  candidatedata: any;
  userForm: FormGroup;
  addressForm: FormGroup;
  addressId: any;
  isFileChange: boolean = false;
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  success: boolean = false;
  departments: any;
  designations: any
  countries: any;
  orgSubscribe: any;
  userAccess: any;
  userSubscribe: any;
  roleList: any;
  isView: boolean;
  avatarImage: any = 'url(./assets/media/avatars/blank.png)';
  avatarImageBase64string: any;
  KYCDocumentBase64String: any;
  FileChange: boolean;
  memberDetail: any;
  addressData: any;
  detailReadonly: boolean;
  newRole: any[];
  newCountry: any[];
  overlay = false;
  data2: Select2Data = []
  candidateFormError: any;
  isAccessFromMyProfile: boolean = false;
  memberRole: any;
  country:any[];
  newCountryCodeList:any;
  maxDate: string

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    private router: Router,
    public activatedRoute: ActivatedRoute,
    private organizationService: OrganizationService,
    private roleService: RoleService,
  ) {
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.retrieveCandidate();
    });
    const today = new Date();
    today.setDate(today.getDate() - 1);
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    this.maxDate = `${year}-${month}-${day}`;
  }

  ngOnInit() {
    this.country = Object.values(countryCodes.all());
    this.newCountryCodeList = this.organizationService.convertToCountryList(this.country, 'countryCallingCode');
    this.initForm();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    })
    const userProfileId = Number(this.router.url?.split('userProfile/')[1]?.split('/')[0]);
    if (userProfileId) {
      this.candidateId = Number(this.router.url.split('userProfile/')[1].split('/')[0]);
      this.userProfile();
      this.isView = true;
      this.isAccessFromMyProfile = true;
    } else {
      this.candidateId = Number(this.router.url.split('member/')[1].split('/')[0]);
      this.retrieveCandidate()
      if (this.userAccess?.is_read || this.userAccess?.is_update) {
        this.candidateId = Number(this.router.url.split('member/')[1].split('/')[0]);
        this.retrieveCandidate()
        this.isView = true;
        this.isAccessFromMyProfile = false;
      }
      // else {
      //   this.router.navigate(['dashboard'])
      // }
    }
    this.getCountries();
  }

  initForm() {
    this.userForm = this.fb.group({
      first_name: new FormControl(null, Validators.required),
      last_name: new FormControl(null, Validators.required),
      email: new FormControl(null, Validators.required),
      username: new FormControl(null, Validators.required),
      id: [''],
      password: ['']
    });

    this.addressForm = this.fb.group({
      country: ['',],
      state: ['',],
      city: ['',],
      postal_code: ['', Validators.pattern('[0-9]{6}')],
      address_line_1: ['',],
      address_line_2: ['']
    });

    this.candidateForm = this.fb.group({
      id: [''],
      organization: new FormControl(this.currentOrgId, Validators.required),
      first_name: new FormControl(null, Validators.required),
      last_name: new FormControl(null, Validators.required),
      email: new FormControl(null, Validators.required),
      date_of_joining: new FormControl(null, Validators.required),
      member_type: new FormControl(null, Validators.required),
      org_member_id: new FormControl(null, Validators.required),
      profile_image: new FormControl(''),
      phone_number: new FormControl(null, Validators.required),
      country_code : new FormControl('91', Validators.required),
      birthday: ['', [Validators.required, dateBeforeTodayValidator()]],
      department: new FormControl(null,),
      designation: new FormControl(null,),
      gender: new FormControl(null, Validators.required),
      address: this.addressForm,
      // kyc_document: new FormControl(null),
      // kyc_document_name: new FormControl(null),
      // pan_no: new FormControl(null, [Validators.pattern(/^([A-Z]{5})(\d{4})([A-Z]{1})$/)]),
      is_pf_applicable: true,
      is_esi_applicable: false,
      is_lwf_applicable: false,
      is_pt_applicable: false,
      role: new FormControl(null),
      user: this.userForm,
    });
  }

  onSearch(event: any) {
    const searchTerm = event.term;
    this.newCountryCodeList = this.organizationService.convertToCountryList(this.country, 'countryCallingCode', searchTerm);
  }

  LimitYearHandler(event: any) {
    limitYear(event,false,true);
  }

  userProfile() {
    this.organizationService.getProfile().subscribe({
      next: (val: any) => {
        this.memberDetail = val;
        this.roleList?.results?.forEach((elem: any) => {
          if (elem.id === this.memberDetail.role) {
            this.memberRole = elem;
          }
        });
        this.candidateForm.patchValue(val);
        this.candidateForm.get('gender')?.setValue(String(val.gender))
        this.candidateForm.get('country_code')?.setValue(parseInt(val?.country_code));
        this.addressForm.patchValue(val.address_data)
        this.addressForm.get('country')?.setValue(parseInt(val?.address_data?.country));
        this.addressId = this.memberDetail.address;
        this.candidateForm.get('role')?.setValue(val.role);
        if (val.profile_image != null) {
          this.avatarImage = `url(${val.profile_image})`
        }
        this.cdr.detectChanges();
      }, error(err) {
      }, complete: () => {
        if (this.countries) {
          this.addressForm.get('country')?.setValue(parseInt(this.memberDetail?.address_data?.country));
        }
        if (this.roleList) {
          this.candidateForm.get('role')?.setValue(this.memberDetail.role);
        }
      },
    })
  }

  retrieveCandidate() {
    // this.candidateId = Number(this.router.url.split('member/')[1].split('/')[0]);
    this.organizationService.retrieveMember(this.candidateId).subscribe({
      next: (val: any) => {
        this.memberDetail = val;
        this.candidateForm.patchValue(val);
        this.candidateForm.get('gender')?.setValue(String(val?.gender))
        this.candidateForm.get('country_code')?.setValue(parseInt(val?.country_code));
        this.addressForm.get('country')?.setValue(parseInt(val?.address_data?.country));
        this.addressForm.patchValue(val.address_data)
        this.addressId = this.memberDetail.address;
        this.candidateForm.get('role')?.setValue(val.role);
        if (val.profile_image != null) {
          this.avatarImage = `url(${val.profile_image})`
        }
      }, error: err => {
        this.Cancel();
      }, complete: () => {
        if (this.countries) {
          this.addressForm.get('country')?.setValue(parseInt(this.memberDetail?.address_data?.country));
        }
        if (this.roleList) {
          this.candidateForm.get('role')?.setValue(this.memberDetail.role);
        }
      },
    });
  }

  getCountries() {
    this.organizationService.getCountries(true).subscribe({
      next: (data) => {
        this.countries = data;
        this.newCountry = this.organizationService.convertToValueLabelArray(this.countries.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error(err) {
      }, complete: () => {
        if (this.memberDetail?.address_data?.country) {
          this.addressForm.get('country')?.setValue(parseInt(this.memberDetail?.address_data?.country));
        }
      },
    });
  }
  update(key: any, event: Select2UpdateEvent<any>, type: any) {
    key = event.value;
    if (type === 'role') {
      this.candidateForm.get('role')?.setValue(key);
    } else if (type === 'country') {
      this.addressForm.get('country')?.setValue(key);
    }
  }
  // onFileSelect(event: any): void {
  //   const file = event.target.files[0];
  //   if (file) {
  //     const reader = new FileReader();
  //     reader.onload = () => {
  //       this.KYCDocumentBase64String = reader.result;
  //       this.candidateForm.get('kyc_document')?.setValue(reader.result);
  //       this.candidateForm.get('kyc_document_name')?.setValue(file.name);
  //       this.cdr.detectChanges();
  //       if (this.KYCDocumentBase64String !== null) {
  //         this.candidateForm.get('kyc_document')?.setValue(reader.result);
  //       } else {
  //         this.candidateForm.removeControl('kyc_document');
  //       }
  //     };
  //     reader.readAsDataURL(file);
  //   }
  // }

  onFileChange(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.avatarImage = `url(${reader.result as string}`;
        this.avatarImageBase64string = reader.result;
        this.candidateForm.get('profile_image')?.setValue(reader.result);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  removeAvatar(): void {
    this.avatarImage = 'url(./assets/media/avatars/blank.png)';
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

  downloadfile(fileUrl: any) {
    const newFileName = fileUrl.split('/')[-1];
    const link = document.createElement('a');
    link.href = fileUrl;
    link.target = '_blank';
    link.download = newFileName;
    link.click();
  }

  saveSettings() {
    const password = this.genPassword();
    // if (this.KYCDocumentBase64String !== null) {
    //   this.candidateForm.get('kyc_document')?.setValue(this.KYCDocumentBase64String);
    // } else {
    //   this.candidateForm.removeControl('kyc_document');
    // }
    this.candidateForm.patchValue({
      user: {
        first_name: this.candidateForm.value.first_name,
        last_name: this.candidateForm.value.last_name,
        email: this.candidateForm.value.email,
        username: this.candidateForm.value.email,
        id: this.memberDetail.user,
        password: password
      }
    });
    if (this.avatarImageBase64string !== null) {
      this.candidateForm.get('profile_image')?.setValue(this.avatarImageBase64string);
    } else {
      this.candidateForm.removeControl('profile_image');
    }
    const candidateFormValue = this.candidateForm.value;
    const payload = {
      ...candidateFormValue,
      user: {
        ...candidateFormValue.user,
      },
    };
    if (this.addressId) {
      payload.address = {
        ...candidateFormValue.address,
        id: this.addressId,
      };
    }

    if (this.candidateForm.valid) {
      this.organizationService.updateMember(payload, this.candidateForm.value['id']).subscribe({
        next: (value) => {
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Member Update successfully'
          };
          this.alert.showAlert(options)
          this.retrieveCandidate();
        }, error: (err) => {
          this.success = false;
          this.candidateFormError = err.error;
        },
      })
      this.candidateFormError = null;
    } else {
      this.candidateForm.markAllAsTouched();
    }
  }

  Cancel() {
    this.router.navigate([`organization/${this.currentOrgId}/members`]);
  }

  ngOnDestroy(): void {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }
}
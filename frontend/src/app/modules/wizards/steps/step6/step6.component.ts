import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators , AbstractControl ,ValidatorFn ,  ValidationErrors } from '@angular/forms';
import { Subscription } from 'rxjs';
import { IcreateMember } from '../../create-account.helper';
import { OrganizationService } from 'src/app/modules/common/services/organization.service';
import { SetUpService } from 'src/app/modules/common/services/set-up.service';
import { environment } from 'src/environments/environment';
import { Select2Data, Select2UpdateEvent } from 'ng-select2-component';
import * as countryCodes from 'country-codes-list';
import { limitYear } from 'src/app/proqcure/kt/_utils/limityear';

export function birthdateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const birthdate = new Date(control.value);
    if (birthdate >= today) {
      return { invalidBirthdate: true };
    }
    return null;
  };
}


@Component({
  selector: 'app-step6',
  templateUrl: './step6.component.html',
})
export class Step6Component implements OnInit, OnDestroy {
  @Input('updateParentModel') updateParentModel: (
    part: Partial<IcreateMember>,
    isFormValid: boolean
  ) => void;
  form: FormGroup;
  @Input() defaultValues: Partial<IcreateMember>;

  private unsubscribe: Subscription[] = [];
  currentUser: any = localStorage.getItem(`${environment.appVersion}-${environment.USERDATA_KEY}`);
  authData: any;
  departments: any;
  designations: any;
  memberTypes: any;
  errorMessage: any;
  memberFormError: any;
  overlay = false;
  data2: Select2Data = []
  newMemberTypes: any[];
  newDesignations: any[];
  newDepartments: any[];
  newRolelist: any[];
  newMember_type: any[];
  country:any[];
  newCountryCodeList:any;
  organizations: any;

  constructor(
    private fb: FormBuilder,
    private organizationService: OrganizationService,
    private setUpService: SetUpService,
    private cdr: ChangeDetectorRef,
  ) {
    this.organizationService.errorEvent.subscribe(error => {
      this.errorMessage = error;
      this.memberFormError = this.errorMessage;
    });
  }

  ngOnInit() {
    this.country = Object.values(countryCodes.all());
    this.newCountryCodeList = this.organizationService.convertToCountryList(this.country, 'countryCallingCode');
    this.authData = JSON.parse(this.currentUser);
    this.initForm();
    this.updateParentModel({}, this.checkForm());
    this.getDepartments();
    this.getDesignations();
    this.getMemberTypes();
    this.getOrganizations();
    this.getEmail();
    this.getContryCode();

    
    }

  initForm() {
    this.form = this.fb.group({
      organization: [''],
      user: [''],
      first_name: [this.defaultValues.first_name, [Validators.required]],
      last_name: [this.defaultValues.last_name, [Validators.required]],
      email: ['', [Validators.required]],
      memebr_phone_number: [this.defaultValues.memebr_phone_number, [Validators.required]],
      memebr_department: [this.defaultValues.memebr_department, [Validators.required]],
      memebr_designation: [this.defaultValues.memebr_designation, [Validators.required]],
      gender: [this.defaultValues.gender, [Validators.required]],
      org_member_id: [this.defaultValues.org_member_id, [Validators.required]],
      birthday: [this.defaultValues.birthday, [Validators.required , birthdateValidator()]],
      member_type: [this.defaultValues.member_type, [Validators.required]],
      date_of_joining: [this.defaultValues.date_of_joining, [Validators.required]],
      password: [''],
      country_code : [this.defaultValues.country_code, [Validators.required]],
    })

    const formChangesSubscr = this.form.valueChanges.subscribe((val) => {
      this.updateParentModel(val, this.checkForm());
    });
    this.unsubscribe.push(formChangesSubscr);
  }

  checkForm() {
    return !((this.form.get('first_name')?.hasError('required')) ||
      this.form.get('last_name')?.hasError('required') ||
      this.form.get('email')?.hasError('required') ||
      this.form.get('memebr_phone_number')?.hasError('required') ||
      this.form.get('memebr_department')?.hasError('required') ||
      this.form.get('gender')?.hasError('required') ||
      this.form.get('org_member_id')?.hasError('required') ||
      this.form.get('birthday')?.hasError('required') ||
      this.form.get('member_type')?.hasError('required') ||
      this.form.get('date_of_joining')?.hasError('required') 
    );
  }

  getOrganizations() {
    const organizations: any = localStorage.getItem('organization');
    this.organizations = JSON.parse(organizations);
    this.cdr.detectChanges();
  }

  getEmail(){
    if(this.organizations?.email){
      this.form.get('email')?.patchValue(this.authData?.email);
    }
  }
  getContryCode(){
    if(this.organizations?.country_code){
   this.form.get('country_code')?.patchValue(this.organizations?.country_code);
      
    } 
  }
  

  
  LimitYearHandler(event: any) {
    limitYear(event,false,true);
  }

  getDepartments() {
    this.organizationService.getDepartments(true).subscribe({
      next: (data) => {
        this.departments = data;
        this.newDepartments = this.organizationService.convertToValueLabelArray(this.departments.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error(err) { },
      complete: () => {
        if (this.defaultValues.memebr_department) {
          this.form.get('memebr_department')?.setValue(this.defaultValues.memebr_department);
        }
      },
    });
  }

  getDesignations() {
    this.organizationService.getDesignations(true).subscribe({
      next: (data) => {
        this.designations = data;
        this.newDesignations = this.organizationService.convertToValueLabelArray(this.designations.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error(err) { },
      complete: () => {
        if (this.defaultValues.memebr_designation) {
          this.form.get('memebr_designation')?.setValue(this.defaultValues.memebr_designation);
        }
      },
    });
  }

  getMemberTypes() {
    this.setUpService.getMemberType(undefined, undefined, true).subscribe({
      next: (data) => {
        this.memberTypes = data;
        this.newMember_type = this.organizationService.convertToValueLabelArray(this.memberTypes.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error(err) { },
      complete: () => {
        if (this.defaultValues.member_type) {
          this.form.get('member_type')?.setValue(this.defaultValues.member_type);
        }
      },
    });
  }

  ngOnDestroy() {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }

  update(key: any, event: Select2UpdateEvent<any>, type: any) {
    key = event.value;
    if (type === 'memebr_department') {
      this.form.get('memebr_department')?.setValue(key);
    } else if (type === 'memebr_designation') {
      this.form.get('memebr_designation')?.setValue(key);
    } else if (type === 'member_type') {
      this.form.get('member_type')?.setValue(key);
    }
  }
}
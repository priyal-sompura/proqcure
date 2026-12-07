import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ICreateAccount } from '../../create-account.helper';
import { OrganizationService } from "../../../common/services/organization.service";
import { Select2Data, Select2UpdateEvent } from 'ng-select2-component';
import * as countryCodes from 'country-codes-list';

@Component({
  selector: 'app-step1',
  templateUrl: './step1.component.html',
})
export class Step1Component implements OnInit, OnDestroy {
  @Input('updateParentModel') updateParentModel: (
    part: Partial<ICreateAccount>,
    isFormValid: boolean
  ) => void;
  form: FormGroup;
  @Input() defaultValues: Partial<ICreateAccount>;

  private unsubscribe: Subscription[] = [];
  countries: any;
  avatarImage: string = 'url(./assets/media/avatars/blank.png)';
  loginFormError: any;
  errorMessage: any;
  LogoBase64String: any;
  overlay = false;
  data2: Select2Data = []
  newMemberTypes: any[];
  newDesignations: any[];
  newDepartments: any[];
  newRolelist: any[];
  newCountries: any[];
  country:any[];
  newCountryCodeList:any;
  typeParam:any;
  newCurrency: any[];
  
  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private OrganizationService: OrganizationService
  ) {
    this.OrganizationService.errorEvent.subscribe(error => {
      this.errorMessage = error;
      this.loginFormError = this.errorMessage;
    });
  }

  ngOnInit() {
    const urlParams = new URLSearchParams(window.location.search);
    this.typeParam = urlParams.get('type');
    this.country = Object.values(countryCodes.all());
    this.newCountryCodeList = this.OrganizationService.convertToCountryList(this.country, 'countryCallingCode');
    this.initForm();
    this.countryList();
    this.getCurrencyList();
    if (this.defaultValues.logo) {
      this.avatarImage = `url(${this.defaultValues.logo as string}`;
    }
    this.updateParentModel({}, this.checkForm());
  }



  getCurrencyList() {
    this.OrganizationService.getCurrencies(true).subscribe({
      next: (value) => {
        this.newCurrency = this.OrganizationService.convertToValueLabelArray(value.results, 'id', 'name');
      },
    });
  }

  initForm() {
    this.form = this.fb.group({
      type: [this.typeParam ? this.typeParam : this.defaultValues.type, [Validators.required]],
      logo: [this.defaultValues.logo],
      currency:[this.defaultValues.currency, Validators.required],
      name: [this.defaultValues.name, [Validators.required]],
      code: [this.defaultValues.code, [Validators.required, Validators.pattern(/^\d{5}$/)]],
      email: [this.defaultValues.email, [Validators.required , Validators.pattern("^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,4}$")]],
      phone_number: [this.defaultValues.phone_number, [Validators.required, Validators.pattern("^[0-9]*$")]],
      country: [this.defaultValues.country, [Validators.required]],
      country_code : [this.defaultValues.country_code, [Validators.required]],
      fax_country_code: [this.defaultValues.country_code, [Validators.required]],
      fax_no:  [this.defaultValues.fax_no, [Validators.required , Validators.pattern("^[0-9]*$")]],
      website: [this.defaultValues.website, [Validators.required, Validators.pattern('^(https?|ftp)://[\\w.-]+\\.([a-zA-Z]{2,20})(:[0-9]{1,5})?(/\\S*)?$')]],
      linkedin : [this.defaultValues.linkedin, [Validators.pattern('^(https?|ftp)://[\\w.-]+\\.([a-zA-Z]{2,20})(:[0-9]{1,5})?(/\\S*)?$')]],
      twitter : [this.defaultValues.twitter, [Validators.pattern('^(https?|ftp)://[\\w.-]+\\.([a-zA-Z]{2,20})(:[0-9]{1,5})?(/\\S*)?$')]],
      facebook : [this.defaultValues.facebook, [Validators.pattern('^(https?|ftp)://[\\w.-]+\\.([a-zA-Z]{2,20})(:[0-9]{1,5})?(/\\S*)?$')]],
      instagram : [this.defaultValues.instagram, [Validators.pattern('^(https?|ftp)://[\\w.-]+\\.([a-zA-Z]{2,20})(:[0-9]{1,5})?(/\\S*)?$')]],
    });

    const formChangesSubscr = this.form.valueChanges.subscribe((val: any) => {
      this.updateParentModel(val, this.checkForm());
    });
    this.unsubscribe.push(formChangesSubscr);
  }

  checkForm() {
    return !(
      this.form.get('name')?.hasError('required') ||
      (this.form.get('email')?.value && this.form.get('email')?.hasError('pattern'))||
      this.form.get('code')?.hasError('required') ||
      this.form.get('country')?.hasError('required') ||
      this.form.get('currency')?.hasError('required')  ||
      this.form.get('country_code')?.hasError('required') ||
      (this.form.get('phone_number')?.value && this.form.get('phone_number')?.hasError('pattern')) ||
      this.form.get('type')?.hasError('required')||
      this.form.get('fax_country_code')?.hasError('required')||
      this.form.get('fax_no')?.hasError('required') && this.form.get('fax_no')?.hasError('pattern')||
      (this.form.get('website')?.value && this.form.get('website')?.hasError('pattern'))||
      (this.form.get('linkedin')?.value && this.form.get('linkedin')?.hasError('pattern'))||
      // (this.form.get('linkedin')?.value === '') ||
      // (this.form.get('twitter')?.value === '') ||
      // (this.form.get('facebook')?.value === '') ||
      // (this.form.get('instagram')?.value === '') ||
      (this.form.get('website')?.value === '') ||
      (this.form.get('twitter')?.value && this.form.get('twitter')?.hasError('pattern'))||
      (this.form.get('facebook')?.value && this.form.get('facebook')?.hasError('pattern'))||
      (this.form.get('instagram')?.value && this.form.get('instagram')?.hasError('pattern'))
    );
  }

  onFileChange(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.avatarImage = `url(${reader.result as string}`;
        this.LogoBase64String = reader.result;
        this.form.get('logo')?.setValue(reader.result);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  removeAvatar(): void {
    this.avatarImage = 'url(./assets/media/avatars/blank.png)';
  }

  countryList() {
    this.OrganizationService.getCountries(true).subscribe({
      next: res => {
        this.countries = res;
        this.newCountries = this.OrganizationService.convertToValueLabelArray(this.countries.results, 'id', 'name');
        this.cdr.detectChanges();
      },
      error: (err) => {
      }, complete: () => {
        if (this.defaultValues.country) {
          this.form.get('country')?.setValue(this.defaultValues.country);
        }
      },
    });
  }

  ngOnDestroy() {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }
}

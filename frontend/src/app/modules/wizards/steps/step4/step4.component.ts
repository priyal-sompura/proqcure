import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray, FormControl , AbstractControl , ValidatorFn , ValidationErrors } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ICreateAccount, ICreateBillingAddress, ICreateBusinessAddress, ICreateIdentification, ICreateWorkAddress } from '../../create-account.helper';
import { OrganizationService } from "../../../common/services/organization.service";
import { Select2Data, Select2UpdateEvent } from 'ng-select2-component';
import * as countryCodes from 'country-codes-list';
import { limitYear } from 'src/app/proqcure/kt/_utils/limityear';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from 'src/app/modules/common/services/alert.service';




export function futureDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDate = new Date(control.value);
    if (selectedDate < today) {
      return { invalidDate: true };
    }
    return null;
  };
}

@Component({
  selector: 'app-step4',
  templateUrl: './step4.component.html',
})
export class Step4Component implements OnInit, OnDestroy {
  @Input('updateParentModel') updateParentModel: (
    part: Partial<ICreateAccount>,
    isFormValid: boolean
  ) => void;
  @Input('updateIdentificationModel') updateIdentificationModel: (
    part: Partial<ICreateIdentification>,
    isFormValid: boolean
  ) => void;
  @Input('updateWorkAddressModel') updateWorkAddressModel: (
    part: Partial<ICreateWorkAddress>,
    isFormValid: boolean
  ) => void;
  @Input('updateBusinessAddressModel') updateBusinessAddressModel: (
    part: Partial<ICreateBusinessAddress>,
    isFormValid: boolean
  ) => void;
  @Input('updateBillingAddressModel') updateBillingAddressModel: (
    part: Partial<ICreateBillingAddress>,
    isFormValid: boolean
  ) => void;
  form: FormGroup;
  billingaddressform: FormGroup;
  billingaddressname: boolean = false;
  businessaddressform: FormGroup;
  workAddressform: FormGroup;
  identificationform: FormGroup
  businessaddressname: boolean = false;
  @Input() defaultValues: Partial<ICreateAccount>;
  @Input() workaddress: Partial<ICreateWorkAddress>;
  @Input() businessaddress: Partial<ICreateBusinessAddress>
  @Input() billingaddress: Partial<ICreateBillingAddress>;
  @Input() type:any
  @Input() billingAddressInfo: any;
  @Input() businessAddressInfo: any;

  @Input() identificationValues: Partial<ICreateIdentification>;
  private unsubscribe: Subscription[] = [];
  countries: any;
  avatarImage: string = 'url(./assets/media/avatars/blank.png)';
  loginFormError: any;
  errorMessage: any;
  LogoBase64String: any;
  industries: any;
  business: any;
  overlay = false;
  data2: Select2Data = []
  newMemberTypes: any[];
  newDesignations: any[];
  newDepartments: any[];
  newRolelist: any[];
  newCountries: any[];
  newIndustries: any[];
  newBusiness: any[];
  isChangeCompanyDetails = false;
  addCompanyToggle: boolean = false;
  country: any[];
  newCountryCodeList: any;
  fileUploadedSuccessfully: any = [];
  newWork_address: any[];
  orgId: any;
  newCurrency: any[];



  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private OrganizationService: OrganizationService,
    private alert: AlertService

  ) {
    this.OrganizationService.errorEvent.subscribe(error => {
      this.errorMessage = error;
      this.loginFormError = this.errorMessage;
    });
  }

  ngOnInit() {
    this.country = Object.values(countryCodes.all());
    this.newCountryCodeList = this.OrganizationService.convertToCountryList(this.country, 'countryCallingCode');
    this.orgId = Number(localStorage.getItem('Org_Id'));
    this.initForm();
    this.countryList();
    this.getCurrencyList()
    this.getWorkAddress()
    if (this.defaultValues.logo) {
      this.avatarImage = `url(${this.defaultValues.logo as string}`;
    }

    this.listIndustries();
    this.countryList();
    this.businessList();
    this.updateIdentificationModel({}, this.checkidentificationform());
    this.updateParentModel({}, this.checkForm());
    this.updateBillingAddressModel({}, this.checkBillingAddressForm())
    this.updateWorkAddressModel({}, this.checkWorkAddressForm())
    this.updateBusinessAddressModel({}, this.checkBusinessAddressForm())
  }

  getWorkAddress() {
    if (this.orgId) {
      this.OrganizationService.getWorkAddress(true).subscribe({
        next: (val) => {
          this.newWork_address = this.OrganizationService.convertToValueLabelArray(val.results, 'id', 'title');
          this.cdr.detectChanges();
        }, error(err) {
          console.error('Error fetching work addresses:', err);
        }, complete: () => {
        },
      })
    }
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
      org_id: [localStorage.getItem('Org_Id')],
      join_also_as_cutomer: [this.defaultValues.join_also_as_cutomer, [Validators.required]],
      type: [this.defaultValues.type, [Validators.required]],
      logo: [this.defaultValues.logo],
      name: [this.defaultValues.name, [Validators.required]],
      currency:[this.defaultValues.currency, Validators.required],
      code: [this.defaultValues.code, [Validators.required, Validators.pattern(/^\d{5}$/)]],
      email: [this.defaultValues.email, [Validators.required]],
      phone_number: [this.defaultValues.phone_number, [Validators.required, Validators.pattern('[0-9]{10}')]],
      country: [this.defaultValues.country, [Validators.required]],
      country_code: [this.defaultValues.country_code, [Validators.required]],
      business_structure: [this.defaultValues.business_structure, [Validators.required],],
      industry: [this.defaultValues.industry, [Validators.required]],
      show_product_in_proqcure_mart: [this.defaultValues.show_product_in_proqcure_mart, [Validators.required]],
      same_billing_address: [this.defaultValues.same_billing_address, [Validators.required]],
      same_business_address: [this.defaultValues.same_business_address, [Validators.required]],
      join_as_same_comapny: [this.defaultValues.join_also_as_cutomer, [Validators.required]],
      billing_address: [this.defaultValues.billing_address, [Validators.required]],
      business_address: [this.defaultValues.business_address, [Validators.required]],
      join_as_both: [this.defaultValues.join_as_both]
    });
    this.identificationform = this.fb.group({
      component: this.fb.array([this.createidentification()]),
    });

    this.billingaddressform = this.fb.group({
      billing_address_name: [this.billingaddress?.billing_address_name, [Validators.required]],
      country: [this.billingaddress.country, Validators.required],
      state: [this.billingaddress.state, Validators.required],
      city: [this.billingaddress.city, Validators.required],
      postal_code: [this.billingaddress.postal_code, [Validators.required,Validators.pattern('[0-9]{6}')]],
      address_line_1: [this.billingaddress.address_line_1, Validators.required],
      address_line_2: [this.billingaddress.address_line_2,Validators.required],
    });

    this.workAddressform = this.fb.group({
      country: [this.workaddress.country, [Validators.required]],
      workAddressName: [this.workaddress.workAddressName, [Validators.required]],
      state: [this.workaddress.state, [Validators.required]],
      city: [this.workaddress.city, [Validators.required]],
      postal_code: [this.workaddress.postal_code, [Validators.required,Validators.pattern('[0-9]{6}')]],
      address_line_1: [this.workaddress.address_line_1, [Validators.required]],
      address_line_2: [this.workaddress.address_line_2, [Validators.required]]
    });

    this.businessaddressform = this.fb.group({
      business_address_name: [this.businessaddress.business_address_name, [Validators.required]],
      country: [this.businessaddress.country, Validators.required],
      state: [this.businessaddress.state, Validators.required],
      city: [this.businessaddress.city, Validators.required],
      postal_code: [this.businessaddress.postal_code, [Validators.required,Validators.pattern('[0-9]{6}')]],
      address_line_1: [this.businessaddress.address_line_1, Validators.required],
      address_line_2: [this.businessaddress.address_line_2, Validators.required]
    });

    const formChangesSubscr = this.form.valueChanges.subscribe((val: any) => {
      this.updateParentModel(val, this.checkForm());

      if (val.same_billing_address) {
        this.updateBillingAddressModel({}, this.checkBillingAddressForm())
      }
      if(val.business_address_name){
        this.updateBusinessAddressModel({}, this.checkBusinessAddressForm())
      }
    });
    const formChangesSubs = this.workAddressform.valueChanges.subscribe((val) => {
      this.updateWorkAddressModel(val, this.checkWorkAddressForm());
    });
    const formidentIficationSubscr = this.identificationform.valueChanges.subscribe((val) => {
      this.updateIdentificationModel(val, this.checkidentificationform());
      this.cdr.detectChanges()
    });

    const formChangesSub = this.businessaddressform.valueChanges.subscribe((val) => {
      this.updateBusinessAddressModel(val, (this.checkBusinessAddressForm()));

    });
    const formChangesSubsc = this.billingaddressform.valueChanges.subscribe((val) => {
      this.updateBillingAddressModel(val, this.checkBillingAddressForm());

    });
    if(this.type?.type){
      this.form.get('type')?.setValue(this.type?.type == 1 ? 2 : 1)
    }
    this.unsubscribe.push(formChangesSubscr,formChangesSub,formChangesSubsc, formidentIficationSubscr,formChangesSubs);
  }

  checkidentificationform(): boolean {
    if(!this.isChangeCompanyDetails){
      return true
    }else if (this.form.get('join_as_same_comapny')?.value){
      return true
    }else{
      const componentArray = this.identificationform.get('component') as FormArray;
      for (let i = 0; i < componentArray.length; i++) {
        const identificationFormGroup = componentArray.at(i) as FormGroup;
        if (
          identificationFormGroup.get('identification_name')?.hasError('required') ||
          identificationFormGroup.get('identification_file')?.hasError('required')
        ) {
          return false;
        }
      }
      return true;
    }
  }
  LimitYearHandler(event: any) {
    limitYear(event);
  }

  joinAsBoth() {
    this.form.get("join_as_both")?.setValue(true);
    this.isChangeCompanyDetails = true;
  }

  addCompany() {
    if (this.isChangeCompanyDetails && !this.addCompanyToggle) {
      this.addCompanyToggle = true;
      this.form.get('join_also_as_cutomer')?.setValue(true);
    } else {
      this.addCompanyToggle = false;
      this.form.get('join_also_as_cutomer')?.setValue(false);
    }
  }

  checkForm() {
    if (!this.isChangeCompanyDetails) {
      return true
    } else if (this.form.get('join_as_same_comapny')?.value){
      return true
    }else {
      return !(
        this.form.get('name')?.hasError('required') ||
        this.form.get('email')?.hasError('required') ||
        this.form.get('code')?.hasError('required') ||
        this.form.get('country')?.hasError('required') ||
        this.form.get('country_code')?.hasError('required') ||
        (this.form.get('phone_number')?.value && this.form.get('phone_number')?.hasError('pattern')) ||
        this.form.get('type')?.hasError('required')||
        this.form.get('fax_country_code')?.hasError('required')||
        this.form.get('fax_no')?.hasError('required') ||
        this.form.get('business_structure')?.hasError('required')||
        this.form.get('industry')?.hasError('required') ||
        this.form.get('currency')?.hasError('required') ||
        this.form.get('billing_address')?.hasError('required') ||
        this.form.get('business_address')?.hasError('required')
      );
    }
    return true;

  }

  checkBusinessAddressForm() {
    if (!this.isChangeCompanyDetails) {
      return true
    }else if (this.form.get('join_as_same_comapny')?.value){
      return true
    } else {
      if (this.businessaddressname) {
        return !(
          this.businessaddressform.get('state')?.hasError('required') ||
          this.businessaddressform.get('business_address_name')?.hasError('required') ||
          this.businessaddressform.get('country')?.hasError('required') ||
          this.businessaddressform.get('city')?.hasError('required') ||
          this.businessaddressform.get('postal_code')?.hasError('required') ||
          this.businessaddressform.get('postal_code')?.hasError('pattern') ||
          this.businessaddressform.get('address_line_1')?.hasError('required') ||
          this.businessaddressform.get('address_line_2')?.hasError('required')

        );
      } else if (this.businessaddressform.get('business_address_name')?.value == "") {
        return false
      } else {
        return true
      }
    }
  }
  checkBillingAddressForm() {
    if (!this.isChangeCompanyDetails) {
      return true
    }else if (this.form.get('join_as_same_comapny')?.value){
      return true
    } else {
      if (this.billingaddressname) {
        return !(
          this.billingaddressform.get('state')?.hasError('required') ||
          this.billingaddressform.get('business_address_name')?.hasError('required') ||
          this.billingaddressform.get('country')?.hasError('required') ||
          this.billingaddressform.get('city')?.hasError('required') ||
          this.billingaddressform.get('postal_code')?.hasError('required') ||
          this.billingaddressform.get('postal_code')?.hasError('pattern') ||
          this.billingaddressform.get('address_line_1')?.hasError('required') ||
          this.billingaddressform.get('address_line_2')?.hasError('required')
        );
      } else if (this.billingaddressform.get('billing_address_name')?.value == "") {
        return false
      } else {
        return true
      }
    }
  }

  checkWorkAddressForm() {
    if(!this.isChangeCompanyDetails){
      return true
    }else if (this.form.get('join_as_same_comapny')?.value){
      return true
    }else{
      return !(
        this.workAddressform.get('state')?.hasError('required') ||
        this.workAddressform.get('workAddressName')?.hasError('required') ||
        this.workAddressform.get('country')?.hasError('required') ||
        this.workAddressform.get('city')?.hasError('required') ||
        this.workAddressform.get('postal_code')?.hasError('required') ||
        this.workAddressform.get('postal_code')?.hasError('pattern') ||
        this.workAddressform.get('address_line_1')?.hasError('required') ||
        this.workAddressform.get('address_line_2')?.hasError('required')

      );
    }
  }
  createidentification(item?: any): FormGroup {
    return this.fb.group({
      id: item?.id,
      identification_name: new FormControl(item?.identification_name ?? '', Validators.required),
      identification_file: new FormControl(item?.identification_file ?? '', Validators.required),
      identification_expiry: new FormControl( item?.identification_expiry ?? Validators.required , futureDateValidator()),
    });
  }

  addidentification(item?: any) {
    const newItem = this.createidentification(item);
    this.identificationArray?.push(newItem);
  }

  removeidentification(index: number) {
    if (this.identificationArray!.length > 1) {
      this.identificationArray?.removeAt(index);
    }
  }

  get identificationArray(): FormArray | null {
    return this.identificationform?.get('component') as FormArray | null;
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

  handleFileUpload(event: any, index: number): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result
        const identificationArray = this.identificationform.get('component') as FormArray;
        const identificationFormGroup = identificationArray.at(index) as FormGroup;
        identificationFormGroup.get('identification_file')?.setValue(base64String);
        this.fileUploadedSuccessfully[index] = true;
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'success',
          timer: 5000,
          title: 'File uploaded successfully'
        };
        this.alert.showAlert(options)
        this.checkidentificationform()
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  removeAvatar(): void {
    this.avatarImage = 'url(./assets/media/avatars/blank.png)';
  }

  setNewBusinessAddress(event: any) {
    if (this.form.get('same_business_address')) {
      this.businessaddressname = true;
      this.form.get('business_address_name')?.setValue(this.workaddress.workAddressName);
    } else {
      this.form.get('business_address_name')?.setValue('');
      this.businessaddressname = false;
    }
  }

  setNewBillingAddress(event: any) {
    if (this.form.get('same_billing_address')) {
      this.billingaddressname = true;
      this.form.get('billing_address_name')?.setValue(this.workaddress.workAddressName);
    } else {
      this.billingaddressname = false;
      this.form.get('billing_address_name')?.setValue('');
    }
  }

  listIndustries() {
    this.OrganizationService.getIndustries(undefined, undefined, true).subscribe({
      next: res => {
        this.industries = res;
        this.newIndustries = this.OrganizationService.convertToValueLabelArray(this.industries.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error: err => { },
      complete: () => {
        if (this.defaultValues.industry) {
          this.form.get('industry')?.setValue(this.defaultValues.industry);
        }
      },
    })
  }

  countryList() {
    this.OrganizationService.getCountries(true).subscribe({
      next: res => {
        this.countries = res;
        this.newCountries = this.OrganizationService.convertToValueLabelArray(this.countries.results, 'id', 'name');
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error("in step 2", err)
      },
      complete: () => {
        if (this.defaultValues?.country) {
          this.form.get('country')?.setValue(this.defaultValues?.country);
        }
        if (this.defaultValues?.billing_address?.country) {
          let bilingAddress = this.form.controls['billing_address'].value;
          bilingAddress['country'] = this.form.controls['billing_address'].value['country'];
        }
        if (this.defaultValues?.business_address?.country) {
          let businessAddress = this.form.controls['business_address'].value;
          businessAddress['country'] = this.form.controls['business_address'].value['country'];
        }
      },
    })
  }

  businessList() {
    this.OrganizationService.businessStructure(true).subscribe({
      next: (res) => {
        this.business = res;
        this.newBusiness = this.OrganizationService.convertToValueLabelArray(this.business.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error: err => { },
      complete: () => {
        if (this.defaultValues.business_structure) {
          this.form.get('business_structure')?.setValue(this.defaultValues.business_structure);
        }
      },
    })
  }

  ngOnDestroy() {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }

  update(key: any, event: Select2UpdateEvent<any>, type: any) {
    key = event.value;
    if (type === 'industry') {
      this.form.get('industry')?.setValue(key);
    } else if (type === 'country') {
      this.form.get('country')?.setValue(key);
    } else if (type === 'businessStructure') {
      this.form.get('businessStructure')?.setValue(key);
    }
  }
}

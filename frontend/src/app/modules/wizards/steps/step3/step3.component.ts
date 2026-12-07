import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormControl, FormArray } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ICreateAccount, ICreateBillingAddress, ICreateBusinessAddress, ICreateWorkAddress } from '../../create-account.helper';
import { OrganizationService } from "../../../common/services/organization.service";
import { Select2Data, Select2UpdateEvent } from 'ng-select2-component';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SetUpService } from 'src/app/modules/common/services/set-up.service';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-step3',
  templateUrl: './step3.component.html',
})
export class Step3Component implements OnInit {
  @Input('updateParentModel') updateParentModel: (
    part: Partial<ICreateAccount>,
    isFormValid: boolean
  ) => void;

  @Input('updateBillingAddressModel') updateBillingAddressModel: (
    part: Partial<ICreateBillingAddress>,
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

  @Input() defaultValues: Partial<ICreateAccount>;
  @Input() billingaddress: Partial<ICreateBillingAddress>;
  @Input() workaddress: Partial<ICreateWorkAddress>
  @Input() businessaddress: Partial<ICreateBusinessAddress>
  @Input() billingAddressInfo: any;
  @Input() businessAddressInfo: any;

  private unsubscribe: Subscription[] = [];

  modalConfig: ModalConfig = {
    modalTitle: 'Address Form',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;
  private authLocalStorageToken = `${environment.appVersion}-${environment.USERDATA_KEY}`;
  form: FormGroup;
  billingaddressform: FormGroup;
  billingaddressname: boolean = false;
  businessaddressform: FormGroup;
  workAddressform: FormGroup
  businessaddressname: boolean = false;
  overlay = false;
  newCountries: any[];
  newIndustries: any[];
  countries: any;
  industries: any;
  addressList: any = [];
  newWork_address: any[];
  orgId: any;
  mergedData: { workAddressName: any; country: any; state: any; city: any; zipcode: any; address_line_1: any; address_line_2: any; };
  business: any;
  newBusiness: any[];

  constructor(
    private fb: FormBuilder,
    private OrganizationService: OrganizationService,
    private cdr: ChangeDetectorRef,
    private setupservice: SetUpService,
  ) { }

  ngOnInit() {
    this.orgId = localStorage.getItem('Org_Id');
    this.addressList = [{ value: 'a1', label: 'Add New Address' }];
    this.initForm();
    this.countryList();
    this.updateParentModel({}, this.checkForm());
    this.getWorkAddress();
    this.businessList();
    //  this.updateBillingAddressModel({}, this.checkBillingAddressForm())
    // this.updateWorkAddressModel({}, this.checkWorkAddressForm())
    // this.updateBusinessAddressModel({}, this.checkBusinessAddressForm())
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

  initForm() {
    this.workAddressform = this.fb.group({
      workAddressName: [this.workaddress.workAddressName, Validators.required],
      country: [this.workaddress.country, Validators.required],
      state: [this.workaddress.state, Validators.required],
      city: [this.workaddress.city, Validators.required],
      zipcode: [this.workaddress.zipcode, [Validators.required, Validators.pattern('[0-9]{6}')]],
      address_line_1: [this.workaddress.address_line_1, Validators.required],
      address_line_2: [this.workaddress.address_line_2, Validators.required],
    });

    this.form = this.fb.group({
      show_product_in_proqcure_mart: [this.defaultValues.show_product_in_proqcure_mart, [Validators.required]],
      billing_address: [this.defaultValues.billing_address, [Validators.required]],
      business_address: [this.defaultValues.business_address, [Validators.required]],
    });
    const formChangesSubscr = this.form.valueChanges.subscribe((val) => {
      this.updateParentModel(val, this.checkForm());
    });

    this.unsubscribe.push(formChangesSubscr);
  }

  checkForm() {
    return !(
      this.form.get('billing_address')?.hasError('required') ||
      this.form.get('business_address')?.hasError('required') ||
      this.form.get('show_product_in_proqcure_mart')?.hasError('required')
    );
  }

  checkWorkAddressForm() {
    return !(
      this.workAddressform.get('state')?.hasError('required') ||
      this.workAddressform.get('workAddressName')?.hasError('required') ||
      this.workAddressform.get('country')?.hasError('required') ||
      this.workAddressform.get('city')?.hasError('required') ||
      this.workAddressform.get('zipcode')?.hasError('required') ||
      this.workAddressform.get('zipcode')?.hasError('pattern') ||
      this.workAddressform.get('address_line_1')?.hasError('required') ||
      this.workAddressform.get('address_line_2')?.hasError('required')
    );
  }


  countryList() {
    this.OrganizationService.getCountries(true).subscribe({
      next: res => {
        this.countries = res;
        this.newCountries = this.OrganizationService.convertToValueLabelArray(this.countries.results, 'id', 'name');
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error("in step 3", err)
      },
      complete: () => {
        if (this.workaddress.country) {
          this.form.get('country')?.setValue(this.workaddress.country);
        }
        if (this.billingaddress.country) {
          this.billingaddressform.get('country')?.setValue(this.billingaddress.country);
        }
        if (this.businessaddress.country) {
          this.businessaddressform.get('country')?.setValue(this.businessaddress.country);
        }
      },
    })
  }

  businessList() {
    this.OrganizationService.businessStructure(true).subscribe({
      next: (res) => {
        this.business = res;
        this.newBusiness = this.OrganizationService.convertToValueLabelArray(res.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error: err => { },
      complete: () => {
        if (this.defaultValues.business_structure) {
          this.form.get('business_structure')?.setValue(this.defaultValues.business_structure);
          this.cdr.detectChanges()
        }
      },
    })
  }

  setNewBusinessAddress(event: any) {
    if (event === "a1") {
      this.form.get("same_business_address")?.setValue(false)
      this.businessaddressname = true;
    } else {
      this.businessaddressname = false;
      this.form.get('business_address_name')?.setValue(event);
    }
  }

  setNewBillingAddress(event: any) {
    if (event === "a1") {
      this.form.get("same_billing_address")?.setValue(false)
      this.billingaddressname = true;
    } else {
      this.billingaddressname = false;
      this.form.get('billing_address_name')?.setValue(event);
    }
  }
  openModal() {
    this.workAddressform.reset();
    this.modalComponent.open();
  }
  submit() {
    if (this.workAddressform && this.workAddressform.status == 'VALID') {
      let lsValue: any = localStorage.getItem(this.authLocalStorageToken);
      const authData = JSON.parse(lsValue);
      const body =
      {
        'organization': Number(localStorage.getItem('Org_Id')),
        'code': authData.code,
        'title': this.workAddressform.get('workAddressName')?.value,
        'address': {
          'country': this.workAddressform.get('country')?.value,
          'state': this.workAddressform.get('state')?.value,
          'city': this.workAddressform.get('city')?.value,
          'postal_code': this.workAddressform.get('zipcode')?.value,
          'address_line_1': this.workAddressform.get('address_line_1')?.value,
          'address_line_2': this.workAddressform.get('address_line_2')?.value
        }
      }
      this.cdr.detectChanges();
      this.modalComponent.close();
      const orgId = Number(localStorage.getItem('Org_Id'))
      this.setupservice.createworkaddress(body, orgId).subscribe({
        next: (value) => {
          this.getWorkAddress();
          this.cdr.detectChanges();
          this.workAddressform.reset()
        }, error(err) {
        },
      });
    }
    else {
      this.workAddressform.markAllAsTouched()
      return false;
    }
    return true;
  }


  ngOnDestroy() {
  }
}
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { OrganizationService } from '../../common/services/organization.service';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { BehaviorSubject, Subscription } from 'rxjs';
import { SetUpService } from '../../common/services/set-up.service';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { Select2Data, Select2UpdateEvent } from 'ng-select2-component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-customer-overview',
  templateUrl: './customer-overview.component.html',
})
export class CustomerOverviewComponent implements OnInit {
  form: FormGroup;
  organizations: any;
  test: any;
  productId: any;
  edit = false;
  orgSubscribe: any;
  industries: any;
  orgForm: FormGroup;
  workAddressform:FormGroup
  billingaddressform:FormGroup
  businessaddressform:FormGroup
  isLoading$: BehaviorSubject<boolean> = new BehaviorSubject<boolean>(false);
  isLoading: boolean;
  userAccess: any;
  isFileChange: boolean = false;
  LogoBase64String: any;
  userSubscribe: any;
  private unsubscribe: Subscription[] = [];
  url: any;
  avatarImage = 'url(./assets/media/avatars/blank.png)';
  workAddresses: any;
  newWorkadress: any[];
  overlay = false;
  data2: Select2Data = [];
  newIndustries: any[];
  industry: any;
  newCurrency: any[];
  maxDescriptionChars: any = 255;
  maxOrganizationNameChars: any = 256;
   isEditMode: boolean = true;


  constructor(
    private fb: FormBuilder,
    private alert: AlertService,
    private cdr: ChangeDetectorRef,
    private organizationService: OrganizationService,
    private setUpService: SetUpService,
    private route: Router
  ) {
    const loadingSubscr = this.isLoading$
      .asObservable()
      .subscribe((res) => (this.isLoading = res));
    this.unsubscribe.push(loadingSubscr);

    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.getOrganizations();
    });
  }

  ngOnInit() {
    this.initForm();
    this.getOrganizations();
    this.getWorkAddress();
    this.listIndustries();
    this.getCurrencyList();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact;
    });
  }

  initForm() {
    this.orgForm = this.fb.group({
      organization: [localStorage.getItem("Org_Id")],
      logo: [''],
      type: [''],
      name: ['', Validators.required],
      industry: new FormControl({ value: '', disabled: true }),
      email: ['', Validators.required],
      show_products_in_proqcure_mart: [false, Validators.required],
      code: ['', Validators.required],
      description: ['', Validators.required],
      billing_address:['', Validators.required],
      business_address:['', Validators.required],
      currency:['', Validators.required],
    });
  }

  getCurrencyList() {
    this.organizationService.getCurrencies(true).subscribe({
      next: (value) => {
        this.newCurrency = this.organizationService.convertToValueLabelArray(value.results, 'id', 'name');
      },
    });
  }

  get selectedCurrencyName(): string {
    const selectedCurrencyId = this.orgForm.controls['currency'].value;
    const currency = this.newCurrency.find(c => c.value === selectedCurrencyId);
    return currency ? currency.label : '';
  }




  getOrganizations() {
    const organizations: any = localStorage.getItem('organization');
    this.organizations = JSON.parse(organizations);
    this.cdr.detectChanges();
    this.edit = false;
  }

  getWorkAddress() {
    this.setUpService.getWorkAddress().subscribe({
      next: (val) => {
        this.workAddresses = val;
        this.newWorkadress = this.organizationService.convertToValueLabelArray(
          this.workAddresses.results,
          'id',
          'title'
        );
        this.cdr.detectChanges();
      },
      error: (err) => { },
      complete: () => {
        if (this.organizations?.billing_address_data) {
          this.orgForm.get('billing_address')?.setValue(parseInt(this.organizations?.billing_address_data?.id));
        }
        if (this.organizations?.business_address_data) {
          this.orgForm.get('business_address')?.setValue(parseInt(this.organizations?.business_address_data?.id));
        }
        this.cdr.detectChanges()
      },
    });
  }

  update(key: any, event: Select2UpdateEvent<any>, type: any) {
    key = event.value;
    if (type === 'billing_address') {
      this.orgForm.get('billing_address')?.setValue(key);
    } else if (type === 'industry') {
      this.orgForm.get('industry')?.setValue(key);
    }
  }

  formEdit() {
    this.edit = true;
    this.orgForm.patchValue(this.organizations);
    if (this.organizations?.billing_address_data) {
      this.orgForm.get('billing_address')?.setValue(parseInt(this.organizations?.billing_address_data?.id));
    }
    if (this.organizations?.business_address_data) {
      this.orgForm.get('business_address')?.setValue(parseInt(this.organizations?.business_address_data?.id));
    }
    this.orgForm.get('type')?.setValue(String(this.organizations.type))
    this.avatarImage = `url(${this.organizations.logo})`;
  }

  listIndustries() {
    this.organizationService.getIndustries(undefined,undefined,true).subscribe({
      next: (res) => {
        this.industries = res;
        this.industries?.results.map((elem: any) => {
          if (elem.id === this.organizations.industry) {
            this.industry = elem.name
          }
        })
        this.newIndustries = this.organizationService.convertToValueLabelArray(this.industries.results, 'id', 'name');
        this.cdr.detectChanges()
      },
      error: (err) => { },
      complete: () => {
        if (this.orgForm.value.industry) {
          this.orgForm.get('industry')?.setValue(this.orgForm.value.industry);
        }
      },
    });
  }

  onFileChange(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.avatarImage = `url(${reader.result as string}`;
        this.LogoBase64String = reader.result;
        this.orgForm.get('logo')?.setValue(reader.result);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  getAddress(data: any) {
    let item = '-';
    if (data) {
        item = `${data.address_line_1}, ${data.address_line_2}, ${data.city}`;
        if (data.state) item += `\n${data.state}`;
        if (data.country_name) item += `, ${data.country_name}`;
        if (data.postal_code) item += ` - ${data.postal_code}`;
    }
    return item;
}



  saveSettings() {
    if (this.orgForm.valid) {
      this.isLoading$.next(true);
      if (this.LogoBase64String !== null) {
        this.orgForm.get('logo')?.setValue(this.LogoBase64String);
      } else {
        this.orgForm.removeControl('logo');
      }
      setTimeout(() => {
        this.isLoading$.next(false);
        this.cdr.detectChanges();
      }, 1500);
      this.organizationService.updateOrganizations(this.organizations.id, this.orgForm.value,true).subscribe({
        next: (value) => {
          this.trigger();
          this.organizations = value;
          localStorage.setItem("organization", JSON.stringify(this.organizations));
          this.cdr.detectChanges();
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Profile Details updated successfully',
          };
          this.alert.showAlert(options);
          this.cdr.detectChanges();
        },
      });
    } else {
      this.orgForm.markAllAsTouched();
    }
  }

  removeAvatar(): void {
    this.avatarImage = 'url(./assets/media/avatars/blank.png)';
  }

  trigger() {
    this.organizationService.triggerEventOrg();
  }

  Cancel() {
    this.edit = false;
  }

  ngOnDestroy() {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe?.unsubscribe();
  }
}

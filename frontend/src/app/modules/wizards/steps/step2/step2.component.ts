import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormControl, FormArray , AbstractControl ,ValidatorFn , ValidationErrors } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ICreateAccount, ICreateIdentification } from '../../create-account.helper';
import { OrganizationService } from "../../../common/services/organization.service";
import { Select2Data, Select2UpdateEvent } from 'ng-select2-component';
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
  selector: 'app-step2',
  templateUrl: './step2.component.html',
})
export class Step2Component implements OnInit, OnDestroy {
  @Input('updateParentModel') updateParentModel: (
    part: Partial<ICreateAccount>,
    isFormValid: boolean
  ) => void;
  @Input('updateIdentificationModel') updateIdentificationModel: (
    part: Partial<ICreateIdentification>,
    isFormValid: boolean
  ) => void;
  form: FormGroup;
  identificationform: FormGroup
  billingaddressform: FormGroup;
  billingaddressname: boolean = false;
  businessaddressform: FormGroup;
  businessaddressname: boolean = false;
  @Input() defaultValues: Partial<ICreateAccount>;
  @Input() identificationValues: Partial<ICreateIdentification>;

  private unsubscribe: Subscription[] = [];
  business: any;
  overlay = false;
  newIndustries: any[];
  newBusiness: any[];
  LogoBase64String: any;
  fileUploadedSuccessfully: boolean = false;
  industries: any;
  constructor(
    private fb: FormBuilder,
    private OrganizationService: OrganizationService,
    private cdr: ChangeDetectorRef,
    private alert: AlertService

  ) { }

  ngOnInit() {
    this.initForm();
    this.updateParentModel({}, this.checkForm());
    this.updateIdentificationModel({}, this.checkidentificationform());
    this.businessList();
    this.listIndustries();
    if (this.identificationValues?.component?.length > 0) {
      this.identificationValues.component?.forEach((item: any) => {
        this.addidentification(item)
      });
      this.removeidentification(0)
    }
  }

  LimitYearHandler(event: any) {
    limitYear(event);
  }
  
  createidentification(item?: any): FormGroup {
    return this.fb.group({
      id: item?.id,
      identification_name: new FormControl(item?.identification_name ?? '', Validators.required),
      identification_file: new FormControl(item?.identification_file ?? '', Validators.required),
      identification_expiry: new FormControl( item?.identification_expiry ?? Validators.required ,futureDateValidator()),
    });
  }

  initForm() {
    this.billingaddressform = this.fb.group({
      country: ['',],
      state: ['',],
      city: ['',],
      postal_code: ['', Validators.pattern('[0-9]{6}')],
      address_line_1: ['',],
      address_line_2: ['']
    });

    this.businessaddressform = this.fb.group({
      country: ['',],
      state: ['',],
      city: ['',],
      postal_code: ['', Validators.pattern('[0-9]{6}')],
      address_line_1: ['',],
      address_line_2: ['']
    });

    this.form = this.fb.group({
      business_structure: [this.defaultValues.business_structure, [Validators.required]],
      industry: [this.defaultValues.industry, [Validators.required]],

    });
    this.identificationform = this.fb.group({
      component: this.fb.array([this.createidentification()]),
    });
    const formChangesSubscr = this.form.valueChanges.subscribe((val) => {
      this.updateParentModel(val, this.checkForm());
    });
    const formidentIficationSubscr = this.identificationform.valueChanges.subscribe((val) => {
      this.updateIdentificationModel(val, this.checkidentificationform());
      this.cdr.detectChanges()
    });
    this.unsubscribe.push(formChangesSubscr);
  }


  checkForm() {
    return !(
      this.form.get('business_structure')?.hasError('required')
    );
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
        this.fileUploadedSuccessfully = true;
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

  checkidentificationform(): boolean {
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

  
  listIndustries() {
    this.OrganizationService.getIndustries(undefined,undefined,true).subscribe({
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
  

  ngOnDestroy() {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }
}

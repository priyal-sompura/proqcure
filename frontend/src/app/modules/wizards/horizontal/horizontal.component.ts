import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { BehaviorSubject, Subscription } from 'rxjs';
import { ICreateAccount, ICreateBillingAddress, ICreateBusinessAddress, ICreateIdentification, ICreateWorkAddress, IcreateMember, identificationInits, initBillingAddress, initBusinessAddress, initMember, initWorkAddress, inits } from '../create-account.helper';
import { OrganizationService } from '../../common/services/organization.service';
import { SetUpService } from '../../common/services/set-up.service';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { AuthHTTPService } from '../../auth/services/auth-http';
import { OrganizationHandlerUtil } from 'src/app/proqcure/kt/_utils/organizationUtil';

export interface StepType {
  id: number;
  title: string;
}

@Component({
  selector: 'app-horizontal',
  templateUrl: './horizontal.component.html',
})
export class HorizontalComponent implements OnInit, OnDestroy {
  formsCount = 7;
  isHorizontalPage = true;

  account$: BehaviorSubject<ICreateAccount> =
    new BehaviorSubject<ICreateAccount>(inits);
  account2$: BehaviorSubject<ICreateAccount> =
    new BehaviorSubject<ICreateAccount>(inits);
  member$: BehaviorSubject<IcreateMember> =
    new BehaviorSubject<IcreateMember>(initMember);
  billingaddress$: BehaviorSubject<ICreateBillingAddress> =
    new BehaviorSubject<ICreateBillingAddress>(initBillingAddress);
  billingaddress2$: BehaviorSubject<ICreateBillingAddress> =
    new BehaviorSubject<ICreateBillingAddress>(initBillingAddress);
  workaddress$: BehaviorSubject<ICreateWorkAddress> =
    new BehaviorSubject<ICreateWorkAddress>(initWorkAddress);
  workaddress2$: BehaviorSubject<ICreateWorkAddress> =
    new BehaviorSubject<ICreateWorkAddress>(initWorkAddress);
  businessaddress$: BehaviorSubject<ICreateBusinessAddress> =
    new BehaviorSubject<ICreateBusinessAddress>(initBusinessAddress);

  businessaddress2$: BehaviorSubject<ICreateBusinessAddress> =
    new BehaviorSubject<ICreateBusinessAddress>(initBusinessAddress);
  currentStep$: BehaviorSubject<number> = new BehaviorSubject(1);

  identification$: BehaviorSubject<ICreateIdentification> =
    new BehaviorSubject<ICreateIdentification>(identificationInits);
  identificationstep4$: BehaviorSubject<ICreateIdentification> =
    new BehaviorSubject<ICreateIdentification>(identificationInits);
  isCurrentFormValid$: BehaviorSubject<boolean> = new BehaviorSubject<boolean>(
    false
  );
  private unsubscribe: Subscription[] = [];

  steps: StepType[] = [
    {
      id: 1,
      title: 'Organization Basic Details'
    },
    {
      id: 2,
      title: 'Business Info'
    },
    {
      id: 3,
      title: 'Address Info'
    },
    {
      id: 4,
      title: 'Organization Type'
    },
    {
      id: 5,
      title: 'Set-up'
    },
    {
      id: 6,
      title: 'My Profile'
    },
    {
      id: 7,
      title: 'Completed'
    }
  ]
  organization: any;
  workAddressId: any;
  departmentId: any;
  designationId: any;
  nextSteps: number;
  memberTypeId: any;
  loginFormError: any;
  memberFormError: any;
  btnHide: boolean;
  queryParams: any;
  billingAddressInfo: any;
  currentUser: any = localStorage.getItem(`${environment.appVersion}-${environment.USERDATA_KEY}`);
  loggedInUser: any = JSON.parse(this.currentUser);
  docFile: any;
  Docbase64String: any;
  IdentificationFormValid: boolean = false;
  billingaddressformValid: boolean = false;
  workAddressValid: boolean = false;
  businessAddressValid: boolean = false;
  updateAccountValid: boolean;
  orgItem: any;
  isHideBackButton = false;
  getOrgWorkAddress: any;

  constructor(
    private organizationService: OrganizationService,
    private setupservice: SetUpService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private router: Router,
    private alert: AlertService,
    private auth : AuthHTTPService
  ) { 
    this.organizationService.getOrgWorkAddress().subscribe({
      next: (value: any) => {
        this.getOrgWorkAddress = value;
      }
    });
  }

  ngOnInit(): void {
    const item: any = localStorage.getItem(`${environment.appVersion}-${environment.USERDATA_KEY}`);
    this.orgItem = JSON.parse(item)
    this.queryParams = this.route.snapshot.queryParams;
    if(this.queryParams.id){
      this.isHideBackButton = true;
    }
      this.updateMeData();
    if (!this.orgItem.companies || this.orgItem.companies.length === 0) {
      this.currentStep$.next(1);
      this.steps = [
        { id: 1, title: 'Organization Basic Details' },
        { id: 2, title: 'Business Info' },
        { id: 3, title: 'Address Info' },
        { id: 4, title: 'Organization Type' },
        { id: 5, title: 'Set-up' },
        { id: 6, title: 'My Profile' },
        { id: 7, title: 'Completed' }
      ];
    } else if (this.orgItem.companies.length === 1) {
      if (this.orgItem.is_member_create) {
        this.currentStep$.next(4);
        if(this.currentStep$.value === 4){
          this.isHideBackButton = true;
        }
        if (this.getOrgWorkAddress === true) {
          this.steps = [
            { id: 3, title: 'Address Info' },
            { id: 4, title: 'Organization Type' },
            { id: 7, title: 'Completed' }
          ];
        } else {
          this.steps = [
            { id: 4, title: 'Organization Type' },
            { id: 7, title: 'Completed' }
          ];
        }
      } else {
        this.currentStep$.next(4);
        if(this.currentStep$.value === 4){
          this.isHideBackButton = true;
        }
        this.steps = [
          { id: 4, title: 'Organization Type' },
          { id: 5, title: 'Set-up' },
          { id: 6, title: 'My Profile' },
          { id: 7, title: 'Completed' }
        ];
      }
    } else if (this.orgItem.companies.length === 2) {
      if (this.orgItem.is_member_create) {
      } else {
        this.currentStep$.next(5);
        if(this.currentStep$.value === 5){
          this.isHideBackButton = true;
        }
        this.steps = [
          { id: 5, title: 'Set-up' },
          { id: 6, title: 'My Profile' },
          { id: 7, title: 'Completed' }
        ];
      }
    }
  }


  updateAccount = (part: Partial<ICreateAccount>, isFormValid: boolean) => {
    const currentAccount = this.account$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.account$.next(updatedAccount);
    this.updateAccountValid = isFormValid
    this.valid()
  };

  updateAccount2 = (part: Partial<ICreateAccount>, isFormValid: boolean) => {
    const currentAccount = this.account2$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.account2$.next(updatedAccount);
    this.updateAccountValid = isFormValid
    this.valid()
  };

  valid() {
    if (this.currentStep$.value == 2) {
      this.isCurrentFormValid$.next(this.updateAccountValid && this.IdentificationFormValid);
    } else if (this.currentStep$.value == 3) {
      this.isCurrentFormValid$.next(this.updateAccountValid);
    } else if (this.currentStep$.value == 4){
      if(this.account2$.value.join_also_as_cutomer){
        this.isCurrentFormValid$.next(true)
      }else{
        this.isCurrentFormValid$.next(this.updateAccountValid && this.workAddressValid && this.businessAddressValid && this.billingaddressformValid && this.IdentificationFormValid);
      }
    } else {
      this.isCurrentFormValid$.next(this.updateAccountValid);
    }
    this.cdr.detectChanges()

  }

  updateMember = (part: Partial<ICreateAccount>, isFormValid: boolean) => {
    const currentAccount = this.member$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.member$.next(updatedAccount);
    if (this.currentStep$.value == 2) {
      this.isCurrentFormValid$.next(isFormValid && this.IdentificationFormValid);
    } else if (this.currentStep$.value == 3) {

      this.isCurrentFormValid$.next(isFormValid && this.workAddressValid && this.businessAddressValid && this.billingaddressformValid);
    } else {
      this.isCurrentFormValid$.next(isFormValid);
    }
  };

  updateBillingAddress = (part: Partial<ICreateBillingAddress>, isFormValid: boolean) => {
    const currentAccount = this.billingaddress$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.billingaddress$.next(updatedAccount);
    this.billingaddressformValid = isFormValid
    this.valid()
  };

  
  updateBillingAddress4 = (part: Partial<ICreateBillingAddress>, isFormValid: boolean) => {
    const currentAccount = this.billingaddress2$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.billingaddress2$.next(updatedAccount);
    this.billingaddressformValid = isFormValid
    this.valid()
  };
  updateBusinessAddress = (part: Partial<ICreateBusinessAddress>, isFormValid: boolean) => {
    const currentAccount = this.businessaddress$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.businessaddress$.next(updatedAccount);
    this.businessAddressValid = isFormValid
    this.valid()
  };
  updateBusinessAddress4 = (part: Partial<ICreateBusinessAddress>, isFormValid: boolean) => {
    const currentAccount = this.businessaddress2$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.businessaddress2$.next(updatedAccount);
    this.businessAddressValid = isFormValid
    this.valid()
  };
  updateWorkAddress = (part: Partial<ICreateWorkAddress>, isFormValid: boolean) => {
    const currentAccount = this.workaddress$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.workaddress$.next(updatedAccount);
    this.workAddressValid = isFormValid


    this.valid()
  };
  updateWorkAddressStep4 = (part: Partial<ICreateWorkAddress>, isFormValid: boolean) => {
    const currentAccount = this.workaddress2$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.workaddress2$.next(updatedAccount);
    this.workAddressValid = isFormValid
    this.valid()
  };

  updateIdentification = (part: Partial<ICreateIdentification>, isFormValid: boolean) => {
    const currentAccount = this.identification$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.identification$.next(updatedAccount);
    this.IdentificationFormValid = isFormValid
    this.isCurrentFormValid$.next(isFormValid);
    this.cdr.detectChanges()
  };

  updateIdentificationstep4 = (part: Partial<ICreateIdentification>, isFormValid: boolean) => {
    const currentAccount = this.identificationstep4$.value;
    const updatedAccount = { ...currentAccount, ...part };
    this.identificationstep4$.next(updatedAccount);
    this.IdentificationFormValid = isFormValid
    this.isCurrentFormValid$.next(isFormValid);
    this.cdr.detectChanges()
  };

  nextStep() {
    this.nextSteps = this.calculateStepChange('nextStep', this.currentStep$.value, this.steps);
    if (this.nextSteps > this.formsCount) {
      return;
    }
    if (this.currentStep$.value === 2) {
      this.createOrganization();
      this.account$.value.company_documents = this.identification$.value.component;
    }else if (this.currentStep$.value === 3){
      this.createOrganization();
    }
    
     else if (this.currentStep$.value === 4) {
      this.account2$.value.company_documents = this.identificationstep4$.value.component
      this.createNewCompany();
    } else if (this.currentStep$.value === 5) {
      this.currentStep$.next(this.nextSteps);
    } else if (this.currentStep$.value === 6) {
      this.createMember();
    } else {
      this.currentStep$.next(this.nextSteps);
    }
  }

  calculateStepChange(direction: 'prevStep' | 'nextStep', currentStep: number, steps: { id: number }[]): number {
    const currentIndex = steps.findIndex(step => step.id === currentStep);
    
    if (direction === 'prevStep') {
      if (currentIndex > 0) {
        return steps[currentIndex - 1].id;
      } else {
        return currentStep;
      }
    } else { // nextStep
      if (currentIndex < steps.length - 1) {
        return steps[currentIndex + 1].id;
      } else {
        return currentStep;
      }
    }
  }

  prevStep() {
    const prevStep = this.calculateStepChange('prevStep', this.currentStep$.value, this.steps)
    if (prevStep === 0) {
      return;
    }
    if (this.currentStep$.value === 2) {
      this.billingAddressInfo = this.account$.value.billing_address;
    }
    this.currentStep$.next(prevStep);
  }

  home() {
    const options: SweetAlertOptions = {
      title: 'Are you sure Go to Home ?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    };
    this.alert.showAlert(options).then((result: any) => {
      if (result.isConfirmed) {
        if (!window.location.host.startsWith(environment.appName)) {
          this.router.navigate(['/dashboard']);
        } else {
          let requestFrom = localStorage.getItem('Org_created_from');
          requestFrom ? this.router.navigate(['/dashboard']) : this.router.navigate(['/home']);
        }
      }
    });
  }


  async convertImagePathToBase64(imagePath: string): Promise<string> {
    try {
      // Create a Blob object from the file path
      const response = await fetch(imagePath);
      const blob = await response.blob();

      // Read the Blob as a data URL using FileReader
      const base64String = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      return base64String;
    } catch (error) {
      console.error('Error converting image path to base64:', error);
      throw error;
    }
  }


  convertArrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    var bytes = new Uint8Array(buffer);
    var len = bytes.byteLength;
    for (var i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  createOrganization() {
    let orgFormValue: any
    const formData = new FormData();
    if (this.currentStep$.value == 4) {
      orgFormValue = this.account2$.value;
    } else {

      orgFormValue = this.account$.value;
    }
    if (!orgFormValue.logo) {
      delete orgFormValue['logo'];
    }
    if (!this.organization) {
      this.organizationService.createOrganizations(orgFormValue).subscribe({
        next: async (value) => {
          this.organization = value;
          localStorage.setItem('Org_Id', this.organization.organization);
          localStorage.setItem('Org_Name', this.organization.name);
          localStorage.setItem('organization', JSON.stringify(this.organization));
          this.currentStep$.next(this.nextSteps);
          this.updateMeData();

          this.cdr.detectChanges();
      
          for (let i in orgFormValue.company_documents) {
            const file = orgFormValue.company_documents[i].identification_file;
            const fileName = file.split('\\').pop() || file.split('/').pop();

            const reader = new FileReader();

            reader.onload = (e: any) => {
              this.docFile = e.target.result;
            };

            reader.readAsArrayBuffer(new File([file], fileName ? fileName : ''));

            setTimeout(() => {

              const mimeType = "image/png"; // Set the MIME type according to your data

              const blob = new Blob([this.docFile], { type: mimeType });

              if (blob) {
                reader.readAsDataURL(blob);
              }
              setTimeout(() => {
                reader.onload = (e: any) => {
                  const base64String = reader.result as string;
                  // @ts-ignore
                  this.Docbase64String = base64String;
                };
              }, 1000)

              setTimeout(() => {
                let companyDocumentPayload = {
                  company: this.organization.id,
                  identification_name: orgFormValue.company_documents[i].identification_name,
                  identification_file: this.docFile,
                  identification_expiry: orgFormValue.company_documents[i].identification_expiry,
                };
                this.organizationService.createCompanyDocuments(companyDocumentPayload).subscribe({
                  next: (value) => {
                    // Handle success
                  },
                  error: (error) => {
                    // Handle error
                  }
                });
              }, 1000)

            }, 1000)
          }
        }, error: (err) => {
        },
      });
    } else {
      const orgId = Number(localStorage.getItem('Org_Id')) ?? this.queryParams.id;
      orgFormValue.work_address.id = this.organization?.work_address?.id
      this.organizationService.updateOrganizations(this.organization.id, orgFormValue).subscribe({
        next: (value) => {
          this.organization = value;
          localStorage.setItem('Org_Id', this.organization.organization);
          localStorage.setItem('Org_Name', this.organization.name);
          localStorage.setItem('organization', JSON.stringify(this.organization));
          if (this.organization) {
            // this.createUpdateWorkAddres(true);
            this.currentStep$.next(this.nextSteps);
            this.cdr.detectChanges();
          }
        }, error: (err) => {
        },
      });
    }
  }

  createNewCompany() {
    if (!this.account2$.value.join_as_both) {
      this.currentStep$.next(this.nextSteps);
    }
    else {
      let payload: any;
      if (this.account2$.value.join_as_same_comapny) {
        let org_id = localStorage.getItem("Org_Id");
        payload = {
          "org_id": org_id,
          "type": this.account2$.value.type,
          "join_also_as_cutomer": this.account2$.value.join_also_as_cutomer,
        }
      } else {
        this.account2$.value.type = this.account2$.value.type
        payload = this.account2$.value;
      }
      this.organizationService.createOrganizations(payload).subscribe({
        next: (value) => {
          this.organization = value;
          if (this.organization) {
            this.currentStep$.next(this.nextSteps);
            this.cdr.detectChanges();
          }
        }, error: (err) => {
        },
      });
    }
  }
  redirect() {
    this.trigger();
    OrganizationHandlerUtil.goToOrgWorkSpace(localStorage.getItem('Org_Id'), undefined, '_self');
  }

  trigger() {
    this.organizationService.triggerEventOrg();
  }
  createUpdateWorkAddres(isUpdate: boolean = false, value: any) {
    const body: any = {
      'organization': this.organization.id,
      'code': value?.value?.code,
      'title': value?.value?.workAddressName,
      'address': {
        'country': value?.value?.country,
        'state': value?.value?.state,
        'city': value?.value?.city,
        'postal_code': value?.value?.zipcode,
        'address_line_1': value?.value?.address_line_1,
        'address_line_2': value?.value?.address_line_2
      },
      'billing_address_data': value?.value?.billing_address,
      'business_address_data': value?.value?.business_address
    };
    
  
    if (isUpdate) {
      const orgId = Number(localStorage.getItem('Org_Id')) ?? this.queryParams.id;
      body.organization = orgId;
      this.setupservice.updateworkaddress(body, this.workAddressId).subscribe({
        next: (value) => {
          this.currentStep$.next(this.nextSteps);
          this.cdr.detectChanges();
        }, error(err) {
        },
      });
    } else {
      this.setupservice.createworkaddress(body, this.queryParams.id).subscribe({
        next: (value) => {
          this.workAddressId = value.id;
          this.currentStep$.next(this.nextSteps);
          this.cdr.detectChanges();
        }, error(err) {
        },
      });
    }
  }


  
  createUpdateDepartments(isUpdate: boolean = false) {
    const body =
    {
      'organization': Number(localStorage.getItem('Org_Id')) ?? this.queryParams.id,
      'name': this.member$.value.departments,
    }
    if (this.departmentId) {
      this.setupservice.updateDepartments(body, this.departmentId).subscribe({
        next: (value) => {
          this.currentStep$.next(this.nextSteps);
          this.cdr.detectChanges();
        }, error(err) {
        },
      });
    } else {
      this.setupservice.createDepartments(body, this.queryParams.id).subscribe({
        next: (value) => {
          this.departmentId = value.id;
          this.currentStep$.next(this.nextSteps);
          this.cdr.detectChanges();
        }, error(err) {
        },
      })
    }
  }

  createUpdateDesignations() {
    const body =
    {
      'organization': Number(localStorage.getItem('Org_Id')) ?? this.queryParams.id,
      'name': this.member$.value.designations,
    }
    if (this.designationId) {
      this.setupservice.updateDesignations(body, this.designationId).subscribe({
        next: (value) => {
          this.currentStep$.next(this.nextSteps);
          this.cdr.detectChanges();
        }, error(err) {
        },
      });
    } else {
      this.setupservice.createDesignations(body, this.queryParams.id).subscribe({
        next: (value) => {
          this.designationId = value.id;
          this.currentStep$.next(this.nextSteps);
          this.cdr.detectChanges();
        }, error(err) {
        },
      });
    }
  }

  createUpdateMemberType() {
    const body =
    {
      'organization': Number(localStorage.getItem('Org_Id')) ?? this.queryParams.id,
      'name': this.member$.value.membertypes,
    }
    if (this.memberTypeId) {
      this.setupservice.updatemembertype(body, this.memberTypeId).subscribe({
        next: (value) => {
          this.currentStep$.next(this.nextSteps);
          this.cdr.detectChanges();
        }, error(err) {
        },
      });
    } else {
      this.setupservice.createmembertype(body, this.queryParams.id).subscribe({
        next: (value) => {
          this.memberTypeId = value.id;
          this.currentStep$.next(this.nextSteps);
          this.cdr.detectChanges();
        }, error(err) {
        },
      });
    }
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

  createMember() {
    const password = this.genPassword();
    const body: any = {
      'organization': Number(localStorage.getItem('Org_Id')) ?? this.queryParams.id,
      'first_name': this.member$.value.first_name,
      'last_name': this.member$.value.last_name,
      'email': this.member$.value.email,
      'phone_number': this.member$.value.memebr_phone_number,
      'department': this.member$.value.memebr_department,
      'designation': this.member$.value.memebr_designation,
      'gender': this.member$.value.gender,
      'org_member_id': this.member$.value.org_member_id,
      'birthday': this.member$.value.birthday,
      'member_type': this.member$.value.member_type,
      'date_of_joining': this.member$.value.date_of_joining,
      'user': {
        first_name: this.member$.value.first_name,
        last_name: this.member$.value.last_name,
        email: this.member$.value.email,
        username: this.member$.value.email,
        password: password
      },
    }
    this.organizationService.createMember(body, this.queryParams.id).subscribe({
      next: (value) => {
        this.currentStep$.next(this.nextSteps);
        this.organizationService.getCompanyList().subscribe({
          next: res => {
            localStorage.setItem("organization", JSON.stringify(res.results[0]));
          }
        })
        this.cdr.detectChanges();
      }, error: (err) => {
        this.memberFormError = null;
        this.memberFormError = err.error;
        this.organizationService.emitError(this.memberFormError);
      },
    })
  }

  updateMeData(){
    this.auth.getUserByToken(this.loggedInUser.authToken).subscribe((data:any) =>{
      this.orgItem.companies = data.companies;
      this.orgItem.is_org_create = data.is_org_create;
      this.orgItem.is_member_create = data.is_member_create;
      this.auth.setMe(data)
      localStorage.setItem(`${environment.appVersion}-${environment.USERDATA_KEY}`,JSON.stringify(this.orgItem))
    });
  }

  ngOnDestroy() {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }
}

import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ICreateAccount, IcreateMember } from '../../create-account.helper';
import { OrganizationService } from 'src/app/modules/common/services/organization.service';
import { SetUpService } from 'src/app/modules/common/services/set-up.service';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { ActivatedRoute } from '@angular/router';
import { Select2Data, Select2UpdateEvent } from 'ng-select2-component';

@Component({
  selector: 'app-step5',
  templateUrl: './step5.component.html',
})
export class Step5Component implements OnInit, OnDestroy {
  @Input('updateParentModel') updateParentModel: (
    part: Partial<IcreateMember>,
    isFormValid: boolean
  ) => void;
  form: FormGroup;
  modalform: FormGroup;
  @Input() defaultValues: Partial<IcreateMember>;

  modalConfig: ModalConfig = {
    modalTitle: 'Form',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;

  private unsubscribe: Subscription[] = [];
  overlay: any;
  departments: any;
  designations: any;
  memberTypes: any;
  formName: any;
  memberTypeId: any;
  queryParams: any;
  data2: Select2Data = []
  newMemberTypes: any[];
  newDesignations: any[];
  newDepartments: any[];
  newRolelist: any[];

  constructor(
    private fb: FormBuilder,
    private organizationService: OrganizationService,
    private setUpService: SetUpService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {
    this.queryParams = this.route.snapshot.queryParams;
    if (!Number(localStorage.getItem('Org_Id')) && this.queryParams.id) {
      localStorage.setItem('Org_Id', this.queryParams.id);
    }
  }

  ngOnInit() {
    this.initForm();
    this.getDepartments();
    this.getDesignations();
    this.getMemberTypes();
    this.updateParentModel({}, true);
  }

  initForm() {
    this.form = this.fb.group({
      departments: [this.defaultValues.departments],
      designations: [this.defaultValues.designations],
      membertypes: [this.defaultValues.membertypes]
    });

    this.modalform = this.fb.group({
      name: [null, [Validators.required]]
    })

    const formChangesSubscr = this.form.valueChanges.subscribe((val) => {
      this.updateParentModel(val, true);
    });
    this.unsubscribe.push(formChangesSubscr);
  }

  checkForm() {
    return !((this.form.get('departments')?.hasError('required')) ||
      this.form.get('designations')?.hasError('required') ||
      this.form.get('membertypes')?.hasError('required')
    );
  }

  getDepartments() {
    this.organizationService.getDepartments(true).subscribe({
      next: (data) => {
        this.departments = data;
        this.newDepartments = this.organizationService.convertToValueLabelArray(this.departments.results, 'id', 'name')
        this.cdr.detectChanges();
      }, error: err => { },
      complete: () => {
        if (this.defaultValues.departments) {
          this.form.get('departments')?.setValue(this.defaultValues.departments);
        }
      },
    });
  }

  getDesignations() {
    this.organizationService.getDesignations(true).subscribe({
      next: (data) => {
        this.designations = data;
        this.newDesignations = this.organizationService.convertToValueLabelArray(this.designations.results, 'id', 'name')
        this.cdr.detectChanges();
      },
      error: err => { },
      complete: () => {
        if (this.defaultValues.designations) {
          this.form.get('designations')?.setValue(this.defaultValues.designations);
        }
      },
    });
  }

  getMemberTypes() {
    this.setUpService.getMemberType(undefined, undefined, true).subscribe({
      next: (data) => {
        this.memberTypes = data;
        this.newMemberTypes = this.organizationService.convertToValueLabelArray(this.memberTypes.results, 'id', 'name');
        this.cdr.detectChanges();
      },
      error: err => { },
      complete: () => {
        if (this.defaultValues.membertypes) {
          this.form.get('membertypes')?.setValue(this.defaultValues.membertypes);
        }
      },
    });
  }

  async openModal(modal: any = null) {
    this.modalConfig.modalTitle = modal
    this.modalform.reset();
    this.formName = modal;
    await this.modalComponent.open();
  }

  createDepartments(name: any) {
    const body =
    {
      'organization': Number(localStorage.getItem('Org_Id')) ?? this.queryParams.id ?? this.queryParams.id,
      'name': name,
    }
    this.setUpService.createDepartments(body).subscribe({
      next: (value) => {
        this.getDepartments();
        this.form.get('departments')?.setValue(value.id);
        this.cdr.detectChanges();
      }, error(err) { },
      complete: () => {
        if (this.defaultValues.departments) {
          this.form.get('departments')?.setValue(this.defaultValues.departments);
        }
      },
    })
  }

  createDesignations(name: any) {
    const body =
    {
      'organization': Number(localStorage.getItem('Org_Id')) ?? this.queryParams.id,
      'name': name,
    }
    this.setUpService.createDesignations(body).subscribe({
      next: (value) => {
        this.getDesignations();
        this.form.get('designations')?.setValue(value.id);
        this.cdr.detectChanges();
      }, error(err) { },
      complete: () => {
        if (this.defaultValues.designations) {
          this.form.get('designations')?.setValue(this.defaultValues.designations);
        }
      },
    });
  }

  createMemberType(name: any) {
    const body =
    {
      'organization': Number(localStorage.getItem('Org_Id')) ?? this.queryParams.id,
      'name': name,
    }
    this.setUpService.createmembertype(body).subscribe({
      next: (value: any) => {
        this.getMemberTypes();
        this.form.get('membertypes')?.setValue(value.id);
        this.cdr.detectChanges();
      }, error(err: any) { },
      complete: () => {
        if (this.defaultValues.membertypes) {
          this.form.get('membertypes')?.setValue(this.defaultValues.membertypes);
        }
      },
    });
  }

  submit() {
    if (this.modalform.valid) {
      if (this.formName == 'Member-Type') {
        this.createMemberType(this.modalform.value.name)
      } else if (this.formName == 'Designation') {
        this.createDesignations(this.modalform.value.name)
      } else if (this.formName == 'Department') {
        this.createDepartments(this.modalform.value.name)
      } else {
        return false;
      }
    } else {
      return false
    }
    return true
  }

  ngOnDestroy() {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }

  update(key: any, event: Select2UpdateEvent<any>, type: any) {
    key = event.value;
    if (type === 'departments') {
      this.form.get('departments')?.setValue(key);
    } else if (type === 'designations') {
      this.form.get('designations')?.setValue(key);
    }
    else if (type === 'membertypes') {
      this.form.get('membertypes')?.setValue(key);
    }
  }
}
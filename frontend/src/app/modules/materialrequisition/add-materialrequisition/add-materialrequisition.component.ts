import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl, FormArray, AbstractControl } from '@angular/forms';
import { NavigationStart, Router } from '@angular/router';
import * as XLSX from 'xlsx';
import { MaterialRequisitionService } from '../../common/services/material-requisition.service';
import { OrganizationService } from '../../common/services/organization.service';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { SetUpService } from '../../common/services/set-up.service';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { ThisReceiver } from '@angular/compiler';
import { limitYear } from 'src/app/proqcure/kt/_utils/limityear';
import { ConfirmationService } from '../../common/services/confirmation-dialog.service';

type AOA = any[][];

@Component({
  selector: 'app-add-materialrequisition',
  templateUrl: './add-materialrequisition.component.html',
  styleUrl: './add-materialrequisition.component.scss'
})

export class AddMaterialrequisitionComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'Product Specification',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.close(),
  };
  @ViewChild('modal') private modalComponent: ModalComponent;

  addmaterialrequisitionForm: FormGroup;
  materialrequisitions: any;
  overlay: any;
  newBoqList: any[]
  boqValue: any;
  currentCompanyId: any;
  project: any;
  newProject: any;
  isShow = false;
  isMrError = false;
  userSubscribe: any;
  userAccess: any;
  selectAnotherOne = false;
  label: any;
  productSpecification: any;
  productSpecificationData: any;
  openPopUpType = "normal";
  specification: any[] = [];
  selectedIndexOfItem: any;
  isProductError = false;
  item: any;
  isChecked: boolean[] = [];
  checkedData: any = [];
  currencyname: any;
  isReadOnly: boolean = true;
  materialrequisitionId: any;
  retreiveMrData: any;
  success: boolean = false;
  showBoq: boolean = false
  isNavigationTriggeredByUser: any;
  navigationSubscription: any;
  isFormSubmission: boolean = false;

  private pendingNavigationUrl: string | null = null;

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private materialrequisitionservice: MaterialRequisitionService,
    private organizationService: OrganizationService,
    private alert: AlertService,
    private setupService: SetUpService,
    private confirmationService: ConfirmationService,
  ) {
    this.navigationSubscription = this.router.events.subscribe(event => {
      if (event instanceof NavigationStart && !this.isNavigationTriggeredByUser && !this.isFormSubmission) {
        if (this.confirmationService.requiresConfirmation(event.url)) {
          this.pendingNavigationUrl = event.url;
          this.confirmUnsavedChanges();
          this.router.navigateByUrl(this.router.url);
        }
      }
    });
   }

  data: AOA = [[], []];
  isError = false;
  errorMessage = "This Field is Required.";

  ngOnInit(): void {
    this.isChecked = new Array(this.data.length).fill(false);

    let companyData = localStorage.getItem('organization');
    let currentCompany = JSON.parse(companyData ? companyData : "");
    this.currencyname = currentCompany?.currency_name;
    this.currentCompanyId = currentCompany.id;
    this.initForm();
    this.getProjectlist();
    this.getProductSpecificationList();
    this.isChecked = new Array(this.documentClassArray?.length).fill(false);
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
    if (!this.userAccess.is_create) {
      this.router.navigate(['/error/401']);
    }
  }

  initForm() {
    const today = new Date().toISOString().split('T')[0];
    this.addmaterialrequisitionForm = this.fb.group({
      mr_number: new FormControl('', [Validators.required]),
      mr_date: new FormControl(today, [Validators.required]),
      customer: new FormControl(this.currentCompanyId),
      project: new FormControl('', [Validators.required]),
      boq: new FormControl('', [Validators.required]),
      product_specification: this.fb.array([this.createSpecificationArray()]),
      material_requisitions_items: this.fb.array([this.createClass()], [Validators.required]),
      attachement: new FormControl(null),
    });
    this.documentClassArray?.valueChanges.subscribe(() => {
      this.updateCheckedData();
    });
  }

  createClass(item?: any): FormGroup {
    return this.fb.group({
      boq_item: new FormControl(item?.boq_item),
      part_no: new FormControl(item?.part_no, [Validators.required]),
      product_name: new FormControl(item?.product_name, [Validators.required]),
      product_description: new FormControl(item?.product_description, [Validators.required]),
      product_size: new FormControl(item?.product_size, [Validators.required]),
      boq_qty: new FormControl(item?.boq_qty, [Validators.required]),
      uom: new FormControl(item?.uom, [Validators.required]),
      remaining_qty: new FormControl(item?.remaining_qty, [Validators.required]),
      mr_qty: new FormControl(item?.mr_qty, [Validators.required]),
      price: new FormControl(item?.price, [Validators.required]),
      remark: new FormControl(item?.remark, [Validators.required]),
      due_date: new FormControl(item?.due_date, [Validators.required])
    });
  }

  onDateBlur(control: AbstractControl | null) {
    if (control && control.value === '') {
      control.setValue(null);
      control.markAsTouched();
      control.updateValueAndValidity();
    }
  }


  close() {
    return true;
  }

  async openItemModal(mrItemId: any) {
    this.materialrequisitionId = this.productSpecification[mrItemId].product_specification;
    this.modalComponent.open();
  }

  getSpecificationName(id: any) {
    this.productSpecificationData.filter((elem: any) => {
      if (elem?.value === id) {
        this.label = elem.label;
      }
    })
    return this.label;
  }

  getProductSpecificationList() {
    this.setupService.getProductSpecification().subscribe((data: any) => {
      this.productSpecificationData = this.organizationService.convertToValueLabelArray(data.results, 'id', 'name');
      this.cdr.detectChanges()
    })
  }

  get specificationClassArray(): FormArray | null {
    return this.addmaterialrequisitionForm?.get('product_specification') as FormArray;
  }

  createSpecificationArray(item?: any): FormGroup {
    return this.fb.group({
      key: new FormControl(item?.key || ''),
      value: new FormControl(item?.value || []),
    });
  }

  getDescription(index: number) {
    return this.documentClassArray?.at(index)?.get('product_description')?.value;
  }

  getBoqlist(projectId?: any) {
    if (projectId) {
      this.materialrequisitionservice.getBoqlist(projectId).subscribe({
        next: (data: any) => {
          if (data.results.length === 0) {
            this.selectAnotherOne = true;
            this.showBoq = false;
          } else {
            this.selectAnotherOne = false;
            this.materialrequisitions = data;
            this.newBoqList = this.organizationService.convertToValueLabelArray(data.results, 'id', 'boq_number');
            this.showBoq = true;
          }
          this.cdr.detectChanges();
        }, error: (err: any) => { },
        complete: () => {
          if (this.boqValue?.boq) {
            this.addmaterialrequisitionForm.get('boq')?.setValue(this.boqValue?.boq);
          }
        }
      });
    }
  }

  getProjectlist() {
    this.materialrequisitionservice.getProjectlist().subscribe({
      next: (data: any) => {
        this.project = data;
        this.newProject = this.convertToValueLabel(this.project.results, 'id', 'code,name');
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {
      }
    });
  }

  getBoqListItem(value: any) {
    if (value) {
      this.materialrequisitionservice.getBoqItemList(value,true).subscribe({
        next: (data: any) => {
          const formArray = this.addmaterialrequisitionForm?.get('material_requisitions_items') as FormArray;
          formArray.clear();
          this.isShow = true;
          data.results.forEach((elem: any, index: any) => {
            if (index === 0) {
              this.documentClassArray?.removeAt(index);
              this.specificationClassArray?.removeAt(index);
            }
            const newItem = this.fb.group({
              boq_item: elem.id,
              part_no: elem.part_no,
              product_name: elem.product_name,
              product_description: elem.product_description,
              product_size: elem.product_size,
              boq_qty: elem.boq_qty,
              uom: elem.uom,
              remaining_qty : elem.remaining_qty,
              mr_qty: '',
              price: elem.price,
              remark: elem.remark,
              due_date: elem.due_date
            });
            this.documentClassArray?.push(newItem);
            this.item = null;
            elem.boqitems_specifications.map((val:any)=>{
              if(this.item){
                this.item.push({
                  key: val.product_specification.id,
                  title: val.product_specification.name,
                  value: val.value
                })
              }else{
                this.item = [{
                  key: val.product_specification.id,
                  title: val.product_specification.name,
                  value: val.value
                }]
              }
            })

            this.specification.push(this.item);
            this.specification.map((elem: any) => {
              this.productSpecification = this.addmaterialrequisitionForm?.get('material_requisitions_items')?.value;
              this.productSpecification[index].product_specification = elem;
            })
          })
          this.cdr.detectChanges()
        }
      })
    }
  }

  checkMrQty(event: any, index: any) {
    const mrQty = this.addmaterialrequisitionForm?.get('material_requisitions_items')?.value[index].mr_qty;
    const boqQty = this.addmaterialrequisitionForm?.get('material_requisitions_items')?.value[index].boq_qty;

    if (mrQty > boqQty) {
        this.isMrError = true;
    } else {
        this.isMrError = false;
    }
    this.isError = false;
}

  removeItem(index: number) {
    if (this.documentClassArray!.length > 1) {
      this.documentClassArray?.removeAt(index);
    }
  }

  get documentClassArray(): FormArray | null {
    return this.addmaterialrequisitionForm?.get('material_requisitions_items') as FormArray;
  }

  redirect() {
    if (this.confirmationService.requiresConfirmation('/material-requisition')) {
      this.confirmationService.showConfirmationDialog('You have unsaved changes. Do you really want to leave?')
      .then(confirmed => {
        if (confirmed) {
          this.isNavigationTriggeredByUser = true;
          this.router.navigate(['/material-requisition']);
        }
      });
    } else {
      this.router.navigate(['/material-requisition']);
    }
  }

  confirmUnsavedChanges() {
    if (!this.isFormSubmission && this.pendingNavigationUrl) {
      this.confirmationService.showConfirmationDialog('You have unsaved changes. Do you really want to leave?')
        .then(confirmed => {
          if (confirmed) {
            this.isNavigationTriggeredByUser = true;
            if (this.pendingNavigationUrl) {
              this.router.navigateByUrl(this.pendingNavigationUrl);
              this.pendingNavigationUrl = null;
            }
          } else {
            this.pendingNavigationUrl = null;
          }
        });
    }
  }

  getRemarkValue(index: number) {
    return this.documentClassArray?.at(index)?.get('remark')?.value;
  }

  LimitYearHandler(event: any) {
    limitYear(event,true);
  }

  getSpecificationText(specifications: any[], index: any): string {

    let text = '';
    if (specifications) {
      specifications[index]?.product_specification?.forEach((specification: any) => {
        text += `${specification.title}: ${specification.value} \n`;
      });
    }
    return text;
  }

  convertToValueLabel(inputArray: any[], idKey: string, nameKey: string): any[] {
    if (nameKey.includes(',')) {
      return inputArray.map(item => {
        const keys = nameKey.split(',');
        const code = item[keys[0]];
        const name = item[keys[1]];
        return {
          value: item[idKey],
          label: `(${code}) ${name}`
        };
      });
    } else {
      return inputArray.map(item => ({
        value: item[idKey],
        label: `(${item[nameKey]})`
      }));
    }
  }

  updateCheckedData() {
    this.checkedData = [];
    this.documentClassArray?.controls.forEach((control: any, index: number) => {
      if (this.isChecked[index]) {
        this.checkedData.push(control.value);
      }
    });
  }

  handleFileUpload(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const file = event.target.files[0];
        const avatarImageBase64string = reader.result;
        this.addmaterialrequisitionForm.get('attachement')?.setValue(avatarImageBase64string);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  hasCheckedItems(): boolean {
    return this.isChecked.some(checked => checked);
} 

  toggleCheckbox(index: number) {
    this.isChecked[index] = !this.isChecked[index];
    this.isMrError = false;
    this.isError = false;
}

isCheckedValid(item: any, key: any,checked:any): boolean {
  const value = item.value[key];
  let condition = value === null || value === '' || value < 0
  if(key = 'mr_qty' && value > item.value.boq_qty){
      condition = true
  }
  return checked ? condition : false ;
}

checkConditions(items: any): boolean {
  for (let item of items) {
    if (item.mr_qty === '' || parseInt(item.mr_qty) > item.boq_qty || item.due_date === null || item.due_date.trim() === '') {
      return false;
    }
  }
  return true;
}

submit() {
    const materialRequisitionsItemsControl = this.addmaterialrequisitionForm.get('material_requisitions_items');
    this.updateCheckedData();

    if (!this.hasCheckedItems() && materialRequisitionsItemsControl) {
        materialRequisitionsItemsControl.markAsTouched();
        const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'error',
            timer: 5000,
            title: 'Please check at least one checkbox to create Material Requisition.'
        };
        this.alert.showAlert(options);
        return;
    }
      const payload = {
      ...this.addmaterialrequisitionForm.value,
      material_requisitions_items: this.checkedData
    }
    let valid = true;
    if (this.checkedData.length === 0) {
        valid = false;
        this.isError = true;
    }
    if (this.addmaterialrequisitionForm.status === "VALID" && this.documentClassArray?.status === "VALID" && !this.isMrError && valid && this.checkConditions(this.checkedData)) {      this.isError = false;     
      this.materialrequisitionservice.createMaterialrequisition(payload).subscribe({
        next: (val) => {
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'MR created successfully'
          };
          this.alert.showAlert(options)
          this.isFormSubmission = true;
          setTimeout(() => {
            this.router.navigateByUrl('/material-requisition')
            this.cdr.detectChanges();
          }, 1000);
          return true;
        }
      })
    } else {
      this.isError = true;
      this.addmaterialrequisitionForm.markAllAsTouched();
    }
  }
}
import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { NavigationStart, Router } from '@angular/router';
import { Select2Data, Select2SearchEvent, Select2UpdateEvent } from 'ng-select2-component';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import Swal, { SweetAlertOptions } from 'sweetalert2';
import * as XLSX from 'xlsx';
import { AlertService } from '../../common/services/alert.service';
import { BoqService } from '../../common/services/boq.service';
import { ConfirmationService } from '../../common/services/confirmation-dialog.service';
import { OrganizationService } from '../../common/services/organization.service';
import { ProductService } from '../../common/services/product.service';
import { SetUpService } from '../../common/services/set-up.service';

type AOA = any[][];

@Component({
  selector: 'app-add-boq',
  templateUrl: './add-boq.component.html',
  styleUrl: './add-boq.component.scss'
})
export class AddBoqComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'Add Product Specification',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
    onDismiss: () => this.addspecification()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;

  project: any;
  projectService: any;
  newProject: any[];
  addboqForm: FormGroup;
  boq: any;
  data2: Select2Data = []
  isView: boolean = false;
  isEdit: boolean = false;
  p: any = 1;
  overlay = false;
  itemsPerPage: any = 10;
  orgSubscribe: any;
  searchText: string;
  userAccess: any;
  userSubscribe: any;
  isDescending: boolean = false;
  success: boolean = false;
  boqFormError: any;
  nextPage: any;
  previousPage: any;
  offset: any;
  page: any = 1;
  limit: any;
  boqForm: any;
  boqId: any;
  currentOrgId: any;
  addboqId: any;
  projectValue: any;
  selectedTabContent: any;
  currentCompanyData = localStorage.getItem('organization');
  compnay_Data = JSON.parse(this.currentCompanyData ? this.currentCompanyData : "");
  options: any;
  onSelect: any;
  isSelected: any;
  onChildSelect: any;
  childrenProject1: any;
  childrenProject2: any;
  childrenProject3: any;
  childrenProject4: any;
  childrenProject5: any;
  count = 0;
  selectedProjectId: any;
  selectedIndexOfItem: any;
  productSpecification: any;
  productSpecificationData: any;
  isProductError = false;
  selectedProjectData: any;
  specification: any[] = [];
  item: any;
  openPopUpType = "normal"
  label: any;
  currencyname: any;
  formSubmitted: boolean = false;
  newSku: any[];
  skuItem: any = [];
  skuError: boolean;
  fetchSkuEnable: boolean = true;
  checkedPartNo: boolean = false;
  isFormSubmission: boolean = false;
  navigationSubscription: any;
  isNavigationTriggeredByUser: any;

  private pendingNavigationUrl: string | null = null;

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private boqservice: BoqService,
    private organizationService: OrganizationService,
    private alert: AlertService,
    private setupService: SetUpService,
    private productservice: ProductService,
    private confirmationService: ConfirmationService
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
  errorMessage = "This Field is Required.";

  ngOnInit(): void {
    this.currencyname = this.compnay_Data?.currency_name
    this.initForm();
    this.getBoq();
    this.getProjectlist();
    this.getProductSpecificationList();
    this.getSkulist();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
    if (!this.userAccess.is_create) {
      this.router.navigate(['/error/401']);
    }
  }

  initForm() {
    this.addboqForm = this.fb.group({
      boq_items: this.fb.array([this.createClass()], [Validators.required]),
      boq_number: new FormControl('', [Validators.required]),
      customer: new FormControl(this.compnay_Data.id),
      project: new FormControl(null, [Validators.required]),
      product_specification: this.fb.array([this.createSpecificationArray()]),
      attachement: new FormControl(null),
    });
  }

  getSpecificationName(id: any) {
    this.productSpecificationData.filter((elem: any) => {
      if (elem.value === id) {
        this.label = elem.label;
      }
    })
    return this.label;
  }

  getDescription(index: number) {
    return this.documentClassArray?.at(index)?.get('product_description')?.value;
  }

  addspecification() {
    this.isProductError = false;
    this.productSpecification = this.addboqForm?.get('boq_items')?.value;
    this.productSpecification[this.selectedIndexOfItem].product_specification = this.addboqForm?.get('product_specification')?.value;
    let uniqueKeys = new Set();
    let existingData = this.addboqForm?.get('product_specification')?.value;
    if (this.specificationClassArray?.valid) {
      existingData.filter((item: any) => {
        if (uniqueKeys.has(item.key)) {
          this.isProductError = true;
        } else {
          uniqueKeys.add(item.key);
          return false;
        }
      });
      if (!this.isProductError) {
        this.specification[this.selectedIndexOfItem] = existingData;
      }
      return !this.isProductError;
    } else {
      this.specificationClassArray?.markAllAsTouched();
      return false
    }
  }

  hasDuplicateproductVar(currentValue: any, index: number): boolean {
    const productVariations = this.specificationClassArray?.controls
      .map((control, i) => i !== index ? control.get('key')?.value : null)
      .filter(value => value !== null) || [];
    return productVariations.includes(currentValue);
  }

  search(key: string, event: Select2SearchEvent) {
    this.productservice.getProduct(event.search).subscribe((data) => {
      const productNames = new Set(data.results.map((item:any) => item.sku));
      const results = this.newSku.filter((item:any) => productNames.has(item.value));
      event.filteredData(results);
    })
  }
  logPartNo(event: Select2UpdateEvent<any>, index: any) {
    const itemFormGroup = this.documentClassArray!.at(index) as FormGroup;
    if (event.options && event.options.length > 0) {
      const selectedValue = event.value;
      if (!this.skuItem[index] || this.skuItem[index] !== selectedValue) {
        this.createSKU(event.options[0], index);
        this.skuItem[index] = selectedValue;
      }
    }
  }

  validateSkuConditions() {
    this.skuError = false;
    const variationsSet = new Set(); // Use a Set to keep track of unique product variations

    this.documentClassArray?.controls.forEach((item: AbstractControl) => {
      const title = item.get('part_no')?.value;
      if (!title || title === '') {
        this.skuError = true;
        const skuErrorMsg = `Please select SKU/Part No.!`
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'error',
          timer: 5000,
          title: skuErrorMsg
        };
        this.alert.showAlert(options)
        return;
      }
      if (variationsSet.has(title)) {
        this.skuError = true;
        const skuErrorMsg = `Duplicate SKU/Part No. Not allowed!`
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'error',
          timer: 5000,
          title: skuErrorMsg
        };
        this.alert.showAlert(options)
        return;
      } else {
        variationsSet.add(title);
      }
    });
  }

  getSpecificationText(specifications: any[], index: any): string {
    let text = '';
    if (specifications) {
      specifications[index]?.product_specification?.forEach((specification: any) => {
        text += `${this.getSpecificationName(specification.key)}: ${specification.value}\n`;
      });
    }
    return text;
  }

  getRemarkValue(index: number) {
    return this.documentClassArray?.at(index)?.get('remark')?.value;
  }

  async openModal(index: any) {
    this.selectedIndexOfItem = index;
    const blank = this.fb.group({
      key: new FormControl(null, Validators.required),
      value: new FormControl(null, Validators.required),
    });
    if (this.openPopUpType === "after") {
      this.specificationClassArray?.clear();
      if (this.specification.length > 0 && this.specification[index]) {
        this.specification[index].forEach((elem: any) => {
          const newItem = this.fb.group({
            key: new FormControl(elem.key, Validators.required),
            value: new FormControl(elem.value, Validators.required),
          });
          this.specificationClassArray?.push(newItem);
        });
      } else {
        this.specificationClassArray?.push(blank);
      }
    }else{
      this.specificationClassArray?.clear();
      this.specificationClassArray?.push(blank);
    }
    await this.modalComponent?.open();
  }






  closeModal() {
    return false;
  }

  getProductSpecificationList() {
    this.setupService.getProductSpecification(undefined, undefined, true).subscribe((data: any) => {
      this.productSpecificationData = this.organizationService.convertToValueLabelArray(data.results, 'id', 'name');
    })
  }


  getTooltipMessage(key: string, value: string): string {
    return `${this.getSpecificationName(key)}: ${value}`;
  }

  createClass(item?: any): FormGroup {
    return this.fb.group({
      part_no: new FormControl(item?.part_no, [Validators.required]),
      product_name: new FormControl(item?.product_name, [Validators.required]),
      product_description: new FormControl(item?.product_description, [Validators.required]),
      boq_qty: new FormControl(item?.boq_qty, [Validators.required]),
      uom: new FormControl(item?.uom, [Validators.required]),
      price: new FormControl(item?.price, [Validators.required]),
      remark: new FormControl(item?.remark),
      due_date: new FormControl(item?.due_date, [Validators.required]),
    });
  }


  isInvalid(controlName: string, index: number): boolean {
    const control = this.documentClassArray?.at(index)?.get(controlName);
    return control ? control.invalid && (control.touched || control.dirty || this.formSubmitted) : false;

  }

  getErrorMessage(controlName: string, index: number): string {
    const control = this.documentClassArray?.at(index)?.get(controlName);
    return control ? control.hasError('required') ? 'This field is required' : 'Please enter a valid value' : '';
  }


  createSKU(item: any, index: any) {
    const body = {
      'sku': item.label
    }
    if (!this.fetchSkuEnable) return;

    this.boqservice.createSKU(body).subscribe({
      next: (value) => {
        this.openPopUpType = "after";
        const itemFormGroup = this.documentClassArray!.at(index) as FormGroup;
        if (value.product_description) {
          value.product_description = value.product_description.replace(/<\/?[^>]+(>|$)/g, "");
        }
        itemFormGroup.patchValue(value);
        // itemFormGroup.get('part_no')?.setValue(item.label)
        // itemFormGroup.get('part_no')?.markAsTouched();

        if (value.product_variations && value.product_variations.length > 0) {
          const newSpecification = value.product_variations.map((val: any) => ({
            key: val.product_specification,
            value: val.value
          }));

          this.specification[index] = newSpecification;
          this.updateProductSpecificationFormArray();
        }
        this.cdr.detectChanges();
      },
    });
  }


  updateProductSpecificationFormArray() {
    const productSpecFormArray = this.addboqForm?.get('product_specification') as FormArray;
    productSpecFormArray.clear();
    this.specification.forEach((itemGroup: any) => {
      itemGroup.forEach((item: any) => {
        const itemFormGroup = this.fb.group({
          key: [item.key],
          value: [item.value]
        });
        productSpecFormArray.push(itemFormGroup);
      });
    });
  }



  createSpecificationArray(item?: any): FormGroup {
    return this.fb.group({
      key: new FormControl(item?.key ?? ''),
      value: new FormControl(item?.value ?? ''),
    });
  }

  getBoq() {
    this.boqservice.getBoq().subscribe((data) => {
      this.boq = data;
      if (data?.next) {
        this.page = 1;
        const queryString = data.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? (data.count < 20 ? data.count : 20);
        this.offset = queryParams.get('offset');
        this.nextPage = data.next;
        this.previousPage = data.previous;
      } else {
        this.limit = (data.count < 20 ? data.count : 20)
      }
      this.cdr.detectChanges();
    })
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
  getProjectlist() {
    this.boqservice.getProjectlist().subscribe({
      next: (data: any) => {
        this.project = data;
        this.newProject = this.convertToValueLabel(this.project.results, 'id', 'code,name');
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {

      }
    });
  }

  getSkulist() {
    this.boqservice.getSKulist(true, 'boq').subscribe({
      next: (data: any) => {
        this.newSku = this.organizationService.convertToValueLabelArray(data.data, 'sku', 'sku');
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {

      }
    });
  }

  createBoq(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.boqservice.createBoq(body).subscribe({
        next: (value) => {
          this.getBoq();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'BOQ created successfully'
          };
          this.alert.showAlert(options)
          this.isFormSubmission = true;
          resolve();
          this.router.navigate(['/boq']);
        },
        error: (err) => {
          this.success = false;
          this.boqFormError = err.error;
          reject(err); // Reject the promise if an error occurs
        },
      });
    });
  }

  updateBoq(body: any, id: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.boqservice.updateBoq(body, id).subscribe({
        next: (value) => {
          this.success = true;
          this.getBoq();
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'BOQ item updated successfully'
          };
          this.alert.showAlert(options)
          this.isFormSubmission = true;
          resolve();
        }, error: (err) => {
          this.success = false;
          this.boqFormError = err.error;
        },
      });
    });
  }


  addItem() {
    this.fetchSkuEnable = true
    const newItem = this.fb.group({
      part_no: ['', Validators.required],
      product_name: ['', Validators.required],
      product_description: ['', Validators.required],
      boq_qty: ['', Validators.required],
      uom: ['', Validators.required],
      price: ['', Validators.required],
      remark: [''],
      due_date: ['', Validators.required],
    });

    this.documentClassArray?.push(newItem);
    this.skuItem.push(null);
  }

  removeItem(index: number) {
    if (this.documentClassArray!.length > 1) {
      this.documentClassArray?.removeAt(index);
      this.skuItem.splice(index, 1);
    }
  }

  addProductSpecification() {
    const newItem = this.fb.group({
      key: new FormControl(null, Validators.required),
      value: new FormControl(null, Validators.required),
    });
    this.specificationClassArray?.push(newItem);
  }

  removeProductSpecification(index: number) {
    if (this.specificationClassArray!.length > 1) {
      this.specificationClassArray?.removeAt(index);
    }
  }

  get documentClassArray(): FormArray | null {
    return this.addboqForm?.get('boq_items') as FormArray;
  }

  get specificationClassArray(): FormArray | null {
    return this.addboqForm?.get('product_specification') as FormArray;
  }

  handleFileUpload(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const file = event.target.files[0];
        const avatarImageBase64string = reader.result;
        this.addboqForm.get('attachement')?.setValue(avatarImageBase64string);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }
  async onFileChange(evt: any) {
    if (!this.fetchSkuEnable) {
      this.documentClassArray?.clear();
      this.specificationClassArray?.clear();
      this.specification = [];
      this.productSpecification = [];
      this.addItem();
      this.addProductSpecification();
    }
    this.fetchSkuEnable = false;
    const target: DataTransfer = <DataTransfer>(evt.target);
    if (target.files.length !== 1) throw new Error('Cannot use multiple files');
    const reader: FileReader = new FileReader();

    reader.onload = (e: any) => {
      const bstr: string = e.target.result;
      const wb: XLSX.WorkBook = XLSX.read(bstr, { type: 'binary' });

      const wsname: string = wb.SheetNames[0];
      const ws: XLSX.WorkSheet = wb.Sheets[wsname];

      this.data = <AOA>(XLSX.utils.sheet_to_json(ws, { header: 1 }));
      let startRow = 0;
      let endRow = this.data.length;
      if (!this.newSku.some((value: any) => value.label === this.data[0][0])) {
        startRow = 1;
      }
      if (this.data.length > 1 && !this.newSku.some((value: any) => value.label === this.data[this.data.length - 1][0])) {
        endRow = this.data.length - 1;
      }
      const filteredData = this.data.slice(startRow, endRow);
      let errorFound = false;
      let currentindex = 0;
      for (let index = 0; index < filteredData.length; index++) {
        const elem = filteredData[index];
        const part_no: any = this.newSku.filter((value: any) => value.label === elem[0]);
        this.openPopUpType = "after";
        if (part_no[0]) {
          this.checkedPartNo = true;
          const formatDateToLocalString = (date: any) => {
            if (!date) return null;
            const dueDateParts = date?.split('-');
            let dueDate = new Date(Number(dueDateParts[2]), Number(dueDateParts[1]) - 1, Number(dueDateParts[0]));
            const day = dueDate.getDate().toString().padStart(2, '0');
            const month = (dueDate.getMonth() + 1).toString().padStart(2, '0');
            const year = dueDate.getFullYear();
            return `${year}-${month}-${day}`;
          };

          const newItem = this.fb.group({
            part_no: elem[0],
            product_name: elem[1],
            product_description: elem[2],
            boq_qty: elem[3],
            uom: elem[4],
            price: elem[5],
            remark: elem[6],
            due_date: elem[7] ? formatDateToLocalString(elem[7]) : null,
          });
          this.documentClassArray?.push(newItem);

          const productSpecificationStr = elem[8];
          const specifications = productSpecificationStr?.split(',').map((spec: any) => {
            const [key, value] = spec.split(':').map((s: any) => s.trim());
            return { key, value };
          });

          this.item = [];
          specifications?.forEach((spec: any) => {
            const id = this.productSpecificationData.filter((value: any) => value.label.toLowerCase() === spec.key.toLowerCase());
            if (id[0]) {
              this.item.push({
                key: id[0].value,
                value: spec.value
              });
            }
          });

          this.specification.push(this.item);
          this.specification.map((specElem: any) => {
            this.productSpecification = this.addboqForm?.get('boq_items')?.value;
            this.productSpecification[index].product_specification = specElem;
          });

          this.cdr.detectChanges();
        } else {
          errorFound = true;
          currentindex = index + startRow + 1;
          break;
        }
      }
      if (errorFound) {
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          icon: 'error',
          timer: 5000,
          title: `Error in row ${currentindex}: Please check the data in the Excel sheet and correct any issues.`
        };
        this.alert.showAlert(options);
      } else if (this.checkedPartNo) {
        this.documentClassArray?.removeAt(0);
      }
      this.cdr.detectChanges();
    };
    reader.readAsBinaryString(target.files[0]);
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

  redirect() {
    if (this.confirmationService.requiresConfirmation('/boq')) {
      this.confirmationService.showConfirmationDialog('You have unsaved changes. Do you really want to leave?')
      .then(confirmed => {
        if (confirmed) {
            this.isNavigationTriggeredByUser = true;
            this.router.navigate(['/boq']);
          }
        });
    } else {
      this.router.navigate(['/boq']);
    }
  }

  ngOnDestroy() {
    if (this.navigationSubscription) {
      this.navigationSubscription.unsubscribe();
    }
  }

  getChildProject(event: any, type?: any) {
    this.selectedProjectId = event ? event : this.selectedProjectId;
    const projectId = event;
    if (projectId && type === "main") {
      this.boqservice.retriveProject(projectId).subscribe({
        next: (value) => {
          this.selectedProjectData = value;
          if (value.children) {
            if (type === "main") {
              if (value.children.length !== 0) {
                this.childrenProject1 = this.organizationService.convertToValueLabelArray(value.children, 'id', 'name');
              } else {
                this.childrenProject1 = [];
              }
            }
          }
          this.cdr.detectChanges();
        }
      })
    } else {
      this.selectedProjectData?.children.filter((elem: any) => {
        if (elem.id === projectId) {
          this.selectedProjectData = elem;
          if (elem.children) {
            if (type === "child1") {
              if (elem !== 0) {
                this.childrenProject2 = this.organizationService.convertToValueLabelArray(elem.children, 'id', 'name');
              } else {
                this.childrenProject2 = [];
              }
            } else if (type === "child2") {
              if (elem.children.length !== 0) {
                this.childrenProject3 = this.organizationService.convertToValueLabelArray(elem.children, 'id', 'name');
              } else {
                this.childrenProject3 = [];
              }
            } else if (type === "child3") {
              if (elem.children.length !== 0) {
                this.childrenProject4 = this.organizationService.convertToValueLabelArray(elem.children, 'id', 'name');
              } else {
                this.childrenProject4 = [];
              }
            } else if (type === "child4") {
              if (elem.children.length !== 0) {
                this.childrenProject5 = this.organizationService.convertToValueLabelArray(elem.children, 'id', 'name');
              } else {
                this.childrenProject5 = [];
              }
            }
          }
        }
      });
    }
  }


  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();

      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  createItem(item: any): any {
    return this.fb.group({
      key: [item.key],
      value: [item.value, Validators.required]
    });
  }
  setProductSpecificationValues(values: any[][]): void {
    this.specificationClassArray!.clear();
    values.forEach(subArray => {
      const formGroupArray = this.fb.array([]);
      subArray.forEach((item: any) => {
        formGroupArray.push(this.createItem(item));
      });
      this.specificationClassArray!.push(formGroupArray);
    });
  }


  hasDuplicatePartNo(partNo: any): boolean {
    let count = 0;

    for (const product of this.documentClassArray?.value) {
      if (product.part_no == null || product.part_no == undefined) return false
      if (product.part_no === partNo?.value) {
        count++;
      }
      if (count > 1) {
        return true;
      }
    }

    return false;
  }

  hasUniquePartNumbers() {
    const partNumbers = new Set();

    for (const item of this.documentClassArray?.value) {
      if (partNumbers.has(item.part_no)) {
        return false;
      }
      partNumbers.add(item.part_no);
    }

    return true;
  }

  submit() {
    this.formSubmitted = false;
    this.markFormGroupTouched(this.addboqForm);
    if (this.addboqForm.valid) {
      this.documentClassArray?.controls.forEach(control => {
        Object.keys(control.value).forEach(key => {
          control.get(key)?.markAsTouched();
        });
      });
      this.addboqForm.get('project')?.setValue(this.selectedProjectId);
      const payload = this.addboqForm.value;
      payload.project = this.selectedProjectId;

      delete payload.product_specification;

      this.addboqForm.get('boq_items')?.value.forEach((item: any, index: number) => {
        if (this.specification[index]) {
          item.product_specification = this.specification[index];
        }
      });

      this.cdr.detectChanges();
      this.validateSkuConditions();

      if (this.addboqForm.status == "VALID" && this.documentClassArray?.status == "VALID" && !this.skuError) {
        const confirmSendOptions: SweetAlertOptions = {
          title: 'Are you sure?',
          text: "Do you want to create this BOQ?",
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#3085d6',
          cancelButtonColor: '#d33',
          confirmButtonText: 'Yes, send it!',
          cancelButtonText: 'No, keep it.',
        };

        Swal.fire(confirmSendOptions).then((result) => {
          if (result.isConfirmed) {
            if (this.isEdit) {
              this.updateBoq(payload, this.addboqId);
            } else {
              this.createBoq(payload);
            }
          } else if (result.dismiss === Swal.DismissReason.cancel) {
            Swal.fire({
              title: 'Cancelled',
              text: 'The BOQ was not sent.',
              icon: 'success',
              confirmButtonText: 'OK',
            });
          }
        });
      }
    }
    this.documentClassArray?.markAllAsTouched();
    return true;
  }
}


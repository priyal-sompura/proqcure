import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { Router, NavigationStart } from '@angular/router';
import { InquiryService } from '../../common/services/inquiry.service';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { OrganizationService } from '../../common/services/organization.service';
import { SetUpService } from '../../common/services/set-up.service';
import Adapter from 'src/app/proqcure/kt/_utils/ckeditorAdapterUtils';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import Swal from 'sweetalert2';
import { Select2, Select2SearchEvent, Select2UpdateEvent } from 'ng-select2-component';
import { ConfirmationService } from '../../common/services/confirmation-dialog.service';
import { limitYear } from 'src/app/proqcure/kt/_utils/limityear';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { FilterPipe } from '../../common/pipe/filter.pipe';


type AOA = any[][];

@Component({
  selector: 'app-add-inquiry',
  templateUrl: './add-inquiry.component.html',
  styleUrls: ['./add-inquiry.component.scss']
})
export class AddInquiryComponent implements OnInit {
  public Editor = ClassicEditor;
  addInquiryForm: FormGroup;
  overlay: any;
  currentCompanyId: any;
  success: boolean;
  loginFormError: null;
  newSupplier: any[];
  materialrequisitionList: any;
  newMaterialRequisitionlist: any[];
  materialrequisitionValue: any;
  data: AOA = [[], []];
  isError = false;
  errorMessage = "This Field is Required.";
  supplierData: any;
  project: any;
  newProject: any[];
  selectedMRId: any;
  nextPage: any;
  previousPage: any;
  offset: any;
  page: any = 1;
  limit: any;
  inquiryFormError: any;
  isShow = false;
  selectAnotherOne = false;
  isInqError = false;
  userSubscribe: any;
  userAccess: any;
  productSpecification: any;
  productSpecificationData: any;
  label: any;
  specification: any[] = [];
  selectedIndexOfItem: any;
  isProductError = false;
  item: any = [];
  isData = false;
  InquiryFormItem: any;
  inquiryItem: any;
  supplierInquiry: any;
  inquiryId: number;
  selectedItems: any[] = [];
  searchText: any;
  InquiryIDItem: any;
  showTermsAndConditions: boolean = true;
  formSubmitted: boolean = false;
  selectedSuppliers: any[] = [];
  supplier: any[] = [];
  isFormSubmission: boolean = false;
  navigationSubscription: any;
  isNavigationTriggeredByUser: any;
  filteredControls: FormGroup[] = [];

  private pendingNavigationUrl: string | null = null;

  constructor(
    private router: Router,
    private inquiryservice: InquiryService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
    private alert: AlertService,
    private organizationService: OrganizationService,
    private setupService: SetUpService,
    private filterPipe: FilterPipe,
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

  ngOnInit() {
    let companyData = localStorage.getItem('organization');
    let currentCompany = JSON.parse(companyData ? companyData : "")
    this.currentCompanyId = currentCompany.id;
    this.initForm();
    this.getMaterialRequisitionList();
    this.getProjectlist();
    this.getProductSpecificationList();
    this.inquiryId = Number(this.router.url.split('inquiry/')[1]?.split('/')[0]);
    if (this.inquiryId) {
      this.getInquiryById()
      this.addInquiryForm.get('id')?.setValue(this.inquiryId)
    }
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
    if (!this.userAccess.is_create) {
      this.router.navigate(['/error/401']);
    }
  }

  initForm() {
    const today = new Date().toISOString().split('T')[0];
    this.addInquiryForm = this.fb.group({
      id: new FormControl(null),
      material_requisition: new FormControl("", [Validators.required]),
      project: new FormControl('', [Validators.required]),
      // attachement:new FormControl(null),
      inq_number: new FormControl("", [Validators.required]),
      date: new FormControl(today, [Validators.required]),
      customer: new FormControl(this.currentCompanyId),
      product_specification: this.fb.array([this.createSpecificationArray()]),
      inquiry_items: this.fb.array([this.createClass()], [Validators.required]),
      terms: new FormControl(null),
    });
  }

  createClass(item?: any): FormGroup {
    return this.fb.group({
      material_requisition_items: new FormControl(""),
      part_no: new FormControl(item?.part_no, [Validators.required]),
      product_name: new FormControl(item?.product_name, [Validators.required]),
      product_description: new FormControl(item?.product_description, [Validators.required]),
      product_size: new FormControl(item?.product_size, [Validators.required]),
      mr_qty: new FormControl(item?.mr_qty, [Validators.required]),
      inq_qty: new FormControl(item?.inq_qty, [Validators.required]),
      uom: new FormControl(item?.uom, [Validators.required]),
      price: new FormControl(item?.price, [Validators.required]),
      due_date: new FormControl(item?.due_date, [Validators.required]),
      supplier: new FormControl(item?.supplier, [Validators.required])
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


  onReady(editor: any) {
    editor.plugins.get('FileRepository').createUploadAdapter = (loader: any) => {
      return new Adapter(loader, editor.config);;
    };
  }

  getInquiryById() {
    this.inquiryservice.getInquiryById(this.inquiryId).subscribe({
      next: (value) => {
        if (value.is_draft === true) {
          this.addInquiryForm.get('terms')?.disable()
        }
        else {
          this.addInquiryForm.get('terms')?.value()
        }
        this.addInquiryForm.patchValue(value);
        this.InquiryIDItem = value.inquiry_items
        this.cdr.detectChanges()

      }, error(err) {

      },
    })
  }

  suppliervalueSet(index: any) {
    const item: any = this.documentClassArray!.controls[index].get('supplier')
    if (item?.value?.length > 0) {
      if (item?.value[item?.value?.length - 1] === 'all') {
        item?.setValue(['all'])

      } else if (item?.value?.includes('all')) {
        item?.setValue(item?.value.slice(1))
      }
    }

  }
  modifyDocumentArray(valueItems: any) {
    valueItems.forEach((elem: any, index: any) => {
      const docIndex = this.inquiryItem.find((control: any) => control.boq_item_data.part_no === elem.part_no);

      const id = [...elem.supplier, ...elem.custom_supplier]
      this.supplier[index] = docIndex?.supplier_list ? this.convertToValueLabel(docIndex?.supplier_list, "id", "name", "is_custom_supplier") : []
      if (this.supplier[index]?.length > 0) {
        this.supplier[index].splice(0, 0,
          {
            value: 'all',
            label: 'Select All'
          });
      }
      const newItem = this.fb.group({
        material_requisition_items: elem.material_requisition_items,
        part_no: elem.part_no,
        product_name: elem.product_name,
        product_description: elem.product_description,
        product_size: elem.product_size,
        mr_qty: elem.mr_qty,
        inq_qty: elem.inq_qty,
        remaining_qty: elem.remaining_qty,
        price: elem.price,
        uom: elem.uom,
        due_date: elem.due_date,
        supplier: [id]
      });
      this.documentClassArray?.setControl(index, newItem);
      const selectedIndex = this.selectedItems.indexOf(elem.material_requisition_items);
      if (selectedIndex > -1) {
      } else {
        this.selectedItems.push(elem.material_requisition_items)
      }
      elem?.product_specification_data?.map((val: any) => {
        this.item.push({
          key: val.product_specification.name,
          value: val.value
        })
      })

      const uniqueItem = this.removeDuplicates(this.item, 'key');

      this.specification.push(uniqueItem);
      this.specification.map((elem: any) => {
        this.productSpecification = this.addInquiryForm?.get('inquiry_items')?.value;
        this.productSpecification[index].product_specification = elem;
      })
    });
    this.InquiryFormItem = this.addInquiryForm.get('inquiry_items')!.value
  }


  getSpecificationText(specifications: any[], index: any): string {

    let text = '';
    if (specifications) {
      specifications[index]?.product_specification?.forEach((specification: any) => {
        text += `${specification.key}: ${specification.value} \n`;
      });
    }
    return text;
  }

  getDescription(index: number) {
    return this.documentClassArray?.at(index)?.get('product_description')?.value;
  }


  getProductSpecificationList() {
    this.setupService.getProductSpecification().subscribe((data: any) => {
      this.productSpecificationData = this.organizationService.convertToValueLabelArray(data.results, 'id', 'name');
    })
  }

  get specificationClassArray(): FormArray | null {
    return this.addInquiryForm?.get('product_specification') as FormArray;
  }

  createSpecificationArray(item?: any): FormGroup {
    return this.fb.group({
      key: new FormControl(item?.key || ''),
      value: new FormControl(item?.value || []),
    });
  }

  checkInqQty(event: any, index: any) {
    if (this.addInquiryForm?.get('inquiry_items')?.value[index].mr_qty < event.target.value) {
      this.isInqError = true;
    } else {
      this.isInqError = false;
    }
  }

  removeItem(index: number) {
    if (this.documentClassArray!.length > 1) {
      this.documentClassArray?.removeAt(index);
      this.InquiryFormItem?.splice(index, 1)
    }
  }

  get documentClassArray(): FormArray | null {
    return this.addInquiryForm?.get('inquiry_items') as FormArray;
  }

  getProjectlist() {
    this.inquiryservice.getProjectlist().subscribe({
      next: (data: any) => {
        this.project = data;
        this.newProject = this.convertToProjectCode(this.project.results, 'id', 'code,name');
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {
      }
    });
  }

  convertToProjectCode(inputArray: any[], idKey: string, nameKey: string): any[] {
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

  getMaterialRequisitionList(projectId?: any) {
    if (projectId) {
      this.inquiryservice.getMaterialRequisitionList(projectId).subscribe({
        next: (data: any) => {
          if (data.results.length === 0) {
            this.selectAnotherOne = true;
          } else {
            this.selectAnotherOne = false;
            this.materialrequisitionList = data;
            this.newMaterialRequisitionlist = this.organizationService.convertToValueLabelArray(this.materialrequisitionList.results, 'id', 'mr_number')
          }
          this.cdr.detectChanges();
        }, error: err => { },
        complete: () => {
        }
      })
    }
  }

   downloadfile(fileUrl: any) {
    const newFileName = fileUrl.split('/').pop();
    const link = document.createElement('a');
    link.href = fileUrl;
    link.target = '_blank';
    link.download = newFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  isSelected(index: number): boolean {
    return this.selectedItems.includes(this.documentClassArray!.controls[index].get('material_requisition_items')?.value);
  }

  toggleSelection(index: number) {
    const itemId = this.documentClassArray!.controls[index].get('material_requisition_items')?.value;
    const selectedIndex = this.selectedItems.indexOf(itemId);
    if (selectedIndex > -1) {
      this.selectedItems.splice(selectedIndex, 1);
    } else {
      this.selectedItems.push(itemId);
    }
  }

  isCheckedValid(item: any, key: any,checked:any): boolean {
    const value = item.value[key];
    let condition = value === null || value === '' || value < 0
    if(key = 'mr_qty' && value > item.value.boq_qty){
        condition = true
    }
    return checked ? condition : false ;
  }

  search(searchComponent:SearchComponent) {
    this.searchText=searchComponent.searchText
    this.applyFilter()
    this.cdr.detectChanges()
  }

  applyFilter(): void {
    this.filteredControls = this.filterPipe.transform(this.documentClassArray!.controls, this.searchText, ['product_name', 'product_description', 'part_no']);
    this.cdr.detectChanges()
  }

  getMaterialRequisitionItemsList(event: any) {
    this.organizationService.setSearchText('reset')
    this.selectedMRId = event ? event : this.selectedMRId;
    this.inquiryservice.getMaterialRequisitionItemsList(this.selectedMRId).subscribe({
      next: (data: any) => {
        if (data.results.length === 0) {
          this.isData = true;
        } else {
          this.isData = false;
        }
        this.isShow = true;
        const formArray = this.addInquiryForm?.get('inquiry_items') as FormArray;
        formArray.clear();

        let fetchedInquiryItems: any = data.results;
        let processInquiryItems: any = [];

        fetchedInquiryItems.forEach((elem: any, index: any) => {
          if (elem.remaining_qty == 0) return
          processInquiryItems.push(elem);
        });

        this.inquiryItem = data.results;
        processInquiryItems.forEach((elem: any, index: any) => {
          if (index === 0) {
            this.documentClassArray?.removeAt(index)
            this.specificationClassArray?.removeAt(index);
          }
          this.supplier[index] = elem.supplier_list ? this.convertToValueLabel(elem.supplier_list, "id", "name", "is_custom_supplier") : []
          if (this.supplier[index]?.length > 0) {
            this.supplier[index].splice(0, 0,
              {
                value: 'all',
                label: 'Select All'
              });
          }

          const newItem = this.fb.group({
            material_requisition_items: elem.id,
            part_no: elem.boq_item_data.part_no,
            product_name: elem.boq_item_data.product_name,
            product_description: elem.boq_item_data.product_description,
            product_size: elem.boq_item_data.product_size,
            mr_qty: elem.mr_qty,
            remaining_qty: elem.remaining_qty,
            inq_qty: elem.inq_qty,
            price: elem.boq_item_data.price,
            uom: elem.boq_item_data.uom,
            due_date: elem.boq_item_data.due_date,
            supplier: elem.supplier,
          });
          this.documentClassArray?.push(newItem);
          this.applyFilter()
          elem.boq_item_data.boqitems_specifications.map((val: any) => {
            this.item.push({
              key: val.product_specification.name,
              value: val.value
            })
          })
          const uniqueItem = this.removeDuplicates(this.item, 'key');

          this.specification.push(uniqueItem);
          this.specification.map((elem: any) => {
            this.productSpecification = this.addInquiryForm?.get('inquiry_items')?.value;
            this.productSpecification[index].product_specification = elem;
          })
        })
        this.InquiryFormItem = this.addInquiryForm.get('inquiry_items')!.value
        if (this.InquiryIDItem) {
          this.modifyDocumentArray(this.InquiryIDItem)
        }
        this.cdr.detectChanges()
      }
    });
  }

  getSuppler(event: Select2UpdateEvent<any>) {
    this.selectedSuppliers = event.value
    this.updateFormArrayWithSuppliers()
  }

  updateFormArrayWithSuppliers(): void {
    this.documentClassArray!.controls.forEach((control, index) => {
      control.get('supplier')?.setValue(this.selectedSuppliers);
    });
  }


  disableControls(formGroup: FormGroup | FormArray, excludeKeys: string[] = []) {
    Object.entries(formGroup.controls).forEach(([key, control]: [string, AbstractControl]) => {
      if (control instanceof FormGroup || control instanceof FormArray) {
        this.disableControls(control, [...excludeKeys]); // Pass a copy of excludeKeys
      } else if (!excludeKeys.includes(key)) {
        control.disable();
      }
    });
  }

  removeDuplicates(array: any, key: any) {
    let seen = new Set();
    return array.filter((item: any) => {
      const value = item[key];
      if (seen.has(value)) {
        return false;
      } else {
        seen.add(value);
        return true;
      }
    });
  }

  getInquiry() {
    this.inquiryservice.getInquiry().subscribe((data) => {
      this.addInquiryForm = data;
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
  mergeArrays(array1: any[], array2: any[]): any[] {
    return array1?.map((item: any, index: number) => ({
      ...item,
      inq_qty: array2[index]?.inq_qty,
      supplier: array2[index]?.supplier
    }));
  }

  updateSuppliers(items: any[],) {
    items.forEach((item, index) => {
      if (item.supplier && item.supplier.includes("all")) {
        const availableSuppliers = this.supplier[index];
        const newSuppliers = availableSuppliers
          .filter((supplier: any) => supplier.value !== "all")
          .map((supplier: any) => supplier.value);
        item.supplier = newSuppliers;
      }
    });

    return items;
  }

  handleFileUpload(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const file = event.target.files[0];
        const avatarImageBase64string = reader.result;
        this.addInquiryForm.get('attachement')?.setValue(avatarImageBase64string);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  LimitYearHandler(event: any) {
    limitYear(event,true);
  }


  createInquiry(item: any) {
    let payload = {
      ...this.addInquiryForm.value,
      inquiry_items: this.mergeArrays(this.documentClassArray?.value ?? this.InquiryFormItem, this.updateSuppliers(this.documentClassArray?.value))
        .filter((item: any) => this.selectedItems.includes(item.material_requisition_items)),
      is_draft: item == '1'
    };
    payload = this.addCustomSupplier(payload);
    const submitInquiry = (payload: any) => {
      if (this.addInquiryForm.status == 'VALID' && this.selectedItems?.length > 0) {
        this.inquiryservice.createInquiry(payload).subscribe({
          next: (value) => {
            this.getInquiry();
            this.success = true;
            const options: SweetAlertOptions = {
              toast: true,
              position: 'top',
              showConfirmButton: false,
              icon: 'success',
              timer: 5000,
              title: this.inquiryId ? 'Inquiry updated successfully' : item == 2 ? 'Inquiry created successfully' : 'Inquiry drafted successfully'
            };
            this.alert.showAlert(options)
            this.isFormSubmission = true;
            this.router.navigate(['/inquiry']);
          },
          error: (err) => {
            this.success = false;
            this.inquiryFormError = err.error;
          },
        });
      } else {
        if (this.selectedItems?.length == 0) {
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'error',
            timer: 5000,
            title: 'Please select at least one inquiry item!'
          };
          this.alert.showAlert(options)
        }
      }
      this.documentClassArray?.markAllAsTouched();
      this.addInquiryForm.markAllAsTouched();
    };
    if (item === '2') {
      const confirmSendOptions: SweetAlertOptions = {
        title: 'Are you sure?',
        text: "Do you want to send this inquiry?",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, send it!',
        cancelButtonText: 'No, keep it as draft',
      };

      Swal.fire(confirmSendOptions).then((result) => {
        if (result.isConfirmed) {
          this.isFormSubmission = true;
          submitInquiry(payload);
        } else if (result.dismiss === Swal.DismissReason.cancel) {
          Swal.fire({
            title: 'Cancelled',
            text: 'The inquiry was not sent.',
            icon: 'success',
            confirmButtonText: 'OK',
          });
        }
      });
    } else {
      this.isFormSubmission = true;
      submitInquiry(payload);
    }
  }
  addCustomSupplier(item: any) {
    if (item && item.inquiry_items && Array.isArray(item.inquiry_items)) {
      item.inquiry_items?.forEach((inquiryItem: any, i: number) => {
        const customSuppliers = this.supplier[i]?.filter((supplier: any) =>
          inquiryItem.supplier?.includes(supplier.value) && supplier.is_custom_supplier
        );
        const customSupplierIds = new Set(customSuppliers?.map((supplier: any) => supplier.value));
        inquiryItem.supplier = inquiryItem.supplier?.filter((supplierId: any) =>
          !customSupplierIds?.has(supplierId)
        );
        inquiryItem.custom_supplier = customSuppliers?.map((supplier: any) => supplier.value);
      });
    }
    return item;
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

  cancelInquiry() {
    if (this.confirmationService.requiresConfirmation('/inquiry')) {
      this.confirmationService.showConfirmationDialog('You have unsaved changes. Do you really want to leave?')
      .then(confirmed => {
        if (confirmed) {
            this.isNavigationTriggeredByUser = true;
            this.router.navigate(['/inquiry']);
          }
        });
    } else {
      this.router.navigate(['/inquiry']);
    }
  }

  ngOnDestroy() {
    if (this.navigationSubscription) {
      this.navigationSubscription.unsubscribe();
    }
  }

  convertToValueLabel(inputArray: any[], idKey: string, nameKey: string, is_custom: string): any[] {
    return inputArray.map(item => ({
      value: item[idKey],
      label: item.is_custom_supplier ? `(CS) ${item[nameKey]}` : `${item[nameKey]}`,
      is_custom_supplier: item[is_custom]
    }));
  }


  getSupplierList() {
    this.inquiryservice.getSupplierInquiry(true, this.selectedMRId).subscribe((data) => {
      this.supplierInquiry = data?.results
      this.supplierData = this.convertToValueLabel(data.results, "id", "name", "is_custom_supplier")
    })
  }
}

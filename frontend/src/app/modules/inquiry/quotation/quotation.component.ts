import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { InquiryService } from '../../common/services/inquiry.service';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { OrganizationService } from '../../common/services/organization.service';
import { BoqService } from '../../common/services/boq.service';
import { SetUpService } from '../../common/services/set-up.service';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';

type AOA = any[][];

@Component({
  selector: 'app-quotation',
  templateUrl: './quotation.component.html',
})
export class QuotationComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'BOQ Product Specification',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.closeModal(),
  };
  @ViewChild('modal') private modalComponent: ModalComponent;

  addQuotationForm: FormGroup;
  quotations: any;
  overlay: any;
  newMaterialRequisition: any[];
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
  quotationFormError: any;
  isShow = false;
  selectAnotherOne = false;
  isQuotationError = false;
  userSubscribe: any;
  userAccess: any;
  productSpecification: any;
  productSpecificationData: any;
  label: any;
  specification: any[] = [];
  item: any;
  isData = false;
  quotationId:any;
  showTable = false;
  inquiryData : any;
  quotationDataId: any;
  retreiveQuotationData:any;
  boqId: any;

  constructor(
    private router: Router,
    private inquiryservice: InquiryService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
    private alert: AlertService,
    private organizationService: OrganizationService,
    private setupService: SetUpService,
  ) { }

  ngOnInit() {
    let companyData = localStorage.getItem('organization');
    let currentCompany = JSON.parse(companyData ? companyData : "")
    this.currentCompanyId = currentCompany.id;
    this.quotationId = Number(this.router.url.split("/")[2])
    this.initForm();
    if(currentCompany.type === 2){
      this.showTable = true;
    }else{
      this.showTable = false;
    }
    this.retrieveInquiry(this.quotationId);
    this.getProductSpecificationList();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
    if (!this.userAccess.is_create) {
      this.router.navigate(['/error/401']);
    }
  }

  initForm() {
    const today = new Date().toISOString().split('T')[0];
    this.addQuotationForm = this.fb.group({
      inq_number: new FormControl("", [Validators.required]),
      supplier: new FormControl(this.currentCompanyId),
      product_specification: this.fb.array([this.createSpecificationArray()]),
      quotation_items: this.fb.array([this.createClass()]),
    });
  }

  createClass(item?: any): FormGroup {
    return this.fb.group({
      inquiry_item: new FormControl(""),
      part_no: new FormControl(item?.part_no, [Validators.required]),
      product_name: new FormControl(item?.product_name, [Validators.required]),
      product_description: new FormControl(item?.product_description, [Validators.required]),
      product_size: new FormControl(item?.product_size, [Validators.required]),
      mr_qty: new FormControl(item?.mr_qty, [Validators.required]),
      inq_qty: new FormControl(item?.inq_qty, [Validators.required]),
      uom: new FormControl(item?.uom, [Validators.required]),
      selling_price: new FormControl(item?.selling_price, [Validators.required]),
    });
  }

  closeModal() {
    return true;
  }

  async openQuotationModal(quotationId: any) {
    this.quotationDataId = quotationId;
    this.inquiryservice.retriveInquiry(quotationId).subscribe((data) => {
      this.retreiveQuotationData = data;
      this.cdr.detectChanges();
      this.addQuotationForm.patchValue(data);
      // this.boqId = data.boq;
      // this.boqItemForm.value.boq = this.boqId;
    })
    await this.modalComponent.open();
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
    })
  }

  get specificationClassArray(): FormArray | null {
    return this.addQuotationForm?.get('product_specification') as FormArray;
  }

  createSpecificationArray(item?: any): FormGroup {
    return this.fb.group({
      key: new FormControl(item?.key || ''),
      value: new FormControl(item?.value || []),
    });
  }

  checkInqQty(event: any, index: any) {
    if (this.addQuotationForm?.get('quotation_items')?.value[index].mr_qty < event.target.value) {
      this.isQuotationError = true;
    } else {
      this.isQuotationError = false;
    }
  }

  removeItem(index: number) {
    if (this.documentClassArray!.length > 1) {
      this.documentClassArray?.removeAt(index);
    }
  }

  get documentClassArray(): FormArray | null {
    return this.addQuotationForm?.get('quotation_items') as FormArray;
  }

  retrieveInquiry(inqId:any){
    this.inquiryservice.getInquiryById(inqId).subscribe({
      next: (data: any) => {
        this.inquiryData = data;
        this.addQuotationForm.get("inq_number")?.setValue(data.inq_number)
        if (data.length === 0) {
          this.isData = true;
        } else {
          this.isData = false;
        }
        this.isShow = true;
        const formArray = this.addQuotationForm?.get('quotation_items') as FormArray;
        formArray.clear();
        data.inquiry_items.forEach((elem: any, index: any) => {
          if (index === 0) {
            this.documentClassArray?.removeAt(index)
            this.specificationClassArray?.removeAt(index);
          }
          const newItem = this.fb.group({
            inquiry_item: elem.id,
            part_no: elem.boq_items[0].part_no,
            product_name: elem.boq_items[0].product_name,
            product_description: elem.boq_items[0].product_description,
            product_size: elem.boq_items[0].product_size,
            mr_qty: elem.boq_items[0].mr_qty,
            inq_qty: elem.boq_items[0].inq_qty,
            uom: elem.boq_items[0].uom,
            selling_price : 0,
          });
          this.documentClassArray?.push(newItem);

          elem.boq_items[0].boqitems_specifications.map((val: any) => {
            if (this.item) {
              this.item.push({
                key: val.product_specification.id,
                value: val.value
              })
            } else {
              this.item = [{
                key: val.product_specification.id,
                value: val.value
              }]
            }
          })
          this.cdr.detectChanges();
          this.specification.push(this.item);
          this.specification.map((elem: any) => {
            this.productSpecification = this.addQuotationForm?.get('quotation_items')?.value;
            this.productSpecification[index].product_specification = elem;
          })
        })
    }})
  }

  createQuotation() {
    const payload = this.addQuotationForm.value;
    delete payload.inq_number;
    delete payload.product_specification
    this.inquiryservice.createQuotation(payload).subscribe({
      next: (value) => {
        this.success = true;
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'success',
          timer: 5000,
          title: 'Inquiry Created successfully'
        };
        this.alert.showAlert(options)
        this.router.navigate(['/inquiry']);
      },
      error: (err) => {
        this.success = false;
        this.quotationFormError = err.error;
      },
    });
  }

  cancelInquiry() {
    this.router.navigate(['/inquiry']);
  }
}
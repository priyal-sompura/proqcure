import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { OrganizationService } from '../../common/services/organization.service';
import { BoqService } from '../../common/services/boq.service';
import { SetUpService } from '../../common/services/set-up.service';
import { PurchaseOrdersService } from '../../common/services/purchase-orders.service';

type AOA = any[][];

@Component({
  selector: 'app-add-purchase-orders',
  templateUrl: './add-purchase-orders.component.html',
})
export class AddPurchaseOrdersComponent implements OnInit {
  addPurchaseOrdersForm: FormGroup;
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
  purchaseOrdersFormError: any;
  isShow = false;
  selectAnotherOne = false;
  isPOError = false;
  userSubscribe: any;
  userAccess: any;
  productSpecification: any;
  productSpecificationData: any;
  label: any;
  specification: any[] = [];
  selectedIndexOfItem: any;
  isProductError = false;
  item: any;
  isData = false;

  constructor(
    private router: Router,
    private purchaseOrdersService: PurchaseOrdersService,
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
    this.initForm();
    this.getSupplierList();
    this.getProjectlist();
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
    this.addPurchaseOrdersForm = this.fb.group({
      inquiry: new FormControl("", [Validators.required]),
      project: new FormControl('', [Validators.required]),
      product_specification: this.fb.array([this.createSpecificationArray()]),
      purchase_order_item: this.fb.array([this.createClass()]),
    });
  }

  createClass(item?: any): FormGroup {
    return this.fb.group({
      inquiry_items: new FormControl(""),
      part_no: new FormControl(item?.part_no, [Validators.required]),
      product_name: new FormControl(item?.product_name, [Validators.required]),
      product_description: new FormControl(item?.product_description, [Validators.required]),
      product_size: new FormControl(item?.product_size, [Validators.required]),
      inq_qty: new FormControl(item?.inq_qty, [Validators.required]),
      po_qty: new FormControl(item?.po_qty, [Validators.required]),
      uom: new FormControl(item?.uom, [Validators.required]),
      price: new FormControl(item?.price, [Validators.required]),
      supplier: new FormControl(item?.supplier, [Validators.required])
    });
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
    return this.addPurchaseOrdersForm?.get('product_specification') as FormArray;
  }

  createSpecificationArray(item?: any): FormGroup {
    return this.fb.group({
      key: new FormControl(item?.key || ''),
      value: new FormControl(item?.value || []),
    });
  }

  // checkPOQty(event: any, index: any) {
  //   if (this.addPurchaseOrdersForm?.get('purchase_order_item')?.value[index].mr_qty < event.target.value) {
  //     this.isPOError = true;
  //   } else {
  //     this.isPOError = false;
  //   }
  // }

  removeItem(index: number) {
    if (this.documentClassArray!.length > 1) {
      this.documentClassArray?.removeAt(index);
    }
  }

  get documentClassArray(): FormArray | null {
    return this.addPurchaseOrdersForm?.get('purchase_order_item') as FormArray;
  }

  getProjectlist() {
    this.purchaseOrdersService.getProjectlist().subscribe({
      next: (data: any) => {
        this.project = data;
        this.newProject = this.organizationService.convertToValueLabelArray(this.project.results, 'id', 'name');
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {
      }
    });
  }

  getInquiryList(projectId?: any) {
    if (projectId) {
      this.purchaseOrdersService.getInquiryList(projectId).subscribe({
        next: (data: any) => {
          if (data.results.length === 0) {
            this.selectAnotherOne = true;
          } else {
            this.selectAnotherOne = false;
            this.materialrequisitionList = data;
            this.newMaterialRequisitionlist = this.organizationService.convertToValueLabelArray(this.materialrequisitionList.results, 'id', 'inq_number')
          }
          this.cdr.detectChanges();
        }, error: err => { },
        complete: () => {
        }
      })
    }
  }

  getInquiryItemsList(event: any) {
    this.selectedMRId = event ? event : this.selectedMRId;
    if (event) {
      this.purchaseOrdersService.getInquiryItemsList(event).subscribe({
        next: (data: any) => {
          if (data.length === 0) {
            this.isData = true;
          } else {
            this.isData = false;
          }
          this.isShow = true;
          const formArray = this.addPurchaseOrdersForm?.get('purchase_order_item') as FormArray;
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
              inq_qty: elem.boq_items[0].inq_qty,
              po_qty: elem.boq_items[0].po_qty,
              uom: elem.boq_items[0].uom,
              supplier: elem.boq_items[0].supplier,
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

            this.specification.push(this.item);
            this.specification.map((elem: any) => {
              this.productSpecification = this.addPurchaseOrdersForm?.get('purchase_order_item')?.value;
              this.productSpecification[index].product_specification = elem;
            })
          })
        }
      })
    }
  }

  getPurchaseOrders() {
    this.purchaseOrdersService.getPurchaseOrders().subscribe((data) => {
      this.addPurchaseOrdersForm = data;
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

  createPurchaseOrders() {
    const payload = this.addPurchaseOrdersForm.value;
    delete payload.product_specification;
    delete payload.project;
    this.purchaseOrdersService.createPurchaseOrders(payload).subscribe({
      next: (value) => {
        this.getPurchaseOrders();
        this.success = true;
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'success',
          timer: 5000,
          title: 'Purchase Orders Created successfully'
        };
        this.alert.showAlert(options)
        this.router.navigate(['/purchase-orders']);
      },
      error: (err) => {
        this.success = false;
        this.purchaseOrdersFormError = err.error;
      },
    });
  }

  cancelPurchaseOrders() {
    this.router.navigate(['/purchase-orders']);
  }

  getSupplierList() {
    this.purchaseOrdersService.getSupplierList().subscribe((data) => {
      this.supplierData = this.organizationService.convertToValueLabelArray(data.results, "id", "name")
    })
  }
}
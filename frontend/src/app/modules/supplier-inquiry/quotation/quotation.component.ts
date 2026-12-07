import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import Adapter from 'src/app/proqcure/kt/_utils/ckeditorAdapterUtils';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { BoqService } from '../../common/services/boq.service';
import { InquiryService } from '../../common/services/inquiry.service';
import { OrganizationService } from '../../common/services/organization.service';
import { SetUpService } from '../../common/services/set-up.service';
import { Select2SearchEvent, Select2UpdateEvent } from 'ng-select2-component';
import { ProductService } from '../../common/services/product.service';


@Component({
  selector: 'app-quotation',
  templateUrl: './quotation.component.html',
  styleUrl: './quotation.component.scss'
})
export class QuotationComponent implements OnInit {
  @ViewChild('modal') private modalComponent: ModalComponent;

  modalConfig: ModalConfig = {
    modalTitle: 'Quotation Specification',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    modalBodyClass: 'pt-0',
    onDismiss: () => this.closeModal(),
  };

  uomModalConfig: ModalConfig = {
    modalTitle: 'UOM Conversions',
    closeButtonLabel: 'Cancel',
    dismissButtonLabel: 'Submit',
    modalBodyClass: 'pt-0',
    dynamicMaxWidth: '40vh',
    onDismiss: () => this.submitUOM()
  };
  @ViewChild('uomModal') private umModalComponent: ModalComponent;
  public Editor = ClassicEditor;
  addQuotationForm: FormGroup;
  uomForm: FormGroup
  quotations: any;
  overlay: any;
  currentCompanyId: any;
  success: boolean;
  isError: boolean = false;
  errorMessage = "This Field is Required.";
  isShow = false;
  isQuotationError = false;
  userSubscribe: any;
  userAccess: any;
  productSpecification: any;
  productSpecificationData: any;
  label: any;
  specification: any[] = [];
  item: any;
  quotationId: any;
  inquiryData: any;
  quotationDataId: any;
  retreiveQuotationData: any;
  boqId: any;
  productStatus: any[] = [
    {
      value: 1, label: 'Pending'
    },
    {
      value: 2, label: 'Partially Quoted'
    },
    {
      value: 3, label: 'Completed'
    }, {
      value: 4, label: 'Rejected'
    }]
  selectedItems: any = [];
  variationError: boolean;
  isDescendingId: any;
  isDescending: boolean = false;
  variationErrorMsg: string;
  skuTaxclass: any = [];
  newSku: any[];
  skuProduct: any = [];
  productSpec: any = [];
  validity_upto: any;
  formSubmitted: boolean = false;
  currency_name: any;
  uomValue: any = [];
  currenctUOMId: any;
  skuDropdownActive: any = true;
  quotationedit: number;

  constructor(
    private router: Router,
    private inquiryservice: InquiryService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
    private alert: AlertService,
    private boqservice: BoqService,
    private organizationService: OrganizationService,
    private setupService: SetUpService,
    private productservice: ProductService
  ) { }

  ngOnInit() {
    this.quotationId = Number(this.router.url.split("/")[2])
    let companyData = localStorage.getItem('organization');
    this.quotationedit = Number(this.router.url.split("/")[3])
    let currentCompany = JSON.parse(companyData ? companyData : "")
    this.currentCompanyId = currentCompany.id;
    this.currency_name = currentCompany.currency_name;

    this.initForm();
    if (typeof this.quotationedit === 'number' && !isNaN(this.quotationedit)) {
      this.skuDropdownActive = false
      this.retrieveQuotation(this.quotationedit)
    } else if (typeof this.quotationId === 'number' && !isNaN(this.quotationId)) {
      this.retrieveInquiry(this.quotationId);
    }
    this.getSkulist()
    this.getProductSpecificationList();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
    if (!this.userAccess.is_create) {
      this.router.navigate(['/error/401']);
    }

    this.taxVariationArray?.valueChanges.subscribe(() => {
      this.validateExpensesConditions();
    });
  }

  initForm() {
    const today = new Date().toISOString().split('T')[0];
    this.addQuotationForm = this.fb.group({
      quotation_number: new FormControl(null, [Validators.required]),
      inquiry: new FormControl(this.quotationId, [Validators.required]),
      terms: new FormControl(null),
      is_draft: new FormControl(null),
      remark: new FormControl(null),
      quotation_date: new FormControl(today, [Validators.required]),
      supplier: new FormControl(this.currentCompanyId),
      product_specification: this.fb.array([this.createSpecificationArray()]),
      quotation_items: this.fb.array([this.createClass()]),
      other_expenses: this.fb.array([this.createExpenses()]),
      discount: this.fb.array([this.createDiscount()]),
      total_quotation_amount: new FormControl(null)
    });

    this.uomForm = this.fb.group({
      to_uom_rate: new FormControl(null, [Validators.required]),
      from_uom_rate: new FormControl(null, [Validators.required]),
    })
  }

  onReady(editor: any) {
    editor.plugins.get('FileRepository').createUploadAdapter = (loader: any) => {
      return new Adapter(loader, editor.config);;
    };
  }

  createExpenses() {
    return this.fb.group({
      is_percentage: false,
      value: '',
      name: ''
    });
  }

  toggleSorting(Id: any) {
    if (this.isDescendingId != Id) {
      this.isDescending = true;
    } else {
      this.isDescending = !this.isDescending;
    }
    this.isDescendingId = Id;
  }

  findUomObject(toValue: any, fromValue: any): any {
    return this.uomValue?.find((item: any) => item?.to_uom === toValue && item?.from_uom === fromValue);
  }

  async openUMConversions(index: any) {
    const data: any = this.documentClassArray!.controls[index]
    this.uomForm.reset();
    if (data?.value?.sku) {
      this.currenctUOMId = index
      if (this.uomValue[index]) {
        if (this.findUomObject(data.get('uom').value, this.skuProduct[index].uom)) {
          this.uomForm.patchValue(this.uomValue[index])
          // this.documentClassArray!.controls[this.currenctUOMId].get('quotation_qty')?.setValue(this.findUomObject(data.get('uom').value, this.skuProduct[index].uom).to_uom_rate)
        } else {
        }
      } else {
        const item = {
          "to_uom_rate": this.skuProduct[index].to_uom_rate ?? '',
          "to_uom": data.get('uom').value,
          "from_uom_rate": this.skuProduct[index].from_uom_rate ?? '',
          "from_uom": this.skuProduct[index].uom
        }
        this.uomValue[index] = this.findUomObject(data.get('uom').value, this.skuProduct[index].uom) ?? item
      }
      this.umModalComponent.open()
    }
  }

  qtnQtyValue(index: any, qtnQty?: any) {
    const value: any = this.uomValue[index]
    let qtn: any = ''
    const data: any = this.documentClassArray!.controls[index]
    if (this.uomValue[index]) {
      const item = qtnQty ?? data.value.inq_qty
      qtn = (parseFloat(value.from_uom_rate) * parseFloat(item)) / parseFloat(value.to_uom_rate)
    }
    return qtn == '' ? qtn : (parseFloat(qtn) * parseFloat(value.to_uom_rate));
  }

  qtnQtyConversionValue(index: any, qtnQty?: any) {
    const value: any = this.uomValue[index]
    let qtn: any = ''
    const data: any = this.documentClassArray!.controls[index]
    if (this.uomValue[index]) {
      const item = qtnQty ?? data.value.inq_qty
      qtn = (parseFloat(value.from_uom_rate) * parseFloat(item)) / parseFloat(value.to_uom_rate)
    }
    if (data.get('supplier_quotation_qty').value != qtn) {
      data.get('supplier_quotation_qty').setValue(qtn == '' ? qtn : parseFloat(qtn.toFixed(2)))
    }
    return qtn == '' ? qtn : parseFloat(qtn.toFixed(2));
  }

  submitUOM() {
    if (this.uomForm.valid) {
      this.uomValue[this.currenctUOMId].to_uom_rate = this.uomForm.value.to_uom_rate
      this.uomValue[this.currenctUOMId].from_uom_rate = this.uomForm.value.from_uom_rate
      const unitPrice = (this.skuProduct[this.currenctUOMId].product_price * this.uomValue[this.currenctUOMId].from_uom_rate) / this.uomValue[this.currenctUOMId].to_uom_rate
      this.documentClassArray!.controls[this.currenctUOMId].get('quotation_qty')?.setValue(this.qtnQtyValue(this.currenctUOMId))
      this.documentClassArray!.controls[this.currenctUOMId].get('unit_price')?.setValue(unitPrice.toFixed(2))
      this.documentClassArray!.controls[this.currenctUOMId].get('discount_value')?.setValue(parseFloat(this.netDiscount(this.skuProduct[this.currenctUOMId], unitPrice)))
      this.documentClassArray!.controls[this.currenctUOMId].get('quotation_status')?.setValue(this.checkQTNwithSatus(this.qtnQtyValue(this.currenctUOMId), this.documentClassArray!.controls[this.currenctUOMId].get('inq_qty')?.value));
    } else {
      this.uomForm.markAllAsTouched()
      return false
    }
    return true
  }

  createDiscount(value?: any) {
    return this.fb.group({
      is_percentage: value?.is_percentage ?? false,
      value: value?.value ?? '',
      name: value?.name ?? ''
    });
  }
  get DiscountArray(): FormArray | null {
    return this.addQuotationForm?.get('discount') as FormArray | null;
  }


  addVariation(value?: any) {
    const newItem = this.fb.group({
      is_percentage: value?.is_percentage ?? false,
      value: value?.value ?? '',
      name: value.name ?? ''
    });
    this.taxVariationArray?.push(newItem);
  }

  get taxVariationArray(): FormArray | null {
    return this.addQuotationForm?.get('other_expenses') as FormArray | null;
  }

  calculateFinalAmount(): number {
    let total = 0;
    this.documentClassArray!.controls.forEach((control: any, i: number) => {
      if (this.isSelected(i)) {
        total += this.calculateValue(i, this.skuProduct[i]) || 0;
      }
    });
    const discountArray = this.DiscountArray;
    if (discountArray) {
      discountArray.controls.forEach((discountControl: any) => {
        const discountValue = discountControl.get('value')?.value || 0;
        const isPercentage = discountControl.get('is_percentage')?.value;
        if (isPercentage) {
          total -= (total * (parseInt(discountValue) / 100));
        } else {
          total -= parseInt(discountValue);
        }
      });
    }
    const taxVariationArray = this.taxVariationArray;
    if (taxVariationArray) {
      taxVariationArray.controls.forEach((expenseControl: any) => {
        const expenseValue = expenseControl.get('value')?.value || 0;
        const isPercentage = expenseControl.get('is_percentage')?.value;
        if (isPercentage) {
          total += (total * (parseInt(expenseValue) / 100));
        } else {
          total += parseInt(expenseValue);
        }
      });
    }
    total = Math.max(0, total);
    return parseFloat(total.toFixed(2));
  }

  checkQTNwithSatus(qtnQty: any, inq_qty: any) {
    let item = 2
    if (inq_qty <= qtnQty) {
      item = 3
    } else if (qtnQty <= 0) {
      item = 4
    } else {
      item = 2
    }
    return item
  }

  calculateSubTotal(): number {
    let total = 0;
    this.documentClassArray!.controls.forEach((control: any, i: number) => {
      if (this.isSelected(i)) {
        total += this.calculateValue(i, this.skuProduct[i]) || 0;
      }
    });
    total = Math.max(0, total);
    return parseFloat(total.toFixed(2));
  }

  removeVariation(index: number) {
    if (this.taxVariationArray!.length > 1) {
      this.taxVariationArray?.removeAt(index);
      this.validateExpensesConditions();

    }
  }
  showProductTaxClasses(productTaxClasses: any) {
    let taxClasses = "";
    if (productTaxClasses) {
      for (let i = 0; i < productTaxClasses.length; i++) {
        if (i > 0) {
          taxClasses += ',\n';
        }
        taxClasses += `${productTaxClasses[i].tax_class_name} - ${productTaxClasses[i].value}${productTaxClasses[i].tax_class_type === 1 ? '%' : ''}`;
      }
    }
    return taxClasses;
  }

  totalTax(TaxClasses: any, qty: any, unit_price: any, item?: any) {
    let totalExpenses = 0;
    let adjustedUnitPrice = unit_price;
    if (item?.discount_type == 2) {
      const discount = (unit_price * item?.discount_value) / 100;
      adjustedUnitPrice -= discount;
    } else if (item?.discount_type == 3) {
      adjustedUnitPrice -= item?.discount_value;
    }
    adjustedUnitPrice = Math.max(adjustedUnitPrice, 0);
    if (TaxClasses) {
      TaxClasses.forEach((taxClass: any) => {
        if (taxClass.tax_class_type === 1) {
          totalExpenses += (adjustedUnitPrice * parseInt(taxClass.value) / 100);
        } else {
          totalExpenses += parseInt(taxClass.value);
        }
      });
    }
    return totalExpenses * qty;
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
  getSkulist() {
    this.boqservice.getSKulist(true, undefined, 2).subscribe({
      next: (data: any) => {
        this.newSku = this.organizationService.convertToValueLabelArray(data.data, 'sku', 'sku');
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {

      }
    });
  }

  onValidityUptoChange(newDate: string): void {
    this.documentClassArray!.controls.forEach(control => {
      control.get('validity_end_date')?.setValue(newDate);
    });
  }


  validateExpensesConditions() {
    this.variationError = false;
    const variationsSet = new Set();

    this.taxVariationArray?.controls.forEach((item: AbstractControl) => {
      const title = item.get('name')?.value;
      const condition = item.get('value')?.value;
      if (!title || title === '' || !condition || condition === '') {
        this.variationError = true;
        this.variationErrorMsg = `Please Complete Your Other Expenses All Conditions!`
        return;
      }
      if (variationsSet.has(title)) {
        this.variationError = true;
        this.variationErrorMsg = `Duplicate Other Expenses Not allowed!`
        return;
      } else {
        variationsSet.add(title);
      }
    });
  }

  createClass(item?: any): FormGroup {
    return this.fb.group({
      inquiry_item: new FormControl(""),
      sku: new FormControl(item?.part_no, [Validators.required]),
      product: new FormControl(item?.product, [Validators.required]),
      product_name: new FormControl(item?.product_name, [Validators.required]),
      product_description: new FormControl(item?.product_description, [Validators.required]),
      validity_end_date: new FormControl(item?.validity_end_date, [Validators.required]),
      delivery_due_date: new FormControl(item?.delivery_due_date, [Validators.required]),
      inq_qty: new FormControl(item?.inq_qty, [Validators.required]),
      uom: new FormControl(item?.uom, [Validators.required]),
      discount_type: new FormControl(item?.discount_type),
      discount_value: new FormControl(item?.discount_value),
      supplier_quotation_qty: new FormControl(item?.supplier_quotation_qty),
      unit_price: new FormControl(item?.unit_price, [Validators.required]),
      quotation_status: new FormControl(item?.quotation_status ?? 2, [Validators.required]),
      quotation_qty: new FormControl(item?.quotation_qty, [Validators.required]),
      remaining_qty: new FormControl(""),
      is_disable: new FormControl(""),
    });


  }
  netDiscount(item: any, price: any) {
    let total: any = 0.00
    if (item?.discount_type == 2) {
      total = (price * item?.discount_value) / 100;
    } else if (item?.discount_type == 3) {
      total = `${item?.discount_value.toFixed(2)}`
    }

    return parseFloat(total).toFixed(2);
  }
  createSKU(value: any, index: any) {
    const body = {
      'sku': value
    }
    this.boqservice.createSKU(body, this.quotationId).subscribe({
      next: (value) => {
        if (value.products_tax_class) {
          this.skuTaxclass[index] = value.products_tax_class
        }
        this.skuProduct[index] = value
        if (this.uomValue[index]) {
          this.uomValue.splice(index, 1);
          this.documentClassArray!.controls[index].get('quotation_qty')?.setValue('') 
        }
        const itemFormGroup = this.documentClassArray!.at(index) as FormGroup;
        itemFormGroup.get('unit_price')?.setValue(value.product_price)
        itemFormGroup.get('product')?.setValue(value.id)
        itemFormGroup.get('unit_price')?.setValue(itemFormGroup.get('unit_price')?.value)
        itemFormGroup.get('discount_value')?.setValue(this.netDiscount(value, itemFormGroup.get('unit_price')?.value))
        itemFormGroup.get('discount_type')?.setValue(3)

        this.cdr.detectChanges()
      },
    });
  }

  logPartNo(event: Select2UpdateEvent<any>, index: any) {
    if (event.options != null && this.skuDropdownActive) {
      this.createSKU(event.options[0].value, index)
    }
  }

  closeModal() {
    return true;
  }

  async openQuotationModal(quotationId: any, index: any) {
    this.quotationDataId = quotationId;
    this.retreiveQuotationData = this.productSpec[index]
    await this.modalComponent.open();
  }

  getQuotationItemSpecification(inquiryItemId: any) {
    const item = this.documentClassArray?.value.find((item: any) => item.inquiry_item === inquiryItemId);
    return item ? item.quotation_item_specification : [];
  }

  calculateValue(i: number, item: any): number {
    const unitPrice = this.netUnitPrice(item, i)
    const quotationQty = this.documentClassArray!.controls[i].get('quotation_qty')?.value || 0;
    return unitPrice * quotationQty ?? 0;
  }
  quotationQtyValue(i: number) {
    const quotationQty = this.documentClassArray!.controls[i].get('quotation_qty')?.value;
    this.documentClassArray!.controls[i].get('quotation_status')?.setValue(this.checkQTNwithSatus(quotationQty, this.documentClassArray!.controls[i].get('inq_qty')?.value));
    this.qtnQtyValue(i, this.qtnQtyConversionValue(i, quotationQty))
  }

  toggleFormGroupDisable(index: number, disable: boolean) {
    const formGroup = this.documentClassArray!.at(index) as FormGroup;
    if (formGroup) {
      if (disable) {
        formGroup.disable();
      } else {
        formGroup.enable();
      }
    }
  }

  unitPriceValue(i: number) {
    const quotationQty = this.documentClassArray!.controls[i].get('unit_price')?.value
    if (quotationQty < 0 || quotationQty == null) {
      this.documentClassArray!.controls[i].get('unit_price')?.setValue(0)
    }
  }

  discValue(i: number) {
    const quotationQty = this.documentClassArray!.controls[i].get('discount_value')?.value
    if (quotationQty < 0 || quotationQty == null) {
      this.documentClassArray!.controls[i].get('discount_value')?.setValue(0)
      this.skuProduct[i].discount_type = 3
      this.skuProduct[i].discount_value = 0
    } else {
      this.skuProduct[i].discount_type = 3
      this.skuProduct[i].discount_value = quotationQty
    }
  }
  getSpecificationName(id: any) {
    this.productSpecificationData?.filter((elem: any) => {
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

  search(key: string, event: Select2SearchEvent) {
    this.productservice.getProduct(event.search, undefined, 'type=2').subscribe((data) => {
      const productNames = new Set(data.results.map((item: any) => item.sku));
      const results = this.newSku.filter((item: any) => productNames.has(item.value));
      event.filteredData(results);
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


  removeItem(index: number) {
    if (this.documentClassArray!.length > 1) {
      this.documentClassArray?.removeAt(index);
    }
  }

  get documentClassArray(): FormArray | null {
    return this.addQuotationForm?.get('quotation_items') as FormArray;
  }


  retrieveQuotation(id: any) {
    this.inquiryservice.getQuotationById(id).subscribe({
      next: (value) => {
        this.inquiryData = value;
        this.addQuotationForm.patchValue(value)
        const formArray = this.addQuotationForm?.get('quotation_items') as FormArray;
        this.quotationId = value.inquiry
        formArray.clear();
        const lastIndex = value?.quotation_items?.length
        value.quotation_items.forEach((elem: any, index: any) => {
          if (index === 0) {
            this.documentClassArray?.removeAt(index)
            this.specificationClassArray?.removeAt(index);
          }
          const quotationSpecs = elem.quotation_item_specification?.map((spec: any) => ({
            product_specification: spec.id,
            is_matched: spec.is_matched,
            comment: spec.comment
          })) || [];

          const newItem = this.fb.group({
            inquiry_item: elem.inquiry_item,
            sku: elem.sku,
            product: elem.product,
            product_name: elem.product_name,
            product_description: elem.product_description,
            quotation_item_specification: this.fb.array(quotationSpecs),
            validity_end_date: elem.validity_end_date,
            delivery_due_date: elem?.due_date ?? elem.delivery_due_date,
            inq_qty: elem.inq_qty,
            discount_type: 3,
            discount_value: elem.discount_value,
            uom: elem.uom,
            unit_price: elem.unit_price || 1,
            quotation_qty: elem.quotation_qty,
            quotation_status: elem.quotation_status,
            supplier_quotation_qty: elem.supplier_quotation_qty
          });
          this.selectedItems.push(elem.inquiry_item);
          this.documentClassArray?.push(newItem);

          const item = {
            "to_uom_rate": 1,
            "to_uom": elem.uom,
            "from_uom_rate": elem.supplier_uom_rate,
            "from_uom": elem.supplier_uom
          }
          this.uomValue[index] = item

          if (elem.products_tax_class) {
            this.skuTaxclass[index] = elem.products_tax_class
          }
          this.skuProduct[index] = elem
          this.cdr.detectChanges();

          if (lastIndex - 1 === index) {
            setTimeout(() => {
              this.skuDropdownActive = true
            }, 5000);
          }
          this.quotationQtyValue(index)
        })
        if (value?.other_expenses?.length > 0) {
          this.taxVariationArray?.removeAt(0);
          value?.other_expenses?.forEach((data: any) => {
            this.addVariation(data)
          })
        }
        // if(value?.discount?.length > 0){
        //   this.DiscountArray?.removeAt(0);
        //   value?.discount?.forEach((data:any)=>{
        //     this.createDiscount(data)
        //   })
        // }



      }, error(err) {

      },
    })
  }



  getDescription(index: number) {
    return this.skuProduct[index]?.product_description ?? 'N/A';
  }

  isSelected(index: number): boolean {
    this.formSubmitted = false;
    return this.selectedItems.includes(this.documentClassArray!.controls[index].get('inquiry_item')?.value);
  }

  toggleSelection(index: number) {
    this.formSubmitted = false;
    const itemId = this.documentClassArray!.controls[index].get('inquiry_item')?.value;
    const selectedIndex = this.selectedItems.indexOf(itemId);

    if (selectedIndex > -1) {
      this.selectedItems.splice(selectedIndex, 1);
    } else {
      this.selectedItems.push(itemId);
    }
  }

  isInvalid(controlName: string, index: number): boolean {
    const control = this.documentClassArray?.at(index)?.get(controlName);
    return control ? control.invalid && (control.touched || control.dirty || this.formSubmitted) : false;
  }

  async retrieveInquiry(inqId: any) {
    this.inquiryservice.getInquiryById(inqId, undefined, 'supplier-inquiry').subscribe({
      next: (data: any) => {
        this.inquiryData = data;
        this.addQuotationForm.get("quotation_number")?.setValue(data.quotation_number)
        this.isShow = true;
        const formArray = this.addQuotationForm?.get('quotation_items') as FormArray;
        formArray.clear();
        data.inquiry_items.forEach((elem: any, index: any) => {
          if (index === 0) {
            this.documentClassArray?.removeAt(index)
            this.specificationClassArray?.removeAt(index);
          }
          const quotationSpecs = elem.product_specification_data?.map((spec: any) => ({
            product_specification: spec.id,
            is_matched: false,
            comment: ""
          })) || [];
          this.productSpec[index] = elem.product_specification_data
          const newItem = this.fb.group({
            inquiry_item: elem.id,
            sku: '',
            product: '',
            product_name: elem.product_name,
            product_description: elem.product_description,
            quotation_item_specification: this.fb.array(quotationSpecs),
            validity_end_date: elem.validity_end_date,
            delivery_due_date: elem.due_date,
            inq_qty: elem.inq_qty,
            uom: elem.uom,
            unit_price: 1,
            discount_type: 3,
            discount_value: this.netDiscount(elem, 1),
            quotation_status: elem.quotation_status ?? 2,
            quotation_qty: elem.quotation_qty ?? '',
            is_disable: elem.is_disable,
            remaining_qty: elem.remaining_qty,
            supplier_quotation_qty: elem.quotation_qty
          });
          this.documentClassArray?.push(newItem);
          if (elem.is_disable) {
            this.toggleFormGroupDisable(index, true)
          }
          this.cdr.detectChanges();
        })
      }
    })
  }

  netUnitPrice(item: any, index: any) {
    const itemFormGroup: any = this.documentClassArray!.at(index) as FormGroup;
    let total = itemFormGroup.get('unit_price')?.value ?? 0;
    let discount: any
    if (item != null) {
      discount = this.netDiscount(item, total)
    }
    let totalTax: any = this.totalTax(this.skuTaxclass[index], 1, total, item) ?? 0
    total = total - discount + parseFloat(totalTax)
    return total ? total.toFixed(2) : 0.00;
  }

  areKeysValid(listToCheck: any[], referenceList: string[]): boolean {
    for (const item of listToCheck) {
      for (const key of referenceList) {
        if (key in item) {
          const value = item[key];
          if (value === null || value === undefined || value === '') {
            return false;
          }
        }
      }
    }
    return true;
  }

  async createQuotation(item: any) {
    this.formSubmitted = true;
    if (this.quotationId) {
      this.addQuotationForm.get('inquiry')?.setValue(this.quotationId)
    }
    this.addQuotationForm.get('total_quotation_amount')?.setValue(this.calculateFinalAmount())
    let value: any = []
    this.documentClassArray!.controls.forEach((control: any, i: number) => {
      if (this.isSelected(i)) {
        value.push(this.uomValue[i])
      }
    });
    let payload = {
      ...this.addQuotationForm.value,
      uom_conversions: value,
      quotation_items: this.addQuotationForm?.value?.quotation_items?.filter((item: any) => this.selectedItems.includes(item.inquiry_item)),
      is_draft: item == 1 ? true : false
    };
    delete payload.product_specification
    this.validateExpensesConditions();
    if (this.addQuotationForm.status === 'VALID' && this.selectedItems?.length > 0 && !this.variationError && this.areKeysValid(payload.quotation_items, ['delivery_due_date', 'validity_end_date', 'sku', 'unit_price', 'quotation_qty'])) {
      this.inquiryservice.createQuotation(payload).subscribe({
        next: (value) => {
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Quotation created successfully'
          };
          this.alert.showAlert(options)
          this.router.navigate(['/supplier-inquiry']);
        },
        error: (err) => {
          this.success = false;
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
          title: 'Please select Atleast one Quotation item!'
        };
        this.alert.showAlert(options)
      }
      this.addQuotationForm.markAllAsTouched()
      this.organizationService.scrollToError(this.addQuotationForm)
    }
  }

  cancelInquiry() {
    this.router.navigate(['/supplier-inquiry']);
  }

  ngOnDestroy() {
    this.userSubscribe?.unsubscribe()
  }
}
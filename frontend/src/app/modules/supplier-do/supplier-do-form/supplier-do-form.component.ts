import { ChangeDetectorRef, Component } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DeliveryOrderService } from '../../common/services/delivery-order.service';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';

@Component({
  selector: 'app-supplier-do-form',
  templateUrl: './supplier-do-form.component.html',
  styleUrl: './supplier-do-form.component.scss'
})
export class SupplierDoFormComponent {
  poItem: any
  poForm: FormGroup
  organizations: any;
  poId: any;
  formSubmitted: boolean;
  taxClass: any = [];
  isDoqtyerror: boolean = false;
  constructor(
    private router: Router,
    private alert: AlertService, private deliveryOrderService: DeliveryOrderService, private cdr: ChangeDetectorRef, private fb: FormBuilder) { }

  ngOnInit() {
    const urlSegments = this.router.parseUrl(this.router.url).root.children.primary.segments;
    const poIdSegmentIndex = urlSegments.findIndex(segment => segment.path === 'delivery-order' || segment.path === 'purchase-Orders');
    this.poId = poIdSegmentIndex !== -1 ? Number(urlSegments[poIdSegmentIndex + 1].path) : null;
    this.initForm()
    const organizations: any = localStorage.getItem('organization');
    this.organizations = JSON.parse(organizations);
    if (this.poId) {
      this.updatePo()
    }
  }

  initForm() {
    this.poForm = this.fb.group({
      organization: [localStorage.getItem("Org_Id")],
      purchase_order: [''],
      supplier: [''],
      terms: [''],
      notes: [''],
      delivery_date: ['', Validators.required],
      delivery_number: ['', Validators.required],
      is_draft: [true],
      delivery_order_item: this.fb.array([]),
      other_expenses: [''],
      attachement:['']
    });
  }
  totalTax(productTaxClasses: any,totalProducts:any) {
    let totalExpenses = 0;
    if (productTaxClasses) {
      productTaxClasses.forEach((item: any) => {
        if (item.tax_class_type === 1) {
          totalExpenses += (totalProducts * item.value / 100);
        } else {
          totalExpenses += item.value;
        }
      });
    }

    return totalExpenses;
  }
  setvalue() {
    const currentDate = new Date();
    const formattedDate = currentDate.toISOString().slice(0, 10);
    this.poForm.patchValue(this.poItem)
    this.poItem?.purchase_order_items.forEach((product: any) => {
      this.taxClass[product.id]=product.products_tax_class
      const newItem = this.createProductFormGroup(product);
      this.productsArray?.push(newItem);
      this.poForm?.get('delivery_date')?.setValue(formattedDate);

    });
    this.setTotal()
    this.cdr.detectChanges()
  }


  get productsArray(): FormArray | null {
    return this.poForm?.get('delivery_order_item') as FormArray | null;
  }

  getDescription(index: number) {
    return this.productsArray?.at(index)?.get('product_description')?.value;
  }


  handleFileUpload(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const file = event.target.files[0];
        const avatarImageBase64string = reader.result;
        this.poForm.get('attachement')?.setValue(avatarImageBase64string);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);

      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'success',
        timer: 5000,
        title: 'File uploaded successfully'
      };
      this.alert.showAlert(options)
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

  createProductFormGroup(product: any): FormGroup {
    const formGroup = this.fb.group({
      purchase_order_item: product.id,
      part_no: product.product.part_no,
      product_name: product.product.product_name,
      product_description: product.product.product_description,
      uom: product.product.uom,
      remark:product.remark,
      delivery_order_qty: [product.po_qty ?? 0, [Validators.required]],
      purchase_order_qty: product.po_qty ?? 0,
      remaining_qty: product?.remaining_qty,
      unit_price: product.unit_price ?? 1,
      status: product.status ?? 1,
      total: [product.po_qty ?? 0 * product.unit_price ?? 0]
    });

    formGroup.get('delivery_order_qty')?.valueChanges.subscribe(() => {
      this.updateTotal(formGroup);
    });

    formGroup.get('unit_price')?.valueChanges.subscribe(() => {
      this.updateTotal(formGroup);
    });

    return formGroup;
  }

  setTotal() {
    const formArray = this.productsArray;
    if (formArray) {
      formArray.controls.forEach((formGroup: any) => {
        this.updateTotal(formGroup)
      });
    }
  }

  isInvalid(controlName: string, index: number) {
    if (controlName == 'due_date') {
      const control = this.productsArray?.at(index)?.get('due_date');
      return control ? control.invalid && (control.touched || control.dirty || this.formSubmitted) : false;
    }
    if (controlName == 'delivery_order_qty') {
      const control = this.productsArray?.at(index)?.get('delivery_order_qty');
      return control ? control.invalid && (control.touched || control.dirty || this.formSubmitted) : false;
    }

  }

  getErrorMessage(controlName: string, index: number) {
    if (controlName == 'due_date') {
      const control = this.productsArray?.at(index)?.get('due_date');
      return control ? control.hasError('required') ? 'Due Date is required' : 'Please enter a valid value' : '';
    }
    
    if (controlName == 'delivery_order_qty') {
      const control = this.productsArray?.at(index)?.get('delivery_order_qty');
      return control ? control.hasError('required') ? 'Do Qty is required' : 'Please enter a valid value' : '';
    }

  }

  calculateExpnsesTotal(): number {
    const totalProducts = this.calculateTotal();
    let totalExpenses = 0;
    if (this.poItem && this.poItem.other_expenses) {
      this.poItem.other_expenses.forEach((item: any) => {
        if (item.is_percentage) {
          totalExpenses += (totalProducts * item.value / 100);
        } else {
          totalExpenses += item.value;
        }
      });
    }

    const netTotal = totalProducts + totalExpenses;

    return netTotal;
  }

  checkStatusEquality(items: any[]): any {
    const uniqueStatusValues = new Set(items.map(item => item.status));
    if (uniqueStatusValues.size === 1) {
      return items[0].status;
    } else {
      return false;
    }
  }

  updateTotal(formGroup: FormGroup) {
    const po_qty = formGroup.get('delivery_order_qty')?.value;
    const unit_price = formGroup.get('unit_price')?.value;
    const total = po_qty * unit_price;
    const expenss =  this.totalTax(this.taxClass[formGroup.get('purchase_order_item')?.value],total)
    formGroup.get('total')?.setValue(total + expenss);
  }

  checkDoQty(event: any, index: number) {
    const doQty = event.target.value;
    const purchaseOrderQty = this.productsArray?.at(index)?.get('purchase_order_qty')?.value;
  
    if (doQty > purchaseOrderQty) {
      this.productsArray?.at(index)?.get('delivery_order_qty')?.setErrors({ greaterThanMax: true });
    } else {
      this.productsArray?.at(index)?.get('delivery_order_qty')?.setErrors(null);
    }
    this.cdr.detectChanges(); 
  }
  
  
  calculateTotal(): number {
    let total = 0;
    const formArray = this.productsArray;
    if (formArray) {
      formArray.controls.forEach((formGroup: any) => {
        total += formGroup.get('total')?.value;
      });
    }
    return total;
  }

  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();

      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }
  showProductTaxClasses(productTaxClasses: any) {
    let taxClasses = "";
    if (productTaxClasses) {
      for (let i = 0; i < productTaxClasses.length; i++) {
        if (i > 0) {
          taxClasses += ',\n';
        }
        taxClasses += `${productTaxClasses[i].tax_class_name} - ${productTaxClasses[i].value}%`;
      }
    }
    return taxClasses;
  }

  saveSettings(type?: any) {
    if (!type) {
      this.poForm.get('is_draft')?.setValue(false)
    }
    this.formSubmitted = false;
    this.markFormGroupTouched(this.poForm);
    if (this.poForm.valid && !this.isDoqtyerror) {
    }
    this.poForm.get('purchase_order')?.setValue(this.poItem.id)
    this.poForm.get('other_expenses')?.setValue(this.poItem.other_expenses);
    this.poForm.get('supplier')?.setValue(this.organizations.id)
    
    if (this.poForm.valid) {
      this.deliveryOrderService.createDeliveryOrder(this.poForm.value).subscribe({
        next: (value) => {
          this.router.navigateByUrl('delivery-order')
        },
      })
    } else {
      this.poForm.markAllAsTouched()
      this.cdr.detectChanges()
    }
  }


  updatePo() {
    this.deliveryOrderService.retrivePurchaseOrder(this.poId).subscribe({
      next: (value) => {
        this.poItem = value
        this.setvalue()
        this.cdr.detectChanges()
      },
    })
  }
}

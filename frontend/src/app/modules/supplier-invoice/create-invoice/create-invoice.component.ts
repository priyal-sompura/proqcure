import { ChangeDetectorRef, Component } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DeliveryOrderService } from '../../common/services/delivery-order.service';
import { OrganizationService } from '../../common/services/organization.service';

@Component({
  selector: 'app-create-invoice',
  templateUrl: './create-invoice.component.html',
  styleUrl: './create-invoice.component.scss'
})
export class CreateInvoiceComponent {
  poItem: any
  poForm: FormGroup
  organizations: any;
  poId: any;
  formSubmitted: boolean;
  taxClass: any = [];
  doList: any;
  overlay = false
  mainPoItem: any;
  private debounceTimer: any;
  private isDebounceActive: boolean = false;
  ProductValue: any = [];
  constructor(
    private router: Router, private organizationService: OrganizationService, private deliveryOrderService: DeliveryOrderService, private cdr: ChangeDetectorRef, private fb: FormBuilder) { }

  ngOnInit() {
    const urlSegments = this.router.parseUrl(this.router.url).root.children.primary.segments;
    const poIdSegmentIndex = urlSegments.findIndex(segment => segment.path === 'do-invoice' || segment.path === 'purchase-Orders');
    this.poId = poIdSegmentIndex !== -1 ? Number(urlSegments[poIdSegmentIndex + 1].path) : null;
    this.initForm()
    const organizations: any = localStorage.getItem('organization');
    this.organizations = JSON.parse(organizations);
    if (this.poId) {
      this.getListDo()
    }
  }

  getListDo() {
    const currentDate = new Date();
    const formattedDate = currentDate.toISOString().slice(0, 10);
    this.poForm?.get('invoice_date')?.setValue(formattedDate);
    const body = {
      "purchase_order_id": this.poId
    }
    this.deliveryOrderService.getDeliveryOrderbyPo(body).subscribe({
      next: (value) => {
        this.mainPoItem = value
        this.poForm.patchValue(this.poItem)
        this.doList = this.organizationService.convertToValueLabelArray(value.delivery_order, 'id', 'delivery_number')
        this.cdr.detectChanges()
      }, error(err) {

      },
    })
  }

  invoiceItemById() {
    if (!this.isDebounceActive) {
      this.isDebounceActive = true;

      setTimeout(() => {
        this.isDebounceActive = false;
        if (this.poForm?.get('delivery_order')?.value) {
          const body = {
            "purchase_order_id": this.poId,
            "delivery_order_ids": this.poForm?.get('delivery_order')?.value
          };

          this.deliveryOrderService.getDeliveryOrderbyPo(body).subscribe({
            next: (value) => {
              this.poItem = value;
              this.setvalue();
            },
            error: (err) => {
              console.error(err);
            }
          });
        }
      }, 5000);
    }
  }

  initForm() {
    this.poForm = this.fb.group({
      organization: [localStorage.getItem("Org_Id")],
      delivery_order: ['', Validators.required],
      purchase_order: ['', Validators.required],
      supplier: ['', Validators.required],
      remark: [''],
      invoice_date: ['', Validators.required],
      invoice_no: ['', Validators.required],
      is_draft: [true, Validators.required],
      delivery_order_item: this.fb.array([]),
      note:[''],
      due_date:['',Validators.required],
      terms:[''],
      discount:[''],
      other_expenses: [''],
      amount:[''],
      attachement : ['']
    });
  }
  calculatePercentageDiscount(): number {
    let totalProducts = this.calculateTotal() ?? 0;
    let discount = 0;

    if (this.poItem && this.poItem?.discount) {
      this.poItem.discount.forEach((item: any) => {
        if (item.is_percentage) {
          discount += (totalProducts * item.value) / 100;
        } else {
          discount += item.value;
        }
      });
    }

    return discount;
  }
  calculatePercentageExpnses(item: any) {
    let totalProducts = this.calculateTotal() ?? 0;
    let discount = 0;

    if (this.poItem && this.poItem?.discount) {
      this.poItem.discount.forEach((item: any) => {
        if (item.is_percentage) {
          discount += (totalProducts * item.value) / 100;
        } else {
          discount += item.value;
        }
      });
    }

    totalProducts = totalProducts - discount;

    let totalPercentageExpenses = 0;

    if (this.poItem && this.poItem.other_expenses) {
      if (item.is_percentage) {
        totalPercentageExpenses += (totalProducts * item.value) / 100;
      }
    }

    return totalPercentageExpenses;
  }
  totalTax(TaxClasses: any, qty:any,unit_price: any) {
    let totalExpenses = 0;
    if (TaxClasses) {
      TaxClasses.forEach((item: any) => {
        if (item.tax_class_type === 1) {
          totalExpenses += (unit_price* parseInt(item.value) / 100);
        } else {
          totalExpenses += parseInt(item.value);
        }
      });
    }
    return totalExpenses * qty;
  }
  setvalue() {
    this.productsArray?.reset();
    const currentDate = new Date();
    const formattedDate = currentDate.toISOString().slice(0, 10);
    this.poItem?.delivery_order_item?.forEach((product: any,i:number) => {
      if(product.id){
        this.taxClass[product.id] = product.products_tax_class
        const newItem = this.createProductFormGroup(product,i);
        this.productsArray?.push(newItem);
        this.ProductValue[i]=product
      }
      this.cdr.detectChanges()
    });
    this.poForm?.get('invoice_date')?.setValue(formattedDate);
    this.setTotal()
    this.cdr.detectChanges()
  }


  get productsArray(): FormArray | null {
    return this.poForm?.get('delivery_order_item') as FormArray | null;
  }

  getDescription(index: number) {
    return this.productsArray?.at(index)?.get('product_description')?.value;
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
  createTaxClassFormGroup(taxClass: any): FormGroup {
    return this.fb.group({
      tax_class_type: taxClass.tax_class_type,
      value: taxClass.value
    });
  }
  
  netUnitPrice(index: any) {
    let item:any = this.ProductValue[index]
    let total = item?.unit_price ?? 0;
      if (item.discount_type == 2) {
        const discount:any = (total * parseInt(item.discount_value)) / 100;
        total -= parseFloat(discount);
      } else if (item.discount_type == 3) {
        total -= parseFloat(item?.discount_value ?? 0);
      }
  
    return total.toFixed(2);
  }

  createProductFormGroup(product: any,i:any): FormGroup {
    const taxClassFormArray = this.fb.array(
      (product?.products_tax_class ?? []).map((taxClass: any) => this.createTaxClassFormGroup(taxClass))
    );    
    const formGroup = this.fb.group({
      id: product.id,
      part_no: product.product.part_no,
      product_name: product.product.product_name,
      product_description: product.product.product_description,
      uom: product.product.uom,
      invoice_qty: [product.delivery_order_qty ?? 0, [Validators.required]],
      delivery_order_qty: product.delivery_order_qty ?? 0,
      delivery_number: product.delivery_number,
      discount: product.discount,
      unit_price: product.unit_price ?? 1,
      status: product.status ?? 1,
      products_tax_class: taxClassFormArray,
      total: [product.po_qty ?? 0 * product.unit_price ?? 0]
    });

    formGroup.get('invoice_qty')?.valueChanges.subscribe(() => {
      this.updateTotal(formGroup,i);
    });

    formGroup.get('unit_price')?.valueChanges.subscribe(() => {
      this.updateTotal(formGroup,i);
    });

    return formGroup;
  }

  setTotal() {
    const formArray = this.productsArray;
    if (formArray) {
      formArray.controls.forEach((formGroup: any,i:number) => {
        this.updateTotal(formGroup,i)
      });
    }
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
    }
  }


  isInvalid(controlName: string, index: number) {
    if (controlName == 'invoice_qty') {
      const control = this.productsArray?.at(index)?.get('invoice_qty');
      return control ? control.invalid && (control.touched || control.dirty || this.formSubmitted) : false;
    }

  }

  isFieldInvalid(controlName: string): boolean {
    const control = this.poForm?.get(controlName);
    return control ? control.invalid && (control.touched || control.dirty || this.formSubmitted) : false;
    
  }

  getErrorMessage(controlName: string, index: number) {
    if (controlName == 'invoice_qty') {
      const control = this.productsArray?.at(index)?.get('invoice_qty');
      return control ? control.hasError('required') ? 'Do Qty is required' : 'Please enter a valid value' : '';
    }

  }

  calculateExpnsesTotal(): number {
    let totalProducts = this.calculateTotal();
    let totalExpenses = 0;
    let discount = 0
    
    if (this.poItem && this.poItem?.discount) {
      this.poItem.discount.forEach((item: any) => {
        if (item.is_percentage) {
          discount += (totalProducts * item.value) / 100;
        } else {
          discount += item.value;
        }
      });
    }
    totalProducts = totalProducts - discount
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

  updateTotal(formGroup: FormGroup,i:any) {
    const po_qty = formGroup.get('invoice_qty')?.value;
    let total:any = 0
    const expenss:any = this.totalTax(
      this.ProductValue[i].products_tax_class,1, this.netUnitPrice(i)
    );
    total = (parseFloat(this.netUnitPrice(i)) + parseFloat(expenss.toFixed(2))) * po_qty
    formGroup.get('total')?.setValue(total);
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
        taxClasses += `${productTaxClasses[i].tax_class_name} - ${productTaxClasses[i].value}${productTaxClasses[i].tax_class_type === 1 ? '%' : ''}`;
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
    if (this.poForm.valid) {
    }
    this.poForm.get('purchase_order')?.setValue(this.poId)
    this.poForm.get('other_expenses')?.setValue(this.poItem.other_expenses);
    this.poForm.get('discount')?.setValue(this.poItem.discount);
    this.poForm.get('supplier')?.setValue(this.organizations.id);
    this.poForm.get('amount')?.setValue(this.calculateExpnsesTotal())
    if (this.poForm.valid) {
      this.deliveryOrderService.createInvoice(this.poForm.value).subscribe({
        next: (value) => {
          this.router.navigateByUrl('do-invoice')
        },
      })
    } else {
      this.poForm.markAllAsTouched()
      this.cdr.detectChanges()
    }
  }
}

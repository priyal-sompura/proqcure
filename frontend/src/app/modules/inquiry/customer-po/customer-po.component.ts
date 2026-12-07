import { ChangeDetectorRef, Component, HostListener } from '@angular/core';
import { InquiryService } from '../../common/services/inquiry.service';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { StripHtmlPipe } from '../../common/pipe/strip-html.pipe';


@Component({
  selector: 'app-customer-po',
  templateUrl: './customer-po.component.html',
  styleUrl: './customer-po.component.scss',
})
export class CustomerPoComponent {
  poItem: any;
  poForm: FormGroup;
  organizations: any;
  poId: number;
  readonlypoId: number;
  formSubmitted: boolean;
  taxClass: any = [];
  showDiv: boolean = false;
  isReadOnly: boolean = false;
  poqty: any;
  newpoqty: any;
  productValue: any = [];
  quationset: any;
  POlink: string;
  due_date: any;


  constructor(
    private router: Router,
    private inquiryservice: InquiryService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
    private alert: AlertService,
    private striphtmlpipe:StripHtmlPipe
  ) { }

  ngOnInit() {
    this.POlink = window.location.pathname;
    this.poId = Number(this.router.url.split('inquiry/')[1]?.split('/')[0]);
    if (Number(this.router.url.split('Purchase-order/')[1]?.split('/')[0])) {
      this.poId = Number(
        this.router.url.split('Purchase-order/')[1]?.split('/')[0]
      );
      this.isReadOnly = true;
    }
    this.initForm();
    const organizations: any = localStorage.getItem('organization');
    this.organizations = JSON.parse(organizations);

    if (this.poId) {
      this.updatePo();
    } else {
      this.getPayload();
    }

    if (this.isReadOnly) {
      this.poForm.disable();
    }
  }

  setTotal() {
    const formArray = this.productsArray;
    if (formArray) {
      formArray.controls.forEach((formGroup: any, index: number) => {
        this.updateTotal(formGroup, index);
      });
    }
  }

  initForm() {
    this.poForm = this.fb.group({
      organization: [localStorage.getItem('Org_Id')],
      purchase_order_number: ['', Validators.required],
      purchase_order_date: ['', Validators.required],
      quotation: ['', Validators.required],
      supplier: ['', Validators.required],
      terms: [''],
      notes: [''],
      remark: [''],
      is_draft: [true, Validators.required],
      purchase_order_items: this.fb.array([]),
      other_expenses: [''],
      attachement: [''],
      purchase_order_amount:['']
    });
    if (this.isReadOnly) {
      this.poForm.disable();
    }
  }

  setvalue() {
    const currentDate = new Date();
    const formattedDate = currentDate.toISOString().slice(0, 10);
    if (this.poId) {
      this.poForm
        ?.get('purchase_order_number')
        ?.setValue(this.poItem.purchase_order_number);
      this.poForm
        ?.get('quotation')
        ?.setValue(this.quationset);
      this.poForm
        ?.get('terms')
        ?.setValue(this.striphtmlpipe.transform(this.poItem.purchase_order_terms));
      this.poForm
        ?.get('remark')
        ?.setValue(this.striphtmlpipe.transform(this.poItem.purchase_order_remark));
      this.poForm
        ?.get('purchase_order_date')
        ?.setValue(this.poItem.purchase_order_date);
      this.poForm?.get('purchase_order_items');
    } else {
      this.poForm
        ?.get('terms')
        ?.setValue(this.striphtmlpipe.transform(this.poItem.terms));
      this.poForm
      ?.get('remark')
      ?.setValue(this.striphtmlpipe.transform(this.poItem.remark));
      this.poForm?.get('purchase_order_date')?.setValue(formattedDate);
    }
    const quotationItemData = this.poItem?.quotation_item_data;
    const uniqueProducts = this.getUniqueProducts(quotationItemData);
    uniqueProducts.forEach((product: any, index: number) => {
      this.taxClass[
        product?.quotation_item ?? product.id
      ] = product.products_tax_class;
      this.productValue[index] = product
      const newItem = this.createProductFormGroup(
        product.inquiry_item_data.product,
        product,
        index
      );
      this.productsArray?.push(newItem);
    });
    this.setTotal();
    this.cdr.detectChanges();
  }


  handleFileUpload(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const avatarImageBase64string = reader.result as string;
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


  getUniqueProducts(quotationItemData: any[]): any[] {
    const uniqueProducts: any[] = [];
    if (quotationItemData) {
      quotationItemData.forEach((item: any) => {
        const partNo = item?.inquiry_item_data?.product?.part_no;
        if (
          partNo &&
          !uniqueProducts.some((product: any) => product.part_no === partNo)
        ) {
          uniqueProducts.push(item);
        }
      });
    }
    return uniqueProducts;
  }

  get productsArray(): FormArray | null {
    return this.poForm?.get('purchase_order_items') as FormArray | null;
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
  totalTax(TaxClasses: any, qty: any, unit_price: any) {
    let totalExpenses = 0;
    if (TaxClasses) {
      TaxClasses.forEach((item: any) => {
        if (item.tax_class_type === 1) {
          totalExpenses += (parseFloat(unit_price) * parseInt(item.value) / 100);
        } else {
          totalExpenses += parseInt(item.value);
        }
      });
    }
    return totalExpenses * qty;
  }

  createProductFormGroup(product: any, item: any, index: any): FormGroup {
    const formGroup = this.fb.group({
      id: item.id,
      quotation_item: item.quotation_item ?? item.id,
      part_no: product.part_no,
      product_name: product.product_name,
      product_description: product.product_description,
      uom: product.uom,
      po_qty: [item.quotation_qty ?? item.po_qty, [Validators.required]],
      unit_price: [item.unit_price ?? 1],
      total: [{ value: product.total ?? 1, disabled: true }],
      due_date: [item.delivery_due_date ?? item.due_date, [Validators.required]],
    });

    if (this.isReadOnly) {
      formGroup.disable(); // Disable the form if in read-only mode
    }

    formGroup.get('po_qty')?.valueChanges.subscribe(() => {
      this.updateTotal(formGroup, index);
    });

    formGroup.get('unit_price')?.valueChanges.subscribe(() => {
      this.updateTotal(formGroup, index);
    });

    return formGroup;
  }

  checkPoQty(event: any, index: number) {
    const poQty = event.target.value;
    if (poQty > this.newpoqty) {
      this.productsArray?.at(index)?.get('po_qty')?.setErrors({ greaterThanMax: true });
    } else {
      this.productsArray?.at(index)?.get('po_qty')?.setErrors(null);
    }
    this.cdr.detectChanges();
  }


  isInvalid(controlName: string, index: number) {
    if (controlName == 'due_date') {
      const control = this.productsArray?.at(index)?.get('due_date');
      return control
        ? control.invalid &&
        (control.touched || control.dirty || this.formSubmitted)
        : false;
    }
    if (controlName == 'po_qty') {
      const control = this.productsArray?.at(index)?.get('po_qty');
      return control
        ? control.invalid &&
        (control.touched || control.dirty || this.formSubmitted)
        : false;
    }
  }

  getErrorMessage(controlName: string, index: number) {
    if (controlName == 'due_date') {
      const control = this.productsArray?.at(index)?.get('due_date');
      return control
        ? control.hasError('required')
          ? 'Due Date is required'
          : 'Please enter a valid value'
        : '';
    }

    if (controlName == 'po_qty') {
      const control = this.productsArray?.at(index)?.get('po_qty');
      return control
        ? control.hasError('required')
          ? 'Qty is required'
          : 'Please enter a valid value'
        : '';
    }
  }

  netUnitPrice(index: any) {
    let item: any = this.productValue[index]
    let total = item?.unit_price ?? 0;
    if (item?.discount_type == 2) {
      const discount: any = (total * parseFloat(item.discount_value)) / 100;
      total -= parseFloat(discount);
    } else if (item?.discount_type == 3) {
      total -= parseFloat(item.discount_value);
    }
    return total.toFixed(2);
  }

  updateTotal(formGroup: FormGroup, i: any) {
    const po_qty = formGroup.get('po_qty')?.value;
    let total: any = 0
    const expenss: any = this.totalTax(
      this.taxClass[formGroup.get('quotation_item')?.value], 1, this.netUnitPrice(i)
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

  calculateExpnsesTotal(): number {
    let totalProducts = this.calculateTotal() ?? 0;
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
          totalExpenses += (totalProducts * item.value) / 100;
        } else {
          totalExpenses += item.value;
        }
      });
    }
    const netTotal = totalProducts + totalExpenses;

    return netTotal;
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

  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach((control) => {
      control.markAsTouched();

      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  print() {
    this.showDiv = true;
    this.Showdiv();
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

  Showdiv() {
    const printContent = document.getElementById('printArea')?.innerHTML;
    if (printContent) {
      const originalContents = document.body.innerHTML;
      document.body.innerHTML = printContent;
      window.print();
      document.body.innerHTML = originalContents;
      this.routeLink()
      setTimeout(() => {
        window.location.reload()
      }, 500);
    }
  }

  @HostListener('window:beforeprint')
  handleBeforePrint() {
    this.showDiv = true;
  }

  @HostListener('window:afterprint')
  handleAfterPrint() {
    this.showDiv = false;
  }

  saveSettings(type?: any) {
    if (!type) {
      this.poForm.get('is_draft')?.setValue(false);
    }

    this.formSubmitted = false;
    this.markFormGroupTouched(this.poForm);


    if (this.poForm.valid) {
    }
    this.productsArray?.controls.forEach((control) => {
      Object.keys(control.value).forEach((key) => {
        control.get(key)?.markAsTouched();
      });
    });
    this.poForm.get('quotation')?.setValue(this.quationset);
    this.poForm.get('other_expenses')?.setValue(this.poItem.other_expenses);
    this.poForm.get('supplier')?.setValue(this.poItem.supplier_data.id);
    this.poForm.get('purchase_order_amount')?.setValue(this.calculateExpnsesTotal());
    if (this.poForm.valid) {
      if (this.poId) {
        this.inquiryservice
          .updateCutomerPo(this.poForm.value, this.poId)
          .subscribe({
            next: (value) => {
              this.router.navigateByUrl('purchase-orders');
            },
          });
      } else {
        this.inquiryservice.createCutomerPo(this.poForm.value).subscribe({
          next: (value) => {
            this.router.navigateByUrl('purchase-orders');
          },
        });
      }
    } else {
      this.poForm.markAllAsTouched();
      this.cdr.detectChanges();
    }
  }

  getPayload() {
    this.inquiryservice.currentPayload.subscribe({
      next: (value) => {
        this.createPo(value);
        this.quationset = value?.quotation_id;
      },
    });
  }

  updatePo() {
    this.inquiryservice.retriveCutomerPo(this.poId).subscribe({
      next: (value) => {
        this.poItem = value;
        this.poForm.patchValue(value)
        this.quationset = value?.quotation;
        this.poqty = value?.quotation_item_data
        for (let i = 0; i < this.poqty?.length; i++) {
          this.newpoqty = this.poqty[i].po_qty
          this.due_date = this.poqty[i].due_date
        }
        this.setvalue();
        this.cdr.detectChanges();
      },
    });
  }

 routeLink() {
    this.router.navigate(['/purchase-orders']);
  }

  createPo(value: any) {
    this.inquiryservice.createInquiryCutomerPo(value).subscribe({
      next: (value) => {
        this.poItem = value;
        this.poForm.patchValue(value)
        this.setvalue();
        this.cdr.detectChanges();
      },
      error(err) { },
    });
  }
}

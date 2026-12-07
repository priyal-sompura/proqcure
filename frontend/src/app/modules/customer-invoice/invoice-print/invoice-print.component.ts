import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DeliveryOrderService } from '../../common/services/delivery-order.service';
import { FormArray, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { NumberToWordsPipe } from '../../common/pipe/number-to-words.pipe';


@Component({
  selector: 'app-invoice-print',
  templateUrl: './invoice-print.component.html',
  styleUrl: './invoice-print.component.scss'
})
export class InvoicePrintComponent implements OnInit {
  DoForm: FormGroup;
  Doid: number
  DoItem: any;
  DoItems: any
  partno: any;
  product: any;
  productdec: any;
  invqty: any;
  uom: any;
  unitprice: any;
  total: any;
  organizations: any;
  constructor(
    private router: Router,
    private deliveryOrderService: DeliveryOrderService,
    private cdr: ChangeDetectorRef,
  ) {
  }

  async ngOnInit() {
    const organizations: any = localStorage.getItem('organization');
    this.organizations = JSON.parse(organizations);
    this.Doid = Number(this.router.url.split('invoice/')[1]?.split('/')[0]);
    if (Number(this.router.url.split('invoice-print/')[1]?.split('/')[0])) {
    this.Doid = Number(this.router.url.split('invoice-print/')[1]?.split('/')[0]);
    if(this.organizations.type === 1){
      await this.retrivedata();
    }else{
      await this.RetriveSupplierInvoice();
    }
    }
  }

  get routeLink(): string {
    return this.organizations.type === 1 ? '/invoice' : '/do-invoice';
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

  RetriveSupplierInvoice(){
    this.deliveryOrderService.RetriveSupplierInvoice(this.Doid).subscribe({
      next: (value) => {
        this.DoItem = value;
        this.DoItems = value.invoice_item;
        this.cdr.detectChanges();
      },
    });
  }

  retrivedata() {
    this.deliveryOrderService.RetriveInvoice(this.Doid).subscribe({
      next: (value) => {
        this.DoItem = value;
        this.DoItems = value.invoice_item;
        this.cdr.detectChanges();
      },
    });
  }

  finalAmount() {
    let subtotalAmount = this.subTotal()
    let discountAmount = 0;
    this.DoItem?.discount?.forEach((dec: any) => {
      if (dec?.is_percentage) {
        discountAmount += (subtotalAmount * (dec?.value / 100));
      } else {
        discountAmount += dec?.value;
      }
    });

    const subtotalAfterDiscount = subtotalAmount - discountAmount;

    let additionalCharges = 0;
    this.DoItem?.other_expenses?.forEach((item: any) => {
      if (item?.is_percentage) {
        additionalCharges += (subtotalAfterDiscount * (item?.value / 100));
      } else {
        additionalCharges += item?.value;
      }
    });
    const finalAmount = subtotalAfterDiscount + additionalCharges;

    return finalAmount;
  }

  calculatePercentageExpnses(item: any) {
    let totalProducts = this.subTotal() ?? 0;
    let discount = 0;

    if (this.DoItem && this.DoItem?.discount) {
      this.DoItem.discount.forEach((item: any) => {
        if (item.is_percentage) {
          discount += (totalProducts * item.value) / 100;
        } else {
          discount += item.value;
        }
      });
    }

    totalProducts = totalProducts - discount;

    let totalPercentageExpenses = 0;

    if (this.DoItem && this.DoItem.other_expenses) {
      if (item.is_percentage) {
        totalPercentageExpenses += (totalProducts * item.value) / 100;
      }
    }

    return totalPercentageExpenses;
  }

  calculatePercentageDiscount(): number {
    let totalProducts = this.subTotal() ?? 0;
    let discount = 0;

    if (this.DoItem && this.DoItem?.discount) {
      this.DoItem.discount.forEach((item: any) => {
        if (item.is_percentage) {
          discount += (totalProducts * item.value) / 100;
        } else {
          discount += item.value;
        }
      });
    }

    return discount;
  }

  subTotal(){
    let subtotalAmount = 0;

    this.DoItem?.invoice_item?.forEach((item: any) => {
      subtotalAmount += this.calculateTotal(item, item?.invoice_qty, item.unit_price).finalAmount;
    });

    return subtotalAmount;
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

  calculateTotal(item: any, qty: any, unit_price: any) {
    let totalExpenses = 0;
    let adjustedUnitPrice = unit_price;
    let totalDiscount = 0;
    if (item?.discount_type == 2) {
      totalDiscount = (unit_price * parseFloat(item?.discount_value)) / 100;
      adjustedUnitPrice -= totalDiscount;
    } else if (item?.discount_type == 3) {
      totalDiscount = parseFloat(item?.discount_value);
      adjustedUnitPrice -= totalDiscount;
    }
    adjustedUnitPrice = Math.max(adjustedUnitPrice, 0);
    if (item?.products_tax_class) {
      item?.products_tax_class?.forEach((taxClass: any) => {
        if (taxClass.tax_class_type === 1) {
          totalExpenses += (adjustedUnitPrice * parseFloat(taxClass.value) / 100);
        } else {
          totalExpenses += parseFloat(taxClass.value);
        }
      });
    }
    const totalTax = totalExpenses * qty;
    const netUnitPrice = adjustedUnitPrice;
    const finalAmount: any = (netUnitPrice + parseFloat(totalExpenses.toFixed(2))) * qty
    
    return {
      netUnitPrice,
      totalTax,
      totalDiscount,
      finalAmount
    };
  }

  print() {
    const printContent = document.getElementById('printArea')?.innerHTML;
    if (printContent) {
      const originalContents = document.body.innerHTML;
      document.body.innerHTML = printContent;
      window.print();
      document.body.innerHTML = originalContents;
      window.location.reload();
    }
  }
}

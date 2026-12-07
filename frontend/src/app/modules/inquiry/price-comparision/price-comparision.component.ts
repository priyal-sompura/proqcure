import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { InquiryService } from '../../common/services/inquiry.service';
import { RoutingUtil } from 'src/app/proqcure/kt/_utils/routingUtils';

@Component({
  selector: 'app-price-comparision',
  templateUrl: './price-comparision.component.html',
  styleUrl: './price-comparision.component.scss'
})
export class PriceComparisionComponent {
  modalConfig: ModalConfig = {
    modalTitle: 'Lowest Quotations ',
    dismissButtonLabel: 'Submit',
    dynamicMaxWidth: '60vh',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => true,
  };
  @ViewChild('modal') private modalComponent: ModalComponent;
  QAmodalConfig: ModalConfig = {
    modalTitle: 'Quotation Analyser',
    dynamicMaxWidth: '60vh',
    modalBodyClass: 'pt-0',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => true,
  };
  @ViewChild('QAmodal') private QAmodalComponent: ModalComponent;
  specModalConfig: ModalConfig = {
    modalTitle: 'Specification',
    closeButtonLabel: 'Cancel',
    modalBodyClass: 'pt-0',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => true,
  };
  @ViewChild('specModal') private specModalComponent: ModalComponent;
  currencyModalConfig: ModalConfig = {
    modalTitle: 'Currency Conversions',
    closeButtonLabel: 'Cancel',
    dismissButtonLabel: 'Submit',
    modalBodyClass: 'pt-0',
    dynamicMaxWidth: '40vh',
    onDismiss: () => this.submitCurrency()
  };
  @ViewChild('currencyModal') private currencyModalComponent: ModalComponent;


  filterModalConfig: ModalConfig = {
    modalTitle: 'Filter',
    closeButtonLabel: 'Reset',
    dismissButtonLabel: 'Submit',
    modalBodyClass: 'pt-0',
    dynamicMaxWidth: '30vh',
    onClose: () => this.closePopUp(),
    onDismiss: () => this.filterSubmit()
  };
  @ViewChild('filtermodel') private filterModalComponent: ModalComponent;
  filterData: any;
  quotationAnalyser: any;
  ProductData: any = [];
  filterApply: boolean = false;
  selectedSuppliers: any;
  selectedtotal:any
  selectedSupplierName: any = [];
  qtnCheck: any = [];
  userAccess: any;

  async openFilter() {
    await this.filterModalComponent.open();
  }


  updateFilter(selected: any) {
    this.selectedFilter = selected;
  }


  filterForm: FormGroup;
  inquiryId: number;
  product_specification_data: any
  supplierList: any;
  priceComparisionData: any;
  retreiveInqData: any;
  productIds: any = [];
  supplierId: any = true
  quotationId: any;
  isDescendingId: any;
  isDescending: boolean = false;
  listofCurrency: any;
  currencyForm: FormGroup;
  Filter: any = [
    { name: 'Add More', id: 1 },
  ]
  selectedFilter: any = this.Filter[0];
  currenctPoItem: any;

  modalconfig: ModalConfig = {
    modalTitle: 'Terms & Remark',
    closeButtonLabel: 'Cancel',
    modalBodyClass:'pt-0',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
  };
  @ViewChild('modalTerms') private modaltermscomponent: ModalComponent;

  constructor(
    private inquiryservice: InquiryService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private alert: AlertService,
    private fb: FormBuilder,
    private routingutil: RoutingUtil
  ) {
    let module: any = localStorage.getItem('module');
    module = JSON.parse(module);
    if (module) {
      this.userAccess = this.routingutil.getArtifactAndParent(module.list,"Purchase Orders")?.artifact
    }
   }


  ngOnInit() {

    this.inquiryId = Number(this.router.url.split('inquiry/')[1]?.split('/')[0]);
    if (this.inquiryId) {
      this.getQuotation(this.inquiryId)
      this.getPriceCompar(this.inquiryId)
      this.getinquirybyId(this.inquiryId)
      this.getCurrencyConversions()
      this.getQuotationAnalyser()
    }
    this.currencyForm = this.fb.group({
      currencies: this.fb.array([])
    });


    this.filterForm = this.fb.group({
      discount: new FormControl(true),
      tax: new FormControl(true),
      // additional_charge: new FormControl(''),
    });
    this.filterData = this.filterForm.value
  }

  getQuotationAnalyser() {
    this.inquiryservice.getQuotationAnalyser(this.inquiryId, undefined, true).subscribe({
      next: (value) => {
        this.quotationAnalyser = value
        this.cdr.detectChanges()
      }, error(err) {

      },
    })
  }

  openQA() {
    this.QAmodalComponent.open()
  }

  totalTax(TaxClasses: any, qty: any, unit_price: any, item?: any) {
    let totalExpenses = 0;
    let adjustedUnitPrice = unit_price;
    if (this.filterData?.discount) {
      if (item?.discount_type == 2) {
        const discount = (unit_price * item?.discount_value) / 100;
        adjustedUnitPrice -= discount;
      } else if (item?.discount_type == 3) {
        adjustedUnitPrice -= item?.discount_value;
      }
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

  async openTermsModal(poItem: any) {
    this.currenctPoItem = poItem ?? 'N/A';
    this.cdr.detectChanges();
    this.modaltermscomponent.open();    
  }

  closeModal() {
    return true;
  }

  showProductTaxText(productTaxClasses: any) {
    let taxClasses = "";
    if (productTaxClasses[0].name != '') {
      for (let i = 0; i < productTaxClasses.length; i++) {
        if (i > 0) {
          taxClasses += ',\n';
        }
        taxClasses += `${productTaxClasses[i].name} - ${productTaxClasses[i].value}${productTaxClasses[i].is_percentage ? '%' : ''}`;
      }
    }else{
      taxClasses += `Discount - 0`
    }
    return taxClasses;
  }

  filterSubmit() {
    this.filterData = this.filterForm.value
    const selectedFilter = this.selectedFilter.name;
    this.priceComparisionData.results.forEach((item: any) => {
      item.quotations.forEach((quotation: any) => {
        switch (selectedFilter) {
          case 'Discount':
            quotation.discountedUnitPrice = this.calculateDiscountedPrice(quotation.unit_price, quotation.discount);
            break;
          case 'Tax':
            quotation.taxedUnitPrice = this.calculateTaxedPrice(quotation.unit_price, this.filterForm.value.tax);
            break;
          case 'Additional charge':
            quotation.chargedUnitPrice = this.calculateChargedPrice(quotation.unit_price, quotation.other_expenses);
            break;
        }
      });
    });
    return true;
  }

  netDiscount(item: any) {
    let total: any = 0.00
    if (item.discount_type == 2) {
      total = `${item.discount_value} %`
    } else if (item.discount_type == 3) {
      total = `${item.discount_value?.toFixed(2)}`
    }
    return item?.discount_value ? total : 0.00;
  }

  currencyconvertor(total: any, item: any) {
    const currency = this.listofCurrency?.result?.find((c: any) => c.from_currency === item?.currency);
    if (currency?.rate && this.filterApply) {
      return parseFloat((total / currency.rate).toFixed(2));
    } else {
      return parseFloat(total)
    }
  }

  netUnitPrice(item: any) {
    let total = item?.unit_price ?? 0;
    if (this.filterData?.discount && item?.discount_value) {
      if (item?.discount_type == 2) {
        const discount: any = (item?.unit_price * item?.discount_value) / 100;
        total -= parseFloat(discount);
      } else if (item?.discount_type == 3) {
        total -= parseFloat(item?.discount_value) ?? 0;
      }
      
    }
    if (this.filterData?.tax) {
      const tax: any = this.totalTax(item?.products_tax_class, 1, total ?? 0);
      total += parseFloat(tax)
    }
    
    return total.toFixed(2);
  }



  calculateDiscountedPrice(unitPrice: number, discount: number): number {
    return unitPrice - (unitPrice * (discount / 100));
  }

  calculateTaxedPrice(unitPrice: number, tax: number): number {
    return unitPrice + (unitPrice * (tax / 100));
  }

  calculateChargedPrice(unitPrice: number, otherExpenses: any[]): number {
    let totalCharge = 0;
    if (Array.isArray(otherExpenses)) {
      otherExpenses.forEach(expense => {
        if (expense.is_percentage) {
          totalCharge += unitPrice * (expense.value / 100);
        } else {
          totalCharge += expense.value;
        }
      });
    }
    return unitPrice + totalCharge;
  }

  closePopUp() {
    this.filterForm.reset()
    this.filterData = undefined
    return true
  }

  get currencies(): FormArray {
    return this.currencyForm.get('currencies') as FormArray;
  }

  createCurrencyFormGroup(data: any): FormGroup {
    return this.fb.group({
      id: [data?.id],
      from_currency_name: [data?.from_currency_name],
      to_currency_name: [data?.to_currency_name],
      from_currency: [data?.from_currency],
      to_currency: [data?.to_currency],
      rate: [data?.rate, [Validators.pattern(/^\d+(\.\d+)?$/)]]
    });
  }

  getinquirybyId(id: any) {
    this.inquiryservice.getInquiryById(id).subscribe((data) => {
      this.retreiveInqData = data
      this.cdr.detectChanges();
    })
  }
  getConvertedTotal(rate: any, type: any = false, total: any = false): any {
    let totalValue = total ? total : this.netUnitPrice(rate) * rate?.quotation_qty

    const currency = this.listofCurrency?.result?.find((c: any) => c.from_currency === rate?.currency);
    if (currency?.rate) {
      return this.currencyconvertor(totalValue, rate);
    }
    return type ? 0 : parseFloat(totalValue)
  }

  getConvertedCurrency(fromCurrency: any, defaultValue: any) {
    const currency = this.listofCurrency?.result?.find((c: any) => c.from_currency === fromCurrency);
    if (currency?.rate && this.filterApply) {
      return `(${currency.to_currency_name})`;
    }
    return `(${defaultValue ?? ``})`;
  }

  openModal() {
    this.modalComponent.open()
  }

  openCurrencyConversions() {
    this.currencyModalComponent.open()
  }

  submitCurrency() {
    this.inquiryservice.updateCurrencyConversions(this.currencyForm.value.currencies,this.inquiryId).subscribe({
      next: (value) => {
        this.filterApply = true
        this.getCurrencyConversions()
      }, error(err) {

      },
    })
    return true
  }

  getCurrencyConversions() {
    this.inquiryservice.getCurrencyConversions(this.inquiryId, undefined, true).subscribe({
      next: (value) => {
        this.listofCurrency = value
        this.currencies.clear()
        value?.result?.forEach((data: any) => {
          this.currencies.push(this.createCurrencyFormGroup(data));
        });
        this.cdr.detectChanges()
      },
    })
  }

  async specOpenModal(data: any, spec: any) {
    this.product_specification_data = spec
    const stripHtmlTags = (html: string) => {
      const div = document.createElement('div');
      div.innerHTML = html;
      return div.textContent || div.innerText || "";
    };
    this.modalConfig.modalTitle = `Product Name - ${data.product_name}`;
    this.modalConfig.modalDesc = `${stripHtmlTags(data.product_description) ?? 'Not mentioned'}`;
    await this.specModalComponent.open();
  }
  getQuotationTermsForSupplier(supplierId: number, type?: string): string {
    const data = this.priceComparisionData?.results.find((item: any) => {
      return item.quotations && item.quotations.some((quote: any) => quote.supplier === supplierId);
    });
    if (data) {
      const quotation = data.quotations.find((quote: any) => quote.supplier === supplierId);
      if (quotation) {
        const terms = quotation.terms;
        return type === 'full' ? terms : (terms?.length > 10 ? terms.substring(0, 10) + '...' : terms);
      }
    }
    return '-';
  }

  isLowest(rate: any, date: any) {
    const unitPrices = date?.map((rate: any) => this.getConvertedTotal(rate, true));
    return parseFloat(this.getConvertedTotal(rate)) === Math.min(...unitPrices) ?? 0;
  }

  isHighest(rate: any, date: any) {
    const unitPrices = date?.map((rate: any) => this.getConvertedTotal(rate, true));
    return parseFloat(this.getConvertedTotal(rate)) === Math.max(...unitPrices) ?? 0;
  }

  toggleSorting(Id: any) {
    if (this.isDescendingId != Id) {
      this.isDescending = true;
    } else {
      this.isDescending = !this.isDescending;
    }
    this.isDescendingId = Id;
  }

  checkQTN(index:any){
    this.qtnCheck[index] = index
  }

  findBestSuppliers(): any[] {
    let bestSuppliers: any[] = [];
    const priceComparisonData = this.priceComparisionData?.results;
    const suppliers = this.supplierList?.results;

    priceComparisonData?.forEach((product: any) => {
      if (product.quotations && product.quotations.length > 0) {
        let lowestCost = Infinity;
        let bestSupplier: any = null;

        product.quotations?.forEach((quotation: any) => {
          if (this.currencyconvertor(quotation.unit_price, quotation) && this.currencyconvertor(quotation.unit_price, quotation) < lowestCost) {
            const supplierConflict = bestSuppliers.some((supplier: any) => supplier.id === quotation.supplier);
            if (!supplierConflict) {
              lowestCost = this.currencyconvertor(quotation.unit_price, quotation);
              bestSupplier = {
                productName: product.product_name,
                supplierName: quotation.supplier_name,
                quotationQty: quotation.quotation_qty,
                discount:this.currencyconvertor(this.netDiscount(quotation),quotation),
                tax:this.currencyconvertor(this.totalTax(quotation.products_tax_class,1, quotation?.unit_price ?? 0,quotation),quotation ),
                other_expenses:this.getother_expenses(quotation.quotation_qty * this.currencyconvertor(this.netUnitPrice(quotation), quotation),quotation).totalOtherExpenses,
                unitPrice: this.currencyconvertor(this.netUnitPrice(quotation), quotation),
                totalprice:quotation.quotation_qty * this.currencyconvertor(this.netUnitPrice(quotation), quotation),
                total: (quotation.quotation_qty * this.currencyconvertor(this.netUnitPrice(quotation), quotation)) + this.getother_expenses(quotation.quotation_qty * this.currencyconvertor(this.netUnitPrice(quotation), quotation),quotation).totalOtherExpenses,
                currency: this.getConvertedCurrency(quotation.currency, quotation.currency_name),
              };
            }
          }
        });

        if (bestSupplier) {
          bestSuppliers.push(bestSupplier);
        }
      }
    });

    return bestSuppliers;
  }


  isChecked(id: number): boolean {
    return this.productIds.includes(id);
  }

  filterbySupplier(item: any) {
    if (this.selectedFilter != undefined) {
      if (this.selectedSuppliers?.hasOwnProperty(item.id)) {
        return this.ProductData.find((quotation:any) => quotation.supplier ===  parseInt(this.selectedSuppliers[item.id]))?.supplier_name
      }
    }
  }
  toggleCheckbox(supplierId: number, qtnItem: any, inquiryItem: any): void {
    if (!this.selectedSuppliers) {
      this.selectedSuppliers = {};
    }
    if (!this.selectedtotal) {
      this.selectedtotal = {};
    }
    if (this.selectedSuppliers[inquiryItem.id] === supplierId) {
      delete this.selectedSuppliers[inquiryItem.id];
      delete this.selectedtotal[inquiryItem.id];
      this.ProductData = this.ProductData.filter((item: any) => item.id !== qtnItem.id);
    } else {
      let existingQtnItemInSupplier: any;
      existingQtnItemInSupplier = this.selectedSuppliers[inquiryItem.id];
      
      if (existingQtnItemInSupplier) {
        this.ProductData = this.ProductData.filter((item: any) => item.supplier !== existingQtnItemInSupplier);
      }
      
      this.selectedSuppliers[inquiryItem.id] = supplierId;
      this.selectedtotal[inquiryItem.id] = this.getConvertedTotal(qtnItem)
      this.ProductData.push(qtnItem);
    }
    this.selectedSuppliers = Object.keys(this.selectedSuppliers)
    .filter(key => this.selectedSuppliers[key] === supplierId)
    .reduce((acc, key) => {
      acc[key] = this.selectedSuppliers[key];
      return acc;
    }, {} as { [key: string]: number });
    this.selectedSupplierName = this.ProductData;
    this.productIds = Object.keys(this.selectedSuppliers).map(key => Number(key))
    this.supplierId = supplierId
    if (!this.allValuesSame(this.selectedSuppliers)) {
      const msg = `You can only select the same supplier for the product!`;
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'error',
        timer: 5000,
        title: msg
      };
      this.alert.showAlert(options);
    }
  }
  allValuesSame(obj:any) {
    if(!obj)return false
    const values:any = Object?.values(obj);
    const firstValue = values[0];
    return values?.every((value:any) => value === firstValue);
  } 
  


  getTotalOtherCharges() {
    let totalAmount = 0;
    let totalDiscount = 0;
    let totalOtherExpenses = 0;
    const lastIndex = this.selectedSupplierName?.length - 1;
    this.selectedSupplierName.forEach((product: any, i: number) => {
      const total: any = this.netUnitPrice(product) * parseFloat(product?.quotation_qty)
      const productTotal = parseFloat(total);
      totalAmount += productTotal;
      if (i === lastIndex) {
        product.discount?.forEach((discountItem: any) => {
          if (discountItem.is_percentage) {
            totalDiscount += totalAmount * (parseFloat(discountItem.value) / 100);
          } else {
            totalDiscount += parseFloat(discountItem.value);
          }
        });
        product.other_expenses?.forEach((expenseItem: any) => {
          totalDiscount = totalDiscount ? totalDiscount : 0
          if (expenseItem.is_percentage) {
            totalOtherExpenses += (totalAmount - totalDiscount) * (parseFloat(expenseItem.value) / 100);
          } else {
            totalOtherExpenses += parseFloat(expenseItem.value);
          }
        });
      }
    });
    const finalTotal = totalAmount - (totalDiscount ? totalDiscount : 0)  + totalOtherExpenses;
    return {
      netTotal: parseFloat(Math.max(0, this.currencyconvertor(totalAmount, this.selectedSupplierName[0])).toFixed(2)),
      totalDiscount: parseFloat(Math.max(0, this.currencyconvertor(totalDiscount ? totalDiscount : 0, this.selectedSupplierName[0])).toFixed(2)),
      totalOtherExpenses: parseFloat(Math.max(0, this.currencyconvertor(totalOtherExpenses, this.selectedSupplierName[0])).toFixed(2)),
      finalTotal: parseFloat(Math.max(0, this.currencyconvertor(finalTotal, this.selectedSupplierName[0])).toFixed(2))
    };
  }

  getother_expenses(total:any,value:any){
    let totalDiscount = 0;
    let totalOtherExpenses = 0;
    value.discount?.forEach((discountItem: any) => {
      if (discountItem.is_percentage) {
        totalDiscount += total * (parseFloat(discountItem.value) / 100);
      } else {
        totalDiscount += parseFloat(discountItem.value);
      }
    });
    value.other_expenses?.forEach((expenseItem: any) => {
      totalDiscount = totalDiscount ? totalDiscount : 0
      if (expenseItem.is_percentage) {
        totalOtherExpenses += (total - totalDiscount) * (parseFloat(expenseItem.value) / 100);
      } else {
        totalOtherExpenses += parseFloat(expenseItem.value);
      }
    });
    const finalTotal = total - (totalDiscount ? totalDiscount : 0)  + totalOtherExpenses;
    return {
      totalDiscount: parseFloat(Math.max(0, this.currencyconvertor(totalDiscount ? totalDiscount : 0, value)).toFixed(2)),
      totalOtherExpenses: parseFloat(Math.max(0, this.currencyconvertor(totalOtherExpenses, value)).toFixed(2)),
      finalTotal: parseFloat(Math.max(0, this.currencyconvertor(finalTotal, value)).toFixed(2))
    };
  }
  getQuotation(id: any) {
    this.inquiryservice.getsupplierInquiryById(id, undefined, true).subscribe({
      next: (value) => {
        this.supplierList = value
        this.cdr.detectChanges();
      }, error(err) {

      },
    })
  }

  findQuotationsForMainIdsInData(mainIds: any, supplierId: any) {
    this.priceComparisionData?.results?.forEach((set: any) => {
      if(set.quotations.length > 0){
        mainIds.forEach((mainId: any) => {
          const quotation = set.quotations.filter((q: any) => q.supplier === supplierId);
          if (quotation) {
            if(quotation.length > 0){
              this.quotationId = this.ProductData[0].id
            }else{
              this.quotationId = quotation.id
            }
          }
        });
      }
    });
  }

  submit() {
    if (this.productIds.length > 0 && this.supplierId) {
      this.findQuotationsForMainIdsInData(this.productIds, this.supplierId)
      if (this.quotationId) {
        if (!this.allValuesSame(this.selectedSuppliers)) {
          const msg = `You can only select the same supplier for the product!`;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'error',
            timer: 5000,
            title: msg
          };
          this.alert.showAlert(options);
        }else{
          const body = {
            "quotation_id": this.quotationId,
            "inquiry_items_ids": this.productIds
          }
          this.inquiryservice.changePayload(body);
          this.router.navigateByUrl('inquiry/po')
        }
      } else {
      }
    } else {
      const msg = `please complete your PO!`
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'error',
        timer: 5000,
        title: msg
      };
      this.alert.showAlert(options)
    }
  }

  getSpecification(specifications: any[]): string {
    let text = '';
    if (specifications) {
      specifications.forEach((specification: any) => {
        text += `${specification.product_specification.name}: ${specification.value} \n`;
      });
    }
    return text;
  }

  hasQuotationForSupplier(quotations: any[], supplierId: number): boolean {
    return quotations && quotations.some(quotation => quotation.supplier === supplierId);
  }

  hasQuotationForSupplierInData(data: any[], supplierId: number): boolean {
    return data && data.some(entry => entry.quotations && entry.quotations.some((quotation: any) => quotation.supplier === supplierId));
  }


  calculateTotalAmountForSupplier(data: any[], supplierId: number): number {
    let totalAmount = 0;
    if (data) {
      data.forEach(item => {
        if (item.quotations) {
          item.quotations.forEach((quotation: any) => {
            if (quotation.supplier === supplierId) {
              totalAmount += quotation.unit_price * quotation.quotation_qty;
            }
          });
        }
      });
    }
    return totalAmount;
  }



  getPriceCompar(id: any) {
    this.inquiryservice.getPriceCompar(id, true).subscribe({
      next: (value) => {
        this.priceComparisionData = value
        this.cdr.detectChanges()
      }, error(err) {

      },
    })
  }

}

import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { PaginationService } from '../../common/services/pagination.service';
import { InquiryService } from '../../common/services/inquiry.service';
import { Router } from '@angular/router';
import { ModalComponent , ModalConfig } from 'src/app/proqcure/partials';
import { ViewChild } from '@angular/core';
import { OrganizationService } from '../../common/services/organization.service';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';

@Component({
  selector: 'app-add-inquiry',
  templateUrl: './add-inquiry.component.html',
})
export class AddInquiryComponent implements OnInit {


  modalConfig: ModalConfig = {
    modalTitle: 'add-inquiry',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    modalBodyClass:'pt-0',
    dynamicMaxWidth: '60vh',
    hideDismissButton: () => this.close(),
  };
  isEdit: boolean = false;
  @ViewChild('modal') private modalComponent: ModalComponent;


  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationservice.pageChange(
      event, this.retreivequedata?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationservice.getPaginationText(this.quotationItem.count)
  }
  quotationItem: any;
  nextPage: any;
  previousPage: any;
  itemsPerPage: any = 10
  limit: any;
  page: any;
  searchText:any;
  offset: any;
  inquiryItem: any;
  ComparisionView: boolean;
  retreivequedata: any;
  inquiryForm: any;
  inquirys: any;
  currentCompanyData = localStorage.getItem('organization');
  company_Data = JSON.parse(this.currentCompanyData ? this.currentCompanyData : "");
  currencyname: any;
  userAccess: any;
  userSubscribe: any;
  clickedItems: any = [{
    id: 0,
    name: 'Quotation',
    data: []
  }];
  itemData: any = [];

  constructor(
    private paginationservice: PaginationService,
    private cdr: ChangeDetectorRef,
    private InquiryService: InquiryService,
    private router: Router,
    private orgService:OrganizationService
  ) {

    this.updateData = this.updateData.bind(this);
  }

  ngOnInit(): void {
    this.currencyname = this.company_Data?.currency_name
    this.getQuotation()
    this.userSubscribe = this.orgService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }


  close() {
    return true;
  }


  getQuotation(params?:any) {
    this.orgService.setSearchText('reset')
    this.InquiryService.getSupplierQuotation(undefined,undefined,undefined,params ? `quotation_id=${params.id}&is_revision=true`:undefined).subscribe({
      next: (value) => {
        this.quotationItem = value
        this.page = 1;
        const queryString = value?.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? 20;
        this.offset = queryParams.get('offset');
        this.nextPage = value.next;
        this.previousPage = value.previous;
        this.cdr.detectChanges();
      }, error(err) {

      },
    })
  }
  async quotationModal(id: any, type?: any) {
    this.modalConfig.modalTitle = `Quotation - ${id}`;
    localStorage.setItem('quotationedit', 'true');
    this.ComparisionView = type ? true : false;
    if (this.ComparisionView) {
      this.router.navigate([`/supplier-inquiry/${id}/quotation`]);
    } else {
      this.InquiryService.getQuotationById(id).subscribe((data) => {
        this.retreivequedata = data;
        this.inquirys = this.retreivequedata.inquiry
        this.cdr.detectChanges();
        this.modalComponent.open();
      });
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

  netDiscount(item: any) {
    let total: any = 0.00
    if (item?.discount_type == 2) {
      total = `${item?.discount_value} %`
    } else if (item?.discount_type == 3) {
      total = `${item?.discount_value.toFixed(2)}`
    }
    return total;
  }

  totalTax(TaxClasses: any, qty: any,unit_price?:any,item?:any) {
    return this.orgService.totalTax(TaxClasses, qty,unit_price,item)
  }

  subtotal() {
    let subtotalAmount = 0;

    this.retreivequedata?.quotation_items?.forEach((item: any) => {
        subtotalAmount += (this.netUnitPrice(item) * item?.quotation_qty);
    });

    return subtotalAmount;
}

formatValue(item: any): string {
  if (item.is_percentage) {
    return item.is_percentage ? `${item.value}%` : item.value.toFixed(2);
  } else {
      return typeof item.value === 'number' ? item.value.toFixed(2) : item.value;
  }
}

calculatePercentageExpnses(item: any) {
  let totalProducts = this.subtotal() ?? 0;
  let discount = 0;

  if (this.retreivequedata && this.retreivequedata?.discount) {
    this.retreivequedata?.discount.forEach((item: any) => {
      if (item.is_percentage) {
        discount += (totalProducts * item.value) / 100;
      } else {
        discount += item.value;
      }
    });
  }

  totalProducts = totalProducts - discount;

  let totalPercentageExpenses = 0;

  if (this.retreivequedata && this.retreivequedata?.other_expenses) {
      if (item.is_percentage) {
        totalPercentageExpenses += (totalProducts * item.value) / 100;
      }
  }

  return totalPercentageExpenses;
}

calculatePercentageDiscount() {
  let totalProducts = this.subtotal() ?? 0;
  let discount = 0;

  if (this.retreivequedata && this.retreivequedata?.discount) {
    this.retreivequedata?.discount.forEach((item: any) => {
      if (item.is_percentage) {
        discount += (totalProducts * item.value) / 100;
      } else {
        discount += item.value;
      }
    });
  }
  return discount;
}

async onItemClick(item: any, index?: any) {
  const exists = this.clickedItems?.some((clickedItem: any) => clickedItem.id === item.id);
  if (!exists) {
    this.clickedItems.push({ id: item.id, name: item.quotation_number, data: item.quotation_items });
  }
  if (index !== undefined && this.clickedItems.length > 1) {
    this.clickedItems.splice(index + 1);
    this.cdr.detectChanges();
  }
  if (this.clickedItems.length === 1) {
    this.getQuotation()
  }
  if (this.clickedItems.length > 1) {
    // this.itemData = this.clickedItems[this.clickedItems.length - 1].data
    this.getQuotation(this.clickedItems[this.clickedItems.length - 1])
  }
}

finalAmount() {
  let subtotalAmount = 0;
  this.retreivequedata?.quotation_items?.forEach((item: any) => {
      subtotalAmount += (this.netUnitPrice(item) * item?.quotation_qty);
  });
  let discountAmount = 0;
  this.retreivequedata?.discount?.forEach((dec: any) => {
      if (dec?.is_percentage) {
          discountAmount += (subtotalAmount * (dec?.value / 100));
      } else {
          discountAmount += dec?.value;
      }
  });

  const subtotalAfterDiscount = subtotalAmount - discountAmount;

  let additionalCharges = 0;
  this.retreivequedata?.other_expenses?.forEach((item: any) => {
      if (item?.is_percentage) {
          additionalCharges += (subtotalAfterDiscount * (item?.value / 100));
      } else {
          additionalCharges += item?.value;
      }
  });
  const finalAmount = subtotalAfterDiscount + additionalCharges;

  return finalAmount;
}

  netUnitPrice(item: any): any {
    let total = parseFloat(item?.unit_price) ?? 0;

    if (item != null) {
      if (item?.discount_type == 2) {
        const discount = (parseFloat(item?.unit_price) * parseFloat(item?.discount_value)) / 100;
        total -= discount;
      } else if (item?.discount_type == 3) {
        total -= parseFloat(item?.discount_value);
      }
    }
    let totalTax: any = this.totalTax(item?.products_tax_class, 1,total) ?? 0
    total += parseFloat(totalTax)
    return total.toFixed(2) ?? 0;
  }

  getSpecification(specifications: any[]): string {
    let text = '';
    if (specifications) {
      specifications.forEach((specification: any) => {
        text += `${specification.product_specification_name}: ${specification.product_specification_value} \n`;
      });
    }
    return text;
  }



  updateData(value: any): void {
    this.quotationItem = value;
    if (value) {
      this.nextPage = value.next;
      this.previousPage = value.previous;
      this.page = value.page;
      this.limit = value.limit;
      this.offset = value.offset;
    }
    this.cdr.detectChanges();
  }
  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText
    this.InquiryService.getSupplierQuotation(true,undefined,this.searchText).subscribe({
      next: (value) => {
        this.quotationItem = value
        this.page = 1;
        const queryString = value?.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? 20;
        this.offset = queryParams.get('offset');
        this.nextPage = value.next;
        this.previousPage = value.previous;
        this.cdr.detectChanges();
      }, error(err) {

      },
    })
  }

  ngOnDestroy() {
    this.userSubscribe?.unsubscribe()
  }



}


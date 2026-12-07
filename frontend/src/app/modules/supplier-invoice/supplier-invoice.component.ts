import { ChangeDetectorRef, Component } from '@angular/core';
import { DeliveryOrderService } from '../common/services/delivery-order.service';
import { OrganizationService } from '../common/services/organization.service';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-supplier-invoice',
  templateUrl: './supplier-invoice.component.html',
  styleUrl: './supplier-invoice.component.scss'
})
export class SupplierInvoiceComponent {
  id: any;
  isDescendingId: any;
  isChildDescending: boolean = false;
  statusApproval: boolean = false;
  nextPage: any;
  previousPage: any;
  offset: any;
  searchText: any;
  p: any = 1;
  page: any = 1;
  limit: any;
  itemsPerPage: any = 10;
  userSubscribe: any;
  userAccess: any;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.pageChange(event),
    onPaginationText: () => this.getPaginationText()
  }
  suppliername: any[];
  i: any;
  clickedItems: any = [{
    id: 0,
    name: 'invoice Item'
  }];
  project: any;
  newProject: any[];
  purchaseList: any;
  purchaseOrdersList: any;
  clickedItem: any;
  DeliveryOrders: any;
  DeliveryOrdersList: any;
  originalStoreItemData: any = [];

  constructor(
    private deliveryOrderService: DeliveryOrderService,
    private cdr: ChangeDetectorRef,
    private organizationService: OrganizationService,
    private router: Router,
  ) { }

  ngOnInit() {
    this.getDeliveryitem();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  org() {
    throw new Error('Method not implemented.');
  }

  PritPage(deliveryOrderid: string) {
    this.router.navigate([`/invoice/invoice-print/${deliveryOrderid}`])
  }

  getDeliveryitem(id?: any) {
    this.organizationService.setSearchText('reset')
    this.deliveryOrderService.getInvoice().subscribe((data) => {
      this.DeliveryOrders = data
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

  getDeliverytemretrive(id?: any) {
    this.deliveryOrderService.getInvoicesItems(id).subscribe((data) => {
      this.DeliveryOrdersList = data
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

  getPagination(url: any) {
    if (url) {
      this.organizationService.getPagination(url).subscribe({
        next: (value) => {
          this.DeliveryOrders = value;
          this.nextPage = value.next;
          this.previousPage = value.previous;
          this.cdr.detectChanges();
        },
      })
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

  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.DeliveryOrders.count ? this.limit * event : this.DeliveryOrders.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.DeliveryOrders.count ? this.limit * (event - 1) : this.DeliveryOrders.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.DeliveryOrders.count ? this.limit * (event - 1) : this.DeliveryOrders.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.DeliveryOrders.count ? this.limit * (event) : this.DeliveryOrders.count;
    }
    this.page = event;
    return true;
  }

  async onItemClick(item: any, index?: any) {
    const exists = this.clickedItems?.some((clickedItem: any) => clickedItem.id === item.id);
    if (!exists) {
      this.clickedItems.push({ id: item.id, name: `${item.invoice_no} (${item.customer_detail.name})` });
    }
    if (index !== undefined && this.clickedItems.length > 1) {
      this.clickedItems.splice(index + 1);
      this.cdr.detectChanges();
    }
    if (this.clickedItems.length === 1) {
      this.getDeliveryitem();
    }
    if (this.clickedItems.length > 1) {
      this.deliveryOrderService.getInvoicesItems(this.clickedItems[this.clickedItems.length - 1].id).subscribe(
        (response) => {
          this.DeliveryOrdersList = response;
          this.originalStoreItemData = this.DeliveryOrdersList;
          this.cdr.detectChanges();
        }
      );
    }
  }
  totalTax(productTaxClasses: any, totalProducts: any) {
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

  updateTotal(item: any) {
    const total = item?.invoice_qty * item?.unit_price;
    const expenss = this.totalTax(item.products_tax_class, total)
    return (expenss + total) ?? 0;
  }

  doNumbers(item: any) {
    return item.join('\n');
  }

  getPaginationText(): string {
    const totalEntries = this.DeliveryOrders?.count;
    let startEntry: number;
    let endEntry: number;
    if (this.offset) {
      startEntry = parseInt(this.offset, 10) - parseInt(this.limit, 10) + 1;
      endEntry = parseInt(this.offset, 10);
      if (endEntry >= totalEntries) {
        if (startEntry < 1) {
          startEntry = 1;
          endEntry = Math.min(this.limit, totalEntries);
        } else {
          const offset: any = (parseInt(this.page) - 1) * parseInt(this.limit)
          startEntry = parseInt(offset) + 1;
        }
      }
    } else {
      startEntry = 1;
      endEntry = Math.min(this.limit, totalEntries);
    }
    return `Showing ${startEntry} to ${endEntry} of ${totalEntries} entries`;
  }

  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText
    if (this.clickedItems?.length === 1) {
      const observable = this.deliveryOrderService.getInvoice(this.searchText);
      this.fetchBoqData(observable);
    } else {
      if (searchComponent.searchText === "" || searchComponent.searchText === null || searchComponent.searchText === undefined) {
        this.DeliveryOrdersList = this.originalStoreItemData
        this.cdr.detectChanges();
      }
      let results: any = this.DeliveryOrdersList.results
        .filter((item: any) =>
          item.product.product_name.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim()) ||
          item.product.part_no.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim()) ||
          item.product.product_description.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim())
        );
      this.DeliveryOrdersList = {...this.DeliveryOrdersList, results:results}
    }
  }

  fetchBoqData(observable: Observable<any>) {
    observable.subscribe({
      next: (data: any) => {
        this.DeliveryOrders = data;
        if (data?.next) {
          this.page = 1;
          const queryString = data.next.split('?')[1];
          const queryParams = new URLSearchParams(queryString);
          this.limit = parseInt(queryParams.get('limit') ?? '20', 10);
          this.offset = parseInt(queryParams.get('offset') ?? '0', 10);
          this.nextPage = data.next;
          this.previousPage = data.previous;
        } else {
          this.limit = (data.count < 20 ? data.count : 20);
          this.offset = null;
          this.nextPage = null;
          this.previousPage = null;
        }
        this.cdr.detectChanges()
      },
      error: (err: any) => {
      },
      complete: () => {
      }
    });
  }

}

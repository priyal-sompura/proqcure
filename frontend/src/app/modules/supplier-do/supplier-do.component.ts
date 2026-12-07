import { ChangeDetectorRef, Component } from '@angular/core';
import { OrganizationService } from '../common/services/organization.service';
import { DeliveryOrderService } from '../common/services/delivery-order.service';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { Observable } from 'rxjs';
@Component({
  selector: 'app-supplier-do',
  templateUrl: './supplier-do.component.html',
  styleUrl: './supplier-do.component.scss'
})
export class SupplierDoComponent {
  id : any;
  isDescendingId: any;
  isChildDescending: boolean = false;
  statusApproval: boolean = false;
  nextPage: any;
  previousPage: any;
  searchText:any;
  offset: any;
  p: any = 1;
  page: any = 1;
  limit: any;
  itemsPerPage: any = 20;
  userSubscribe: any;
  userAccess: any;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.pageChange(event),
    onPaginationText: () => this.getPaginationText()
  }
  suppliername : any[];
i: any;
clickedItems: any= [{
  id:0,
  name:'Delivery Order'
}] ;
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

  getDeliveryitem(id?: any) {
    this.organizationService.setSearchText('reset')
    this.deliveryOrderService.getDeliveryOrders().subscribe((data) => {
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

  getDeliverytemretrive(id?: any) {
    this.deliveryOrderService.retriveCDeliveryOrdersItems(id).subscribe((data) => {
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
      this.clickedItems.push({ id: item.id, name: `${item.delivery_number} - (${item.customer_details?.name ?? '-'})`  });
    }
    if (index !== undefined && this.clickedItems.length > 1) {
      this.clickedItems.splice(index + 1);
      this.cdr.detectChanges();
    }
    if (this.clickedItems.length === 1) {
      this.getDeliveryitem();
    }
    if (this.clickedItems.length > 1) {
      this.deliveryOrderService.retriveCDeliveryOrdersItems(this.clickedItems[this.clickedItems.length - 1].id).subscribe(
        (response) => {
          this.DeliveryOrdersList = response;
          this.originalStoreItemData = response
          this.cdr.detectChanges();
        }
      );
    }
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
      const observable = this.deliveryOrderService.getDeliveryOrders(this.searchText);
      this.fetchBoqData(observable);
    }else {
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

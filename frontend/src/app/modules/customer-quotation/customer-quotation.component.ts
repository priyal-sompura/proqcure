import { Component  ,ChangeDetectorRef , OnInit, ViewChild} from '@angular/core';
import { CustomerQuotationService } from '../common/services/customer-quotation.service';
import { OrganizationService } from '../common/services/organization.service';
import { Observable } from 'rxjs';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
@Component({
  selector: 'app-customer-quotation',
  templateUrl: './customer-quotation.component.html',
  styleUrl: './customer-quotation.component.scss'
})
export class CustomerQuotationComponent  implements OnInit{
  modalConfig: ModalConfig = {
    modalTitle: 'Specification',
    closeButtonLabel: 'Cancel',
    modalBodyClass:'pt-0',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
  };
  @ViewChild('modal') private modalComponent: ModalComponent;

  customerQuotation: any;
  page: any;
  limit: any;
  offset: any;
  nextPage: any;
  previousPage: any;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.pageChange(event),
    onPaginationText: () => this.getPaginationText(),
  };
  itemsPerPage: any = 20;
  quotationretrive: any;
  customerQuotationretrive: any;
  clickedItems: any = [{
    id: 0,
    name: 'Customer Quotation',
    currency:''
  }];
  searchText: any;
  userSubscribe: any;
  userAccess: any;
  p: number;
  project: any[] = [];
  mr: any;
  isDisabled = true;
  supplierList: any[] =[];
  projectId: any;
  poList: any;
  mrList: any[] = [];
  overlay: any;
  mrId: any;
  isSupplierDisabled: boolean = true;
  isMrDisabled: boolean = true;
  supplier: any;
  currentCompanyData = localStorage.getItem('organization');
  compnay_Data = JSON.parse(this.currentCompanyData ? this.currentCompanyData : "");
  currencyname: any;
  retreivequotationData: any;
  customerquotationRetrive: any;
  currentItem: any;


  ngOnInit() {
    this.currencyname = this.compnay_Data?.currency_name
    this.getCustomerquotation();
    this.getProjectlist();
    this.userSubscribe = this.OrganizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  constructor(
    private cdr : ChangeDetectorRef,
    private customerQuotationService : CustomerQuotationService,
    private OrganizationService: OrganizationService,
  ){}

  getProjectlist() {
    this.customerQuotationService.getProjectlist().subscribe({
      next: (data: any) => {
        this.project = data;
        this.project = this.convertToValueLabel(data.results, 'id', 'code,name');
        this.project.splice(0, 0, { value: 'all', label: 'Select All' });
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error fetching project list:', err);
      }
    });
  }

  getPoProject(event: any) {
    let projectId = event.value !== 'all' ? event.value : undefined;
    this.projectId = projectId;
    this.isMrDisabled = !projectId;
    this.isSupplierDisabled = true;
    this.getMR(projectId);
    const observable = this.customerQuotationService.getCustomerquotation(undefined, true, projectId );
    this.fetchMrData(observable);
  }

  getMR(projectId?: any) {
    let apiProjectId = projectId !== 'all' ? projectId : '';
    this.customerQuotationService.getInquiry(true, undefined, apiProjectId).subscribe({
      next: (data) => {
        this.mr = data;
        this.mrList = this.OrganizationService.convertToValueLabelArray(this.mr.results, 'id', 'inq_number');
        this.mrList.splice(0, 0, { value: 'all', label: 'Select All' });
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error fetching material requisitions:', err);
      }
    });
  }

  getMrItemById(event: any) {
    let mrId = event.value !== 'all' ? event.value : undefined;
    this.mrId = mrId;
    this.isSupplierDisabled = !mrId;
    const observable = this.customerQuotationService.getCustomerquotation(undefined, true, this.projectId, mrId);
    this.fetchMrData(observable);
    this.getSupplier(this.projectId, mrId);
  }

  getSupplier(projectId?: any, mrId?: any) {
    let apiProjectId = projectId !== 'all' ? projectId : '';
    let apiMrId = mrId !== 'all' ? mrId : '';
    this.customerQuotationService.getCustomerquotation(undefined, true, apiProjectId, apiMrId).subscribe({
      next: (data) => {
        this.supplier = data;
        this.supplierList = this.supplier.results.map((result: any) => ({
          value: result.supplier_details.id,
          label: result.supplier_details.name
        }));
        this.supplierList.splice(0, 0, { value: 'all', label: 'Select All' });
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error fetching suppliers:', err);
      }
    });
  }

  getSupplierItemById(event: any) {
    let supplierId = event.value !== 'all' ? event.value : undefined;
    const observable = this.customerQuotationService.getCustomerquotation(undefined, true, this.projectId, this.mrId, supplierId);
    this.fetchMrData(observable);
  }

  fetchMrData(observable: Observable<any>) {
    observable.subscribe({
      next: (data: any) => {
        this.customerQuotation = data;
        if (data?.next) {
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
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error fetching purchase orders:', err);
      }
    });
  }

  convertToValueLabel(inputArray: any[], idKey: string, nameKey: string): any[] {
    if (nameKey.includes(',')) {
      return inputArray.map(item => {
        const keys = nameKey.split(',');
        const code = item[keys[0]];
        const name = item[keys[1]];
        return {
          value: item[idKey],
          label: `(${code}) ${name}`
        };
      });
    } else {
      return inputArray.map(item => ({
        value: item[idKey],
        label: `(${item[nameKey]})`
      }));
    }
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
  closeModal() {
    return true;
  }

  async openModal(customerQuotationId: any) {
    const stripHtmlTags = (html: string) => {
        const div = document.createElement('div');
        div.innerHTML = html;
        return div.textContent || div.innerText || "";
    };

    // this.modalConfig.modalTitleTwo = `Quotation - ${customerQuotationId.id}`;
    this.modalConfig.modalTitle = `Product Name - ${customerQuotationId.product_name}`;
    this.modalConfig.modalDesc = `${stripHtmlTags(customerQuotationId.product_description) ?? 'Not mentioned'}`;
    this.currentItem = customerQuotationId
    await this.modalComponent.open();
  }

  getCustomerquotation() {
    this.OrganizationService.setSearchText('reset')
    this.customerQuotationService.getCustomerquotation().subscribe((data) => {
      this.customerQuotation = data;
      if (data?.next) {
        this.page = 1;
        const queryString = data.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? (data.count < 20 ? data.count : 20);
        this.offset = queryParams.get('offset');
        this.nextPage = data.next;
        this.previousPage = data.previous;
      } else {
        this.limit = (data.count < 20 ? data.count : 20);
      }
      this.cdr.detectChanges();
    });
  }

  Customerquotationreretrive(id : any,searchText?:any) {
    this.customerQuotationService.getCustomerquotationretrive(id,true,searchText).subscribe((data) => {
      this.customerQuotationretrive = data;
      if (data?.next) {
        this.page = 1;
        const queryString = data.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? (data.count < 20 ? data.count : 20);
        this.offset = queryParams.get('offset');
        this.nextPage = data.next;
        this.previousPage = data.previous;
      } else {
        this.limit = (data.count < 20 ? data.count : 20);
      }
      this.cdr.detectChanges();
    });
  }


  search(searchComponent : SearchComponent) {
    this.searchText= searchComponent.searchText
    // this.searchText = event.target.value;
    if(this.clickedItems.length == 1){

      this.customerQuotationService.getCustomerquotation(this.searchText).subscribe(
        (response) => {
          this.customerQuotation = response;
          if (response?.next) {
            const queryString = response?.next?.split('?')[1];
            const queryParams = new URLSearchParams(queryString);
            this.limit = queryParams.get('limit') ?? (response.count < 10 ? response.count : 10);
            this.offset = queryParams.get('offset');
            this.nextPage = response.next;
            this.previousPage = response.previous;
            this.p = 1;
          }
          this.cdr.detectChanges();
        },
        (error) => {
          console.error(error);
        }
      );
    }else{
      this.Customerquotationreretrive(this.clickedItems[this.clickedItems.length - 1].id,this.searchText)
    }
  }


  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.customerQuotation.count ? this.limit * event : this.customerQuotation.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.customerQuotation.count ? this.limit * (event - 1) : this.customerQuotation.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.customerQuotation.count ? this.limit * (event - 1) : this.customerQuotation.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.customerQuotation.count ? this.limit * (event) : this.customerQuotation.count;
    }
    this.page = event;
    return true;
  }

  getPagination(url: any) {
    if (url) {
      this.OrganizationService.getPagination(url).subscribe({
        next: (value: any) => {
          this.customerQuotation = value;
          this.nextPage = value.next;
          this.previousPage = value.previous;
          this.cdr.detectChanges();
        },
      });
    }
  }

  getPaginationText(): string {
    const totalEntries = this.customerQuotation?.count;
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

  async onItemClick(item: any, index?: any) {
    const exists = this.clickedItems?.some((clickedItem: any) => clickedItem.id === item.id);
    if (!exists) {
      this.clickedItems.push({ id: item.id, name:` ${item.quotation_number} - (${item.supplier_details.name})`,currency:item.currency_name });
    }
    if (index !== undefined && this.clickedItems.length > 1) {
      this.clickedItems.splice(index + 1);
      this.cdr.detectChanges();
    }
    if (this.clickedItems.length === 1) {
      this.getCustomerquotation();
    }
    if (this.clickedItems.length > 1) {
      this.Customerquotationreretrive(this.clickedItems[this.clickedItems.length - 1].id);
    }
  }

}

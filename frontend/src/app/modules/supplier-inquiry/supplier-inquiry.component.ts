import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { InquiryService } from '../common/services/inquiry.service';
import { PaginationService } from '../common/services/pagination.service';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { OrganizationService } from '../common/services/organization.service';
import { Observable } from 'rxjs';
import { RoutingUtil } from 'src/app/proqcure/kt/_utils/routingUtils';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';

@Component({
  selector: 'app-supplier-inquiry',
  templateUrl: './supplier-inquiry.component.html',
  styleUrl: './supplier-inquiry.component.scss'
})
export class SupplierInquiryComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'inquiry',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    dynamicMaxWidth: '50vh',
    modalBodyClass:'pt-0',
    hideDismissButton: () => true,
  };

  @ViewChild('modal') private modalComponent: ModalComponent;
  inquiryItem: any;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.inquiryItem?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.inquiryItem.count)
  }
  nextPage: any;
  previousPage: any;
  page: any;
  limit: any;
  itemsPerPage: any = 20;
  offset: any;
  isDescending: boolean = false;
  retreiveInqData: any;
  searchText: any;
  inquirys: any;
  customer : any;
  selectedProjectId: any;
  supplierinq: any;
  isDisabled: boolean;
  inquList: any[];
  inquiryList: any;
  inquiry: any;
  inqist: any[];
  isChecked: any[];
  clickedItem: any= [{
    id:0,
    name:'Inquiry',
    data:[]
  }] ;
  itemData: any;
  clickedItems: any = [];
  terms: any;
  modalconfig: ModalConfig = {
    modalTitle: 'Terms',
    closeButtonLabel: 'Cancel',
    modalBodyClass:'pt-0',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
  };
  @ViewChild('modalTerms') private modaltermscomponent: ModalComponent;
  userAccess: any;

  constructor(private InquiryService: InquiryService,
    private paginationService: PaginationService,
    private cdr: ChangeDetectorRef,
    private organizationService: OrganizationService,
    private routingutil:RoutingUtil
  ) {

    this.updateData = this.updateData.bind(this);
  }
  overlay = false;

  ngOnInit(): void {
    this.getinquiry()
    this.getcustomerlist();
    let module: any = localStorage.getItem('module');
    module = JSON.parse(module);
    if (module) {
      this.userAccess = this.routingutil.getArtifactAndParent(module.list,"Quotation")?.artifact
    }
  }

  async openTermsModal(inqItem: any) {
    this.terms = inqItem?.terms ?? 'N/A';
    this.cdr.detectChanges();
    this.modaltermscomponent.open();
}

closeModal() {
  return true;
}

  getinquiry() {
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    this.InquiryService.getInquiryforSupplier(undefined, 'supplier-inquiry').subscribe({
      next: (value) => {
        this.inquiryItem = value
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

  async onItemClick(item: any, index?: any) {
    const exists = this.clickedItem?.some((clickedItem: any) => clickedItem.id === item.id);
    if (!exists) {
      this.clickedItem.push({ id: item.id, name: `${item.inq_number} (${item.customer_name})`,data:item.inquiry_items });
    }

    if (index !== undefined && this.clickedItem.length > 1) {
      this.clickedItem.splice(index + 1);
      this.cdr.detectChanges();
    }

    if (this.clickedItem.length === 1) {
      this.searchText =''
      this.getinquiry()
      this.itemData = []
    }

    if (this.clickedItem.length > 1) {
      this.searchText = ''
      this.InquiryService.getInquiryItem(undefined ,undefined,undefined,`supplier-inquiry`,this.clickedItem[this.clickedItem.length - 1].id).subscribe(
        (response) => {
          this.itemData = response?.results;
          this.cdr.detectChanges();
        },
        (error) => {
        }
      );
    }
  }

  getCustomerTooltip(item: any): string {
    return `Name: ${item.customer_name}\nPhone: ${item.customer_phone_number}\nEmail: ${item.customer_email}`;
  }


  getcustomerlist() {
    this.InquiryService.getCustomerlist().subscribe({
      next: (data: any) => {
        this.customer = this.organizationService.convertToValueLabelArray(data.results, 'id', 'name');
        this.customer.splice(0, 0, {
          "value": "all",
          "label": "Select All"
        })
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {
      }
    });
  }

  getcustomer(projectId?: any) {
    if (projectId.value === "all") {
        this.selectedProjectId = undefined;
        this.getinquiry();
    } else {
        this.selectedProjectId = projectId.value;
        this.InquiryService.getInquiryforSupplier(undefined, 'supplier-inquiry', undefined, undefined, this.selectedProjectId).subscribe((data) => {
            this.inquiryItem = data;
            this.cdr.detectChanges();
            if (data.results.length > 0) {
                this.isDisabled = false;
            } else {
                this.isDisabled = true;
            }
            this.inquList = this.organizationService.convertToValueLabelArray(this.supplierinq.results, 'id', 'boq_number');
            this.inquList.splice(0, 0, {
                "value": "all",
                "label": "Select All"
            })
        })
    }
  }

getinquirylist(porjectId?: any) {
  this.InquiryService.getInquiryforSupplier(undefined, 'supplier-inquiry', undefined, true).subscribe((data) => {
    this.inquiryList = data;
    this.isChecked = new Array(this.inquiryList?.results?.length).fill(false);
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

fetchBoqData(observable: Observable<any>) {
  observable.subscribe({
    next: (data: any) => {
      this.inquiryItem = data;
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


search(searchComponent:SearchComponent) {
  this.searchText=searchComponent.searchText
  this.paginationService.resetPagination()
  if (this.clickedItem?.length === 1) {
    const observable = this.InquiryService.getInquiryforSupplier(undefined, 'supplier-inquiry', this.searchText);
    this.fetchBoqData(observable);
  }else{
    this.InquiryService.getInquiryItem(undefined, 'supplier-inquiry',this.searchText, undefined ,this.clickedItem[this.clickedItem.length - 1].id).subscribe(
      (response) => {
        this.itemData = response?.results;
        this.cdr.detectChanges();
      },
      (error) => {
      }
    );
  }
}

  async openInqItemModal(inqItem: any) {
    this.modalConfig.modalTitle = `inquiry - ${inqItem.id}`;
    this.InquiryService.getInquiryById(inqItem.id , undefined ,'supplier-inquiry'  ).subscribe((data) => {
      this.retreiveInqData = data;
      this.cdr.detectChanges();
      this.modalComponent.open();
    })
  }

  sortInquiryItem(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '+';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    const value  = this.sortByKey(this.retreiveInqData.inquiry_items,params)
    this.retreiveInqData = {...this.retreiveInqData,inquiry_items:value}
  }

  sortByKey(arr: any[], key: string): any[] {
    const isAscending = key.startsWith('+');
    const sortKey = isAscending ? key.substring(1) : key.substring(1);
  
    return arr.slice().sort((a, b) => {
      const aValue = a[sortKey];
      const bValue = b[sortKey];
  
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return isAscending
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      
      if (aValue > bValue) return isAscending ? 1 : -1;
      if (aValue < bValue) return isAscending ? -1 : 1;
      return 0;
    });
  }


  sortInquiry(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.InquiryService.getInquiryforSupplier(undefined, 'supplier-inquiry', undefined, params).subscribe({
      next: (value) => {
        this.inquiryItem = value;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.log('Error:', error);
      }
    });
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
  updateData(value: any): void {
    this.inquiryItem = value;
    if (value) {
      this.nextPage = value.next;
      this.previousPage = value.previous;
      this.page = value.page;
      this.limit = value.limit;
      this.offset = value.offset;
    }
    this.cdr.detectChanges();
  }

}

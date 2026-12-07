import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { Observable } from 'rxjs';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../common/services/alert.service';
import { DeliveryInvoiceService } from '../common/services/delivery-invoice.service';
import { OrganizationService } from '../common/services/organization.service';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../common/services/pagination.service';

@Component({
  selector: 'app-delivery-invoice',
  templateUrl: './delivery-invoice.component.html',
  styleUrl: './delivery-invoice.component.scss'

})
export class DeliveryInvoiceComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'Specification',
    closeButtonLabel: 'Cancel',
    modalBodyClass: 'pt-0',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
  };
  @ViewChild('modal') private modalComponent: ModalComponent;

  modalconfig: ModalConfig = {
    modalTitle: 'Terms & Notes',
    closeButtonLabel: 'Cancel',
    modalBodyClass: 'pt-0',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
  };
  @ViewChild('modalTerms') private modalcomponent: ModalComponent;

  page: any;
  offset: any;
  invoices: any;
  limit: any;
  nextPage: any;
  previousPage: any;
  selectedIds: any = []
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.invoices?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.invoices?.count)
  }
  clickedItems: any = [{
    id: 0,
    name: 'Delivery-order-Approval'
  }];
  itemsPerPage: any = 20;
  invoicesretrive: any;
  isDescending: boolean = false;
  overlay: false;
  project: any[] = [];
  projectId: any;
  isPoDisabled: boolean = true;
  isSupplierDisabled: boolean = true;
  po: any;
  poList: any[] = [];
  POId: any;
  supplier: any;
  supplierList: any[] = [];
  searchText: any;
  userAccess: any;
  userSubscribe: any;
  currenctInvoice: any;
  originalStoreItemData: any = [];

  constructor(
    private deliveryInvoiceService: DeliveryInvoiceService,
    private OrganizationService: OrganizationService,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    private paginationService: PaginationService
  ) {
    this.updateData = this.updateData.bind(this);
  }

  ngOnInit(): void {
    this.getdeliveryinvoices();
    this.getProjectlist();
    this.userSubscribe = this.OrganizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  checkStatusEquality(items: any[]): any {
    const uniqueStatusValues = new Set(items.map(item => item.status));
    if (uniqueStatusValues.size === 1) {
      return items[0].status;
    } else {
      return false;
    }
  }

  handleCheckboxChange(event: any, id: number) {
    if (this.userAccess?.is_update) {

      if (event.target.checked) {
        const options: SweetAlertOptions = {
          title: `Please confirm this delivery item by clicking 'Confirm' if all details are correct.`,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Confirm',
          cancelButtonText: 'Cancel'
        };

        this.alert.showAlert(options).then((result: any) => {
          if (!result.isConfirmed) {
            const checkbox = event.target;
            checkbox.checked = false;
          } else {
            const body = {
              status: 2
            }
            this.deliveryInvoiceService.DoStatusUpdate(body, id).subscribe({
              next: (value) => {
                if (this.clickedItems.length === 1) {
                  this.getdeliveryinvoices();
                }
                if (this.clickedItems.length > 1) {
                  this.getdeliveryinvoicesretrive(this.clickedItems[this.clickedItems.length - 1].id);
                }
              },
            })
          }
        });
      } else {
        this.selectedIds = this.selectedIds.filter((selectedId: any) => selectedId !== id);
      }
    } else {
      const options: SweetAlertOptions = {
        title: `Unfortunately, you don't have the necessary permissions to update this information. Please contact your administrator for assistance.`,
        icon: 'info',
        confirmButtonText: 'OK',
      };
      this.alert.showAlert(options)
      event.target.checked = false;
    }
  }

  isSelected(id: number): boolean {
    return this.selectedIds.includes(id);
  }

  updateData(value: any): void {
    this.invoices = value;
    if (value) {
      this.nextPage = value.next;
      this.previousPage = value.previous;
      this.page = value.page;
      this.limit = value.limit;
      this.offset = value.offset;
    }
    this.cdr.detectChanges();
  }

  closeModal() {
    return true;
  }

  async openModal(Invoiceitem: any) {
    const stripHtmlTags = (html: string) => {
      const div = document.createElement('div');
      div.innerHTML = html;
      return div.textContent || div.innerText || "";
    };
    this.modalConfig.modalTitle = `Product Name - ${Invoiceitem?.product?.product_name}`;
    this.modalConfig.modalDesc = `${stripHtmlTags(Invoiceitem?.product?.product_description) ?? 'N/A'}`;
    await this.modalComponent.open();
  }

  async openTermsModal(Invoiceitem: any) {
    this.currenctInvoice = Invoiceitem ?? 'N/A';
    await this.modalcomponent.open();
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

  getProjectlist() {
    this.OrganizationService.setSearchText('reset');
    this.paginationService.resetPagination()
    this.deliveryInvoiceService.getProjectlist().subscribe({
      next: (data: any) => {
        this.project = this.convertToValueLabel(data.results, 'id', 'code,name');
        this.project.splice(0, 0, {
          value: 'all',
          label: 'Select All'
        });
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error fetching project list:', err);
      }
    });
  }

  getProject(event: any) {
    let projectId = event.value !== 'all' ? event.value : undefined;
    this.projectId = projectId;
    this.isPoDisabled = !projectId;
    this.isSupplierDisabled = true;
    this.getPO(projectId);
    const observable = this.deliveryInvoiceService.getCDeliveryInvoice(undefined, true, undefined, projectId);
    this.fetchMrData(observable);
  }

  getPO(projectId?: any) {
    let apiProjectId = projectId !== 'all' ? projectId : '';
    this.deliveryInvoiceService.getPurchaseOrders(undefined, undefined, true, apiProjectId).subscribe({
      next: (data) => {
        this.po = data;
        this.poList = this.OrganizationService.convertToValueLabelArray(this.po.results, 'id', 'purchase_order_number');
        this.poList.splice(0, 0, { value: 'all', label: 'Select All' });
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error fetching material requisitions:', err);
      }
    });
  }

  getPoItemById(event: any) {
    let POId = event.value !== 'all' ? event.value : undefined;
    this.POId = POId
    this.isSupplierDisabled = !POId;
    const observable = this.deliveryInvoiceService.getCDeliveryInvoice(undefined, true, undefined, this.projectId, POId);
    this.fetchMrData(observable);
    this.getSupplier(this.projectId, POId);
  }

  getSupplier(projectId?: any, POId?: any) {
    let apiProjectId = projectId !== 'all' ? projectId : '';
    let apiPOId = POId !== 'all' ? POId : '';
    this.deliveryInvoiceService.getSupplierPo(undefined, undefined, true, apiProjectId, apiPOId).subscribe({
      next: (data) => {
        this.supplier = data;
        this.supplierList = this.OrganizationService.convertToValueLabelArray(data?.results, 'id', 'name')
        if (data?.results?.length > 0) {
          this.supplierList.splice(0, 0, { value: 'all', label: 'Select All' });
        }
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error fetching suppliers:', err);
      }
    });
  }

  getSupplierItemById(event: any) {
    let supplierId = event.value !== 'all' ? event.value : undefined;
    const observable = this.deliveryInvoiceService.getCDeliveryInvoice(undefined, true, undefined, this.projectId, this.POId, supplierId);
    this.fetchMrData(observable);
  }

  fetchMrData(observable: Observable<any>) {
    observable.subscribe({
      next: (data: any) => {
        this.invoices = data;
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

  fetchBoqData(observable: Observable<any>) {
    observable.subscribe({
      next: (data: any) => {
        this.invoices = data;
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
        console.error('Error fetching report:', err);
      },
      complete: () => {
      }
    });
  }

  getdeliveryinvoices() {
    this.deliveryInvoiceService.getCDeliveryInvoice().subscribe((data) => {
      this.invoices = data;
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

  getdeliveryinvoicesretrive(id: any, searchText?: any) {
    this.deliveryInvoiceService.deliveryInvoiceretrive(id, true, searchText).subscribe((data) => {
      this.invoicesretrive = data;
      if (data?.next) {
        this.page = 1;
        const queryString = data.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit =
          queryParams.get('limit') ?? (data.count < 20 ? data.count : 20);
        this.offset = queryParams.get('offset');
        this.nextPage = data.next;
        this.previousPage = data.previous;
      } else {
        this.limit = (data.count < 20 ? data.count : 20);
      }
      this.cdr.detectChanges();
    });
  }

  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText
    this.paginationService.resetPagination()
    if (this.clickedItems.length == 1) {
      this.deliveryInvoiceService.getCDeliveryInvoice(this.searchText).subscribe(
        (response) => {
          this.invoices = response;
          if (response?.next) {
            const queryString = response?.next?.split('?')[1];
            const queryParams = new URLSearchParams(queryString);
            this.limit = queryParams.get('limit') ?? (response.count < 10 ? response.count : 10);
            this.offset = queryParams.get('offset');
            this.nextPage = response.next;
            this.previousPage = response.previous;
            this.page = 1;
          }
          this.cdr.detectChanges();
        },
        (error) => {
          console.error(error);
        }
      );
    } else {
      if (searchComponent.searchText === "" || searchComponent.searchText === null || searchComponent.searchText === undefined) {
        this.invoicesretrive = this.originalStoreItemData
        this.cdr.detectChanges();
      }
      let results: any = this.invoicesretrive.results
        .filter((item: any) =>
          item.product.product_name.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim()) ||
          item.product.part_no.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim()) ||
          item.product.product_description.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim())
        );
      this.invoicesretrive = {...this.invoicesretrive, results:results}
    }
  }

  sortBoq(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    if (this.clickedItems?.length === 1) {
      const observable = this.deliveryInvoiceService.getCDeliveryInvoice(undefined, undefined, params);
      this.fetchBoqData(observable);
    }
    // else{
    //   this.deliveryInvoiceService.deliveryInvoiceretrive().subscribe({
    //     next: (response) => {
    //       this.invoicesretrive = response?.results;
    //       this.cdr.detectChanges();
    //     },
    //     error: (error) => {
    //     }
    //   });
    // }

  }

  async onItemClick(item: any, index?: any) {
    const exists = this.clickedItems?.some((clickedItem: any) => clickedItem.id === item.id);
    if (!exists) {
      this.clickedItems.push({ id: item.id, name: `${item.delivery_number} (${item.supplier_details.name})` });
    }
    if (index !== undefined && this.clickedItems.length > 1) {
      this.clickedItems.splice(index + 1);
      this.cdr.detectChanges();
    }
    if (this.clickedItems.length === 1) {
      this.getdeliveryinvoices();
    }
    if (this.clickedItems.length > 1) {
      this.deliveryInvoiceService.deliveryInvoiceretrive(this.clickedItems[this.clickedItems.length - 1].id).subscribe(
        (response) => {
          this.invoicesretrive = response;
          this.originalStoreItemData = this.invoicesretrive;
          this.cdr.detectChanges();
        }
      );
    }
  }
}

import { ChangeDetectorRef, Component } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../common/services/alert.service';
import { OrganizationService } from '../common/services/organization.service';
import { PurchaseOrdersService } from '../common/services/purchase-orders.service';
@Component({
  selector: 'app-purchase-orders',
  templateUrl: './purchase-orders.component.html',
})
export class PurchaseOrdersComponent {
  id: any;
  purchaseOrdersForm: FormGroup;
  isDescendingId: any;
  isChildDescending: boolean = false;
  statusApproval: boolean = false;
  purchaseOrders: any;
  nextPage: any;
  searchText: any;
  previousPage: any;
  offset: any;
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
  newname: string = '';
  newstatus: any[] = [
    { value: 1, label: 'Pending' },
    { value: 2, label: 'Confirmed' },
    { value: 3, label: 'Cancelled' },
    { value: 4, label: 'Delivered' }
  ];
  i: any;

  clickedItems: any = [{
    id: 0,
    purchase_order_number: 'Purchase Order'
  }];
  project: any[] = [];
  newProject: any[];
  purchaseList: any;
  purchaseOrdersList: any;
  overlay: false;
  projectId: any;
  poList: any;
  mrList: any[] = [];
  supplierList: any[] = [];
  isMrDisabled: boolean = true;
  isSupplierDisabled: boolean = true;
  mrId: any;
  supplier: any;
  mr: any;
  originalStoreItemData: any = [];

  constructor(
    private router: Router,
    private purchaseOrdersService: PurchaseOrdersService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
    private organizationService: OrganizationService,
    private alert: AlertService,
  ) { }

  ngOnInit() {
    this.initForm();
    this.getPOItem();
    this.getProjectlist();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  org() {
    throw new Error('Method not implemented.');
  }

  navigateToEdit(purchaseOrderId: string) {
    this.router.navigate([`/inquiry/${purchaseOrderId}/Purchase-order`]);
  }

  navigateToReadOnly(purchaseOrderReadonlyId: string) {
    this.router.navigate([`/inquiry/Purchase-order/${purchaseOrderReadonlyId}`]);
  }
  initForm() {
    this.purchaseOrdersForm = this.fb.group({
      // material_requisition_items: new FormControl(null, Validators.required),
      // boq: new FormControl(null, Validators.required),
      // inq_number: new FormControl(null, Validators.required),
      // date: new FormControl(null, Validators.required),
      // project_name: new FormControl(null, Validators.required),
      // is_sent: new FormControl(null, Validators.required),
      // part_no: new FormControl(null, Validators.required),
      // product_name: new FormControl(null, Validators.required),
      // product_description: new FormControl(null, Validators.required),
      // product_size: new FormControl(null, Validators.required),
      // mr_qty: new FormControl(null, Validators.required),
      // inq_qty: new FormControl(null, Validators.required),
      // uom: new FormControl(null, Validators.required),
      // supplier: new FormControl(null, Validators.required),
    });
  }

  toggleSorting(Id: any) {
    if (this.isDescendingId != Id) {
      this.isChildDescending = true;
    } else {
      this.isChildDescending = !this.isChildDescending;
    }
    this.isDescendingId = Id;
    setTimeout(() => {
      this.statusApproval = true
    }, 200);
  }

  addPurchaseOrders() {
    this.router.navigate(['/purchase-orders/add']);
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

  getPOItem(id?: any) {
    this.purchaseOrdersService.getPOItem().subscribe((data) => {
      this.purchaseOrders = data;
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


  getPOItemretrive(id?: any, searchText?: any) {
    this.purchaseOrdersService.retrivePurchaseOrdersItems(id, true, searchText).subscribe((data) => {
      this.purchaseOrders = data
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

  getProjectlist() {
    this.organizationService.setSearchText('reset')
    this.purchaseOrdersService.getProjectlist().subscribe({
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

  getPoProject(event: any) {
    let projectId = event.value !== 'all' ? event.value : undefined;
    this.projectId = projectId;
    this.isMrDisabled = !projectId;
    this.isSupplierDisabled = true;
    this.getMR(projectId);
    const observable = this.purchaseOrdersService.getPurchaseOrders(undefined, undefined, true, projectId);
    this.fetchMrData(observable);
  }

  getMR(projectId?: any) {
    let apiProjectId = projectId !== 'all' ? projectId : '';
    this.purchaseOrdersService.getInquiry(true, undefined, apiProjectId).subscribe({
      next: (data) => {
        this.mr = data;
        this.mrList = this.organizationService.convertToValueLabelArray(this.mr.results, 'id', 'inq_number');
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
    this.mrId = mrId
    this.isSupplierDisabled = !mrId;
    const observable = this.purchaseOrdersService.getPurchaseOrders(undefined, undefined, true, this.projectId, mrId);
    this.fetchMrData(observable);
    this.getSupplier(this.projectId, mrId);
  }

  getSupplier(projectId?: any, mrId?: any) {
    let apiProjectId = projectId !== 'all' ? projectId : '';
    let apiMrId = mrId !== 'all' ? mrId : '';
    this.purchaseOrdersService.getSupplier(undefined, undefined, true, apiProjectId, apiMrId).subscribe({
      next: (data) => {
        this.supplier = data;
        this.supplierList = this.organizationService.convertToValueLabelArray(data?.results, 'id', 'name')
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
    const observable = this.purchaseOrdersService.getPurchaseOrders(undefined, undefined, true, this.projectId, this.mrId, supplierId);
    this.fetchMrData(observable);
  }

  fetchMrData(observable: Observable<any>) {
    observable.subscribe({
      next: (data: any) => {
        this.purchaseOrders = data;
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

  search(searchComponent: SearchComponent) {
    // this.searchText = event.target.value;
    if (this.clickedItems.length == 1) {
      this.searchText = searchComponent.searchText
      this.purchaseOrdersService.getPOItem(this.searchText).subscribe(
        (response) => {
          this.purchaseOrders = response;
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
    } else {
      if (searchComponent.searchText === "" || searchComponent.searchText === null || searchComponent.searchText === undefined) {
        this.purchaseOrders = this.originalStoreItemData;
      }
      let results: any = this.purchaseOrders.results
        .filter((item: any) =>
          item.product.product_name.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim()) ||
          item.product.part_no.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim()) ||
          item.product.product_description.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim())
          );
      this.purchaseOrders = {...this.purchaseOrders, results: results}
    }
  }


  getPagination(url: any) {
    if (url) {
      this.organizationService.getPagination(url).subscribe({
        next: (value) => {
          this.purchaseOrders = value;
          this.nextPage = value.next;
          this.previousPage = value.previous;
          this.cdr.detectChanges();
        },
      })
    }
  }

  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.purchaseOrders.count ? this.limit * event : this.purchaseOrders.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.purchaseOrders.count ? this.limit * (event - 1) : this.purchaseOrders.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.purchaseOrders.count ? this.limit * (event - 1) : this.purchaseOrders.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.purchaseOrders.count ? this.limit * (event) : this.purchaseOrders.count;
    }
    this.page = event;
    return true;
  }
  totalTax(item: any, qty: any, unit_price: any) {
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


  showProductTaxClasses(productTaxClasses: any) {
    let taxClasses = "";
    if (productTaxClasses) {
      for (let i = 0; i < productTaxClasses.length; i++) {
        if (i > 0) {
          taxClasses += ',\n';
        }
        taxClasses += `${productTaxClasses[i].tax_class_name} - ${productTaxClasses[i].value}%`;
      }
    }
    return taxClasses;
  }

  async onItemClick(item: any, index?: any) {
    const exists = this.clickedItems?.some((clickedItem: any) => clickedItem.id === item.id);

    if (!exists) {
      this.clickedItems.push({ id: item.id, purchase_order_number: `${item.purchase_order_number} (${item?.supplier_data?.name})` });
      this.cdr.detectChanges()
    }
    if (index !== undefined && this.clickedItems.length > 1) {
      this.clickedItems.splice(index + 1);
      this.cdr.detectChanges();
    }
    if (this.clickedItems.length === 1) {
      this.getPOItem()
    }
    if (this.clickedItems.length > 1) {
      this.purchaseOrdersService.retrivePurchaseOrdersItems(this.clickedItems[this.clickedItems.length - 1].id, true).subscribe((data) => {
        this.purchaseOrders = data;
        this.originalStoreItemData = data
        this.cdr.detectChanges();
      })
    }
  }

  getPaginationText(): string {
    const totalEntries = this.purchaseOrders?.count;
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

  delete(purchase_orders: any) {
    const options: SweetAlertOptions = {
      title: `Are you sure to Delete your Order`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    };
    this.alert.showAlert(options).then(result => {
      if (result.isConfirmed) {
        this.purchaseOrdersService.deletePurchaseOrders(purchase_orders.id).subscribe({
          next: (value) => {
            this.getPOItem();
            const options: SweetAlertOptions = {
              toast: true,
              position: 'top',
              showConfirmButton: false,
              icon: 'success',
              timer: 5000,
              title: `Product ${purchase_orders.name} Deleted successfully`
            };
            this.alert.showAlert(options)
          }, error: (err) => {
            const options: SweetAlertOptions = {
              showConfirmButton: false,
              icon: 'warning',
              timer: 5000,
              title: `${err.error.detail}`
            };
            this.alert.showAlert(options)
          },
        });
      }
    })
  }
}

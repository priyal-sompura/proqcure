import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../common/services/alert.service';
import { InquiryService } from '../common/services/inquiry.service';
import { OrganizationService } from '../common/services/organization.service';
import { PaginationService } from '../common/services/pagination.service';
import { RoutingUtil } from 'src/app/proqcure/kt/_utils/routingUtils';

@Component({
  selector: 'app-supplier-purchase-order',
  templateUrl: './supplier-purchase-order.component.html',
  styleUrl: './supplier-purchase-order.component.scss'
})
export class SupplierPurchaseOrderComponent {
  poItem: any;
  nextPage: any;
  previousPage: any;
  offset: string | null;
  isDescending: boolean = false;
  limit: string | number;
  itemsPerPage: any = 20
  page: number;
  selectedIds: any = [];
  overlay = false;
  searchText: any;
  clickedItems: any = [{
    id: 0,
    name: 'Purchase Order',
    data: []
  }];
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.poItem?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.poItem.count)
  }
  originalStoreItemData: any = [];
  itemData: any = [];
  currenctPoItem: any;

  modalconfig: ModalConfig = {
    modalTitle: 'Terms & Remark',
    closeButtonLabel: 'Cancel',
    modalBodyClass: 'pt-0',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
  };
  @ViewChild('modalTerms') private modaltermscomponent: ModalComponent;

  modalConfig: ModalConfig = {
    modalTitle: 'View Quotation',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    modalBodyClass: 'pt-0',
    dynamicMaxWidth: '60vh',
    hideDismissButton: () => this.close(),
  };
  @ViewChild('modal') private modalComponent: ModalComponent;
  Quotation: any;
  perticularItemData: any;
  clickeditem: any;
  doUserAccess: any;
  invUserAccess: any;
  userSubscribe: any;
  userAccess: any;

  constructor(private InquiryService: InquiryService,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    private orgService: OrganizationService,
    private routingutil:RoutingUtil,
    private paginationService: PaginationService) {

    this.updateData = this.updateData.bind(this);
    let module: any = localStorage.getItem('module');
    module = JSON.parse(module);
    if (module) {
      this.doUserAccess = this.routingutil.getArtifactAndParent(module.list,"Delivery Order")?.artifact
    }
    if (module) {
      this.invUserAccess = this.routingutil.getArtifactAndParent(module.list,"Invoice")?.artifact
    }
  }

  ngOnInit() {
    this.getPoItem()
    this.userSubscribe = this.orgService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  close() {
    return true;
  }

  async quotationModal(item: any) {
    this.modalConfig.modalTitle = `Quotation - ${item.quotation_number}`;
    this.InquiryService.getQuotationById(item.quotation_id).subscribe((data) => {
      this.Quotation = data
      this.cdr.detectChanges();
      this.modalComponent.open();
    });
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

  totalTax(item: any, qty: any, unit_price: any) {
    return this.orgService.totalTax(item?.products_tax_class, qty, unit_price, item)
  }

  netUnitPrice(item: any): any {
    let total = item?.unit_price ?? 0;

    if (item != null) {
      if (item?.discount_type == 2) {
        const discount: any = (total * parseFloat(item?.discount_value)) / 100;
        total -= parseFloat(discount);
      } else if (item?.discount_type == 3) {
        total -= parseFloat(item?.discount_value);
      }
    }
    let totalTax: any = this.totalTax(item, 1, item?.unit_price) ?? 0
    total += parseFloat(totalTax)
    return total.toFixed(2) ?? 0;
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

    if (this.Quotation && this.Quotation?.discount) {
      this.Quotation?.discount.forEach((item: any) => {
        if (item.is_percentage) {
          discount += (totalProducts * item.value) / 100;
        } else {
          discount += item.value;
        }
      });
    }

    totalProducts = totalProducts - discount;

    let totalPercentageExpenses = 0;

    if (this.Quotation && this.Quotation?.other_expenses) {
      if (item.is_percentage) {
        totalPercentageExpenses += (totalProducts * item.value) / 100;
      }
    }

    return totalPercentageExpenses;
  }

  calculatePercentageDiscount() {
    let totalProducts = this.subtotal() ?? 0;
    let discount = 0;

    if (this.Quotation && this.Quotation?.discount) {
      this.Quotation?.discount.forEach((item: any) => {
        if (item.is_percentage) {
          discount += (totalProducts * item.value) / 100;
        } else {
          discount += item.value;
        }
      });
    }

    const totalProducts1 = totalProducts - discount;

    return discount;
  }

  subtotal() {
    let subtotalAmount = 0;

    this.Quotation?.quotation_items?.forEach((item: any) => {
        subtotalAmount += (this.netUnitPrice(item) * item?.quotation_qty);
    });

    return subtotalAmount;
}

finalAmount() {
  let subtotalAmount = 0;
  this.Quotation?.quotation_items?.forEach((item: any) => {
      subtotalAmount += (this.netUnitPrice(item) * item?.quotation_qty);
  });
  let discountAmount = 0;
  this.Quotation?.discount?.forEach((dec: any) => {
      if (dec?.is_percentage) {
          discountAmount += (subtotalAmount * (dec?.value / 100));
      } else {
          discountAmount += dec?.value;
      }
  });

  const subtotalAfterDiscount = subtotalAmount - discountAmount;

  let additionalCharges = 0;
  this.Quotation?.other_expenses?.forEach((item: any) => {
      if (item?.is_percentage) {
          additionalCharges += (subtotalAfterDiscount * (item?.value / 100));
      } else {
          additionalCharges += item?.value;
      }
  });
  const finalAmount = subtotalAfterDiscount + additionalCharges;

  return finalAmount;
}

  getPoItem() {
    this.orgService.setSearchText('reset')
    this.paginationService.resetPagination()
    this.InquiryService.getSupplierPo(true, 'po-supplier',this.searchText).subscribe({
      next: (value) => {
        this.poItem = value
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

  getSpecification(specifications: any[]): string {
    let text = '';
    if (specifications) {
      specifications.forEach((specification: any) => {
        text += `${specification.name}: ${specification.value} \n`;
      });
    }
    return text;
  }

  getSpecificationLineItem(specifications: any[]): string {
    let text = '';
    if (specifications) {
      specifications.forEach((specification: any) => {
        text += `${specification.product_specification_name}: ${specification.product_specification_value} \n`;
      });
    }
    return text;
  }

  async onItemClick(item: any, index?: any) {
    this.clickeditem = item
    const exists = this.clickedItems?.some((clickedItem: any) => clickedItem.id === item.id);
    if (!exists) {
      this.clickedItems.push({ id: item.id, name: item.purchase_order_number, data: item.purchase_order_items });
    }
    if (index !== undefined && this.clickedItems.length > 1) {
      this.clickedItems.splice(index + 1);
      this.cdr.detectChanges();
    }
    if (this.clickedItems.length === 1) {
      this.getPoItem()
    }
    if (this.clickedItems.length > 1) {
      this.itemData = this.clickedItems[this.clickedItems.length - 1].data
    }
    this.originalStoreItemData = this.itemData;
  }

  handleCheckboxChange(event: any, id: number) {
    if (event.target.checked) {
      const options: SweetAlertOptions = {
        title: `Are you sure?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Approve',
        cancelButtonText: 'Reject'
      };

      this.alert.showAlert(options).then((result: any) => {
        if (result.dismiss) {
          event.target.checked = false;
        } else if (result.isConfirmed) {
          const body = {
            approval_status: 2
          };
          this.InquiryService.PoStatusUpdate(body, id).subscribe({
            next: (value) => {
              if (this.clickedItems.length === 1) {
                this.getPoItem();
              }
            },
          });
        } else {
          event.target.checked = false;
          const body = {
            approval_status: 3
          };
          this.InquiryService.PoStatusUpdate(body, id).subscribe({
            next: (value) => {
              if (this.clickedItems.length === 1) {
                this.getPoItem();
              }
            },
          });
        }
      });
    } else {
      this.selectedIds = this.selectedIds.filter((selectedId: any) => selectedId !== id);
    }
  }

  async openTermsModal(poItem: any) {
    this.currenctPoItem = poItem ?? 'N/A';
    this.cdr.detectChanges();
    this.modaltermscomponent.open();
  }

  closeModal() {
    return true;
  }

  search(searchComponent:SearchComponent) {
    if (this.clickedItems.length == 1) {
      this.searchText=searchComponent.searchText
      this.paginationService.resetPagination()
      this.InquiryService.getSupplierPo(true, 'po-supplier', this.searchText).subscribe({
        next: (value) => {
          this.poItem = value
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
      });
    } else {
      if (searchComponent.searchText == "" || searchComponent.searchText == null || searchComponent.searchText == undefined) {
        this.itemData = this.originalStoreItemData;
      }
      this.itemData = this.itemData
      .filter((item: any) =>
        item.product.product_name.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim()) ||
        item.product.part_no.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim()) ||
        item.product.product_description.toLowerCase().trim().includes(searchComponent.searchText.toLowerCase().trim())
      );
    }
  }

  sortviewPO(fields: string) {
    const ordering = this.isDescending ? '+' : '-';
    this.isDescending = !this.isDescending;
    const fieldMap: { [key: string]: string } = {
        part_no: 'product.part_no',
        product_name: 'product.product_name'
    };
    const sortField = fieldMap[fields as keyof typeof fieldMap] || fields;
    const params = `${ordering}${sortField}`;
    this.paginationService.resetPagination();
    const sortedItems = this.sortByKey(this.clickeditem.purchase_order_items, params);
    this.poItem = { ...this.poItem, purchase_order_items: sortedItems };
}
sortByKey(array: any[], params: string): any[] {
    const order = params[0]; 
    const key = params.slice(1);
    return array.sort((a, b) => {
        const aValue = this.getNestedValue(a, key);
        const bValue = this.getNestedValue(b, key);
        if (aValue === undefined || aValue === null) return order === '+' ? 1 : -1;
        if (bValue === undefined || bValue === null) return order === '+' ? -1 : 1;
        if (aValue < bValue) {
            return order === '+' ? -1 : 1;
        } else if (aValue > bValue) {
            return order === '+' ? 1 : -1;
        } else {
            return 0;
        }
    });
}
getNestedValue(obj: any, key: string): any {
    const keys = key.split('.');
    let value = obj;
    keys.forEach(part => {
        if (value) {
            value = value[part];
        }
    });
    return value;
}

  sortPoItem(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    this.InquiryService.getSupplierPo(undefined, 'po-supplier', undefined, params).subscribe({
      next: (response) => {
        this.poItem = response;
        this.page = 1;

        if (response?.next) {
          const queryString = response.next?.split('?')[1];
          const queryParams = new URLSearchParams(queryString);
          this.limit = queryParams.get('limit') ?? (response.count < 20 ? response.count : 20);
          this.nextPage = response.next;
          this.previousPage = response.previous;
        } else {
          this.limit = (response.count < 20 ? response.count : 20);
          this.nextPage = null;
          this.previousPage = null;
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
      }
    });
  }

  updateData(value: any): void {
    this.poItem = value;
    if (value) {
      this.nextPage = value.next;
      this.previousPage = value.previous;
      this.page = value.page;
      this.limit = value.limit;
      this.offset = value.offset;
    }
    this.cdr.detectChanges();
  }

  calculateTotal(item: any, qty: any, unit_price: any,) {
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

}

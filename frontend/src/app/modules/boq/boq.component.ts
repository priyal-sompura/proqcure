import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import * as XLSX from 'xlsx';
import { BoqService } from '../common/services/boq.service';
import { OrganizationService } from '../common/services/organization.service';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ModalConfig, ModalComponent } from 'src/app/proqcure/partials';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../common/services/alert.service';
import { Observable } from 'rxjs';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../common/services/pagination.service';


const { read, write, utils } = XLSX;

@Component({
  selector: 'app-boq',
  templateUrl: './boq.component.html',
  styleUrl: './boq.component.scss'
})
export class BoqComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'BOQ Product Specification',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;

  searchText: any;
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  boq: any;
  boqList: any;
  boqItemList: any;
  previousPage: any;
  limit: any;
  offset: any;
  nextPage: any;
  p: any = 1;
  page: any = 1;
  toggleExpand: any;
  expandableIndex: any;
  overlay = false;
  boqItemForm: FormGroup;
  boqItemDataId: any;
  boqId: any;
  project: any;
  isDisabled = true;
  retreiveBoqData: any;
  userSubscribe: any;
  userAccess: any;
  selectedProjectId: any;
  isChecked: boolean[] = [];
  clickedItem: any = [{
    id: 0,
    name: 'Bill of Quantity',
    data: []
  }];


  isDescending: boolean = false;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.boq?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.boq?.count)
  }
  clickedItems: any = [];
  itemData: any;
  currentCompanyData = localStorage.getItem('organization');
  compnay_Data = JSON.parse(this.currentCompanyData ? this.currentCompanyData : "");
  currencyname: any;
  modalconfig: ModalConfig = {
    modalTitle: 'Remark',
    closeButtonLabel: 'Cancel',
    modalBodyClass:'pt-0',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
  };
  @ViewChild('modalTerms') private modaltermscomponent: ModalComponent;
  remarks: any;
  shortitem: any;


  constructor(
    private fb: FormBuilder,
    private router: Router,
    private boqservice: BoqService,
    private cdr: ChangeDetectorRef,
    private organizationService: OrganizationService,
    private alert: AlertService,
    private paginationService: PaginationService
  ) {
    this.updateData = this.updateData.bind(this);
  }

  ngOnInit(): void {
    this.currencyname = this.compnay_Data?.currency_name
    this.getProjectlist();
    this.getBoqItemList();
    this.initForm();
    this.getBoqForPopUp();
    this.getBoqData()
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  async openTermsModal(remark: any) {
    this.remarks = remark ?? 'N/A';
    try {
      this.cdr.detectChanges();
      await this.modaltermscomponent.open();
    } catch (error) {
      console.error('Failed to open modal:', error);
    }
    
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

  updateSpecification(item: any) {
    const data = this.clickedItems?.filter((clickedItem: any) => clickedItem.id === item.id);
    const payload = { ...data[0] };
    delete payload.id;
    if(!payload?.boq_qty){
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'error',
        timer: 5000,
        title: 'BOQ Quantity is required'
      };
      this.alert.showAlert(options)
      return true
    }
    this.boqservice.updateSpecification(item.id, payload).subscribe({
      next: (value) => {
        this.updatespecItem(this.clickedItem[this.clickedItem.length - 1].id);
        this.isChecked[item.id] = false;
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'success',
          timer: 5000,
          title: 'BOQ item updated successfully'
        };
        this.alert.showAlert(options)
      }, error: (err) => {
        this.boqItemForm = err.error;
      },
    });

  }


  updatespecItem(boqid?:any){
    this.boqservice.getBoqItems(undefined ,undefined,undefined,true , boqid).subscribe(
      (response) => {
        this.itemData = response?.results;
        this.cdr.detectChanges();
      },
      (error) => {
      }
    );
  }


  toggleCheckbox(index: number, item?: any) {
    this.isChecked[index] = !this.isChecked[index];
  }

  submit() {
    this.updateBoqItem(this.boqItemDataId);
    return true;
  }

  updateBoqItem(id: any) {
    let payload = this.boqItemForm.value;
    payload.boq = this.boqId
    this.boqservice.updateBoqItem(id, payload).subscribe({
      next: (value) => {
        this.getBoqItemList();
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'success',
          timer: 5000,
          title: 'BOQ item updated successfully'
        };
        this.alert.showAlert(options)
      }, error: (err) => {
        this.boqItemForm = err.error;
      },
    });
  }

  closeModal() {
    return true;
  }

  createBoq() {
    this.router.navigate(['boq/add']);
  }

  initForm() {
    this.boqItemForm = this.fb.group({
      organization: [this.currentOrgId, [Validators.required]],
      part_no: new FormControl(null, Validators.required),
      product_name: new FormControl(null, Validators.required),
      boq: new FormControl(this.boqId),
      product_description: new FormControl(null, Validators.required),
      product_size: new FormControl(null, Validators.required),
      boq_qty: new FormControl(null, Validators.required),
      uom: [null, [Validators.required]],
      remark: new FormControl(null, Validators.required)
    });
  }

  sortviewBoq(fields: string) {
    const ordering = this.isDescending ? '+' : '-';
    this.isDescending = !this.isDescending;
    const fieldMap: { [key: string]: string } = {
        part_no: 'part_no',
        product_name: 'product_name'
    };
    const sortField = fieldMap[fields as keyof typeof fieldMap] || fields;
    const params = `${ordering}${sortField}`;
    this.paginationService.resetPagination();
    const sortedItems = this.sortByKey(this.shortitem.boq_items, params);
    this.itemData = sortedItems;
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


  sortBoq(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    if (this.clickedItem?.length === 1) {
      const observable = this.boqservice.getBoq(undefined, params);
      this.fetchBoqData(observable);
    }
    else {
      this.boqservice.getBoqItems(undefined, undefined, params, undefined, this.clickedItem[this.clickedItem.length - 1].id).subscribe({
        next: (response) => {
          this.itemData = response?.results;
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

  }


  getBoqItemList(projectId?: any) {
    this.organizationService.setSearchText('reset')
    this.boqservice.getBoqItems(undefined, projectId, undefined, true).subscribe((data: any) => {
      this.boqItemList = data;
      data.results.forEach((item: any) => {
        this.isChecked[item.id] = false;
        this.clickedItems[item.id] = { id: item.id, boq_qty: item.boq_qty };
      });
      this.cdr.detectChanges();
    });
  }

  async openBoqItemModal(boqItemId: any) {
    this.boqItemDataId = boqItemId;
    this.boqservice.retrieveBoqItem(boqItemId).subscribe((data) => {
      this.retreiveBoqData = data;
      this.cdr.detectChanges();
      this.boqItemForm.patchValue(data);
      this.boqId = data.boq;
      this.boqItemForm.value.boq = this.boqId;
    })
    await this.modalComponent.open();
  }

  getProjectlist() {
    this.boqservice.getProjectlist().subscribe({
      next: (data: any) => {
        this.project = this.convertToValueLabel(data.results, 'id', 'code,name');
        this.project.splice(0, 0, {
          "value": "all",
          "label": "Select All"
        });
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {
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

  getBoqForPopUp() {
    this.boqservice.getBoq().subscribe((data) => {
      this.boq = data;
      this.page = 1;
      this.offset = 0;
      if (data?.next) {
        const queryString = data.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? (data.count < 20 ? data.count : 20);
        this.offset = queryParams.get('offset');
        this.nextPage = data.next;
        this.previousPage = data.previous;
      } else {
        this.limit = (data.count < 20 ? data.count : 20);
        this.nextPage = null;
        this.previousPage = null;
      }
      this.boqList = this.organizationService.convertToValueLabelArray(this.boq.results, 'id', 'boq_number');
      this.cdr.detectChanges()
    })
  }

  getBoq(projectId?: any) {
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    if (projectId?.value === "all") {
      this.getBoqData()
    } else {
      this.selectedProjectId = projectId?.value;
      this.boqservice.getBoq(projectId ? projectId.value : '').subscribe((data) => {
        this.getBoqItemList(projectId?.value);
        this.boq = data;
        this.page = 1;
        if (data.results.length > 0) {
          this.isDisabled = false;
        } else {
          this.isDisabled = true;
        }
        this.boqList = this.organizationService.convertToValueLabelArray(this.boq.results, 'id', 'boq_number');
        this.boqList.splice(0, 0, {
          "value": "all",
          "label": "Select All"
        })
      })
    }
  }

  updateData(value: any): void {
    this.boq = value;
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
    this.paginationService.resetPagination()
    if (this.clickedItem?.length === 1) {
      const observable = this.boqservice.getBoq(undefined, undefined, this.searchText);
      this.fetchBoqData(observable);
    }else{
      this.boqservice.getBoqItems(this.searchText, undefined,undefined,true,this.clickedItem[this.clickedItem.length - 1].id).subscribe(
        (response) => {
          this.itemData = response?.results;
          this.cdr.detectChanges();
        },
        (error) => {
        }
      );
    }
  }
  

  getBoqItemById(event: any) {
    if (event.value === "all") {
      this.getBoqItemList(this.selectedProjectId);
    } else if (event.value) {
      this.boqservice.getBoqItemById(this.selectedProjectId ? this.selectedProjectId : undefined, event.value).subscribe((data) => {
        this.boqItemList = data;
        this.isChecked = new Array(this.boqItemList?.results?.length).fill(false);
        this.cdr.detectChanges();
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
      });
    }
  }

  delete(id: any) {
    const options: SweetAlertOptions = {
      title: `Are you sure delete?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    };
    this.alert.showAlert(options).then((result: any) => {
      if (result.isConfirmed) {
        this.boqservice.deleteBoqItem(id).subscribe((data: any) => {
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: `Boq Item deleted successfully`,
          };
          this.alert.showAlert(options);
          this.getBoqItemList();
        });
      }
    });
  }



  fetchBoqData(observable: Observable<any>) {
    observable.subscribe({
      next: (data: any) => {
        this.boq = data;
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


  getBoqData() {
    const observable = this.boqservice.getBoq();
    this.fetchBoqData(observable);
  }

  async onItemClick(item: any, index?: any) {
    this.shortitem = item
    const exists = this.clickedItem?.some((clickedItem: any) => clickedItem.id === item.id);
    if (!exists) {
      this.clickedItem.push({ id: item.id, name: item.boq_number, data: item.boq_items });
    }
    if (index !== undefined && this.clickedItem.length > 1) {
      this.clickedItem.splice(index + 1);
      this.cdr.detectChanges();
    }
    if (this.clickedItem.length === 1) {
      this.searchText = ''
      this.getBoqData()
      this.itemData = []

    }

    if (this.clickedItem.length > 1) {
      this.itemData = this.clickedItem[this.clickedItem.length - 1].data
    }

  }


}

import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { MaterialRequisitionService } from '../common/services/material-requisition.service';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../common/services/alert.service';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { OrganizationService } from '../common/services/organization.service';
import { Observable } from 'rxjs';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../common/services/pagination.service';

@Component({
  selector: 'app-materialrequisition',
  templateUrl: './materialrequisition.component.html',
  styleUrl: './materialrequisition.component.scss'
})

export class MaterialrequisitionComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'Product Specification',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.close(),
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;

  materialrequisitionForm: FormGroup;
  materialrequisitions: any;
  boq: any;
  boqList: any;
  boqItemList: any;
  isView: boolean = false;
  isEdit: boolean = false;
  p: any = 1;
  materialrequisitionId: Number;
  success: boolean = false;
  isCreateToggle: boolean = false;
  searchText: any;
  loginFormError: any;
  page: any = 1;
  offset: any;
  limit: any;
  nextPage: any;
  previousPage: any;
  overlay: any;
  newBoqItem: any[]
  boqitems: any;
  materialRequsitionList: any;
  isDescending: boolean = false;
  project: any;
  isDisabled = true;
  mrDisabled = true;
  mrId: any;
  userSubscribe: any;
  userAccess: any;
  retreiveMrData: any;
  projectId: any;
  boqId: any;
  isChecked: boolean[] = [];
  clickedItems: any = [];
  clickedItem: any= [{
    id:0,
    name:'Material Requisition',
    data:[]
  }] ;
  itemData: any;
  shortitem: any;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.mrList?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.mrList?.count)
  }
  mrList: any;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private materialrequisitionservice: MaterialRequisitionService,
    private alert: AlertService,
    private organizationService: OrganizationService,
    private paginationService: PaginationService
  ) { 
    this.updateData = this.updateData.bind(this);
  }

  openQue() {
    this.router.navigate(['/material-requisition/add']);
  }

  ngOnInit(): void {
    this.initForm();
    this.getMrData()
    this.getMRItemList();
    this.getProjectlist();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  initForm() {
    this.materialrequisitionForm = this.fb.group({
      material_requisition: new FormControl('', [Validators.required]),
      boq_item: new FormControl('', [Validators.required]),
      boq_qty: new FormControl('', [Validators.required]),
      mr_qty: new FormControl('', [Validators.required]),
      part_no: new FormControl('', [Validators.required]),
      product_name: new FormControl('', [Validators.required]),
      product_description: new FormControl('', [Validators.required]),
      product_size: new FormControl('', [Validators.required]),
      uom: new FormControl('', [Validators.required]),
      remark: new FormControl('', [Validators.required]),
    });
  }

  async openMrItemModal(mrItemId: any) {
    this.materialrequisitionId = mrItemId;
    this.materialrequisitionservice.retrieveMrItem(mrItemId).subscribe((data) => {
      this.retreiveMrData = data;
      this.cdr.detectChanges();
      this.materialrequisitionForm.patchValue(data);
    })
    this.modalComponent.open(); // Move this line inside the subscribe callback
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


  close() {
    return true;
  }

  getProjectlist() {
    this.organizationService.setSearchText('reset')
    this.materialrequisitionservice.getProjectlist().subscribe({
      next: (data: any) => {
        this.project = this.convertToValueLabel(data.results, 'id', 'code,name');
        this.project.splice(0, 0, {
          "value": "all",
          "label": "Select All"
        })
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {
      }
    });
  }

   updateSpecification(item: any) {
     const data = this.clickedItems?.filter((clickedItem: any) => clickedItem.id === item.id);
     const payload = { ...data[0] };
     delete payload.id;
     if(!payload?.mr_qty){
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'error',
        timer: 5000,
        title: 'MR Quantity is required'
      };
      this.alert.showAlert(options)
      return true
    }
     this.materialrequisitionservice.updateSpecification(payload  , item.id).subscribe({
       next: (value) => {
          this.getUpdateMRItemList(this.clickedItem[this.clickedItem.length - 1].id);
           this.isChecked[item.id] = false;
         const options: SweetAlertOptions = {
           toast: true,
          position: 'top',
           showConfirmButton: false,
           icon: 'success',
           timer: 5000,
           title: 'MR item updated successfully'
         };
         this.alert.showAlert(options)
         this.cdr.detectChanges()
       }, error: (err) => {
         this.materialrequisitionForm = err.error;
       },
     });
   }
  toggleCheckbox(index: number, item?: any) {
    this.isChecked[index] = !this.isChecked[index];
  }
  getBoqItemById(event: any) {
    let boqId = event.value !== 'all' ? event.value : undefined;
    this.boqId = boqId;
    const observable =  this.materialrequisitionservice.getMaterialrequisition(boqId, undefined, undefined,undefined, this.projectId ? this.projectId : undefined)
    this.fetchMrData(observable);
  }

  sortviewMR(fields: string) {
    const ordering = this.isDescending ? '+' : '-';
    this.isDescending = !this.isDescending;
    const fieldMap: { [key: string]: string } = {
        part_no: 'boq_item_data.part_no',
        product_name: 'boq_item_data.product_name'
    };
    const sortField = fieldMap[fields as keyof typeof fieldMap] || fields;
    const params = `${ordering}${sortField}`;
    this.paginationService.resetPagination();
    const sortedItems = this.sortByKey(this.shortitem.material_requisitions_items, params);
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

  sortMr(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    if(this.clickedItem?.length === 1){
      const observable = this.materialrequisitionservice.getMaterialrequisition(undefined , undefined , params);
        this.fetchMrData(observable);
    }
    else{
      this.materialrequisitionservice.getMRItem(undefined, params,undefined,undefined,undefined,this.clickedItem[this.clickedItem.length - 1].id).subscribe({
        next: (response) => {
          this.itemData = response?.results;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.log('Error:', error);
        }
      })
    }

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

  getBoq(projectId?: any) {
    let apiProjectId = projectId !== 'all' ? projectId : '';
    this.materialrequisitionservice.getBoq(apiProjectId,undefined,true).subscribe((data) => {
      this.boq = data;
      if (data.results.length > 0) {
        this.isDisabled = false;
      } else {
        this.isDisabled = true;
      }
      this.boqList = this.organizationService.convertToValueLabelArray(this.boq.results, 'id', 'boq_number');
            this.boqList.splice(0,0,
              { value: 'all',
              label: 'Select All'
             });
             this.cdr.detectChanges()
    });
  }

  getUpdateMRItemList(mrId?: any) {
    this.materialrequisitionservice.getMRItem(undefined, undefined, true, undefined, undefined, mrId).subscribe({
      next: (data) => {
        this.itemData = data?.results;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error:', err);
      }
    });
  }


  getMRItemList(projectId?: any) {
    this.materialrequisitionservice.getMRItem(undefined , undefined , true , projectId , undefined , undefined).subscribe((data) => {
      this.materialRequsitionList = data;
      data.results.forEach((data: any) => {
        this.isChecked[data.id] = false;
        this.clickedItems[data.id] = { id: data.id, mr_qty: data.mr_qty }
      });
      this.isChecked = new Array(this.boqItemList?.results?.length).fill(false);
      this.cdr.detectChanges()
    })
  }

  getMRItembyId(event: any) {
    let mrId = event.value !== 'all' ? event.value : undefined;
    this.mrId = mrId;
    this.materialrequisitionservice.getMRItem(undefined, undefined, undefined, this.projectId ? this.projectId : undefined, this.boqId ? this.boqId : undefined, mrId).subscribe((data: any) => {
      this.materialRequsitionList = data;
      this.cdr.detectChanges()

    })
  }

  submit() {
    if (this.isEdit) {
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'success',
        timer: 5000,
        title: 'Material Requisition Updated successfully'
      };
    } else {
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'success',
        timer: 5000,
        title: 'Material Requisition Created successfully'
      };
      this.alert.showAlert(options)
    }
    return true;
  }

  updateData(value: any): void {
    this.mrList = value;
    if (value) {
      this.nextPage = value.next;
      this.previousPage = value.previous;
      this.page = value.page;
      this.limit = value.limit;
      this.offset = value.offset;
    }
    this.cdr.detectChanges();
  }

  search(searchComponent:SearchComponent) {
    this.searchText=searchComponent.searchText
    this.paginationService.resetPagination()
    if(this.clickedItem?.length === 1){
      const observable = this.materialrequisitionservice.getMaterialrequisition(undefined,this.searchText);
      this.fetchMrData(observable);
    }else{
      this.materialrequisitionservice.getMRItem(this.searchText, undefined,true,undefined,undefined,this.clickedItem[this.clickedItem.length - 1].id).subscribe(
        (response) => {
          this.itemData = response?.results;
          this.cdr.detectChanges();
        },
        (error) => {
          console.error(error);
        }
      );
    }
  }


  getMrData() {
    const observable = this.materialrequisitionservice.getMaterialrequisition();
    this.fetchMrData(observable);
  }

  getMaterialrequisition(event: any) {
    this.paginationService.resetPagination()
    if(event.value !== 'all' || event.value == undefined){
      this.isDisabled = true
    }else{
      this.isDisabled = false
    }
    let projectId = event.value !== 'all' ? event.value : undefined;
    this.projectId = projectId;
    this.getBoq(projectId);
    const observable =  this.materialrequisitionservice.getMaterialrequisition(undefined, undefined, undefined,undefined, projectId)
    this.fetchMrData(observable);
  }

  fetchMrData(observable: Observable<any>) {
    observable.subscribe({
      next: (data: any) => {
        this.mrList = data;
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

  async onItemClick(item: any, index?: any) {
    this.shortitem = item
    const exists = this.clickedItem?.some((clickedItem: any) => clickedItem.id === item.id);
    if (!exists) {
      this.clickedItem.push({ id: item.id, name: item.mr_number,data:item.material_requisitions_items });
    }
    if (index !== undefined && this.clickedItem.length > 1) {
      this.clickedItem.splice(index + 1);
      this.cdr.detectChanges();
    }
    if (this.clickedItem.length === 1) {
      this.searchText = ''
      this.getMrData()
      this.itemData = []
    }
    if (this.clickedItem.length > 1) {
      this.itemData = this.clickedItem[this.clickedItem.length - 1].data
    }
  }

}

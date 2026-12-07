import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { InquiryService } from '../common/services/inquiry.service';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { OrganizationService } from '../common/services/organization.service';
import { BoqService } from '../common/services/boq.service';
import { MaterialRequisitionService } from '../common/services/material-requisition.service';
import { data } from 'jquery';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../common/services/alert.service';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../common/services/pagination.service';

@Component({
  selector: 'app-inquiry',
  templateUrl: './inquiry.component.html',
})
export class InquiryComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'inquiry',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    modalBodyClass:'pt-0',
    dynamicMaxWidth: '60vh',
    hideDismissButton: () => this.close(),
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;


  modalconfig: ModalConfig = {
    modalTitle: 'Terms',
    closeButtonLabel: 'Cancel',
    modalBodyClass:'pt-0',
    dynamicMaxWidth: '40vh',
    hideDismissButton: () => this.closeModal(),
  };
  @ViewChild('modalTerms') private modalcomponent: ModalComponent;


  inquiryForm: FormGroup;
  isDescendingId: any;
  isChildDescending: boolean = false;
  isDescending: boolean = false;
  isCreateToggle: boolean = false;
  statusApproval: boolean = false;
  searchText: any;
  inquirys: any;
  nextPage: any;
  previousPage: any;
  offset: any;
  p: any = 1;
  page: any = 1;
  limit: any;
  newSupplier: any[];
  overlay: any;
  project: any;
  userSubscribe: any;
  userAccess: any;
  isDisabled = true;
  mrDisabled = true;
  inqDisabled = true;
  materialrequisitions: any;
  materialRequsitionList: any;
  boqList: any;
  boq: any;
  projectId: any;
  isEdit: boolean = false;
  retreiveInqData: any;
  inquiryId: Number;
  boqId: any;
  supplierData: any;
  supplier: any;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.inquirys?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.inquirys?.count)
  }
  inquiryData: any[];
  ComparisionView: boolean;
  terms: any;

  constructor(
    private router: Router,
    private inquiryservice: InquiryService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
    private organizationService: OrganizationService,
    private boqservice: BoqService,
    private alert: AlertService,
    private materialrequisitionservice: MaterialRequisitionService,
    private paginationService:PaginationService

  ) { 
    this.updateData = this.updateData.bind(this);
  }

  ngOnInit() {
    this.initForm();
    this.getInquiry();
    this.getProjectlist();
    // this.getSupplierList();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  initForm() {
    this.inquiryForm = this.fb.group({
      material_requisition_items: new FormControl(null, Validators.required),
      boq: new FormControl(null, Validators.required),
      inq_number: new FormControl(null, Validators.required),
      date: new FormControl(null, Validators.required),
      project_name: new FormControl(null, Validators.required),
      is_sent: new FormControl(null, Validators.required),
      part_no: new FormControl(null, Validators.required),
      product_name: new FormControl(null, Validators.required),
      product_description: new FormControl(null, Validators.required),
      product_size: new FormControl(null, Validators.required),
      mr_qty: new FormControl(null, Validators.required),
      inq_qty: new FormControl(null, Validators.required),
      uom: new FormControl(null, Validators.required),
      supplier: new FormControl(null, Validators.required),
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

  addInquiry() {
    this.router.navigate(['/inquiry/add']);
  }

  addQuotation(id: any) {
    this.router.navigate([`/inquiry/${id}/quotation`]);
  }

  async openInqItemModal(inqItem: any,type?:any) {
    this.modalConfig.modalTitleTwo = `inquiry - ${inqItem.id}`
     this.modalConfig.modalTitle = `Project Name - ${inqItem.project_name}`;
    this.modalConfig.modalDesc =`${ inqItem.project_description ?? 'Not mentioned'}`,
    this.ComparisionView = type ? true : false
    if(this.ComparisionView){
      this.router.navigateByUrl(`inquiry/${inqItem.id}/PriceComparison`)
    }else{
      this.inquiryservice.getInquiryById(inqItem.id).subscribe((data) => {

        this.retreiveInqData = data;
        this.inquiryForm.patchValue(inqItem);
        this.cdr.detectChanges();
        this.modalComponent.open();
      })
    }
  }

  close() {
    return true;
  }

  async openTermsModal(inqitem: any) {
      this.terms = inqitem?.terms ?? 'N/A';
      this.cdr.detectChanges();
      this.modalcomponent.open();
}



closeModal() {
  return true;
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
    this.organizationService.setSearchText('reset');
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

  getInquiry() {
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    this.inquiryservice.getInquiry().subscribe((data) => {
      this.inquirys = data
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

  getMaterialrequisition(event: any) {
    this.getBoq(event.value);
    this.inquiryservice.getInquiry(undefined, undefined, undefined, undefined, event.value).subscribe({
      next: (value) => {
        this.materialRequsitionList = value;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.log('Error:', error);
      }
    })
  }

  getBoq(projectId?: any) {
    this.materialrequisitionservice.getBoq(projectId ? projectId : '').subscribe((data) => {
      this.boq = data;
      if (data.results.length > 0) {
        this.isDisabled = false;
      } else {
        this.isDisabled = true;
      }
      this.boqList = this.organizationService.convertToValueLabelArray(this.boq.results, 'id', 'boq_number');
      this.boqList.splice(0, 0, {
        "value": "all",
        "label": "Select All"
      });
    })
  }

  getInquiryByProject(event: any) {
    this.projectId = event.value !== 'all' ? event.value : undefined;
    this.getBoq(event.value !== 'all' ? event.value : undefined);
    this.inquiryservice.getInquiry(undefined, undefined, undefined, undefined, undefined, this.projectId).subscribe((data) => {
      this.inquirys = data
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

  getBoqItemById(event: any) {
    this.boqId = event.value !== 'all' ? event.value : undefined;
    this.materialrequisitionservice.getMaterialrequisition(this.boqId).subscribe((data) => {
      if (data.results.length > 0) {
        this.mrDisabled = false;
      } else {
        this.mrDisabled = true
      }
      this.materialrequisitions = this.organizationService.convertToValueLabelArray(data.results, 'id', 'mr_number');
      this.materialrequisitions.splice(0, 0, {
        "value": "all",
        "label": "Select All"
      });
      this.cdr.detectChanges();
    })
    this.inquiryservice.getInquiry(undefined, undefined, undefined, this.boqId, undefined, this.projectId ? this.projectId : undefined).subscribe({
      next: (value) => {
        this.inquirys = value;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.log('Error:', error);
      }
    })
  }

  getMRItembyId(event: any) {
    this.inquiryservice.getInquiry(undefined, undefined, undefined, this.boqId ? this.boqId : undefined, event.value, this.projectId ? this.projectId : undefined).subscribe((data: any) => {
      if (data.results.length > 0) {
        this.inqDisabled = false;
      } else {
        this.inqDisabled = true
      }
      this.inquiryData = this.organizationService.convertToValueLabelArray(data.results, 'id', 'inq_number');
      this.inquirys = data;
      this.cdr.detectChanges();
      if (data?.next) {
        this.page = 1;
        const queryString = data?.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? 20;
        this.offset = queryParams.get('offset');
        this.nextPage = data.next;
        this.previousPage = data.previous;
      } else {
        this.limit = (data.count < 20 ? data.count : 20)
      }
    })
  }

  // getInqbyId(event: any) {
  //   this.inquiryservice.retriveInquiry(event.value).subscribe((data: any) => {
  //     this.inquirys = data;
  //     if (data?.next) {
  //       this.page = 1;
  //       const queryString = data?.next?.split('?')[1];
  //       const queryParams = new URLSearchParams(queryString);
  //       this.limit = queryParams.get('limit') ?? 20;
  //       this.offset = queryParams.get('offset');
  //       this.nextPage = data.next;
  //       this.previousPage = data.previous;
  //     } else {
  //       this.limit = (data.count < 20 ? data.count : 20)
  //     }
  //   })
  // }

  search(searchComponent:SearchComponent) {
    this.searchText=searchComponent.searchText
    this.paginationService.resetPagination()
    this.inquiryservice.getInquiry(this.searchText).subscribe(
      (response) => {
        this.inquirys = response;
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
      }
    );
  }

  getSpecificationText(specifications: any[]): string {
    let text = '';
    if (specifications) {
      specifications.forEach((specification: any) => {
        if (specification.supplier) {
          text += specification.supplier;
          if (specification.is_custom_supplier) {
            text += ' (CS)';
          }
          text += '  \n';
        }
      });
    }
    return text.trim() ? text : '-';
  }

  sortviewInquiry(fields: any) {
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
    this.paginationService.resetPagination()
    this.inquiryservice.getInquiry(undefined, params).subscribe({
      next: (response) => {
      this.inquirys = response
      if (response?.next) {
        this.page = 1;
        const queryString = response.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? (response.count < 20 ? response.count : 20);
        this.offset = queryParams.get('offset');
        this.nextPage = response.next;
        this.previousPage = response.previous;
      } else {
        this.limit = (response.count < 20 ? response.count : 20)
      }
      this.cdr.detectChanges();
      },
      error: (error) => {
        console.log('Error:', error);
      }
    });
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
    this.inquirys = value;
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

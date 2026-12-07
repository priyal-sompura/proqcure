import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { provideNativeDateAdapter } from '@angular/material/core';
import { Router } from '@angular/router';
import { event } from 'jquery';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexLegend,
  ApexPlotOptions,
  ApexResponsive,
  ApexStroke,
  ApexXAxis,
  ApexYAxis
} from "ng-apexcharts";
import { DashboardService } from 'src/app/modules/common/services/dashboard.service';
import { OrganizationService } from 'src/app/modules/common/services/organization.service';
import { ModalComponent, ModalConfig } from '../../proqcure/partials';

interface ChartOptions {
  series: ApexAxisChartSeries | ApexNonAxisChartSeries;
  chart: ApexChart;
  dataLabels: ApexDataLabels;
  plotOptions: ApexPlotOptions;
  legend: ApexLegend;
  fill: ApexFill;
  stroke: ApexStroke;
  xaxis: ApexXAxis;
  responsive: ApexResponsive[];
  yaxis : ApexYAxis;
}

export type CategoriesChartOptions = {
  series: ApexNonAxisChartSeries | ApexNonAxisChartSeries;
  chart: ApexChart;
  responsive: ApexResponsive[];
  labels: any;
  dataLabels: ApexDataLabels;
};

export function dateRangeValidator(control: AbstractControl): ValidationErrors | null {
  const start = control.get('startDate')?.value;
  const end = control.get('endDate')?.value;

  if (start && end) {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const monthsDifference = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());

    if (monthsDifference < 3) {
      return { dateRangeInvalid: true };
    }
  }

  return null;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  providers :[provideNativeDateAdapter()]
})
export class DashboardComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'Filter',
    dismissButtonLabel: 'Apply',
    closeButtonLabel: 'Reset',
    hideDismissButton: () => this.isHideSubmitButton(),
    onDismiss: () => this.submit(event , this.selectedFilterId),
    onClose : () => this.reset(event , this.selectedFilterId),  
  };

  overlay: true;
  isDisabled: boolean;
  allProjects: any[] = [];
  projectlistForchart: any[];
  subProjects: any[] = [];
  project: any[] = [];
  allCategories : any[] = [];
  selectedCategoryId: any; 
  isChecked: boolean[] = [];
  projectsummary: any={};
  mrlist: any;
  Inquirylist: any;
  polist: any[];
  dolist: any[];
  invoice: any;
  projectId: any;
  materialrequisitionList: any[] =[];
  mrDisabled: boolean;
  mr: any;
  MrId: any;
  supplierList: any;
  supplier: any;
  suppliermrlist: any;
  estimatedcost: any;
  statusdata: any;
  estimatedCostData: any[]=[];
  projectNameData: any[] = [];
  projectCode : any[] = [];
  boqCostData: any[]=[];
  mrCostData: any[]=[];
  procuredProductsData: any[]=[];
  spendCategories: any;
  CategoriesSupplierlist: any;
  projectCost: any;
  selectedProject: any;
  selectedSubProjectId: any;
  selectedProjectId: any;
  selectedSub2ProjectId: any;
  subProjects2: any[] = [];
  selected2ProjectId: any;
  selectedSubProject2: any;
  subProjectsData: any[] = [];
  isView: boolean = false;
  boqlist: any;
  this: any;
  type: any;
  supplierDOmrlist: any[];
  selectedValue: string = '';
  isAllSelected: boolean = false;
  options = [
    { value: 1, label: 'Projects Summary' },
    { value: 2, label: 'Projects Status' },
    { value: 3, label: 'Cost Saving' },
    { value: 4, label: 'Top-10 Category by Spend' },
    { value: 5, label: 'Top-10 Suppliers by Categories' },
    { value: 6, label: 'BOQ Status' },
    { value: 7, label: 'MR Status' },
    { value: 8, label: 'Inquiry' },
    { value: 9, label: 'Purchase Order' },
    { value: 10, label: 'Delivery Order' },
    { value: 11, label: 'Invoice' }
  ];

  filterOptions = [
    { id: 1, name: 'Date' },
    { id: 2, name: 'Project' },
    { id: 3, name: 'Category' },
    { id: 4, name: 'Supplier' },
    { id: 5, name: 'MR' }
  ];
  selectedFilter: any = this.filterOptions[0];
  selectedFilterId: any;
  filteredDate: any[] = [];
  categoryForm: FormGroup;
  supplierForm: FormGroup;
  MRForm: FormGroup;
  organizations: any;

  onSelectChange(event: any): void {
    this.selectedValue = event.target.value;
    if (this.selectedValue === 'Select All') {
      this.isAllSelected = !this.isAllSelected;
      this.selectedValue = '';
    } else {
      this.isAllSelected = false;
    }
  }

  dateRange = new FormGroup({
    startDate: new FormControl('', Validators.required),
    endDate: new FormControl('', Validators.required)
  }, { validators: dateRangeValidator });

  get startDate() {
    return this.dateRange.get('startDate');
  }
  get endDate() {
    return this.dateRange.get('endDate');
  }
  get dateRangeInvalid() {
    return this.dateRange.errors?.dateRangeInvalid;
  }
  filtercolor: boolean = false;
  activeFilters: { [key: number]: boolean } = {};
  
  ngOnInit(){
    this.initForm();
    let organization:any = localStorage.getItem('organization');
    this.organizations = JSON.parse(organization);
    if(!organization){
      this.router.navigate(['/home']);
    }
    if(this.organizations.type ===2) return true
    this.dateRange.valueChanges.subscribe(value => {});
    this.startendDateRange();
    this.getMr();
    this.getSupplier();
    this.chart();
    this.getProjectSummarytemList();
    this.getCategorylist5chart();
    this.getProjectlist();
    this.getInquiryItemList();
    this.getBOQtemList();
    this.getMrtemList();
    this.getPotemList();
    this.getInvoicedata();
    this.getprojectcost();
    this.Statuschart();
    this.getDeliveryorderList();
    this.CategorySupplierlist();
  }
  public statusChart : ChartOptions;
  public Categoriesoptin : CategoriesChartOptions
  
  constructor(
    private fb: FormBuilder,
    private router: Router,
    private dashboardservice : DashboardService,
    private OrganizationService : OrganizationService,
    private cdr: ChangeDetectorRef,
  ) {}

  @ViewChild('modal') private modalComponent: ModalComponent;
  categorieslist: any;
  newCategorieslist: any;

  initForm() {
    this.categoryForm = this.fb.group({
      category: ['all']
    });

    this.supplierForm = this.fb.group({
      supplier: ['all']
    });

    this.MRForm = this.fb.group({
      materialRequisition: ['all']
    });
  }

  getFilteredOptions() {
    if (this.selectedFilterId === 1) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 2);
    }
    if (this.selectedFilterId === 2) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 2);
    }
    if (this.selectedFilterId === 3) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 2);
    }
    if (this.selectedFilterId === 4) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 3);
    }
    if (this.selectedFilterId === 5) {
      return this.filterOptions.filter(option => option.id === 1);
    }
    if (this.selectedFilterId === 6) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 2);
    }
    if (this.selectedFilterId === 7) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 2);
    }
    if (this.selectedFilterId === 8) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 2 || option.id === 5);
    }
    if (this.selectedFilterId === 9) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 2 || option.id === 4);
    }
    if (this.selectedFilterId === 10) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 2 || option.id === 4 || option.id === 5);
    }
    if (this.selectedFilterId === 11) {
      return this.filterOptions.filter(option => option.id === 1 || option.id === 2 || option.id === 4 || option.id === 5);
    }
    return this.filterOptions;
  }

  startendDateRange() {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 90);
    const formatDate = (date: Date) => {
      let day = String(date.getDate()).padStart(2, '0');
      let month = String(date.getMonth() + 1).padStart(2, '0');
      let year = date.getFullYear();
      return `${year}-${month}-${day}`;
    };
    const formattedStartDate = formatDate(startDate);
    const formattedEndDate = formatDate(endDate);
    this.options.forEach((item: any)=> {
      this.filteredDate[item?.value] = {startDate: formattedStartDate, endDate: formattedEndDate}
    });
  }

  async opensuppliermodal(selectedFilterId: any) {
    this.selectedFilterId = selectedFilterId;
    this.dateRange.get('startDate')?.setValue(this.filteredDate[this.selectedFilterId]?.startDate);
    this.dateRange.get('endDate')?.setValue(this.filteredDate[this.selectedFilterId]?.endDate);
    this.selectedFilter = this.getFilteredOptions()[0];
    this.cdr.detectChanges();
    await this.modalComponent.open();
  }

  isHideSubmitButton() {
    return this.isView;
  }

  updateFilter(selected: any) {
    this.selectedFilter = selected;
  }

  getCategorylist5chart() {
    this.dashboardservice.getCategories(undefined,true).subscribe({
      next: (data: any) => {
        this.allCategories= data.results;
        this.categorieslist= this.OrganizationService.convertToValueLabelArray(data.results, 'id', 'name');
        this.categorieslist.splice(0, 0, {
          "value": "all",
          "label": "Select All"
        })
        this.cdr.detectChanges();
      }, error: (err: any) => { },
      complete: () => {
      }
    });
  }

  getProjectlist() {
    this.dashboardservice.getProjectlist(true, true, undefined, undefined, undefined, true).subscribe({
      next: (data: any) => {
        this.allProjects = data.results;
        this.project = this.OrganizationService.convertToValueLabelArray(data.results, 'id', 'name');
        this.project.splice(0, 0, {
          "value": "all",
          "label": "Select All"
        });
        this.cdr.detectChanges();
      },
      error: (err: any) => {  },
      complete: () => { }
    });
  }
  
  onProjectChange(event: any) {
    this.selectedProjectId = event?.value !== 'all' ? event?.value : undefined;
    this.selectedProject = this.allProjects.find(project => project.id === this.selectedProjectId);
    if (this.selectedProject && this.selectedProject.children && this.selectedProject.children.length > 0) {
      this.subProjectsData = [...this.selectedProject.children];
      this.subProjects = this.OrganizationService.convertToValueLabelArray(this.selectedProject.children, 'id', 'name');
      this.subProjects.splice(0, 0, {
        "value": "all",
        "label": "Select All"
      });
      this.dashboardservice.getMaterialrequisition(this.selectedProjectId).subscribe((data) => {
        this.mr = data;
        this.materialrequisitionList = this.OrganizationService.convertToValueLabelArray(this.mr.results, 'id', 'mr_number');
        if (this.materialrequisitionList.length > 0) {
          this.materialrequisitionList.splice(0, 0,
            {
              value: 'all', 
              label: 'Select All'
            });
        }
        this.cdr.detectChanges()
      });
    } else {
      this.subProjects = [];
      this.subProjects2 = [];
    }
    this.cdr.detectChanges();
  }
  
  onSub2ProjectChange(event: any) {
    this.selected2ProjectId = event?.value !== 'all' ? event?.value : undefined;
    this.selectedSubProject2 = this.subProjectsData.find(subProject => subProject.id === this.selected2ProjectId);
    if (this.selectedSubProject2 && this.selectedSubProject2.children && this.selectedSubProject2.children.length > 0) {
      this.subProjects2 = this.OrganizationService.convertToValueLabelArray(this.selectedSubProject2.children, 'id', 'name');
      this.subProjects2.splice(0, 0, {
        "value": "all",
        "label": "Select All"
      });
      this.dashboardservice.getMaterialrequisition(this.selected2ProjectId).subscribe((data) => {
        this.mr = data;
        this.materialrequisitionList = this.OrganizationService.convertToValueLabelArray(this.mr.results, 'id', 'mr_number');
        if (this.materialrequisitionList.length > 0) {
          this.materialrequisitionList.splice(0, 0,
            {
              value: 'all', 
              label: 'Select All'
            });
        }
        this.cdr.detectChanges()
      });
    } else {
      this.subProjects2 = [];
    }
    this.cdr.detectChanges();
  }

  async submit(event: any , selectedFilterId?: any): Promise<boolean> {
    this.filteredDate[this.selectedFilterId].startDate = this.dateRange.get('startDate')?.value
    this.filteredDate[this.selectedFilterId].endDate = this.dateRange.get('endDate')?.value

    this.selectedSubProjectId = event?.value !== 'all' ? event?.value : undefined;
    
    this.selectedFilterId = selectedFilterId;
    this.activeFilters[selectedFilterId] = true;

    let MrId = this.MRForm.get('materialRequisition')?.value !== 'all' ? this.MRForm.get('materialRequisition')?.value : undefined;
    this.MrId = MrId;

    let supplierId = this.supplierForm.get('supplier')?.value !== 'all' ? this.supplierForm.get('supplier')?.value : undefined;
    this.supplier = supplierId;
    
    let categoryId = this.categoryForm.get('category')?.value !== 'all' ? this.categoryForm.get('category')?.value : undefined;
    this.selectedCategoryId = categoryId;
    
    const projectId = this.selectedSub2ProjectId || this.selectedSubProjectId || this.selectedProjectId 
    
    switch(this.selectedFilterId){
      case 1:
        this.getProjectSummarytemList(projectId)
        this.dateRange.valueChanges.subscribe(value => {});
        break;
      case 2:
        this.Statuschart(projectId)
        break;  
      case 3:
        this.getprojectcost(projectId)
        break;
      case 4:
        this.chart(this.selectedCategoryId)
        break;
      case 5:
        this.CategorySupplierlist()
        break;
      case 6:
        this.getBOQtemList(projectId)
        break;
      case 7:
        this.getMrtemList(projectId)
        break; 
      case 8:
        this.getInquiryItemList(projectId, MrId)
        this.getMr(projectId)
        this.getMrItemById(this.MrId)
        break;
      case 9:
        this.getPotemList(undefined, this.supplier);
        // this.getSupplier(projectId);
        break;
      case 10:
        this.getDeliveryorderList(projectId)
        this.getSupplier(projectId)
        this.getDOSupplierById(this.supplier)
        this.getDOMRItembyId(this.MrId)
        break;
      case 11:
        this.getInvoicedata(projectId, this.supplier, this.MrId);
        // this.getSupplier(projectId);
        // this.getInvoiceSupplierById(supplierId);
        // this.getSupplierMRItembyId(this.MrId);
    }
    return true;
  }

  async reset(event: any , selectedFilterId?:any): Promise<boolean> {
    this.selectedSubProjectId = event?.value !== 'all' ? event?.value : undefined;
    var projectId = this.selectedSub2ProjectId || this.selectedSubProjectId || this.selectedProjectId;

    this.activeFilters[selectedFilterId] = false;
  
    switch(selectedFilterId){
      case 1:
        this.getProjectSummarytemList()
        break;
      case 2:
        this.Statuschart()
        break;  
      case 3:
        this.getprojectcost()
        break;
      case 4:
        this.chart()
        break;
      case 5:
        this.CategorySupplierlist()
        break;
      case 6:
        this.getBOQtemList()
        break;
      case 7:
        this.getMrtemList()
        break; 
      case 8:
        this.getInquiryItemList()
        this.getMr()
        // this.getMrItemById()
        break;
      case 9:
        this.getPotemList();
        this.getSupplier()
        break;
      case 10:
        this.getDeliveryorderList()
        this.getSupplier()
        // this.getDOSupplierById()
        // this.getDOMRItembyId()
        break;
      case 11:
        this.getInvoicedata()
        this.getSupplier()
        // this.getInvoiceSupplierById()
        //  this.getSupplierMRItembyId()
    }
    return true;
  }
  
  getProjectSummaryData(event:any) {
    let projectId = event?.value !== 'all' ? event?.value : undefined;
    this.projectId  = projectId
    this.dashboardservice.getProjectSummary(projectId).subscribe({
      next: (data: any) => {
        this.projectsummary = data.result; 
        this.cdr.detectChanges();
      },
      error: (err: any) => {}
    });
  }

  getProjectSummarytemList(projectId?: any) {
    this.dashboardservice.getProjectSummary(projectId, this.filteredDate[1].startDate, this.filteredDate[1].endDate).subscribe((data) => {
      this.projectsummary = data.result;
      this.isChecked = new Array(this.projectsummary?.results?.length).fill(false);
      this.cdr.detectChanges();
    });
  }

  getDOlist(event: any) {
    let projectId = event?.value !== 'all' ? event?.value : undefined;
    this.projectId = projectId;
    this.supplier(projectId)
     this.dashboardservice.getDeliveryorder(projectId).subscribe({
      next: (value) => {
        this.dolist = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {
      }
    });
  }

  getDOSupplierById(event: any) {
    let supplierid = event?.value !== 'all' ? event?.value : undefined;
    this.supplier = supplierid;
    this.dashboardservice.getMaterialrequisition(undefined , supplierid).subscribe((data) => {
      if (data.results.length > 0) {
        this.mrDisabled = false;
      } else {
        this.mrDisabled = true
      }
      this.supplierDOmrlist = this.OrganizationService.convertToValueLabelArray(data.results, 'id', 'mr_number');
      this.supplierDOmrlist.splice(0,0,
        { value: 'all', 
        label: 'Select All'
      });      
    })
    this.dashboardservice.getDeliveryorder( this.projectId ? this.projectId:undefined,this.supplier , undefined).subscribe({
      next: (value) => {
        this.dolist = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {
      }
    })
  }

  getDOMRItembyId(event: any) {
    let mrId = event?.value !== 'all' ? event?.value : undefined;
    this.MrId = mrId;
    this.dashboardservice.getDeliveryorder(this.projectId ? this.projectId : undefined, this.supplier ? this.supplier : undefined, mrId).subscribe((data: any) => {
      this.dolist = data.result;
      this.cdr.detectChanges()
    })
  }

  getDeliveryorderList(projectId?: any) {
    this.dashboardservice.getDeliveryorder(projectId, undefined, undefined, this.filteredDate[10].startDate, this.filteredDate[10].endDate).subscribe((data) => {
      this.dolist = data.result;
      this.cdr.detectChanges()
    })
  }

  CategorySupplierlist() {
    this.dashboardservice.getSpedSuppliercategories(this.filteredDate[5].startDate, this.filteredDate[5].endDate).subscribe((data) => {
      this.CategoriesSupplierlist = data.result;
      this.cdr.detectChanges()
    })
  }

  getBoqlist(event:any){
    let projectId = event?.value !== 'all' ? event?.value : undefined;
    this.projectId = projectId;
    this.dashboardservice.getBoq(projectId).subscribe({
      next: (value) => {
        this.boqlist = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {}
    });
  }
  
  getBOQtemList(projectId?: any) {
    this.dashboardservice.getBoq(projectId, this.filteredDate[6].startDate, this.filteredDate[6].endDate).subscribe((data) => {
      this.boqlist = data.result;
      this.isChecked = new Array(this.boqlist?.results?.length).fill(false);
      this.cdr.detectChanges()
    })
  }

  getMrlist(event:any){
    let projectId = event?.value !== 'all' ? event?.value : undefined;
    this.projectId = projectId;
    this.dashboardservice.getMr(projectId).subscribe({
      next: (value) => {
        this.mrlist = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {}
    });
  }

  getMrtemList(projectId?: any) {
    this.dashboardservice.getMr(projectId, this.filteredDate[7].startDate, this.filteredDate[7].endDate).subscribe((data) => {
      this.mrlist = data.result;
      this.cdr.detectChanges()
    })
  }

  getInquirylist(event:any){
    let projectId = event?.value !== 'all' ? event?.value : undefined;
    this.projectId = projectId;
    this.getMr(projectId)
    this.dashboardservice.getInquiry(projectId).subscribe({
      next: (value) => {
        this.Inquirylist = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {}
    });
  }

  getInquiryItemList(projectId?:any, Mrid?:any){
    this.dashboardservice.getInquiry(projectId , Mrid, this.filteredDate[8].startDate, this.filteredDate[8].endDate).subscribe((data) => {
      this.Inquirylist = data.result;
      this.cdr.detectChanges()
    })
  }

  getMr(projectId?: any) {
    let ProjectId = projectId !== 'all' ? projectId : '';
    this.dashboardservice.getMaterialrequisition(ProjectId).subscribe((data) => {
      this.mr = data;
      // if (data.results.length > 0) {
      //   this.isDisabled = false;
      // } else {
      //   this.isDisabled = true;
      // }
      this.materialrequisitionList = this.OrganizationService.convertToValueLabelArray(this.mr.results, 'id', 'mr_number');
      this.materialrequisitionList.splice(0, 0,
        {
          value: 'all', 
          label: 'Select All'
        });
      this.cdr.detectChanges()
    });
  }

  getMrItemById(event: any) {
    let MrId = event?.value !== 'all' ? event?.value : undefined;
    this.MrId = MrId;
    this.dashboardservice.getInquiry( this.projectId ? this.projectId : undefined,MrId).subscribe({
      next: (value) => {
        this.Inquirylist = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {}
    })
  }

  getPolist(event : any){
    let projectId = event?.value !== 'all' ? event?.value : undefined;
    this.projectId = projectId;
     this.getSupplier(projectId)
    this.dashboardservice.getPO(projectId).subscribe({
      next: (value) => {
        this.polist = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {}
    });
  }

  getPotemList(projectId?: any, supplierId?: any) {
    this.dashboardservice.getPO(projectId, supplierId, this.filteredDate[9].startDate, this.filteredDate[9].endDate).subscribe((data) => {
      this.polist = data.result;
      this.cdr.detectChanges()
    })
  }
  
  getSupplier(projectId?: any) {
    let ProjectId = projectId !== 'all' ? projectId : '';
    this.dashboardservice.getSupplierPo(ProjectId).subscribe((data) => {
      this.supplier = data;
      // if (data.results.length > 0) {
      //   this.isDisabled = false;
      // } else {
      //   this.isDisabled = true;
      // }
      this.supplierList = this.OrganizationService.convertToValueLabelArray(this.supplier.results, 'id', 'name');
      this.supplierList.splice(0, 0, { 
        value: 'all', 
        label: 'Select All'
      });
      this.cdr.detectChanges();
    });
  }

  getSupplierById(event: any) {
    let supplierid = event?.value !== 'all' ? event?.value : undefined;
    this.supplier = supplierid;
  }

  getInvoicetbyproject(event : any){
    let projectId = event?.value !== 'all' ? event?.value : undefined;
    this.projectId = projectId;
    this.getSupplier(projectId)
    this.dashboardservice.getInvoice(projectId).subscribe({
      next: (value) => {
        this.invoice = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {
      }
    });
  }
  
  getInvoiceSupplierById(event: any) {
    let supplierid = event?.value !== 'all' ? event?.value : undefined;
    this.supplier = supplierid;
    this.dashboardservice.getMaterialrequisition(undefined , supplierid).subscribe((data) => {
      if (data.results.length > 0) {
        this.mrDisabled = false;
      } else {
        this.mrDisabled = true
      }
      this.suppliermrlist = this.OrganizationService.convertToValueLabelArray(data.results, 'id', 'mr_number');
      this.suppliermrlist.splice(0,0,
        { value: 'all', 
        label: 'Select All'
       });      
    })
    this.dashboardservice.getInvoice( this.projectId ? this.projectId:undefined,supplierid , undefined).subscribe({
      next: (value) => {
        this.invoice = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {
      }
    })
  }

  getSupplierMRItembyId(event: any) {
    let mrId = event?.value !== 'all' ? event?.value : undefined;
    this.MrId = mrId;
    // this.dashboardservice.getInvoice(this.projectId ? this.projectId : undefined, this.supplier ? this.supplier : undefined, mrId).subscribe((data: any) => {
    //   this.invoice = data.result;
    //   this.cdr.detectChanges();
    // })
  }
  
  getInvoicedata(projectId?: any, supplierId?: any, MrId?: any) {
    this.dashboardservice.getInvoice(projectId, supplierId, MrId, this.filteredDate[11].startDate, this.filteredDate[11].endDate).subscribe((data) => {
      this.invoice = data.result;
      this.isChecked = new Array(this.invoice?.results?.length).fill(false);
      this.cdr.detectChanges();
    });
  }

  getProjectCost(event:any){
    let projectId = event?.value !== 'all' ? event?.value : undefined;
    this.projectId = projectId;
    this.dashboardservice.getProjectCost(projectId).subscribe({
      next: (value) => {
        this.projectCost = value.result;
        this.cdr.detectChanges();
      },
      error: (error) => {
      }
    });
  }

  getprojectcost(projectId?: any){
    this.dashboardservice.getProjectCost(projectId, this.filteredDate[3].startDate, this.filteredDate[3].endDate).subscribe((data) => {
      this.projectCost = data.result;
      this.cdr.detectChanges()
    })
  }

  onProjectStatus(event?:any){
    let projectId = event?.value !== 'all' ? event?.value : undefined;
    this.projectId = projectId;
    this.Statuschart(this.projectId)  
  }

  onStatusSubProjectChange(event: any) {
    this.selectedSubProjectId = event?.value !== 'all' ? event?.value : undefined;
    const projectId = this.selectedSubProjectId || this.selectedProjectId;
    if (projectId) {
      this.dashboardservice.getProjectSummary(projectId).subscribe({
        next: (data: any) => {
          this.projectsummary = data.result;
          this.cdr.detectChanges();
        },
        error: (err: any) => {
        }
      });
    }
  }
  
  Statuschart(projectId?: any) {
    this.dashboardservice.getProjectStatus(projectId, this.filteredDate[2].startDate, this.filteredDate[2].endDate).subscribe({
      next: (data?: any) => {
        this.statusdata = data?.result;
        this.projectNameData = this.statusdata.find((value: any) => value.name === 'Project Name')?.value || [];
        this.projectCode = this.statusdata.find((value : any) => value.name === 'Project Code')?.value || [] 
        this.estimatedCostData = this.statusdata.find((value: any) => value.name === 'Estimated Cost')?.value || [];
        this.boqCostData = this.statusdata.find((value: any) => value.name === 'BOQ Cost')?.value || [];
        this.mrCostData = this.statusdata.find((value: any) => value.name === 'MR Cost')?.value || [];
        this.procuredProductsData = this.statusdata.find((value: any) => value.name === 'Procured Products')?.value || [];
        if(!this.estimatedCostData.length ){
          return null;
        }
          this.statusChart = {
          series: [        
            {
              name: 'Estimated Cost',
              data: this.estimatedCostData 
            },
            {
              name: 'BOQ Cost',
              data: this.boqCostData 
            },
            {
              name: 'MR Cost',
              data: this.mrCostData 
            },
            {
              name: 'Procured Products',
              data: this.procuredProductsData 
            },          
          ],
          chart: {type: 'bar',height: 350,stacked : true,stackType:"100%",
            toolbar: {show: true},},
          responsive: [
            {
              breakpoint: 480,
              options: {
                legend: {
                  position: "bottom",
                  offsetX: -10,
                  offsetY: 0
                }
              }
            }
          ],
          dataLabels: {enabled: false},
          plotOptions: {
            bar: {horizontal: false,}
          },
          legend: {position: 'right',offsetY: 40},
          fill: {opacity: 1},
          stroke: {show: true,width: 2,colors: ['transparent']},
          xaxis: {categories: this.projectCode},
          yaxis:{}
        };
        this.cdr.detectChanges()
      },
      error: (err: any) => {
      }
    });
  }

  onCategorySelect(event: any) {
    let categoryId = event?.value !== 'all' ? event?.value : undefined;
    this.selectedCategoryId = categoryId;
  }

  chart(categoryId?:any) {
    this.dashboardservice.getSpedcategories(categoryId, this.filteredDate[4].startDate, this.filteredDate[4].endDate).subscribe({
      next: (value:any) => {
        this.spendCategories = value.result;
        const keys = Object.keys(this.spendCategories);
        const values = Object.values(this.spendCategories).map(val => Number(val));
        this.Categoriesoptin = {
          series: values as number[], 
          chart: {width:500,type: "donut"},
          labels: keys,
          dataLabels: {enabled: false},
          responsive: [
            {
              breakpoint: 480,
              options: {chart: {width: 500},
                legend: {position: "bottom"}
              }
            }
          ]
        };
        this.cdr.detectChanges();
      },
      error: (error) => {
      }
    });
  }
}
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { AlertService } from '../../common/services/alert.service';
import { SweetAlertOptions } from 'sweetalert2';
import { SetUpService } from '../../common/services/set-up.service';
import { OrganizationService } from '../../common/services/organization.service';
import { environment } from 'src/environments/environment';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../../common/services/pagination.service';

@Component({
  selector: 'app-currency-convertor',
  templateUrl: './currency-convertor.component.html',
  styleUrl: './currency-convertor.component.scss'
})
export class CurrencyConvertorComponent {
  private authLocalStorageToken = `${environment.appVersion}-${environment.USERDATA_KEY}`;
  ItemCurrency:any
  currencyForm:FormGroup

  modalConfig: ModalConfig = {
    modalTitle: 'Add Currency',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.isHideSubmitButton(),
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.ItemCurrency?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.ItemCurrency?.count)
  }
  isView: boolean = false;
  success: boolean = false;
  isEdit: boolean = false;
  currencyId:any
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  companyId:any
  p: any = 1;
  itemsPerPage: any = 20;
  newCurrency: any[] = [];
  orgSubscribe: any;
  overlay:false;
  searchText: any;
  userAccess: any;
  userSubscribe: any;
  isDescending: boolean = false;
  loginFormError: any;
  nextPage: any;
  previousPage: any;
  offset: any;
  page: any = 1;
  limit: any;
  baseCurrency: string | null = null;
  filteredCurrencyList: any[] = [];

  constructor(
    private cdr:ChangeDetectorRef,
    private fb:FormBuilder,
    private paginationService:PaginationService,
    private alert:AlertService,
    private organizationService:OrganizationService,
    private setupservice:SetUpService){

      this.updateData = this.updateData.bind(this);
      this.orgSubscribe = this.organizationService.org$.subscribe(() => {
        this.ngOnInit();
      });
      const item:any = localStorage.getItem('organization')
      const data = JSON.parse(item)
      this.companyId = data.id
      this.baseCurrency = data.currency

  }

  ngOnInit(){
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
    this.initForm()
    this.getCurrency()
    this.getCurrencyList()
    this.currencyForm.get('from_currency')?.valueChanges.subscribe(value => {
      this.baseCurrency = value;
      this.updateFilteredCurrencyList();
    });
  }


  search(searchComponent: SearchComponent){
    this.searchText = searchComponent.searchText
    this.paginationService.resetPagination()
    this.setupservice.getcurrency(this.searchText).subscribe(
      (response) => {
        this.ItemCurrency = response;
        this.page = 1;
        this.offset = 0;
        if (response?.next) {
          const queryString = response?.next?.split('?')[1];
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
      (error) => {
      }
    );
  }

  async openModal(department: any = null, isViewOnly: boolean = false) {
    this.currencyForm.reset();
    this.loginFormError = null;
    this.isEdit = false;
    this.isView = isViewOnly;
    if(isViewOnly){
      this.currencyForm.disable()
    }else{
      this.currencyForm.enable()
    }
    this.currencyForm.get('from_currency')?.setValue(this.baseCurrency);
    if (department) {
      this.currencyForm.patchValue(department);
      this.isEdit = true;
      this.currencyId = department.id;
    }
    this.cdr.detectChanges()
    await this.modalComponent.open();
  }

  isHideSubmitButton() {
    return this.isView;
  }

  initForm() {
    this.currencyForm = this.fb.group({
      organization: [this.currentOrgId, [Validators.required]],
      company: [this.companyId, [Validators.required]],
      from_currency:[this.baseCurrency,[Validators.required]],
      to_currency:['',[Validators.required]],
      rate:['',[Validators.required]],
    });

    this.currencyForm.get('from_currency')?.disable()
  }

  getCurrencyList(): void {
    this.organizationService.getCurrencies(true).subscribe({
      next: (value) => {
        this.newCurrency = this.organizationService.convertToValueLabelArray(value.results, 'id', 'name');
        this.filteredCurrencyList = [...this.newCurrency]; // Initialize filtered list
      },
    });
  }

  onBaseCurrencyChange(selectedCurrency: any): void {
    this.baseCurrency = selectedCurrency;
    this.updateFilteredCurrencyList();
  }

  updateFilteredCurrencyList(): void {
    if (this.baseCurrency) {
      this.filteredCurrencyList = this.newCurrency.filter(
        (item: any) => item.value !== this.baseCurrency
      );
    } else {
      this.filteredCurrencyList = [...this.newCurrency];
    }
  }


  async submit() {
    this.success = false;
    this.currencyForm.get('organization')?.setValue(this.currentOrgId);
    this.currencyForm.get('company')?.setValue(this.companyId);
    if (this.currencyForm.status == "VALID") {
      if (this.isEdit) {
        try {
          await this.updateCurrency(this.currencyForm.value, this.currencyId);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      } else {
        try {
          await this.createCurrency(this.currencyForm.value);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      }
    }
    this.cdr.detectChanges();
    return false;
  }


  createCurrency(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.createcurrency(body).subscribe({
        next: (value) => {
          this.getCurrency();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Currency created successfully'
          };
          this.alert.showAlert(options)
          resolve();
        },
        error: (err) => {
          this.success = false;
          this.loginFormError = err.error;
          reject(err); // Reject the promise if an error occurs
        },
      });
    });
  }

  updateCurrency(body: any, id:any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.setupservice.updatecurrency(body,id).subscribe({
        next: (value) => {
          this.getCurrency();
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Currency updated successfully'
          };
          this.alert.showAlert(options)
          resolve();
        },
        error: (err) => {
          this.success = false;
          this.loginFormError = err.error;
          reject(err); // Reject the promise if an error occurs
        },
      });
    });
  }

  getCurrency(){
    this.organizationService.setSearchText('reset')
    this.paginationService.resetPagination()
    this.setupservice.getcurrency().subscribe((data) => {
      this.ItemCurrency = data;
      this.page = 1;
      this.offset = 0;
      if (data?.next) {
        const queryString = data.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? (data.count < 20 ? data.count : 20);
        this.nextPage = data.next;
        this.previousPage = data.previous;
      } else {
        this.limit = (data.count < 20 ? data.count : 20);
        this.nextPage = null;
        this.previousPage = null;
      }
      this.cdr.detectChanges();
    });
  }

  delete(role: any, id?: any) {
    const options: SweetAlertOptions = {
      title: `Are you sure you want to delete ${role}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    };
    this.alert.showAlert(options).then(result => {
      if (result.isConfirmed) {
        this.setupservice.deletecurrency(id).subscribe({
          next: (value) => {
            this.getCurrency();
            const options: SweetAlertOptions = {
              toast: true,
              position: 'top',
              showConfirmButton: false,
              icon: 'success',
              timer: 5000,
              title: `Currency ${role} deleted successfully`
            };
            this.alert.showAlert(options)
          }, error: (err) => {
          },
        });
      }
    });
  }

  sortCurrency(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    this.setupservice.getcurrency(undefined, params).subscribe({
      next: (response) => {
        this.ItemCurrency = response;
        this.page = 1;
        this.offset = 0;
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
        this.cdr.detectChanges()
      },
      error: (error) => {
      }
    });
  }


  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.ItemCurrency.count ? this.limit * event : this.ItemCurrency.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.ItemCurrency.count ? this.limit * (event - 1) : this.ItemCurrency.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.ItemCurrency.count ? this.limit * (event - 1) : this.ItemCurrency.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.ItemCurrency.count ? this.limit * (event) : this.ItemCurrency.count;
    }
    this.page = event;
    return true;
  }

  getPaginationText(): string {
    const totalEntries = this.ItemCurrency?.count;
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

  getPagination(url: any) {
    if (url) {
      this.organizationService.getPagination(url).subscribe({
        next: (value) => {
          this.ItemCurrency = value;
          this.nextPage = value.next;
          this.previousPage = value.previous;
          this.cdr.detectChanges();
        },
      })
    }
  }
  updateData(value: any): void {
    this.ItemCurrency = value;
    if (value) {
      this.nextPage = value.next;
      this.previousPage = value.previous;
      this.page = value.page;
      this.limit = value.limit;
      this.offset = value.offset;
    }
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }

}

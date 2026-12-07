import {
  ChangeDetectorRef,
  Component,
  Input,
  OnInit,
  ViewChild,
} from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../common/services/alert.service';
import { OrganizationService } from '../common/services/organization.service';
import { AddSupplierService } from '../common/services/add-supplier.service';
import { Select2UpdateEvent } from 'ng-select2-component';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../common/services/pagination.service';
@Component({
  selector: 'app-add-supplier',
  templateUrl: './add-supplier.component.html',
  styleUrl: './add-supplier.component.scss',
})
export class AddSupplierComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'Add Supplier',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.isHideSubmitButton(),
    onDismiss: () => this.submit(),
  };
  @ViewChild('modal') private modalComponent: ModalComponent;
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  supplierForm: FormGroup;
  searchText: any;
  isDescendingId: any;
  isDescending: boolean = false;
  statusApproval: boolean = false;
  isCreateToggle: boolean = false;
  isView: boolean = false;
  codereadonly: boolean = false;
  isEdit: any;
  suppliers: any;
  overlay = false;
  nextPage: any;
  previousPage: any;
  offset: any;
  p: any = 1;
  page: any = 1;
  limit: any;
  supplierId: Number;
  success: boolean = false;
  supplierFormError: any;
  allocatematerial: boolean = false;
  editId: any;
  userSubscribe: any;
  userAccess: any;
  supplieraddress: FormGroup;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.paginationService.pageChange(
      event, this.suppliers?.count, this.nextPage, this.previousPage, this.updateData
    ),
    onPaginationText: () => this.paginationService.getPaginationText(this.suppliers?.count)
  }
  country: any[];
  country_code: any;
  countries: any;
  form: FormGroup;
  newCountries: any[];
  customonboardingsupplierForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    private addSupplierService: AddSupplierService,
    private OrganizationService: OrganizationService,
    private paginationService:PaginationService
  ) {
    this.updateData = this.updateData.bind(this);
  }

  ngOnInit() {
    this.initForm();
    this.countryList();
    this.getSupplier();
    this.userSubscribe = this.OrganizationService.getUserAccess().subscribe(
      (data: any) => {
        this.userAccess = data?.artifact;
      }
    );
  }

  update(key: any, event: Select2UpdateEvent<any>, type: any) {
    key = event.value;
    if (type === 'country') {
      this.supplierForm.get('country')?.setValue(key);
    }
  }

  initForm() {
    this.customonboardingsupplierForm = this.fb.group({
      country_id: new FormControl(null, Validators.required),
      state: new FormControl(null, Validators.required),
      city: new FormControl(null, Validators.required),
      postal_code: new FormControl(null, [
        Validators.required,
        Validators.pattern('[0-9]{6}'),
      ]),
      address_line_1: new FormControl(null, Validators.required),
      address_line_2: new FormControl(null, Validators.required),
    });
    this.supplierForm = this.fb.group({
      organization: [this.currentOrgId, [Validators.required]],
      company_name: new FormControl(null, Validators.required),
      company_email_address: new FormControl([], [
        Validators.required,
        Validators.email,
        Validators.minLength(3),
        Validators.maxLength(320),
      ]),
      company_phone_number: new FormControl(null, [
        Validators.required,
        Validators.pattern('[0-9]{8,15}'),
      ]),
      contact_name: new FormControl(null, Validators.required),
      email_address: new FormControl(null, [
        Validators.required,
        Validators.email,
        Validators.minLength(3),
        Validators.maxLength(320),
      ]),
      phone_number: new FormControl(null, [
        Validators.required,
        Validators.pattern('[0-9]{8,15}'),
      ]),
      supplier_address: this.customonboardingsupplierForm,
    });
  }

  countryList() {
    this.OrganizationService.getCountries(true).subscribe({
      next: (res) => {
        this.countries = res;
        this.newCountries = this.OrganizationService.convertToValueLabelArray(
          this.countries.results,
          'id',
          'name'
        );
      },
      error: (err) => {},
      complete: () => {
        if (this.country) {
          this.customonboardingsupplierForm.get('country')?.setValue(this.country);
        }
      },
    });
  }

  updateData(value: any): void {
    this.suppliers = value;
    if (value) {
      this.nextPage = value.next;
      this.previousPage = value.previous;
      this.page = value.page;
      this.limit = value.limit;
      this.offset = value.offset;
    }
    this.cdr.detectChanges();
  }

  toggleSorting(Id: any) {
    if (this.isDescendingId != Id) {
      this.isDescending = true;
    } else {
      this.isDescending = !this.isDescending;
    }
    this.isDescendingId = Id;
    setTimeout(() => {
      this.statusApproval = true;
    }, 200);
  }

  hideAllocateMaterial() {
    if (this.allocatematerial) {
      this.allocatematerial = true;
    } else {
      this.allocatematerial = false;
    }
  }

  toggleSortingChild(childId: any) {
    const shortingchild = this.suppliers?.results.find((a: any) =>
      a.children?.some((c: any) => c.id === childId)
    );
    if (shortingchild) {
      const child = shortingchild.children?.find((c: any) => c.id === childId);
      if (child) {
        if (child.isDescendingId !== childId) {
          child.isDescending = true;
        } else {
          child.isDescending = !child.isDescending;
        }
        child.isDescendingId = childId;
      }
    }
  }

  async opensuppliermodal(supplier?: any) {
    this.supplierForm.reset();
    this.customonboardingsupplierForm.reset();
    this.isEdit = true;
    if (supplier) {
      this.supplierId = supplier.id;
      await this.addSupplierService
        .retrieveSupplier(this.supplierId)
        .toPromise();
      this.supplierForm.patchValue(supplier);
      if (supplier.supplier_company_address.length > 0) {
        for (let i = 0; i < supplier.supplier_company_address.length; i++) {
          const countryId = supplier.supplier_company_address[i].country;
          this.customonboardingsupplierForm
            .get('country_id')
            ?.setValue(parseInt(countryId));
          this.customonboardingsupplierForm.patchValue(
            supplier.supplier_company_address[i]
          );
          this.cdr.detectChanges();
        }
      }
    } else {
      this.isEdit = false;
    }
    await this.modalComponent.open();
  }
  isHideSubmitButton() {
    return this.isView;
  }

  getSupplier() {
   this.OrganizationService.setSearchText('reset')
   this.paginationService.resetPagination()
    this.addSupplierService.getSupplier().subscribe((data) => {
      this.suppliers = data;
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

  sorting(fields: any) {
    this.isDescending = !this.isDescending;
    let ordering = this.isDescending ? '-' : '';
    let params = `${ordering}${fields}`
    this.paginationService.resetPagination()
    this.addSupplierService.getSupplier(undefined, params).subscribe({
      next: (response) => {
        this.suppliers = response;
        this.page = 1;
        if (response?.next) {
          this.page = 1;
          const queryString = response.next?.split('?')[1];
          const queryParams = new URLSearchParams(queryString);
          this.limit =
            queryParams.get('limit') ?? (response.count < 20 ? response.count : 20);
          this.offset = queryParams.get('offset');
          this.nextPage = response.next;
          this.previousPage = response.previous;
        } else {
          this.limit = (response.count < 20 ? response.count : 20);
        }
        this.cdr.detectChanges();
    }
  });
  }

  createSuppliers(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.addSupplierService.createSupplier(body).subscribe({
        next: (value) => {
          this.success = true;
          this.getSupplier();
          resolve();
          this.modalComponent.close();
        },
        error: (err) => {
          this.success = false;
          this.supplierFormError = err.error;
          reject(err);
        },
      });
    });
  }

  updateSupplier(body: any, supplierId: any) {
    this.addSupplierService.updateSupplier(body, supplierId).subscribe({
      next: (value) => {
        this.success = true;
        this.modalComponent.close();
      },
      error: (err) => {
        this.success = false;
        this.supplierFormError = err.error;
      },
    });
  }

  async submit() {
    this.supplierForm.get('organization')?.setValue(this.currentOrgId);
    if (
      this.customonboardingsupplierForm &&
      this.supplierForm &&
      this.supplierForm.status == 'VALID'
    ) {
      const mergedData = {
        organization: this.supplierForm.get('organization')?.value,
        company_name: this.supplierForm.get('company_name')?.value,
        company_email_address: this.supplierForm.get('company_email_address')
          ?.value,
        company_phone_number: this.supplierForm.get('company_phone_number')
          ?.value,
        contact_name: this.supplierForm.get('contact_name')?.value,
        email_address: this.supplierForm.get('email_address')?.value,
        phone_number: this.supplierForm.get('phone_number')?.value,
        supplier_address: [this.customonboardingsupplierForm.value],
      };
      if (this.isEdit) {
        await this.updateSupplier(mergedData, this.supplierId);
      } else {
        await this.createSuppliers(mergedData);
      }
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'success',
        timer: 5000,
        title: `Supplier ${this.isEdit ? 'updated' : 'created'} successfully`,
      };
      if (this.success) {
        this.alert.showAlert(options);
      }
      return this.success;
    } else {
      this.supplierForm.markAllAsTouched();
      this.customonboardingsupplierForm.markAllAsTouched();
      return false;
    }
  }


  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText;
    this.paginationService.resetPagination()
    this.addSupplierService.getSupplier(this.searchText).subscribe((data) => {
      this.suppliers = data;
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
}

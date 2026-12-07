import { ChangeDetectorRef, Component, ElementRef, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { OrganizationService } from '../../common/services/organization.service';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { limitYear } from 'src/app/proqcure/kt/_utils/limityear';



@Component({
  selector: 'app-documents',
  templateUrl: './documents.component.html',
})
export class DocumentsComponent {
  @ViewChild('modal') private modalComponent: ModalComponent;
  @ViewChild('fileInput') fileInput: ElementRef;
  documentForm: FormGroup;
  organizationId: any;
  success: any;
  router: any;
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  fileUploadedSuccessfully: boolean = false;
  isEdit: any;
  identificationBase64String: any;
  documentData: any;
  nextPage: any;
  previousPage: any;
  offset: any;
  page: any = 1;
  limit: any;
  userAccess:any
  newDocumentlist: any[];
  documentlist: any;
  documentCounter: number = 0;
  identification_file: any;
  organizations: any;
  userSubscribe: any;
  
  constructor(
    private fb: FormBuilder,
    private organizationService: OrganizationService,
    private alert: AlertService,
    private cdr:ChangeDetectorRef
  ) {
    
    const organizations: any = localStorage.getItem('organization');
    this.organizations = JSON.parse(organizations);
   }

  initForm() {
    this.documentForm = this.fb.group({
      organization: [this.currentOrgId, [Validators.required]],
      identification_name: new FormControl(null, Validators.required),
      identification_file: new FormControl(null, Validators.required),
      identification_expiry: new FormControl(null),
      company:new FormControl(null)
    });
  }

  ngOnInit() {
    this.initForm();
    this.getdocument();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact;
    });
  }

  modalConfig: ModalConfig = {
    modalTitle: 'Document Details',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    onDismiss: () => this.submit()

  };

  async openModal(organization: any = null) {
    this.documentForm.reset();
    this.fileUploadedSuccessfully = false
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
    this.identificationBase64String = ''
    this.cdr.detectChanges()
    if (organization) {
      this.documentForm.patchValue(organization);
      this.organizationId = organization.id;
    }
    else {
      await this.modalComponent.open();
    }
  }

  documentUpload(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.organizationService.documentUpload(body).subscribe({
        next: (value) => {
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: 'Document uploaded successfully'
          };
          this.alert.showAlert(options);
          this.getdocument();
          resolve();
        },
        error: (err) => {
          this.success = false;
          reject(err);
        },
      });
    });
  }
  
  LimitYearHandler(event: any) {
    limitYear(event);
  }

  async submit() {
    this.documentForm.get('organization')?.setValue(this.currentOrgId);
    
    this.documentForm.get('company')?.setValue(this.organizations.id);
    const payload = {
      ...this.documentForm.value,
    }
    if(this.documentForm.valid){

      if (this.isEdit) {
        try {
          return this.success;
        } catch (error) {
          console.error(error);
        }
      } else {
        try {
          await this.documentUpload(this.documentForm.value);
          return this.success;
        } catch (error) {
          console.error(error);
        }
      }
    }
    this.documentForm.markAllAsTouched();
    this.documentForm.get('identification_file')?.markAllAsTouched()
    this.cdr.detectChanges()
    return false;
  }

  getdocument() {
    this.organizationService.getdocument(this.organizationId).subscribe({
      next: (value: any) => {
        this.documentlist = value;
        this.cdr.detectChanges();
      },
      error: (err) => {
      }
    });
  }

  deleteDocument(id: any , identification_name: string) {
    const options:SweetAlertOptions = {
      title: `Are you sure you want to delete ${identification_name} document?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      confirmButtonColor: '#FF0000',
      cancelButtonText: 'No'
    };

    this.alert.showAlert(options).then((result: { isConfirmed: any; }) => {  
      if (result.isConfirmed) {
        this.organizationService.deleteDocument(id).subscribe((data) => {
          const options:SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title: `Document deleted successfully`,
          };
          this.alert.showAlert(options);
          this.getdocument();
        });
      }
    });
  }
 
  downloadfile(fileUrl: any) {
    const newFileName = fileUrl.split('/')[-1];
    const link = document.createElement('a');
    link.href = fileUrl;
    link.target = '_blank';
    link.download = newFileName;
    link.click();
  }
  handleFileUpload(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const maxSizeInBytes = 2 * 1024 * 1024;
      if (file.size > maxSizeInBytes) {
        const fileSizeInMB = (file.size / (1024 * 1024)).toFixed(2);
        const errorMessage = `The specified file ${file.name} could not be uploaded. This file is ${fileSizeInMB} MB, exceeding the maximum file size of 2 MB.`;
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'error',
          timer: 10000,
          title: errorMessage
        };
        this.alert.showAlert(options);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        this.identificationBase64String = reader.result;
        this.documentForm.get('identification_file')?.setValue(reader.result);
        this.fileUploadedSuccessfully = !!this.documentForm.value.identification_file;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }
  

  ngOnDestroy() {
    this.userSubscribe?.unsubscribe();
  }
}
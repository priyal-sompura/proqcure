import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ModalComponent, ModalConfig } from 'src/app/proqcure/partials';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../common/services/alert.service';
import { ProjectService } from '../common/services/project.service';
import { OrganizationService } from '../common/services/organization.service';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';



@Component({
  selector: 'app-projects',
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent implements OnInit {
  modalConfig: ModalConfig = {
    modalTitle: 'Add Project',
    dismissButtonLabel: 'Submit',
    closeButtonLabel: 'Cancel',
    hideDismissButton: () => this.isHideSubmitButton(),
    onDismiss: () => this.submit()
  };
  @ViewChild('modal') private modalComponent: ModalComponent;

  currentOrgId = Number(localStorage.getItem('Org_Id'));
  projectForm: FormGroup;
  searchText: any;
  isDescendingId: any;
  isDescending: boolean = false;
  statusApproval: boolean = false;
  isCreateToggle: boolean = false;
  isView: boolean = false;
  codereadonly: boolean = false;
  isEdit: any;
  projects: any;
  overlay = false;
  nextPage: any;
  previousPage: any;
  offset: any;
  p: any = 1;
  page: any = 1;
  limit: any;
  projectId: Number;
  success: boolean = false;
  projectFormError: any;
  allocatematerial: boolean = false;
  editId: any;
  userSubscribe: any;
  userAccess: any;
  formGroup: FormGroup;
  isDisabled = true;


  paginationConfig = {
    onPageChangeEvent: (event: any) => this.pageChange(event),
    onPaginationText: () => this.getPaginationText()
  }

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    private projectservice: ProjectService,
    private OrganizationService: OrganizationService
  ) {
  }

  ngOnInit() {
    this.initForm();
    this.getProjects();
    this.userSubscribe = this.OrganizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    });
  }

  initForm() {
    this.projectForm = this.fb.group({
      organization: [this.currentOrgId, [Validators.required]],
      name: new FormControl(null, Validators.required),
      code: new FormControl(null, Validators.required),
      total_estimated_cost: new FormControl(null, [Validators.required, Validators.min(1)]),
      details: new FormControl(null, Validators.required),
      site_address: new FormControl(null, Validators.required),
      allocate_material: new FormControl(null),
      parent_project: new FormControl(null)
    });
    this.projectForm.get('name')?.valueChanges.subscribe({
      next:(value:any)=> {
        this.projectFormError = false;
      },
  });
  this.projectForm.get('code')?.valueChanges.subscribe({
    next:(value:any)=> {
      this.projectFormError = false;
    },
});
  }

  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.projects.count ? this.limit * event : this.projects.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.projects.count ? this.limit * (event - 1) : this.projects.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.projects.count ? this.limit * (event - 1) : this.projects.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.projects.count ? this.limit * (event) : this.projects.count;
    }
    this.page = event;
    return true;
  }

  getPagination(url: any) {
    if (url) {
      this.OrganizationService.getPagination(url).subscribe({
        next: (value: any) => {
          this.projects = value;
          this.nextPage = value.next;
          this.previousPage = value.previous;
          this.cdr.detectChanges();
        },
      })
    }
  }
  getPaginationText(): string {
    const totalEntries = this.projects?.count;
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
  toggleSorting(Id: any) {
    if (this.isDescendingId != Id) {
      this.isDescending = true;
    } else {
      this.isDescending = !this.isDescending;
    }
    this.isDescendingId = Id;
    setTimeout(() => {
      this.statusApproval = true
    }, 200);
  }

  toggleSortingChild(childId: any) {
    const shortingchild = this.projects?.results.find((a: any) => a.children?.some((c: any) => c.id === childId));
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

  async openprojectmodal(project?: any, parentProjectId?: any, isViewOnly: boolean = false, projectData?: any) {
    this.projectForm.reset();
      this.modalConfig.modalTitle = project ? project.name : 'Add Project';

    if (project) {
      this.projectForm.get('site_address')?.setValue(project.site_address);
      this.projectForm.get('allocate_material')?.setValue(project.allocate_material);
    }
      this.projectFormError = null;
    this.isEdit = false;
    this.isView = isViewOnly;
    this.codereadonly = isViewOnly;
    if (projectData) {
      this.isEdit = !isViewOnly;
      this.codereadonly = true;
      this.projectId = projectData.id;
      this.projectForm.patchValue(projectData);
    }
      if (parentProjectId) {
      this.projectForm.get('parent_project')?.setValue(parentProjectId);
    }
      const parentProject = this.projects?.results.find((proj: any) => proj.id === parentProjectId);
    if (parentProject && !parentProject.allocate_material) {
      this.projectForm.get('allocate_material')?.setValue(false);
      this.projectForm.get('allocate_material')?.disable();
    } else if (!isViewOnly) {
      this.projectForm.get('allocate_material')?.enable();
    }
      if (isViewOnly) {
      this.projectForm.get('allocate_material')?.disable();
    }
    if (project) {
      this.projectForm.get('total_estimated_cost')?.setValue(project.total_estimated_cost.toFixed(2));
    }

    await this.modalComponent.open();
  }

  isHideSubmitButton() {
    return this.isView;
  }

  getProjects() {
    this.OrganizationService.setSearchText('reset')
    this.projectservice.getProjects().subscribe((data: any) => {
      this.projects = data;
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

  createProjects(body: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.projectservice.createProjects(body).subscribe({
        next: (value) => {
          this.success = true;
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title:this.projectForm.get("parent_project")?.value
                  ? `Sub Project Created successfully`
                  :'Project Created successfully'
          };
          this.alert.showAlert(options)
          this.getProjects();
          resolve();
        },
        error: (err) => {
          this.success = false;
          this.projectFormError = err.error;
          this.cdr.detectChanges();
          reject(err);
        },
      });
    });
  }

  updateProject(body: any, id: any): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.projectservice.updateProjects(body, id).subscribe({
        next: (value) => {
          this.success = true;
          this.getProjects();
          const options: SweetAlertOptions = {
            toast: true,
            position: 'top',
            showConfirmButton: false,
            icon: 'success',
            timer: 5000,
            title:this.projectForm.get("parent_project")?.value
                  ? `Sub Project Created successfully`
                  :'Project Updated successfully'
          };
          this.alert.showAlert(options)
          resolve();
        }, error: (err) => {
          this.success = false;
          this.projectFormError = err.error;
          this.cdr.detectChanges();
        },
      });
    });
  }

  async submit() {
    this.projectForm.get('organization')?.setValue(this.currentOrgId);
    if (this.projectForm.get("allocate_material")?.value === null) {
      this.projectForm.get("allocate_material")?.setValue(false);
    }
    if (this.projectForm.status == "VALID") {
      if (this.isEdit) {
        await this.updateProject(this.projectForm.value, this.projectId);
      } else {
        await this.createProjects(this.projectForm.value);
      }
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'success',
        timer: 5000,
        title: this.projectForm.get("parent_project")?.value
              ? `Sub Project ${this.isEdit ? 'updated' : 'created'} successfully`
              : `Project ${this.isEdit ? 'updated' : 'created'} successfully`
        };
      if (this.success) {
        this.alert.showAlert(options)
      }
      return this.success;
    }
        else {
      this.projectForm.markAllAsTouched();
    }
    this.cdr.detectChanges();
    return false;

  }

  search(searchComponent: SearchComponent) {
    this.searchText = searchComponent.searchText;
    this.projectservice.getProjects(this.searchText).subscribe(
      (response: any) => {
        this.projects = response;
        this.page = 1;
        this.offset = 0;
        if (response?.next) {
          const queryString = response.next.split('?')[1];
          const queryParams = new URLSearchParams(queryString);
          this.limit = queryParams.get('limit') ?? (response.count < 20 ? response.count : 20);
          this.nextPage = response.next;
          this.previousPage = response.previous;
        } else {
          this.limit = response.count < 20 ? response.count : 20;
          this.nextPage = null;
          this.previousPage = null;
        }
        this.cdr.detectChanges();
      },
      (error) => {
      }
    );
  }

}

import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { OrganizationService } from '../../common/services/organization.service';
import { SetUpService } from '../../common/services/set-up.service';
import { RoleService } from '../../common/services/role.service';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';
import { PaginationService } from '../../common/services/pagination.service';

@Component({
  selector: 'app-accessibility',
  templateUrl: './accessibility.component.html',
  styleUrls: ['./accessibility.component.scss']
})
export class AccessibilityComponent implements OnInit, OnDestroy {
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  isEdit: boolean = false;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.pageChange(event),
    onPaginationText: () => this.getPaginationText()
  }
  roleForm: FormGroup;
  roles: any;
  roleId: any;
  p: any = 1;
  itemsPerPage: any = 10;
  selectedTabId: number = 1;
  orgSubscribe: any;
  navItem: string = '';
  listTable: boolean = true;
  permissionTable: boolean = false;
  isView: boolean;
  userAccess: any;
  userSubscribe: any;
  searchText: string;
  isDescending: boolean = false;
  artifacts: any;
  isDescendingId: any;
  nextPage: any;
  previousPage: any;
  offset: any;
  page: any = 1;
  limit: any;
  roleArtifactMappings: any;
  flatRoleArtifactMappings: any;
  organizationData: any;

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    private roleService: RoleService,
    private organizationService: OrganizationService,
    private setUpService: SetUpService,
    private paginationService:PaginationService

  ) {
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.ngOnInit();
    });
  }

  ngOnInit() {
    this.initForm();
    this.getRoles();
    this.getArtifacts();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    })
  }

  initForm() {
    this.roleForm = this.fb.group({
      organization: new FormControl(this.currentOrgId, Validators.required),
      name: new FormControl(null, Validators.required),
      parent: new FormControl(null),
    });
  }

  getRoles() {
    this.roleService.getRoleList().subscribe((data) => {
      this.roles = data;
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
    });
  }

  search(searchComponent:SearchComponent) {
    this.searchText=searchComponent.searchText
    this.paginationService.resetPagination()
    this.roleService.getRolebySearch(this.searchText).subscribe(
      (response) => {
        this.roles = response;
        if (response?.next) {
          const queryString = response.next?.split('?')[1];
          const queryParams = new URLSearchParams(queryString);
          this.limit = queryParams.get('limit') ?? (response.count < 10 ? response.count : 10);
          this.offset = queryParams.get('offset');
          this.nextPage = response.next;
          this.previousPage = response.previous;
        } else {
          this.limit = (response.count < 10 ? response.count : 10)
        }
        this.cdr.detectChanges();
      },
      (error) => {
      }
    );
  }

  toggleSorting(artifactId: any) {
    if (this.isDescendingId != artifactId) {
      this.isDescending = true;
    } else {
      this.isDescending = !this.isDescending;
    }
    this.isDescendingId = artifactId;
  }

  getArtifacts() {
    let organization: any = localStorage.getItem('organization')
    this.organizationData = JSON.parse(organization)
    this.roleService.getArtifacts(this.organizationData.type).subscribe((data) => {
      this.artifacts = data.artifacts;
      this.cdr.detectChanges()
    });
  }

  getRoleArtifactMapping() {
    this.roleService.getRoleRetrieve(this.roleId, `product_id=${this.organizationData.type}`).subscribe((data) => {
      const roleArtifacts = data.data.artifacts;
      for (var i = 0; i < roleArtifacts.length; i++) {
        let artifact = roleArtifacts[i];
        let index = this.artifacts.findIndex((item: any) => item.id == artifact.id);
        this.artifacts[index]['is_read'] = artifact?.is_read ? artifact?.is_read != null && artifact?.is_read != undefined : false;
        this.artifacts[index]['is_create'] = artifact?.is_create ? artifact?.is_create != null && artifact?.is_create != undefined : false;
        this.artifacts[index]['is_update'] = artifact?.is_update ? artifact?.is_update != null && artifact?.is_update != undefined : false;
        this.artifacts[index]['is_delete'] = artifact?.is_delete ? artifact?.is_delete != null && artifact?.is_delete != undefined : false;
        if (this.artifacts[index].children && artifact?.children) {
          for (var j = 0; j < this.artifacts[index].children.length; j++) {
            let child = this.artifacts[index].children[j];
            let childIndex = artifact?.children.findIndex((item: any) => item.id == child.id);
            const childArtifact = artifact?.children[childIndex];
            if (childArtifact) {
              this.artifacts[index].children[j]['is_read'] = childArtifact.is_read ? childArtifact.is_read != null && childArtifact.is_read != undefined : false;
              this.artifacts[index].children[j]['is_create'] = childArtifact.is_create ? childArtifact.is_create != null && childArtifact.is_create != undefined : false;
              this.artifacts[index].children[j]['is_update'] = childArtifact.is_update ? childArtifact.is_update != null && childArtifact.is_update != undefined : false;
              this.artifacts[index].children[j]['is_delete'] = childArtifact.is_delete ? childArtifact.is_delete != null && childArtifact.is_delete != undefined : false;
            }
          }
        }
      }
      this.cdr.detectChanges();
    });
  }

  selectTab(type: any) {
    // this.selectedTabId = type.id
    if (this.navItem == '' || type == '') {
      this.listTable = true;
      this.permissionTable = false
      this.navItem = '';
    } else if (this.navItem == 'Create Role' || type == 'Create Role' || this.navItem == 'Update Role' || type == 'Update Role') {
      this.listTable = false;
      this.permissionTable = true;
      this.navItem = 'Create Role';
    }
  }

  async openModal(role: any = null, view: boolean = false) {
    this.roleForm.reset();
    this.isView = view;
    this.cdr.detectChanges()
    if (role) {
      this.isEdit = true;
      this.roleId = role.id;
      this.roleForm.patchValue(role);
      this.getRoleArtifactMapping();
      this.navItem = 'Update Role';
      this.selectTab(this.navItem);
    } else {
      this.navItem = 'Create Role'
      this.isEdit = false;
      this.getArtifacts();
      this.selectTab(this.navItem)
    }
  }

  createUpdateRoleArtifactsMapping(roleId: any) {
    let body: any = {};
    body.artifacts = this.artifacts;
    body.role_id = roleId;
    this.roleService.createUpdateRoleArtifactsMapping(body).subscribe((data) => {
    });
  }

  createRole(body: any) {
    this.roleService.createRole(body).subscribe((data) => {
      this.createUpdateRoleArtifactsMapping(data.id);
      this.getRoles();
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'success',
        timer: 5000,
        title: 'Role created successfully'
      };
      this.alert.showAlert(options)
    });
  }

  updateRole(roleId: any, body: any) {
    this.roleService.updateRole(roleId, body).subscribe((data) => {
      this.createUpdateRoleArtifactsMapping(data.id);
      this.getRoles();
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'success',
        timer: 5000,
        title: 'Role updated successfully'
      };
      this.alert.showAlert(options)
    });
  }

  delete(role: any) {
    const options: SweetAlertOptions = {
      title: `Are you sure you want to delete ${role.name}-Role`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    };
    this.alert.showAlert(options).then(result => {
      if (result.isConfirmed) {
        this.roleService.deleteRole(role.id).subscribe({
          next: (value) => {
            this.getRoles();
            const options: SweetAlertOptions = {
              toast: true,
              position: 'top',
              showConfirmButton: false,
              icon: 'success',
              timer: 5000,
              title: `${role.name}-Role deleted successfully`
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

  submit() {
    this.roleForm.get('organization')?.setValue(this.currentOrgId);
    if (this.roleForm.status == "VALID") {
      if (this.isEdit) {
        this.updateRole(this.roleId, this.roleForm.value);
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'success',
          timer: 5000,
          title: 'Role updated successfully'
        };
      } else {
        this.createRole(this.roleForm.value);
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'success',
          timer: 5000,
          title: 'Role created successfully'
        };
        this.alert.showAlert(options);
      }
      this.navItem = '';
      this.selectTab(this.navItem)
      return true;
    } else {
      this.roleForm.markAllAsTouched();
      return false;
    }
  }

  isChecked(artifact: any, action: any, child: any = null, grandchild: any = null) {
    if (grandchild) {
      return grandchild[action];
    } else if (child) {
      return child[action];
    } else {
      return artifact[action];
    }
  }

  toggleSortingChild(childId: any) {
    const artifact = this.artifacts.find((a: any) => a.children?.some((c: any) => c.id === childId));
    if (artifact) {
      const child = artifact.children.find((c: any) => c.id === childId);
      if (child) {
        child.isDescending = child.isDescendingId !== childId || !child.isDescending;
        child.isDescendingId = childId;
      }
    }
  }

  setArtifactMapping(artifact: any, action: any, event: any, child: any = null, grandchild: any = null) {
    if (grandchild) {
      this.toggleArtifactAction(grandchild, action, event);
      this.checkParentState(child, action, event);
      this.checkParentState(artifact, action, event);
    } else if (child) {
      this.toggleArtifactAction(child, action, event);
      this.checkParentState(artifact, action, event);
    } else {
      this.toggleArtifactAction(artifact, action, event);
      this.updateChildrenState(artifact, action, event);
    }
    if (event.target.checked) {
      if (grandchild) {
        this.ensureParentChecked(child, action);
        this.ensureParentChecked(artifact, action);
      } else if (child) {
        this.ensureParentChecked(artifact, action);
      }
    }
  }

  ensureParentChecked(parent: any, action: any) {
    if (['is_create', 'is_update', 'is_delete'].includes(action)) {
      parent['is_read'] = true;
    }

    parent[action] = true;
  }

  toggleArtifactAction(artifact: any, action: any, event: any) {
    const isChecked = event.target.checked;

    if (action === 'is_read' && !isChecked) {
      artifact['is_create'] = false;
      artifact['is_update'] = false;
      artifact['is_delete'] = false;
    } else if (['is_create', 'is_update', 'is_delete'].includes(action) && isChecked) {
      artifact['is_read'] = true;
    }
    artifact[action] = isChecked;
  }

  updateChildrenState(artifact: any, action: any, event: any) {
    if (artifact.children) {
      artifact.children.forEach((child: any) => {
        this.toggleArtifactAction(child, action, event);
        this.updateChildrenState(child, action, event);
      });
    }
  }
  

  checkParentState(parent: any, action: any, event: any) {
    
    if (!parent.children) return;
    const allChildrenUnchecked = parent.children.every((child: any) => !child[action]);
    
    if (allChildrenUnchecked) {
      parent[action] = false;
      if (action === 'is_read') {
        parent['is_create'] = false;
        parent['is_update'] = false;
        parent['is_delete'] = false;
        }
      } else {
        parent[action] = true;
    }
}


  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.roles.count ? this.limit * event : this.roles.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.roles.count ? this.limit * (event - 1) : this.roles.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    } else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.roles.count ? this.limit * (event - 1) : this.roles.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.roles.count ? this.limit * (event) : this.roles.count;
    }
    this.page = event;
    return true;
  }

  getPaginationText(): string {
    const totalEntries = this.roles?.count;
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
          this.roles = value;
          this.nextPage = value.next;
          this.previousPage = value.previous;
          this.cdr.detectChanges();
        },
      })
    }
  }

  ngOnDestroy() {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }
}
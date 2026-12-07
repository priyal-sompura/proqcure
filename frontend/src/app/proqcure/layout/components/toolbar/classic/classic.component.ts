import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { LayoutService } from '../../../core/layout.service';
import { Router } from '@angular/router';
import { RoleService } from 'src/app/modules/common/services/role.service';
import { OrganizationService } from 'src/app/modules/common/services/organization.service';
import { environment } from 'src/environments/environment';


@Component({
  selector: 'app-classic',
  templateUrl: './classic.component.html',
  styleUrls: ['./classic.component.scss'],
})
export class ClassicComponent implements OnInit, OnDestroy {
  private unsubscribe: Subscription[] = [];
  appToolbarPrimaryButton: boolean;
  appToolbarPrimaryButtonLabel: string = '';
  appToolbarPrimaryButtonUrl: string = '';
  appToolbarPrimaryButtonModal: string = '';
  appToolbarSecondaryButton: boolean;
  appToolbarFixedDesktop: boolean;
  appToolbarSecondaryButtonLabel: string = '';
  appToolbarSecondaryButtonUrl: string = '';
  appToolbarSecondaryButtonModal: string = '';
  appToolbarFilterButton: boolean;
  appToolbarDaterangepickerButton: boolean;
  secondaryButtonClass: string = '';
  filterButtonClass: string = '';
  daterangepickerButtonClass: string = '';
  type: any;
  toggleActiveCustomer: any;
  toggleActiveSupplier: any;
  isDisabledCustomer = false;
  isDisabledSupplier = false;
  companyData: any;
  home: boolean;

  constructor(
    private layout: LayoutService,
    private router: Router,
    private role: RoleService,
    private cdr: ChangeDetectorRef,
    private organization: OrganizationService
  ) {
    this.organization.getType().subscribe({
      next: (value) => {
        this.type = value
      },
    })
    this.organization.getActive().subscribe({
      next: (value) => {
        if (value) {
          this.home = true
        }
      },
    })
  }

  ngOnInit(): void {
    if (window.location.host.startsWith(environment.appName) && window.location.pathname == '/home') {
      // this.appToolbarFilterButton = false;
      // this.appToolbarDaterangepickerButton = false;
      this.home = false;

    } else {
      this.home = true
      this.type = localStorage.getItem("type");
      this.updateProps();
      this.getCompanyList();
      const subscr = this.layout.layoutConfigSubject
        .asObservable()
        .subscribe(() => {
          this.updateProps();
        });
      this.unsubscribe.push(subscr);
    }
  }
  isHomePage(): boolean {
    return this.router.url === '/home';
  }
  isHorizontalPage(): boolean {
    const item: any = localStorage.getItem(`${environment.appVersion}-${environment.USERDATA_KEY}`);
    let currentUser = JSON.parse(item)
    return this.router.url === '/organization/add' || !currentUser.is_member_create;
  }

  updateProps() {
    this.appToolbarPrimaryButton = this.layout.getProp(
      'app.toolbar.primaryButton'
    ) as boolean;
    this.appToolbarPrimaryButtonLabel = this.layout.getProp(
      'app.toolbar.primaryButtonLabel'
    ) as string;
    this.appToolbarPrimaryButtonUrl = this.layout.getProp(
      'app.toolbar.primaryButtonUrl'
    ) as string;
    this.appToolbarPrimaryButtonModal = this.layout.getProp(
      'app.toolbar.primaryButtonModal'
    ) as string;
    this.appToolbarSecondaryButton = this.layout.getProp(
      'app.toolbar.secondaryButton'
    ) as boolean;
    this.secondaryButtonClass = this.appToolbarFixedDesktop
      ? 'btn-light'
      : 'bg-body btn-color-gray-700 btn-active-color-primary';
    this.appToolbarFixedDesktop = this.layout.getProp(
      'appToolbarFixedDesktop'
    ) as boolean;
    this.appToolbarSecondaryButtonLabel = this.layout.getProp(
      'appToolbarSecondaryButtonLabel'
    ) as string;
    this.appToolbarSecondaryButtonUrl = this.layout.getProp(
      'appToolbarSecondaryButtonUrl'
    ) as string;
    this.appToolbarSecondaryButtonModal = this.layout.getProp(
      'appToolbarSecondaryButtonModal'
    ) as string;
    this.appToolbarFilterButton = this.layout.getProp(
      'appToolbarFilterButton'
    ) as boolean;
    this.appToolbarDaterangepickerButton = this.layout.getProp(
      'appToolbarDaterangepickerButton'
    ) as boolean;
    this.filterButtonClass = this.appToolbarFixedDesktop
      ? 'btn-light'
      : 'bg-body btn-color-gray-600 btn-active-color-primary';
    this.daterangepickerButtonClass = this.appToolbarFixedDesktop
      ? 'btn-light'
      : 'bg-body btn-color-gray-700 btn-active-color-primary';
  }

  ngOnDestroy() {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }

  getCompanyList() {
    this.organization.getCompanyList().subscribe((val: any) => {
      this.companyData = val.results;
    })
  }

  getArtifacts(event:any){
    let productId = event.target.innerText === "Customer" ? 1 : 2;
    if(this.companyData.length === 1){
      localStorage.setItem("Org_created_from","toggle")
      if(this.companyData[0].type !== productId){
        this.router.navigate(['organization/add'], { queryParams: { type: productId } })
      }
    }
    else{
      localStorage.setItem("type",String(productId));
      this.organization.setType(productId)
      this.companyData.forEach((elem:any)=>{
        if(elem.type === productId){
          localStorage.setItem('organization', JSON.stringify(elem));
          this.router.navigate(['dashboard']);
        }
      })
      this.role.getArtifacts(productId).subscribe((res:any) =>
      {
        localStorage.setItem('artiFacts',JSON.stringify(res.artifacts));
        this.router.navigate(['dashboard']);
        location.reload();
        this.cdr.detectChanges();
      })
    }
  }
}
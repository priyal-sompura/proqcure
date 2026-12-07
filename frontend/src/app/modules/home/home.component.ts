import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
// import { JobService } from '../common/services/Job.service';
import { environment } from 'src/environments/environment';
import { OrganizationHandlerUtil } from 'src/app/proqcure/kt/_utils/organizationUtil';
import { AuthService } from '../auth';
import { OrganizationService } from '../common/services/organization.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent implements OnInit {
  listOrg: any;
  isHomePage = true;
  organization:any;
  orgItem: any;

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
    private organizationService: OrganizationService,
    private route: ActivatedRoute,
    private auth: AuthService,
  ) { }

  ngOnInit() {
    this.companyList();
    if (!window.location.host.startsWith(environment.appName)) {
      this.router.navigate(['/dashboard']);
    } else {
      const queryParams = this.route.snapshot.queryParams;
      const shouldLogout = queryParams.logout == 'yes';
      if (shouldLogout) {
        this.logout();
      } 
      // else {
      //   this.orgList();
      // }
    }
    
    const item:any = localStorage.getItem(`${environment.appVersion}-${environment.USERDATA_KEY}`);
    this.orgItem = JSON.parse(item) 
  }

  // orgList() {
  //   this.jobService.getOrg(true).subscribe((val) => {
  //     this.listOrg = val.results;
  //     this.cdr.detectChanges();
  //   });
  // }

  companyList() {
    this.organizationService.getCompanyList().subscribe({
      next: res =>{
        this.organization = res.results;
        if(this.organization?.length === 1){
          localStorage.setItem('Org_Id',this.organization[0].organization)
        }
        this.cdr.detectChanges();
      }
    })
  }
  logout() {
    this.auth.logout();
    localStorage.clear();
    document.location.reload();
  }

  redirect() {
    localStorage.removeItem("Org_created_from")
    this.router.navigateByUrl('organization/add');
  }

  goToOrgWorkSpace(org: any) {
    let workAddressFlag = false;
    if (org?.work_address?.address) {
      workAddressFlag = true;
    }
    this.organizationService.setOrgWorkAddress(workAddressFlag);
    localStorage.removeItem("Org_created_from")
    if (org.member_id == null) {
      this.router.navigateByUrl(`organization/add?id=${org.organization}`);
    } else {
      localStorage.setItem('Org_Id',org.organization);
      if(!org.user_role){
        org.user_role = "ADMIN";
      }
      localStorage.setItem('organization', JSON.stringify(org));
      localStorage.setItem("type",String(org.type));
      this.organizationService.setType(org.type)
      // this.router.navigate(['/dashboard']);
      this.organizationService.setActive(true)
      OrganizationHandlerUtil.goToOrgWorkSpace(org.organization, 'app', '_self');
    }
  }
}

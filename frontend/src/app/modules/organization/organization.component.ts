import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { OrganizationService } from '../common/services/organization.service';
import { Router } from '@angular/router';
import { first } from 'rxjs';
import { RoutingUtil } from 'src/app/proqcure/kt/_utils/routingUtils';


@Component({
  selector: 'app-organization',
  templateUrl: './organization.component.html',
  styleUrls: ['./organization.component.scss']
})
export class OrganizationComponent implements OnInit, OnDestroy {
  organizations: any;
  test: any;
  geColor: any;
  productId: any;
  userAccess: any;
  userSubscribe: any;
  orgSubscribe: any;

  letters = '0123456789ABCDEF';
  shortNameGenerated: boolean = false;
  bgColor: any = '';
  urlName: any;
  navItem: any = [];
  constructor(
    private organizationService: OrganizationService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private routingutil: RoutingUtil
  ) { }

  ngOnInit() {
    this.geColor = this.getRandomColor();
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.org();
    });
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    })
    let data: any = localStorage.getItem('artiFacts');
    let value = JSON.parse(data)
    let obj = value.filter((item: any) => item.name == "Organization")
    this.extractChildren(obj);
  }
  extractChildren(modules: any[]): void {
    modules.forEach((module) => {
      if (module.children) {
        module.children.forEach((child: any) => {
          this.navItem.push({ name: child.name, path: child.slug });
        });
      }
    });
  }

  isNameIncludedInPath(path: string, name: string): boolean {
      if (path.toLowerCase().includes(name.toLowerCase())) {
        return true;
      }
    return false;
  }
  ngDoCheck() {
    this.productId = Number(localStorage.getItem('Org_Id'));
    let organizationExist = localStorage.getItem('organization');
    let module: any = localStorage.getItem('module');
    this.urlName = JSON.parse(module).childName.toLowerCase();
    if (organizationExist) {
      this.organizations = JSON.parse(organizationExist);
    } else {
      this.org();
    }
  }

  getOrganizations() {
    this.organizationService.getOrganizations(true).subscribe((data) => {
      // this.organizations = data;
      this.cdr.detectChanges();
    });
  }

  org() {
    // this.productId = Number(localStorage.getItem('Org_Id'));
    // this.organizationService.retrieveOrganizations(this.productId).subscribe((data) => {
    //   this.organizations = data;
    //   localStorage.setItem('organization', JSON.stringify(this.organizations));
    //   this.cdr.detectChanges();
    // });
  }

  getShortName(orgName: any) {
    if (orgName.split(' ').length > 1) {
      return `${orgName?.[0]}${orgName?.[0]}`;
    }
    return `${orgName?.[0]}`;
  }

  getRandomColor() {
    if (!this.shortNameGenerated) {
      let color = '#';
      for (var i = 0; i < 6; i++) {
        color += this.letters[Math.floor(Math.random() * 16)];
      }
      this.bgColor = color;
      this.shortNameGenerated = true;
      return color;
    }
    return this.shortNameGenerated;
  }

  navigate(first: any) {
    this.urlName = first;
    const url = `${first?.toLowerCase()}`
    this.router.navigateByUrl(`/organization/${this.productId}/${url}`)
    setTimeout(() => {
      this.routingutil.filterArrayBySlug();
    }, 100)
  }

  ngOnDestroy() {
    this.orgSubscribe.unsubscribe();
    this.userSubscribe.unsubscribe();
  }
}
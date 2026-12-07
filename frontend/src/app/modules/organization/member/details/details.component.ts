import { ChangeDetectorRef, Component, ViewChild, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ModalComponent } from 'src/app/proqcure/partials';
import { SweetAlertOptions } from 'sweetalert2';
import { OrganizationService } from 'src/app/modules/common/services/organization.service';
import { AlertService } from 'src/app/modules/common/services/alert.service';

@Component({
  selector: 'app-details',
  templateUrl: './details.component.html',
})
export class DetailsComponent implements OnInit {
  candidateId: any;
  userSubscribe: any;
  loginFormError: any;
  isView: boolean = false;
  isEdit: boolean = false;
  geColor: any;
  userAccess: any;
  currentOrgId = Number(localStorage.getItem('Org_Id'));

  @ViewChild('modal') private modalComponent: ModalComponent;
  navItem = [
    {
      name: 'Personal',
      path: 'personal'
    },
    {
      name: 'Work',
      path: 'work'
    },
  ]
  candidatedata: any;
  letters = '0123456789ABCDEF';
  filtercolor: boolean = false;
  roleId: any;
  url: string;
  memberID: any;
  memberId: any;
  memberForm: any;
  success: boolean;
  templatelist: any;
  newtemplatelist: any;
  overlay = false;
  personalId: any;
  selectedMemberReason: any;
  isAccessFromMyProfile: boolean = false;
  isExitData: boolean = false;
  path: any;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private alert: AlertService,
    private organizationService: OrganizationService,
    private organizationMember: OrganizationService,
    private cdr: ChangeDetectorRef,
  ) {
    this.userSubscribe = this.organizationMember.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    })
    let data: any = localStorage.getItem(`organization`);
    let value = JSON.parse(data)
    // let obj = value.products.filter((item: any) => item == "HRMS")
    // this.path = obj[0]
  }

  showLink(path: string): boolean {
    if (this.path === 'HRMS') {
      return true
    } else {
      return path === 'Personal' || path === 'Work';
    }
  }


  ngOnInit() {
    this.geColor = this.getRandomColor();
    let organization: any = localStorage.getItem('organization');    
    organization = JSON.parse(organization);
    this.roleId = organization?.user_role;
    const userProfileId = Number(this.router.url?.split('userProfile/')[1]?.split('/')[0]);
    if (userProfileId) {
      this.candidateId = Number(this.router.url.split('userProfile/')[1].split('/')[0]);
      this.isAccessFromMyProfile = true;
      this.userProfile();
      this.url = 'userProfile'
    } else {
      // if (this.userAccess?.is_read || this.userAccess?.is_update) {
        this.candidateId = Number(this.router.url.split('member/')[1].split('/')[0]);
        this.isAccessFromMyProfile = false;
        this.retrieveCandidate();
        this.url = 'member'
      // } 
      // else {
      //   this.isAccessFromMyProfile = false;
      //   this.router.navigate(['dashboard'])
      // }
    }
    this.memberForm = this.fb.group({
      organization: [this.currentOrgId],
      member: ['', [Validators.required]],
      reason: ['', [Validators.required]],
      pip_template: ['', [Validators.required]],
      improvement_plan: ['', [Validators.required]],
      start_date: ['', [Validators.required]],
      end_date: ['', [Validators.required]]
    });
  }

  userProfile() {
    this.organizationMember.getProfile().subscribe({
      next: (value) => {
        this.candidatedata = value
        if (!this.candidatedata.is_on_boarding_data) {
          const index = this.navItem.findIndex(item => item.name === 'On-Boarding' && item.path === 'task');
          if (index !== -1) {
            this.navItem.splice(index, 1);
          }
        }
        this.cdr.detectChanges();
      }, error(err) {
      },
    })
  }

  retrieveCandidate() {
    this.candidateId = Number(this.router.url.split('member/')[1].split('/')[0]);
    this.organizationMember.retrieveMember(this.candidateId).subscribe((data) => {
      this.candidatedata = data;
      if (!this.candidatedata.is_pip_data) {
        const index = this.navItem.findIndex(item => item.name === 'PIP' && item.path === 'pip');
        if (index !== -1) {
          this.navItem.splice(index, 1);
        }
      }
      if (!this.candidatedata.is_on_boarding_data) {
        const index = this.navItem.findIndex(item => item.name === 'On-Boarding' && item.path === 'task');
        if (index !== -1) {
          this.navItem.splice(index, 1);
        }
      }
      this.cdr.detectChanges();
    });
  }

  getRandomColor() {
    let color = '#';
    for (var i = 0; i < 6; i++) {
      color += this.letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  getShortName(firstName: any, lastName: any) {
    return `${firstName?.[0]}${lastName?.[0]}`;
  }

  ngOnDestroy() {
    this.userSubscribe.unsubscribe();
  }

  isHideSubmitButton() {
    if (this.isAccessFromMyProfile && this.candidatedata.is_exit_data) {
      return true;
    }
    return false;
  }
}

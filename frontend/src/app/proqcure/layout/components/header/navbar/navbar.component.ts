import { DOCUMENT } from '@angular/common';
import { Component, Inject, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthHTTPService } from 'src/app/modules/auth/services/auth-http/auth-http.service';
import { environment } from 'src/environments/environment';


@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent implements OnInit {
  @Input() appHeaderDefaulMenuDisplay: boolean;
  @Input() isRtl: boolean;

  itemClass: string = 'ms-1 ms-lg-3';
  btnClass: string = 'btn btn-icon btn-custom btn-icon-muted btn-active-light btn-active-color-primary w-35px h-35px w-md-40px h-md-40px';
  userAvatarClass: string = 'symbol-35px symbol-md-40px';
  btnIconClass: string = 'fs-2 fs-md-1';
  fullScreenElem: any;
  fullScreenElemClicked: boolean = false;
  organization: any;
  letters = '0123456789ABCDEF';
  geColor: string;
  meValue: any;

  constructor(private router: Router,
    @Inject(DOCUMENT) private document: any,
    private authHttpService: AuthHTTPService) { }

  ngOnInit(): void { 
    this.fullScreenElem = document.documentElement
    let org: any = localStorage.getItem('organization');
    this.organization = JSON.parse(org);
    if(this.organization == null){
      let org:any = localStorage.getItem(`${environment.appVersion}-${environment.USERDATA_KEY}`);
      this.organization = JSON.parse(org);
    }
    this.getMe();
    this.geColor = this.getRandomColor() 
  }

  getRandomColor() {
    let color = '#';
    for (var i = 0; i < 6; i++) {
      color += this.letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }
  getMe() {
    this.authHttpService.getMe().subscribe({
      next: (value: any) => {
        this.meValue = value;
      },
      error: (error: any) => {
       
      },

    });
  }
  getShortName(firstName:any) {
    return `${this.meValue?.first_name?.[0]}${this.meValue?.last_name?.[0]}`;
  }
  isHomePage(): boolean {
    return this.router.url === '/home';
  }
  isHorizontalPage(): boolean {
    const item:any = localStorage.getItem(`${environment.appVersion}-${environment.USERDATA_KEY}`);
    let currentUser = JSON.parse(item)
    return this.router.url === '/organization/add' || !currentUser.is_member_create;
  }

  toggleFullScreenMode() {
    this.fullScreenElemClicked = !this.fullScreenElemClicked;

    if (this.fullScreenElemClicked) {
      this.openFullscreen();
    } else {
      this.closeFullscreen();
    }
  }

  openFullscreen() {
    if (this.fullScreenElem.requestFullscreen) {
      this.fullScreenElem.requestFullscreen();
    } else if (this.fullScreenElem.mozRequestFullScreen) {
      /* Firefox */
      this.fullScreenElem.mozRequestFullScreen();
    } else if (this.fullScreenElem.webkitRequestFullscreen) {
      /* Chrome, Safari and Opera */
      this.fullScreenElem.webkitRequestFullscreen();
    } else if (this.fullScreenElem.msRequestFullscreen) {
      /* IE/Edge */
      this.fullScreenElem.msRequestFullscreen();
    }
  }

  /* Close fullscreen */
  closeFullscreen() {
    if (this.document.exitFullscreen) {
      this.document.exitFullscreen();
    } else if (this.document.mozCancelFullScreen) {
      /* Firefox */
      this.document.mozCancelFullScreen();
    } else if (this.document.webkitExitFullscreen) {
      /* Chrome, Safari and Opera */
      this.document.webkitExitFullscreen();
    } else if (this.document.msExitFullscreen) {
      /* IE/Edge */
      this.document.msExitFullscreen();
    }
  }
}

import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Subscription, Observable } from 'rxjs';
import { first } from 'rxjs/operators';
import { UserModel } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from 'src/app/modules/common/services/alert.service';
import { PushNotifications, Token } from '@capacitor/push-notifications';
import { OrganizationService } from "../../../common/services/organization.service";

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit, OnDestroy {
  defaultAuth: any = {
    email: 'admin@demo.com',
    password: 'demo',
  };
  loginForm: FormGroup;
  hasError: boolean;
  returnUrl: string;
  isLoading$: Observable<boolean>;
  navigrationData: any;
  isEmailVerified: boolean = false;
  errorMessage: any;
  loginFormError: any;

  // private fields
  private unsubscribe: Subscription[] = [];
  private authLocalStorageToken = `${environment.appVersion}-${environment.USERDATA_KEY}`;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private alert: AlertService,
    private OrganizationService: OrganizationService
  ) {
    const navigation = this.router.getCurrentNavigation();
    const state = navigation?.extras.state as { data: string };
    this.navigrationData = state?.data;

    if (this.router.url.includes('verify-email')) {
      const emailVerificationKey = this.router.url.split('verify-email/')[1];
      if (emailVerificationKey) {
        this.authService.emailVerify(emailVerificationKey).subscribe((data: any) => {
          this.isEmailVerified = data.success;
        },
          (error: any) => {
            this.errorMessage = error.error.error;
          });
      }
    }
    this.isLoading$ = this.authService.isLoading$;
    // redirect to home if already logged in
    if (this.authService.currentUserValue) {
      this.router.navigate(['/']);
    }
  }

  ngOnInit(): void {
    this.initForm();
    // get return url from route parameters or default to '/'
    this.returnUrl =
      this.route.snapshot.queryParams['returnUrl'.toString()] || '/';
  }

  // convenience getter for easy access to form fields
  get f() {
    return this.loginForm.controls;
  }

  initForm() {
    this.loginForm = this.fb.group({
      email: new FormControl(
        null,
        Validators.compose([
          Validators.required,
          Validators.email,
          Validators.minLength(3),
          Validators.maxLength(320),
        ]),
      ),
      password: new FormControl(
        null,
        Validators.compose([
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(100),
        ]),
      ),
    });
  }

  submit() {
    this.hasError = false;
    this.errorMessage = null;
    this.navigrationData = null;
    const loginSubscr = this.authService
      .login(this.f.email.value.toLowerCase(), this.f.password.value)
      .pipe(first())
      .subscribe((user: UserModel | undefined) => {
        if (user) {
          let lsValue: any = localStorage.getItem(this.authLocalStorageToken);
          const authData = JSON.parse(lsValue);
          // PushNotifications.addListener('registration',
          //   (token: Token) => {
          //     console.log('Push registration success, token: ' + token.value);
          //     this.registerDevice(token.value);
          //   }
          // );
          this.router.navigate(authData ? ["home"] : ["organization/add"]);
        } else {
          this.hasError = true;
        }
      }, (error) => {
        this.hasError = true;
        this.loginFormError = error.error;
      });
    this.unsubscribe.push(loginSubscr);
  }

  registerDevice(value: any) {
    const payload = {
      'registration_id': value
    }
    this.OrganizationService.registerDevice(payload).subscribe({
      next: (value) => {
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'warning',
          timer: 5000,
          title: `This Device Register Successfully`
        };
        this.alert.showAlert(options)
      }, error: (err) => {
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'warning',
          timer: 5000,
          title: `This Device Register UnSuccessfull`
        };
        this.alert.showAlert(options)
      },
    })
  }

  ngOnDestroy() {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }
}

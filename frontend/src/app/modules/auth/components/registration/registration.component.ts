import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import { Subscription, Observable } from 'rxjs';
import { NavigationExtras, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ConfirmPasswordValidator } from './confirm-password.validator';
import { UserModel } from '../../models/user.model';
import { first } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-registration',
  templateUrl: './registration.component.html',
  styleUrls: ['./registration.component.scss'],
})
export class RegistrationComponent implements OnInit, OnDestroy {
  registrationForm: FormGroup;
  hasError: boolean;
  isLoading$: Observable<boolean>;
  registrationFormError: any;
  // private fields
  private unsubscribe: Subscription[] = []; // Read more: => https://brianflove.com/2016/12/11/anguar-2-unsubscribe-observables/

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.isLoading$ = this.authService.isLoading$;
    // redirect to home if already logged in
    if (this.authService.currentUserValue) {
      this.router.navigate(['/']);
    }
  }

  ngOnInit(): void {
    this.initForm();
  }

  // convenience getter for easy access to form fields
  get f() {
    return this.registrationForm.controls;
  }

  initForm() {
    this.registrationForm = this.fb.group({
        first_name: ['',Validators.compose([Validators.required , Validators.pattern("^[a-zA-Z\s]+$")])],
        last_name: ['',Validators.compose([Validators.required , Validators.pattern("^[a-zA-Z\s]+$")])],
        email: [
          '',
          Validators.compose([
            Validators.required,
            Validators.email,
            Validators.minLength(3),
            Validators.maxLength(320), // https://stackoverflow.com/questions/386294/what-is-the-maximum-length-of-a-valid-email-address
          ]),
        ],
        password: [
          '',
          Validators.compose([
            Validators.required,
            Validators.pattern("^(?=.*[A-Z])(?=.*[a-z])(?=.*[!@#$%^&*+]).{8,}$")
            // Validators.minLength(8),
            // Validators.maxLength(100),
          ]),
        ],
        cPassword: [
          '',
          Validators.compose([
            Validators.required,
            // Validators.minLength(8),
            // Validators.maxLength(100),
          ]),
        ],
        agree_terms: [false, Validators.compose([Validators.required])],        
      },
      {
        validator: ConfirmPasswordValidator.MatchPassword,
      }
    );
  }

  submit() {
    this.hasError = false;
    const result: {
      [key: string]: string;
    } = {};
    Object.keys(this.f).forEach((key) => {
      result[key] = this.f[key].value;
    });
    const newUser = new UserModel();
    let registrationData = this.registrationForm.value;
    registrationData['username'] = registrationData['email'].toLowerCase();

    if(this.registrationForm.valid && this.registrationForm.value.agree_terms === true){
    const registrationSubscr = this.authService
      .registration(registrationData)
      .pipe(first())
      .subscribe((data) => {
        const navigationExtras: NavigationExtras = {state: {data: 'REGISTRATION_SUCCESSFULL'}};
        this.router.navigate(['/auth/login'], navigationExtras);
      },(error) => {
        this.hasError = true;
        if (error.error.show) {
          this.registrationFormError = error.error.error;
        } else {
          this.registrationFormError = error.error;
        }
      }
      );
    this.unsubscribe.push(registrationSubscr);
  }
  else{
    this.registrationForm.markAllAsTouched()
  }
}

  ngOnDestroy() {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }
}

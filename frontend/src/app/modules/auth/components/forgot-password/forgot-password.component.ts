import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { Observable, Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { first } from 'rxjs/operators';

enum ErrorStates {
  NotSubmitted,
  HasError,
  NoError,
}

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
})
export class ForgotPasswordComponent implements OnInit {
  forgotPasswordForm: FormGroup;
  errorState: ErrorStates = ErrorStates.NotSubmitted;
  errorStates = ErrorStates;
  isLoading$: Observable<boolean>;

  // private fields
  private unsubscribe: Subscription[] = []; // Read more: => https://brianflove.com/2016/12/11/anguar-2-unsubscribe-observables/
  errorMsg: any;
  constructor(private fb: FormBuilder, private authService: AuthService) {
    this.isLoading$ = this.authService.isLoading$;
  }

  ngOnInit(): void {
    this.initForm();
  }

  // convenience getter for easy access to form fields
  get f() {
    return this.forgotPasswordForm.controls;
  }

  initForm() {
    this.forgotPasswordForm = this.fb.group({
      email: [
        '',
        Validators.compose([
          Validators.required,
          Validators.email,
          Validators.minLength(3),
          Validators.maxLength(320), // https://stackoverflow.com/questions/386294/what-is-the-maximum-length-of-a-valid-email-address
        ]),
      ],
    });
  }

  submit() {
    if (this.forgotPasswordForm.valid) {
      this.errorState = ErrorStates.NotSubmitted;
      const emailLowercase = this.f.email.value.toLowerCase();
      const forgotPasswordSubscr = this.authService
        .forgotPassword(emailLowercase)
        .pipe(first())
        .subscribe(
          (result: boolean) => {
            this.forgotPasswordForm.patchValue({ 'email': null });
            this.forgotPasswordForm.controls['email'].markAsUntouched();
            this.errorState = result ? ErrorStates.NoError : ErrorStates.HasError;
          },
          (error: any) => {
            this.errorState = ErrorStates.HasError;
            this.errorMsg = error.error.detail;
          }
        );
      this.unsubscribe.push(forgotPasswordSubscr);
    } else {
      this.forgotPasswordForm.markAllAsTouched();
      return false;
    }
  }
}
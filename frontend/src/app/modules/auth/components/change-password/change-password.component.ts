import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { Subscription, Observable } from 'rxjs';
import { NavigationExtras, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ConfirmPasswordValidator } from '../registration/confirm-password.validator';
import { UserModel } from '../../models/user.model';
import { first } from 'rxjs/operators';

@Component({
    selector: 'app-change-password',
    templateUrl: './change-password.component.html',
    styleUrls: ['./change-password.component.scss'],
})
export class ChangePasswordComponent implements OnInit, OnDestroy {
    changepasswordForm: FormGroup;
    hasError: boolean;
    isLoading$: Observable<boolean>;
    verification_token: any;
    loginSubscr: Subscription;
    errorMsg: any;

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
        const verificationToken = this.router.url.split('change-password/')[1].split('/')[0];
        this.verification_token = verificationToken.split('?')?.[0];
        const email_verification_key = verificationToken.split('?')?.[1];
        this.verification_token = `${this.verification_token}/?${email_verification_key}`;
        if (this.verification_token) {
            this.authService
                .changePasswordValidation(verificationToken)
                .pipe(first())
                .subscribe(
                    (result: boolean) => {
                        this.hasError = false;
                        this.errorMsg = null;
                    },
                    (error) => {
                        this.hasError = true;
                        this.errorMsg = error.error.detail;
                    }
                );
        }
        this.initForm();
    }

    // convenience getter for easy access to form fields
    get f() {
        return this.changepasswordForm.controls;
    }

    initForm() {
        this.changepasswordForm = this.fb.group(
            {
                new_password: [
                    null,
                    Validators.compose([
                        Validators.required,
                        Validators.pattern("^(?=.*[A-Z])(?=.*[a-z])(?=.*[!@#$%^&*+]).{8,}$"),
                        // Validators.minLength(8),
                        Validators.maxLength(15),
                    ]),
                ],
                confirm_password: [
                    null,
                    Validators.compose([
                        Validators.required,
                        Validators.minLength(8),
                        Validators.maxLength(15),
                    ]),
                ],
            },
            {
                validator: ConfirmPasswordValidator.MatchPassword,
            }
        );
    }

    submit() {
        this.hasError = false;
        if (this.changepasswordForm.valid) {
            this.authService
                .changePassword(this.verification_token, this.changepasswordForm.value)
                .pipe(first())
                .subscribe(
                    (result: boolean) => {
                        const navigationExtras: NavigationExtras = { state: { data: 'PASSWORD_CHANGED_SUCCESSFULL' } };
                        this.router.navigate(['/auth/login'], navigationExtras);
                    },
                    (error) => {
                        this.hasError = true;
                        this.errorMsg = error.error.detail;
                    }
                );
        } else {
            this.changepasswordForm.markAllAsTouched();
            return false;
        }
    }

    ngOnDestroy() {
        if (this.loginSubscr) {
            this.loginSubscr.unsubscribe();
        }
    }
}
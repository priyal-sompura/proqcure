import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { Subscription, Observable } from 'rxjs';
import { NavigationExtras, Router } from '@angular/router';
import { first } from 'rxjs/operators';
import { AuthService } from '../auth/services/auth.service';
import { ConfirmPasswordValidator } from '../auth/components/registration/confirm-password.validator';
import { OrganizationService } from '../common/services/organization.service';

@Component({
    selector: 'app--password',
    templateUrl: './reset-password.component.html',
    styleUrls: ['./reset-password.component.scss'],

})
export class ResetPasswordComponent implements OnInit {
    [x: string]: any;
    resetpasswordForm: FormGroup;
    hasError: boolean;
    isLoading$: Observable<boolean>;
    verification_token: any;
    errorMsg : any;

    constructor(
        private fb: FormBuilder,
        private authService: AuthService,
        private organizationService: OrganizationService,
        private router: Router,
        private cdr : ChangeDetectorRef
    ) {
        this.isLoading$ = this.authService.isLoading$;
        // redirect to home if already logged in
        // if (this.authService.currentUserValue) {
        //     this.router.navigate(['/']);
        // }
    }

    ngOnInit(): void {
        this.initForm();
    }

    // convenience getter for easy access to form fields
    get f() {
        return this.resetpasswordForm.controls;
    }

    initForm() {
        this.resetpasswordForm = this.fb.group(
            {
                current_password:[
                    null,
                    Validators.compose([
                        Validators.required
                    ]),
                ],
                password: [
                    '',
                    Validators.compose([
                      Validators.required,
                      Validators.minLength(8),
                      Validators.maxLength(15),
                    ]),
                  ],
                  cPassword: [
                    '',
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
        if (this.resetpasswordForm.valid) {
            this.organizationService.resetPassword(this.resetpasswordForm.value).subscribe((data) => {
                this.hasError = false;
                this.authService.logout();
                location.reload();
            },
            (error:any) => {
                this.hasError = true;
                this.errorMsg = error.error.detail;
                this.cdr.detectChanges();
            });
        } else {
            this.resetpasswordForm.markAllAsTouched();
            return false;
        }
    }
}


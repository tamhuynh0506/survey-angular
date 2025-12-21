import { AuthService } from '@/app/services/auth.service';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
  imports: [
    ReactiveFormsModule,
    CommonModule
  ]
})
export class Login {
  loginForm: FormGroup;
  showPassword = false;
  errorMessage: string | undefined;

  constructor(
    private fb: FormBuilder, 
    private router: Router,
    private authService: AuthService,
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  onSubmit() {
    if (this.loginForm.valid) {
      this.authService.login(this.loginForm.value).subscribe({
        next: () => {
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          console.log("AAAAAAAAAAAA", err);
          
          this.errorMessage =
            err?.error?.message || 'Invalid email or password';
        }
      });
    }
  }
}

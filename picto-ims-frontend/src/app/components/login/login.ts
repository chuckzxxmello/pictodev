import { Component, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <main class="login-page">
      <section aria-labelledby="sign-in">
        <img class="logo" src="assets/images/logo-icon.png" alt="">
        <h1 id="sign-in">Sign in to PICTOtrackr</h1>
        <p>Inventory Management System</p>
        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" novalidate>
          <label for="username">Username</label>
          <input id="username" autocomplete="username" formControlName="username" required>
          @if (loginForm.controls.username.touched && loginForm.controls.username.invalid) {
            <small>Enter your username.</small>
          }
          <label for="password">Password</label>
          <div class="password">
            <input id="password" [type]="visible ? 'text' : 'password'" autocomplete="current-password" formControlName="password" required>
            <button type="button" (click)="visible = !visible" [attr.aria-pressed]="visible">{{ visible ? 'Hide' : 'Show' }}</button>
          </div>
          @if (loginForm.controls.password.touched && loginForm.controls.password.invalid) {
            <small>Enter your password.</small>
          }
          @if (errorMessage) { <small role="alert">{{ errorMessage }}</small> }
          <button type="submit" [disabled]="isLoading">{{ isLoading ? 'Signing in…' : 'Sign in' }}</button>
        </form>
        <img class="province" src="assets/images/header-right.png" alt="Provincial Government of Cavite">
      </section>
    </main>
  `,
  styles: [`
    main { display:grid; place-items:center; min-height:100dvh; padding:24px 14px;
      background:linear-gradient(125deg,#0b2563f0,#1555b4ac),url('/assets/images/bg.png') center/cover }
    section { width:min(100%,422px); background:white; padding:36px clamp(22px,5vw,40px) 26px;
      border-radius:22px; box-shadow:0 25px 90px #00194770; text-align:center }
    .logo { width:74px }
    h1 { font-size:22px; margin:16px 0 6px; letter-spacing:-.7px }
    p { margin:0 0 28px; font-size:14px; color:#526989 }
    form { text-align:left; font-size:13px; font-weight:600 }
    label, small { display:block; margin:18px 0 8px }
    input, [type=submit] { width:100%; border-radius:10px; padding:0 14px; height:46px; font:500 15px var(--font); border:1px solid #bdcce1 }
    .password { position:relative }
    .password input { padding-right:70px }
    .password button { position:absolute; inset:2px 6px 2px auto; color:var(--blue); background:none; font:inherit; border:0 }
    [type=submit] { margin:24px 0; background:var(--blue); border:none; color:white; font-weight:700; box-shadow:0 6px 14px #1654c927 }
    [type=submit]:hover { background:#133e9c }
    small { margin:8px 0; color:#ad2838; font-size:13px }
    .province { max-width:100%; width:300px; padding-top:18px; border-top:1px solid var(--line) }
  `]
})
export class Login implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  loginForm = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required]
  });
  visible = false;
  isLoading = false;
  errorMessage = '';
  private returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';

  async ngOnInit() {
    await this.authService.waitForInitialization();
    if (this.authService.isLoggedIn()) this.router.navigateByUrl(this.returnUrl);
  }

  onSubmit() {
    if (this.isLoading) return;
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid) return;
    this.isLoading = true;
    this.errorMessage = '';
    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigateByUrl(this.returnUrl);
      },
      error: error => {
        this.isLoading = false;
        this.errorMessage = error?.error?.message || (error.status === 0
          ? 'Cannot reach the server. Please try again.'
          : 'Sign-in failed. Check your username and password.');
      }
    });
  }
}

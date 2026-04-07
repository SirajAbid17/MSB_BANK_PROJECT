import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { AuthService } from '../../Services/auth-service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './auth.html',
  styleUrls: ['./auth.css'],
})
export class Auth {

  constructor(
    private authService: AuthService, 
    private router: Router
  ) {}

  activeTab: 'login' | 'register' = 'login';

  loginData = {
    email: '',
    password: ''
  };

  registerData = {
    name: '',
    email: '',
    contact: '',
    password: ''
  };

  setActiveTab(tab: 'login' | 'register') {
    this.activeTab = tab;
  }


  onLoginSubmit() {
    const data = {
      email: this.loginData.email,
      password: this.loginData.password
    };

    this.authService.login(data).subscribe({
      next: (res: any) => {
        this.router.navigateByUrl("/");
      },
      error: (err) => {
        alert(err.error?.message || 'Login failed');
      }
    });
  }

 
  onRegisterSubmit() {
    const data = {
      name: this.registerData.name,
      email: this.registerData.email,
      password: this.registerData.password,
      mobileNumber: this.registerData.contact
    };

    this.authService.register(data).subscribe({
      next: (res: any) => {
        alert(res.message || 'Registration successful');
        this.activeTab = "login";
        this.registerData = {
          name: '',
          email: '',
          contact: '',
          password: ''
        };
      },
      error: (err) => {
        alert(err.error?.message || 'Registration failed');
      }
    });
  }
}
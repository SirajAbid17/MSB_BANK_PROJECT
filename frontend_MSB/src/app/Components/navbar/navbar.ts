import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink, RouterOutlet, RouterLinkActive, NavigationEnd } from '@angular/router';
import { AuthService } from '../../Services/auth-service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterOutlet, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrls: ['./navbar.css']
})
export class Navbar implements OnInit, OnDestroy {
  isMobileMenuOpen = false;
  isScrolled = false;

  constructor(
    private router: Router,
    public authService: AuthService
  ) {
    
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.closeMobileMenu();
    });
  }

  ngOnInit() { 
    this.onWindowScroll();
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    this.isScrolled = window.scrollY > 50;
  }

  @HostListener('window:resize')
  onResize() {
    if (window.innerWidth >= 768) {
      this.closeMobileMenu();
    }
  }

  isActiveRoute(route: string): boolean {
    return this.router.url === route;
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
    if (this.isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
  }

  closeMobileMenu() {
    if (this.isMobileMenuOpen) {
      this.isMobileMenuOpen = false;
      document.body.style.overflow = 'auto';
    }
  }

  openLoginModal() {
    this.router.navigateByUrl("/auth");
    this.closeMobileMenu();
  }

  openRegisterModal() {
    this.router.navigateByUrl("/auth");
    this.closeMobileMenu();
  }

  logout() {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigateByUrl('/');
        this.closeMobileMenu();
      },
      error: (error: any) => {
        console.error('Logout error:', error);
        alert('Logout failed');
      }
    });
  }


  isSystemUser(): boolean {
    const user = this.authService.getCurrentUserValue();
    
    if (!user) {
      return false;
    }
    
   
    return user.SystemUser === true;
  }

  
  getUserName(): string {
    const user = this.authService.getCurrentUserValue();
    return user?.name || 'User';
  }

  
  getUserEmail(): string {
    const user = this.authService.getCurrentUserValue();
    return user?.email || '';
  }


  getUserInitial(): string {
    const user = this.authService.getCurrentUserValue();
    return user?.name?.charAt(0)?.toUpperCase() || 'U';
  }

  ngOnDestroy() {
    document.body.style.overflow = 'auto';
  }
}
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private API = 'http://localhost:3000/api/auth';
  public user$ = new BehaviorSubject<any>(null);

  constructor(private http: HttpClient) {
    console.log('🔵 AuthService Constructor - Getting current user');
    this.getCurrentUser();
  }

  login(data: { email: string, password: string }): Observable<any> {
    return this.http.post(`${this.API}/login`, data, { withCredentials: true })
      .pipe(
        tap((res: any) => {
          if (res.user) {
            const userData = {
              _id: res.user._id,
              email: res.user.email,
              name: res.user.name,
              mobileNumber: res.user.mobileNumber,
              SystemUser: res.user.SystemUser === true
            };
            console.log('✅ Login - User data:', userData);
            this.user$.next(userData);
            localStorage.setItem('user', JSON.stringify(userData));
            localStorage.setItem('isLoggedIn', 'true');
          }
        })
      );
  }

  register(data: { name: string; email: string; mobileNumber: string; password: string }): Observable<any> {
    return this.http.post(`${this.API}/register`, data, { withCredentials: true });
  }

  logout(): Observable<any> {
    return this.http.post(`${this.API}/logout`, {}, { withCredentials: true })
      .pipe(
        tap(() => {
          this.user$.next(null);
          localStorage.removeItem('user');
          localStorage.removeItem('isLoggedIn');
        })
      );
  }

  getCurrentUser(): void {
    const cachedUser = localStorage.getItem('user');
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    
    if (cachedUser && isLoggedIn === 'true') {
      try {
        const parsedUser = JSON.parse(cachedUser);
        console.log('✅ Using cached user from localStorage:', parsedUser);
        this.user$.next(parsedUser);
      } catch (e) {
        console.error('Error parsing cached user:', e);
        localStorage.removeItem('user');
        localStorage.removeItem('isLoggedIn');
      }
    }

    this.http.get(`${this.API}/me`, { withCredentials: true })
      .subscribe({
        next: (user: any) => {
          console.log('✅ API /me response:', user);
          if (user && user._id) {
            const userData = {
              _id: user._id,
              email: user.email,
              name: user.name,
              mobileNumber: user.mobileNumber,
              SystemUser: user.SystemUser === true
            };
            console.log('✅ API verified user:', userData);
            this.user$.next(userData);
            localStorage.setItem('user', JSON.stringify(userData));
            localStorage.setItem('isLoggedIn', 'true');
          } else {
            console.log('❌ API returned no user');
            this.user$.next(null);
            localStorage.removeItem('user');
            localStorage.removeItem('isLoggedIn');
          }
        },
        error: (error) => {
          console.error('❌ API /me Error:', error);
          if (!this.user$.getValue()) {
            this.user$.next(null);
            localStorage.removeItem('user');
            localStorage.removeItem('isLoggedIn');
          }
        }
      });
  }

  isLoggedIn(): boolean {
    const user = this.user$.getValue();
    const isLoggedIn = user !== null;
    const localStorageFlag = localStorage.getItem('isLoggedIn') === 'true';
    
    console.log('🔵 isLoggedIn Check - user:', user, 'isLoggedIn:', isLoggedIn, 'localStorage:', localStorageFlag);
    if (!isLoggedIn && localStorageFlag) {
      const cachedUser = localStorage.getItem('user');
      if (cachedUser) {
        try {
          const parsedUser = JSON.parse(cachedUser);
          this.user$.next(parsedUser);
          return true;
        } catch (e) {
          localStorage.removeItem('user');
          localStorage.removeItem('isLoggedIn');
        }
      }
    }
    
    return isLoggedIn || localStorageFlag;
  }

  getCurrentUserValue(): any {
    const user = this.user$.getValue();
    if (user) {
      return user;
    }
    const cachedUser = localStorage.getItem('user');
    if (cachedUser) {
      try {
        const parsedUser = JSON.parse(cachedUser);
        this.user$.next(parsedUser);
        return parsedUser;
      } catch (e) {
        localStorage.removeItem('user');
      }
    }
    return null;
  }

  isSystemUser(): boolean {
    const user = this.getCurrentUserValue();
    const isSystem = user && user.SystemUser === true;
    console.log('🔵 isSystemUser Check - user:', user, 'isSystem:', isSystem);
    return isSystem;
  }
}
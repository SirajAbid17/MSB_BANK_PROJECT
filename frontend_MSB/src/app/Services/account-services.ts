import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AccountServices {
  
  private API = 'http://localhost:3000/api/accounts';

  constructor(private http: HttpClient) {}

  createAccount(): Observable<any> {
    return this.http.post(`${this.API}/`, {}, { withCredentials: true });
  }

  
  getBalance(accountId?: string): Observable<any> {
    if (accountId) {
      return this.http.get(`${this.API}/balance/${accountId}`, { withCredentials: true });
    }
    return this.http.get(`${this.API}/balance`, { withCredentials: true });
  }

  getUserAccounts(): Observable<any> {
    return this.http.get(`${this.API}/getuser`, { withCredentials: true });
  }
}
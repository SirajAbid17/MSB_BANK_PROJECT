import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LoanServices {
  
  private API = 'http://localhost:3000/api/loans';

  constructor(private http: HttpClient) {}

 
  applyForLoan(data: { accountId: string; amount: number; tenureMonths: number; purpose: string }): Observable<any> {
    return this.http.post(`${this.API}/apply`, data, { withCredentials: true });
  }

 
  getUserLoans(): Observable<any> {
    return this.http.get(`${this.API}/user`, { withCredentials: true });
  }

  
  getLoanDetails(loanId: string): Observable<any> {
    return this.http.get(`${this.API}/${loanId}`, { withCredentials: true });
  }
}
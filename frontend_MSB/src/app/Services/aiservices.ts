import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Aiservices {
  private API = 'http://localhost:3000/api/ai';

  constructor(private http: HttpClient) {}

  chat(message: string, userId?: string): Observable<any> {
    return this.http.post(`${this.API}/chat`, { 
      message, 
      userId 
    });
  }

  getFinancialAdvice(query: string): Observable<any> {
    return this.http.post(`${this.API}/financial-advisor`, { query });
  }

  analyzeTransactions(period: string = 'month'): Observable<any> {
    return this.http.post(`${this.API}/analyze-transactions`, { period });
  }

  checkLoanEligibility(amount: number, tenureMonths?: number): Observable<any> {
    return this.http.post(`${this.API}/check-eligibility`, { 
      requestedAmount: amount, 
      tenureMonths 
    });
  }
}
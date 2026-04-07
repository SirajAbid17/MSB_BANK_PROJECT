import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TransactionServices {
  
  private API = 'http://localhost:3000/api/transaction';

  constructor(private http: HttpClient) {}

  
  createTransaction(data: { 
    fromaccount: string, 
    toaccount: string, 
    amount: number, 
    idempotencykey: string 
  }): Observable<any> {
    return this.http.post(`${this.API}/`, data, { withCredentials: true });
  }

  
  systemTransaction(data: { 
    toaccount: string, 
    amount: number, 
    idempotencykey: string 
  }): Observable<any> {
    return this.http.post(`${this.API}/system`, data, { withCredentials: true });
  }


  getUserTransactions(): Observable<any> {
    return this.http.get(`${this.API}/user`, { withCredentials: true });
  }


  getTransactionHistory(accountId: string): Observable<any> {
    return this.http.get(`${this.API}/history/${accountId}`, { withCredentials: true });
  }

  
  getTransactionDetails(transactionId: string): Observable<any> {
    return this.http.get(`${this.API}/${transactionId}`, { withCredentials: true });
  }

  
  generateIdempotencyKey(): string {
    return 'txn_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
}
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminServices {
  
  private API = 'http://localhost:3000/api/admin';

  constructor(private http: HttpClient) {}

  getUsers(page: number = 1, limit: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    return this.http.get(`${this.API}/users`, { params, withCredentials: true });
  }

  getUserDetails(userId: string): Observable<any> {
    return this.http.get(`${this.API}/users/${userId}`, { withCredentials: true });
  }

  updateUserStatus(userId: string, action: string, reason?: string): Observable<any> {
    return this.http.put(`${this.API}/users/${userId}/status`, { action, reason }, { withCredentials: true });
  }

  makeSystemUser(userId: string): Observable<any> {
    return this.http.put(`${this.API}/users/${userId}/make-admin`, {}, { withCredentials: true });
  }

  getStats(): Observable<any> {
    return this.http.get(`${this.API}/stats`, { withCredentials: true });
  }

  getTransactionAnalytics(period: string = 'week'): Observable<any> {
    const params = new HttpParams().set('period', period);
    return this.http.get(`${this.API}/analytics/transactions`, { params, withCredentials: true });
  }

  getLoanAnalytics(): Observable<any> {
    return this.http.get(`${this.API}/analytics/loans`, { withCredentials: true });
  }

  getCardAnalytics(): Observable<any> {
    return this.http.get(`${this.API}/analytics/cards`, { withCredentials: true });
  }

  getAllTransactions(page: number = 1, limit: number = 20, status?: string): Observable<any> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());
    if (status) params = params.set('status', status);
    return this.http.get(`${this.API}/transactions`, { params, withCredentials: true });
  }

  approveLoan(loanId: string, action: string, reason?: string): Observable<any> {
    return this.http.put(`${this.API}/loans/${loanId}/approve`, { action, reason }, { withCredentials: true });
  }

  searchUsers(query: string): Observable<any> {
    const params = new HttpParams().set('query', query);
    return this.http.get(`${this.API}/users/search`, { params, withCredentials: true });
  }
}
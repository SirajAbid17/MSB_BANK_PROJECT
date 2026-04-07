import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CardServices {
  
  private API = 'http://localhost:3000/api/cards';

  constructor(private http: HttpClient) {}


  requestCard(data: { accountId: string; cardType: string }): Observable<any> {
    return this.http.post(`${this.API}/request`, data, { withCredentials: true });
  }

 
  getUserCards(): Observable<any> {
    return this.http.get(`${this.API}/user`, { withCredentials: true });
  }


  getCardDetails(cardId: string): Observable<any> {
    return this.http.get(`${this.API}/${cardId}`, { withCredentials: true });
  }


  blockCard(cardId: string, reason: string): Observable<any> {
    return this.http.put(`${this.API}/block/${cardId}`, { reason }, { withCredentials: true });
  }

 
  activateCard(cardId: string): Observable<any> {
    return this.http.put(`${this.API}/activate/${cardId}`, {}, { withCredentials: true });
  }

  changePin(cardId: string, currentPin: string, newPin: string): Observable<any> {
    return this.http.put(`${this.API}/pin/${cardId}`, { currentPin, newPin }, { withCredentials: true });
  }

 
  updateLimits(cardId: string, dailyLimit: number, monthlyLimit: number): Observable<any> {
    return this.http.put(`${this.API}/limits/${cardId}`, { dailyLimit, monthlyLimit }, { withCredentials: true });
  }

  getCardTransactions(cardId: string): Observable<any> {
    return this.http.get(`${this.API}/transactions/${cardId}`, { withCredentials: true });
  }
}
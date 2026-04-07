import { TestBed } from '@angular/core/testing';

import { LoanServices } from './loan-services';

describe('LoanServices', () => {
  let service: LoanServices;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LoanServices);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

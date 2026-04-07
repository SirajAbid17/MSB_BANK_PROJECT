import { TestBed } from '@angular/core/testing';

import { Aiservices } from './aiservices';

describe('Aiservices', () => {
  let service: Aiservices;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Aiservices);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PriceComparisionComponent } from './price-comparision.component';

describe('PriceComparisionComponent', () => {
  let component: PriceComparisionComponent;
  let fixture: ComponentFixture<PriceComparisionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PriceComparisionComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PriceComparisionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

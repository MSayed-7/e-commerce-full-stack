import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DbReview } from './db-review';

describe('DbReview', () => {
  let component: DbReview;
  let fixture: ComponentFixture<DbReview>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DbReview],
    }).compileComponents();

    fixture = TestBed.createComponent(DbReview);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

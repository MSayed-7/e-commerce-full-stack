import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HomeSettings } from './home-settings';

describe('HomeSettings', () => {
  let component: HomeSettings;
  let fixture: ComponentFixture<HomeSettings>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeSettings],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeSettings);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

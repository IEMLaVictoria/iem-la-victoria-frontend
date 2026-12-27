import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Celebraciones } from './celebraciones';

describe('Celebraciones', () => {
  let component: Celebraciones;
  let fixture: ComponentFixture<Celebraciones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Celebraciones],
    }).compileComponents();

    fixture = TestBed.createComponent(Celebraciones);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

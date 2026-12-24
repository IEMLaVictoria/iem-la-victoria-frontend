import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProyectoPileo } from './proyecto-pileo';

describe('ProyectoPileo', () => {
  let component: ProyectoPileo;
  let fixture: ComponentFixture<ProyectoPileo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProyectoPileo],
    }).compileComponents();

    fixture = TestBed.createComponent(ProyectoPileo);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

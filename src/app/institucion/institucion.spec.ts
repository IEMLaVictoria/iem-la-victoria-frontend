import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { Institucion } from './institucion';

describe('Institucion', () => {
  let component: Institucion;
  let fixture: ComponentFixture<Institucion>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Institucion],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Institucion);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should format descriptions into clean bullet items without leading markers', () => {
    const raw =
      'Licenciado en informática, Magíster en ciencias de la computación; Pedagogo en ciencias computacionales';
    expect(component.formatearDescripcionGuiones(raw)).toEqual([
      'Licenciado en informática',
      'Magíster en ciencias de la computación',
      'Pedagogo en ciencias computacionales',
    ]);
  });
});
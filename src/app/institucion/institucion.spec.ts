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

  it('should load talento humano from API and normalize avatar and order', () => {
    component.seccionActiva = 'talento-humano';
    component.cargarTalentoDesdeApi();

    const req = httpMock.expectOne((r) => r.url.includes('/api/talento-humano/'));
    expect(req.request.method).toBe('GET');

    req.flush([
      {
        id: 2,
        nombre: 'Ana Gómez',
        cargo: 'Docente',
        genero_avatar: 'mujer',
        foto: null,
        descripcion: 'Licenciada en informática',
        orden: 2,
        activo: true,
      },
      {
        id: 1,
        nombre: 'Carlos Ruiz',
        cargo: 'Rector',
        genero_avatar: 'hombre',
        foto: null,
        descripcion: 'Magíster en educación',
        orden: 1,
        activo: true,
      },
    ]);

    expect(component.cargandoTalento).toBe(false);
    expect(component.listaTalento.map((p) => p.nombre)).toEqual(['Carlos Ruiz', 'Ana Gómez']);
    expect(component.listaTalento[0].foto).toBe('assets/UsuariosHyM/Hombre.png');
    expect(component.listaTalento[1].foto).toBe('assets/UsuariosHyM/Mujer.png');
  });

  it('should validate safe http/https links only', () => {
    expect(component.esEnlaceSeguro('https://colegiolavictoria.pythonanywhere.com')).toBe(true);
    expect(component.esEnlaceSeguro('http://127.0.0.1:8000')).toBe(true);
    expect(component.esEnlaceSeguro('javascript:alert(1)')).toBe(false);
    expect(component.esEnlaceSeguro('')).toBe(false);
    expect(component.esEnlaceSeguro(null)).toBe(false);
  });
});
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { Admin } from './admin';
import { PublicacionesService } from '../services/publicaciones.service';
import { NotificacionService } from '../services/notificacion.service';

describe('Admin', () => {
  let component: Admin;
  let fixture: ComponentFixture<Admin>;
  let httpMock: HttpTestingController;

  const pubServiceMock = {
    obtenerPublicaciones: () => of([]),
    obtenerCarruselPrincipal: () => of([]),
    obtenerInstalaciones: () => of([]),
    crearPublicacion: () => of({}),
    actualizarPublicacion: () => of({}),
    eliminarPublicacion: () => of({}),
    crearCarrusel: () => of({}),
    actualizarCarrusel: () => of({}),
    editarCarrusel: () => of({}),
    eliminarCarrusel: () => of({}),
    crearInstalacion: () => of({}),
    actualizarInstalacion: () => of({}),
    eliminarInstalacion: () => of({})
  };

  const notificacionServiceMock = {
    exito: () => {},
    error: () => {},
    aviso: () => {},
    info: () => {}
  };

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Admin],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: PublicacionesService, useValue: pubServiceMock },
        { provide: NotificacionService, useValue: notificacionServiceMock }
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Admin);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const peticionesTalento = httpMock.match(
      (req) => req.url.includes('/api/talento-humano/')
    );
    peticionesTalento.forEach((req) => req.flush([]));

    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should separate comma-delimited talent description lines', () => {
    expect(component.separarDescripcionPorComas('Docente, Ing. Sistemas, ')).toEqual([
      'Docente',
      'Ing. Sistemas'
    ]);
  });

  it('should reject invalid document links without http/https', () => {
    component.enlacesDocumentos.manual = 'drive.google.com/manual';

    const guardado = component.guardarEnlacesDocumentos();

    expect(guardado).toBe(false);
    expect(component.errorDocumentos).toContain('Manual de Convivencia');
  });

  it('should save, detect dirty state, and clear institutional document links', () => {
    component.enlacesDocumentos = {
      manual: 'https://drive.google.com/file/d/manual',
      pei: 'https://drive.google.com/file/d/pei',
      siee: '',
      pmi: ''
    };

    expect(component.hayCambiosDocumentosSinGuardar()).toBe(true);
    expect(component.guardarEnlacesDocumentos()).toBe(true);
    expect(component.hayCambiosDocumentosSinGuardar()).toBe(false);

    const raw = localStorage.getItem('iem_documentos_enlaces_v1');
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string)).toEqual({
      manual: 'https://drive.google.com/file/d/manual',
      pei: 'https://drive.google.com/file/d/pei',
      siee: '',
      pmi: ''
    });

    component.limpiarEnlaceDocumento('manual');
    expect(component.enlacesDocumentos.manual).toBe('');
  });
});
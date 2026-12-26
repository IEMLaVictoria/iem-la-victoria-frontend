/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Inicio } from './inicio';
import { PublicacionesService } from '../services/publicaciones.service';

describe('Inicio', () => {
  let component: Inicio;
  let fixture: ComponentFixture<Inicio>;

  const publicacionesServiceMock = {
    obtenerCarruselPrincipal: jasmine.createSpy('obtenerCarruselPrincipal').and.returnValue(of([])),
    obtenerPublicaciones: jasmine.createSpy('obtenerPublicaciones').and.returnValue(of([])),
    obtenerInstalaciones: jasmine.createSpy('obtenerInstalaciones').and.returnValue(of([])),
    obtenerVideosRedes: jasmine.createSpy('obtenerVideosRedes').and.returnValue(of([]))
  };

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [
        provideRouter([]),
        { provide: PublicacionesService, useValue: publicacionesServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Inicio);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should filter videos by platform and open/close the modal', () => {
    component.seleccionarRed('youtube');
    expect(component.redActiva()).toBe('youtube');
    expect(component.videosFiltrados().every((v) => v.plataforma === 'youtube')).toBeTrue();

    const primero = component.videosFiltrados()[0];
    if (primero) {
      component.abrirVideo(primero);
      expect(component.videoSeleccionado()?.id).toBe(primero.id);

      component.cerrarModal();
      expect(component.videoSeleccionado()).toBeNull();
    }
  });
});
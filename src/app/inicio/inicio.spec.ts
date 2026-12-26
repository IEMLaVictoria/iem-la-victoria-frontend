/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Inicio } from './inicio';
import { PublicacionesService } from '../services/publicaciones.service';

describe('Inicio', () => {
  let component: Inicio;
  let fixture: ComponentFixture<Inicio>;
  let publicacionesServiceMock: {
    obtenerCarruselPrincipal: jasmine.Spy;
    obtenerPublicaciones: jasmine.Spy;
    obtenerInstalaciones: jasmine.Spy;
    obtenerVideosRedes: jasmine.Spy;
  };

  beforeEach(async () => {
    localStorage.clear();

    publicacionesServiceMock = {
      obtenerCarruselPrincipal: jasmine.createSpy('obtenerCarruselPrincipal').and.returnValue(of([])),
      obtenerPublicaciones: jasmine.createSpy('obtenerPublicaciones').and.returnValue(of([])),
      obtenerInstalaciones: jasmine.createSpy('obtenerInstalaciones').and.returnValue(of([])),
      obtenerVideosRedes: jasmine.createSpy('obtenerVideosRedes').and.returnValue(of([]))
    };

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
    fixture.destroy();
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
    expect(primero).toBeDefined();

    component.abrirVideo(primero);
    expect(component.videoSeleccionado()?.id).toBe(primero.id);

    component.cerrarModal();
    expect(component.videoSeleccionado()).toBeNull();
  });

  it('should normalize account handle and page url from server videos', () => {
    publicacionesServiceMock.obtenerVideosRedes.and.returnValue(
      of([
        {
          id: 99,
          titulo: 'Grados 2026',
          plataforma: 'facebook',
          url: 'https://www.facebook.com/watch/?v=123456',
          pagina_url: 'https://www.facebook.com/colegio.ejemplo',
          cuenta_handle: '@colegio.ejemplo'
        }
      ])
    );

    component.ngOnInit();
    fixture.detectChanges();

    const video = component.videosFiltrados().find((v) => v.id === 99);
    expect(video?.cuentaHandle).toBe('@colegio.ejemplo');
    expect(video?.paginaUrl).toBe('https://www.facebook.com/colegio.ejemplo');

    if (video) {
      component.abrirVideo(video);
    }
    expect(component.obtenerUrlPaginaRed('facebook')).toBe('https://www.facebook.com/colegio.ejemplo');
  });
});
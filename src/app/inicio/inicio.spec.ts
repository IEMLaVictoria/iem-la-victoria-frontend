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

  function crearFixture(videosResponse: any[] = []): void {
    localStorage.clear();

    publicacionesServiceMock = {
      obtenerCarruselPrincipal: jasmine.createSpy('obtenerCarruselPrincipal').and.returnValue(of([])),
      obtenerPublicaciones: jasmine.createSpy('obtenerPublicaciones').and.returnValue(of([])),
      obtenerInstalaciones: jasmine.createSpy('obtenerInstalaciones').and.returnValue(of([])),
      obtenerVideosRedes: jasmine.createSpy('obtenerVideosRedes').and.returnValue(of(videosResponse))
    };

    TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [
        provideRouter([]),
        { provide: PublicacionesService, useValue: publicacionesServiceMock }
      ]
    });

    fixture = TestBed.createComponent(Inicio);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  afterEach(() => {
    fixture?.destroy();
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('should create', () => {
    crearFixture();
    expect(component).toBeTruthy();
  });

  it('should filter videos by platform and open/close the modal', () => {
    crearFixture();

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
    crearFixture([
      {
        id: 99,
        titulo: 'Grados 2026',
        plataforma: 'facebook',
        url: 'https://www.facebook.com/watch/?v=123456',
        pagina_url: 'https://www.facebook.com/colegio.ejemplo',
        cuenta_handle: '@colegio.ejemplo'
      }
    ]);

    const video = component.videosFiltrados().find((v) => v.id === 99);
    expect(video).toBeDefined();
    expect(video?.cuentaHandle).toBe('@colegio.ejemplo');
    expect(video?.paginaUrl).toBe('https://www.facebook.com/colegio.ejemplo');

    if (video) {
      component.abrirVideo(video);
      expect(component.obtenerUrlSeguirVideo(video)).toBe('https://www.facebook.com/colegio.ejemplo');
    }
    expect(component.obtenerUrlPaginaRed('facebook')).toBe(
      'https://www.facebook.com/institucioneducativamunicipallavictoria'
    );
  });

  it('should derive youtube cover from url and keep null for instagram', () => {
    crearFixture([
      {
        id: 'ig-test',
        titulo: 'Post prueba',
        plataforma: 'instagram',
        url: 'https://www.instagram.com/p/Dg_TynDs1i-/'
      }
    ]);

    const igVideo = component.videosFiltrados().find((v) => v.id === 'ig-test');
    expect(igVideo).toBeDefined();
    expect(component.obtenerCaratulaVideo(igVideo!)).toBeNull();

    const ytCover = component.obtenerCaratulaVideo({
      id: 'yt-test',
      titulo: 'YT',
      plataforma: 'youtube',
      urlOriginal: 'https://youtu.be/dQw4w9WgXcQ'
    });
    expect(ytCover).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
  });
});
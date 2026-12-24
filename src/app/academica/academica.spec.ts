import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Data, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { describe, beforeEach, it, expect } from 'vitest';

import { Academica, SeccionAcademica } from './academica';

describe('Academica', () => {
  let component: Academica;
  let fixture: ComponentFixture<Academica>;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let queryParamMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let data$: BehaviorSubject<Data>;

  beforeEach(async () => {
    paramMap$ = new BehaviorSubject(convertToParamMap({}));
    queryParamMap$ = new BehaviorSubject(convertToParamMap({}));
    data$ = new BehaviorSubject<Data>({});

    await TestBed.configureTestingModule({
      imports: [Academica],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$.asObservable(),
            queryParamMap: queryParamMap$.asObservable(),
            data: data$.asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Academica);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and default to programas section', () => {
    expect(component).toBeTruthy();
    expect(component.seccionActiva).toBe('programas');
    expect(fixture.nativeElement.querySelector('#sec-programas')).toBeTruthy();
  });

  it('should switch active section from route paramMap', () => {
    paramMap$.next(convertToParamMap({ seccion: 'alianzas' }));
    fixture.detectChanges();

    expect(component.seccionActiva).toBe('alianzas');
    expect(fixture.nativeElement.querySelector('#sec-alianzas')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('.alianza-card').length).toBe(
      component.alianzasEstrategicas.length
    );

    const metricaTexto = fixture.nativeElement.querySelector('.metrica-valor-texto');
    expect(metricaTexto?.textContent?.trim()).toBe('Estudiantes grado 11.º');
  });

  it('should fallback to programas on invalid section', () => {
    paramMap$.next(convertToParamMap({ seccion: 'no-existe' }));
    fixture.detectChanges();

    expect(component.seccionActiva).toBe('programas');
  });

  it('should handle logo error fallback cleanly', () => {
    const firstId = component.alianzasEstrategicas[0].id;
    expect(component.esLogoFallido(firstId)).toBe(false);

    component.onErrorLogoAlianza(firstId);
    component.onErrorLogoAlianza(firstId); // idempotente
    fixture.detectChanges();

    expect(component.esLogoFallido(firstId)).toBe(true);
  });

  it('should hide banner image on error without looping', () => {
    const img = document.createElement('img');
    img.className = 'banner-personaje-img';

    component.onErrorImagen({ target: img } as unknown as Event);
    expect(component.imagenBannerError).toBe(true);
    expect(img.style.display).toBe('none');
    expect(img.dataset['fallbackApplied']).toBe('true');
  });

  it('should return stable trackBy keys', () => {
    const seccion: SeccionAcademica = 'evaluacion';
    expect(seccion).toBe('evaluacion');
    expect(component.trackById(0, { id: 'prae' })).toBe('prae');
    expect(component.trackByTitulo(0, { titulo: 'Evaluación' })).toBe('Evaluación');
    expect(component.trackByTexto(0, 'SENA')).toBe('SENA');
    expect(component.trackByAlianza(0, component.alianzasEstrategicas[0])).toBe('cesmag');
  });
});
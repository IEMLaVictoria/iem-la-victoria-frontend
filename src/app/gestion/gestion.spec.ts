import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { describe, beforeEach, it, expect } from 'vitest';

import { Gestion, SeccionGestion } from './gestion';

describe('Gestion', () => {
  let component: Gestion;
  let fixture: ComponentFixture<Gestion>;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let data$: BehaviorSubject<Record<string, unknown>>;

  const crearTestBed = async (
    seccionInicial: string | null = 'transparencia',
    dataInicial: Record<string, unknown> = {},
  ) => {
    paramMap$ = new BehaviorSubject(
      convertToParamMap(seccionInicial ? { seccion: seccionInicial } : {}),
    );
    data$ = new BehaviorSubject(dataInicial);

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [Gestion],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$.asObservable(),
            data: data$.asObservable(),
            snapshot: {
              paramMap: paramMap$.value,
              data: dataInicial,
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Gestion);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await crearTestBed();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debería cargar la sección desde el parámetro de ruta y normalizar mayúsculas/espacios', async () => {
    paramMap$.next(convertToParamMap({ seccion: '  PRESUPUESTO  ' }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.seccionActiva).toBe('presupuesto');
    expect(fixture.nativeElement.querySelector('#sec-presupuesto')).not.toBeNull();
  });

  it('debería usar route.data cuando no hay parámetro seccion', async () => {
    await crearTestBed(null, { seccion: 'funciones' });

    expect(component.seccionActiva).toBe('funciones');
    expect(fixture.nativeElement.querySelector('#sec-funciones')).not.toBeNull();
  });

  it('debería caer en transparencia si la sección no es válida', async () => {
    paramMap$.next(convertToParamMap({ seccion: 'inexistente' }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.seccionActiva).toBe('transparencia');
    expect(fixture.nativeElement.querySelector('#sec-transparencia')).not.toBeNull();
  });

  it('debería renderizar todas las secciones válidas sin errores', async () => {
    const secciones: SeccionGestion[] = [
      'transparencia',
      'gestiones',
      'presupuesto',
      'contratacion',
      'planeacion',
      'politicas',
      'funciones',
    ];

    for (const seccion of secciones) {
      paramMap$.next(convertToParamMap({ seccion }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.seccionActiva).toBe(seccion);
      expect(fixture.nativeElement.querySelector(`#sec-${seccion}`)).not.toBeNull();
    }
  });

  it('debería renderizar las 9 fichas de proyectos institucionales con sus enlaces y conteo', async () => {
    paramMap$.next(convertToParamMap({ seccion: 'gestiones' }));
    fixture.detectChanges();
    await fixture.whenStable();

    const fichas = fixture.nativeElement.querySelectorAll(
      '.proyecto-ficha',
    ) as NodeListOf<HTMLAnchorElement>;
    expect(fichas.length).toBe(9);

    const hrefs = Array.from(fichas).map((el) => el.getAttribute('href'));
    expect(hrefs).toContain('/proyectos/prae');
    expect(hrefs).toContain('/proyectos/pescc');
    expect(hrefs).toContain('/proyectos/ppp-fresas');
    expect(hrefs).toContain('/proyectos/tic');

    const hintText = fixture.nativeElement.querySelector('.bloque-proyectos__hint')?.textContent ?? '';
    expect(hintText).toContain('9 proyectos');
  });

  it('debería actualizar --mx y --my al mover el puntero sobre una tarjeta', () => {
    const tarjeta = fixture.nativeElement.querySelector('.id-card') as HTMLElement | null;
    expect(tarjeta).not.toBeNull();

    tarjeta!.getBoundingClientRect = () =>
      ({
        left: 100,
        top: 50,
        width: 200,
        height: 100,
        right: 300,
        bottom: 150,
        x: 100,
        y: 50,
        toJSON: () => ({}),
      }) as DOMRect;

    tarjeta!.dispatchEvent(
      new MouseEvent('mousemove', { clientX: 160, clientY: 90, bubbles: true }),
    );

    expect(tarjeta!.style.getPropertyValue('--mx')).toBe('60px');
    expect(tarjeta!.style.getPropertyValue('--my')).toBe('40px');
  });

  it('debería marcar imagenBannerError y ocultar la imagen ante un error de carga', () => {
    const img = fixture.nativeElement.querySelector(
      '.banner-personaje-img',
    ) as HTMLImageElement | null;
    expect(img).not.toBeNull();

    img!.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(component.imagenBannerError).toBe(true);
    expect(img!.style.display).toBe('none');
  });
});
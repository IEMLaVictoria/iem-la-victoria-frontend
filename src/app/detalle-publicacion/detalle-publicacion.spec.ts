import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { DetallePublicacion } from './detalle-publicacion';

// Declaración global para que TypeScript reconozca las funciones de prueba
declare const describe: any;
declare const beforeEach: any;
declare const it: any;
declare const expect: any;

describe('DetallePublicacion', () => {
  let component: DetallePublicacion;
  let fixture: ComponentFixture<DetallePublicacion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetallePublicacion],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => '123'
              }
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DetallePublicacion);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
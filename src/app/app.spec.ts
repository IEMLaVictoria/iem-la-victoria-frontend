import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the institutional content', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const text = (compiled.textContent ?? '').replace(/\s+/g, ' ');
    expect(text).toContain('IEM LA VICTORIA');
    expect(text).toContain('Forjando líderes críticos, marcando la ruta del progreso');
  });

  it('should toggle dropdown menus and close all menus cleanly', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    app.menuMovilAbierto = true;
    app.alternarMenu('institucion');
    expect(app.menuInstitucionAbierto).toBe(true);
    expect(app.menuGestionAbierto).toBe(false);

    app.alternarMenu('gestion');
    expect(app.menuInstitucionAbierto).toBe(false);
    expect(app.menuGestionAbierto).toBe(true);

    app.cerrarMenus();
    expect(app.menuGestionAbierto).toBe(false);
    expect(app.menuMovilAbierto).toBe(false);
  });
}); 
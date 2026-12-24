import {
  ChangeDetectorRef,
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  HostListener,
  NgZone,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router, ActivatedRoute, NavigationEnd } from '@angular/router';
import { Subscription, catchError, filter, of, timeout } from 'rxjs';
import { PublicacionesService } from '../services/publicaciones.service';

export type DocumentoInstitucionalId = 'manual' | 'pei' | 'siee' | 'pmi';

export interface EnlacesDocumentosInstitucionales {
  manual: string;
  pei: string;
  siee: string;
  pmi: string;
}

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './inicio.html',
  styleUrls: ['./inicio.css']
})
export class Inicio implements OnInit, AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly pubService = inject(PublicacionesService);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly CACHE_CARRUSEL_KEY = 'iem_carrusel_cache_v1';
  private readonly CACHE_PUBS_KEY = 'iem_publicaciones_cache_v1';
  private readonly CACHE_DOCUMENTOS_ENLACES_KEY = 'iem_documentos_enlaces_v1';
  private readonly REQUEST_TIMEOUT_MS = 15000;
  private readonly TICK_MS = 100;
  private readonly PASO_PROGRESO = 2; // 100 / 2 * 100ms = 5s por slide

  private fragmentSub?: Subscription;
  private navSub?: Subscription;
  private scrollRetryTimer?: ReturnType<typeof setTimeout>;
  private autoplayTimer?: ReturnType<typeof setInterval>;
  private autoplayLugaresTimer?: ReturnType<typeof setInterval>;

  // --- CARRUSEL PRINCIPAL DINÁMICO ---
  slidesCarrusel: any[] = [];
  indice = 0;
  progresoPrincipal = 0;

  // --- CARRUSEL DE INSTALACIONES (LUGARES) ---
  instalaciones: any[] = [];
  indiceLugar = 0;
  totalLugares = 6;
  lugaresArray = [0, 1, 2, 3, 4, 5];

  // --- LISTAS DINÁMICAS DESDE EL SERVIDOR ---
  noticias: any[] = [];
  comunicados: any[] = [];
  convocatorias: any[] = [];
  celebraciones: any[] = [];

  // --- ENLACES DE DOCUMENTOS INSTITUCIONALES ---
  enlacesDocumentos: EnlacesDocumentosInstitucionales = {
    manual: '',
    pei: '',
    siee: '',
    pmi: ''
  };

  private readonly onInstalacionesActualizadas = (event: Event) => {
    const customEvent = event as CustomEvent<any[]>;
    const detalle = customEvent?.detail;
    if (Array.isArray(detalle) && detalle.length > 0) {
      this.aplicarInstalaciones(detalle);
    } else {
      this.cargarInstalacionesDesdeServidor();
    }
  };

  private readonly onDocumentosEnlacesActualizados = () => {
    this.ngZone.run(() => {
      this.cargarEnlacesDocumentos();
      this.cdr.detectChanges();
    });
  };

  private readonly onVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.detenerAutoplays();
    } else {
      if (this.slidesCarrusel.length > 0) {
        this.iniciarAutoplayPrincipal();
      }
      this.iniciarAutoplayLugares();
    }
  };

  ngOnInit(): void {
    this.cargarEnlacesDocumentos();

    if (typeof window !== 'undefined') {
      window.addEventListener('instalacionesActualizadas', this.onInstalacionesActualizadas);
      window.addEventListener(
        'iem_documentos_enlaces_actualizados',
        this.onDocumentosEnlacesActualizados
      );
      window.addEventListener('storage', this.onDocumentosEnlacesActualizados);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }

    this.iniciarAutoplayLugares();
    this.cargarCarruselDesdeServidor();
    this.cargarInstalacionesDesdeServidor();
    this.cargarDatosDesdeServidor();
  }

  ngAfterViewInit(): void {
    this.fragmentSub = this.route.fragment.subscribe((fragment) => {
      if (!fragment) return;
      this.scrollToFragmentConReintento(fragment);
    });

    this.navSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        const fragment = this.route.snapshot.fragment;
        if (fragment) {
          this.scrollToFragmentConReintento(fragment);
        }
      });
  }

  ngOnDestroy(): void {
    this.fragmentSub?.unsubscribe();
    this.navSub?.unsubscribe();
    if (this.scrollRetryTimer) {
      clearTimeout(this.scrollRetryTimer);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('instalacionesActualizadas', this.onInstalacionesActualizadas);
      window.removeEventListener(
        'iem_documentos_enlaces_actualizados',
        this.onDocumentosEnlacesActualizados
      );
      window.removeEventListener('storage', this.onDocumentosEnlacesActualizados);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    this.detenerAutoplays();
  }

  // =========================================================
  // DOCUMENTOS INSTITUCIONALES
  // =========================================================
  cargarEnlacesDocumentos(): void {
    const vacio: EnlacesDocumentosInstitucionales = {
      manual: '',
      pei: '',
      siee: '',
      pmi: ''
    };
    const parsed = this.leerCache<Partial<EnlacesDocumentosInstitucionales>>(
      this.CACHE_DOCUMENTOS_ENLACES_KEY
    );

    if (!parsed || typeof parsed !== 'object') {
      this.enlacesDocumentos = vacio;
      return;
    }

    this.enlacesDocumentos = {
      manual: typeof parsed.manual === 'string' ? parsed.manual.trim() : '',
      pei: typeof parsed.pei === 'string' ? parsed.pei.trim() : '',
      siee: typeof parsed.siee === 'string' ? parsed.siee.trim() : '',
      pmi: typeof parsed.pmi === 'string' ? parsed.pmi.trim() : ''
    };
  }

  obtenerEnlaceDocumento(id: DocumentoInstitucionalId): string {
    const url = (this.enlacesDocumentos?.[id] ?? '').trim();
    return /^https?:\/\//i.test(url) ? url : '';
  }

  private detenerAutoplays(): void {
    if (this.autoplayTimer) {
      clearInterval(this.autoplayTimer);
      this.autoplayTimer = undefined;
    }
    if (this.autoplayLugaresTimer) {
      clearInterval(this.autoplayLugaresTimer);
      this.autoplayLugaresTimer = undefined;
    }
  }

  onImgFallback(event: Event, fallbackSrc: string): void {
    const img = event.target as HTMLImageElement | null;
    if (!img || img.dataset['fallbackApplied'] === 'true') return;
    img.dataset['fallbackApplied'] = 'true';
    img.src = fallbackSrc;
  }

  private leerCache<T>(key: string): T | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  private guardarCache(key: string, value: unknown): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignora cuota llena o modo privado
    }
  }

  private scrollToFragmentConReintento(fragment: string, intento = 0): void {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    if (this.scrollRetryTimer) {
      clearTimeout(this.scrollRetryTimer);
      this.scrollRetryTimer = undefined;
    }

    const target =
      fragment === 'noticias'
        ? (document.getElementById('ancla-noticias') ??
           document.querySelector('#noticias .row.mb-5') ??
           document.getElementById('noticias'))
        : document.getElementById(fragment);

    if (target) {
      const headerEl = document.querySelector('header, .header, .navbar') as HTMLElement | null;
      const offset = headerEl ? headerEl.getBoundingClientRect().height + 16 : 84;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;

      requestAnimationFrame(() => {
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      });
      return;
    }

    if (intento < 10) {
      this.scrollRetryTimer = setTimeout(() => {
        this.scrollToFragmentConReintento(fragment, intento + 1);
      }, 120);
    }
  }

  @HostListener('window:focus')
  onWindowFocus(): void {
    this.cargarEnlacesDocumentos();
    this.cargarInstalacionesDesdeServidor();
  }

  private extraerUrlCruda(obj: any): string {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return (
      obj.imagen ||
      obj.imagen_url ||
      obj.url ||
      obj.foto ||
      obj.archivo ||
      obj.image ||
      ''
    );
  }

  private normalizarTituloCarrusel(rawTitulo: any): string {
    const limpio = (rawTitulo ?? '').toString().trim();
    if (!limpio || limpio.toUpperCase() === 'IEM LA VICTORIA') {
      return '';
    }
    return limpio;
  }

  private extraerTituloInstalacion(obj: any): string {
    if (!obj) return '';
    return (
      obj.titulo ||
      obj.nombre ||
      obj.etiqueta ||
      obj.caption ||
      obj.descripcion ||
      ''
    ).toString().trim();
  }

  cargarCarruselDesdeServidor(): void {
    const cached = this.leerCache<any[]>(this.CACHE_CARRUSEL_KEY);
    if (Array.isArray(cached) && cached.length > 0) {
      this.slidesCarrusel = cached;
      this.indice = 0;
      this.progresoPrincipal = 0;
      this.iniciarAutoplayPrincipal();
      this.cdr.detectChanges();
    }

    this.pubService
      .obtenerCarruselPrincipal()
      .pipe(
        timeout(this.REQUEST_TIMEOUT_MS),
        catchError((err) => {
          console.warn('Carrusel: usando respaldo/caché por red lenta:', err);
          return of(null);
        })
      )
      .subscribe((response: any) => {
        if (!response) {
          if (this.slidesCarrusel.length === 0) {
            this.slidesCarrusel = [
              { titulo: '', imagen: 'assets/Img/PRIMERA.jpg' },
              { titulo: '', imagen: 'assets/Img/SEGUNDA.jpg' }
            ];
            this.indice = 0;
            this.progresoPrincipal = 0;
            this.iniciarAutoplayPrincipal();
            this.cdr.detectChanges();
          }
          return;
        }

        const data = Array.isArray(response) ? response : (response?.results || []);
        const ordenados = [...data].sort((a: any, b: any) => (a.orden ?? 0) - (b.orden ?? 0));
        const normalizados = ordenados
          .map((slide: any) => ({
            ...slide,
            titulo: this.normalizarTituloCarrusel(slide?.titulo),
            imagen: this.obtenerUrlAbsoluta(this.extraerUrlCruda(slide))
          }))
          .filter((slide: any) => !!slide.imagen);

        if (normalizados.length > 0) {
          const cambioReal =
            JSON.stringify(normalizados.map((s: any) => s.imagen)) !==
            JSON.stringify(this.slidesCarrusel.map((s: any) => s.imagen));

          this.slidesCarrusel = normalizados;
          this.guardarCache(this.CACHE_CARRUSEL_KEY, normalizados);

          if (cambioReal || !this.autoplayTimer) {
            this.indice = 0;
            this.progresoPrincipal = 0;
            this.iniciarAutoplayPrincipal();
          }
          this.cdr.detectChanges();
        }
      });
  }

  cargarInstalacionesDesdeServidor(): void {
    const cacheMap = new Map<string, string>();
    let cacheLista: any[] = [];

    const localGuardado = this.leerCache<any[]>('iem_instalaciones_cache');
    if (Array.isArray(localGuardado) && localGuardado.length > 0) {
      cacheLista = localGuardado;
      localGuardado.forEach((item: any, idx: number) => {
        const titulo = this.extraerTituloInstalacion(item);
        if (titulo) {
          cacheMap.set(String(item.id ?? idx), titulo);
        }
      });
      this.aplicarInstalaciones(localGuardado);
    }

    const svc: any = this.pubService;
    if (typeof svc.obtenerInstalaciones === 'function') {
      svc
        .obtenerInstalaciones()
        .pipe(
          timeout(this.REQUEST_TIMEOUT_MS),
          catchError((err: any) => {
            console.warn('Instalaciones: usando caché por red lenta:', err);
            return of(null);
          })
        )
        .subscribe((response: any) => {
          if (!response) {
            if (cacheLista.length > 0) {
              this.aplicarInstalaciones(cacheLista);
            }
            return;
          }

          const dataServidor = Array.isArray(response) ? response : (response?.results || []);
          if (dataServidor.length > 0) {
            const idsServidor = new Set(dataServidor.map((x: any) => x.id));
            const soloLocales = cacheLista.filter((item: any) => !idsServidor.has(item.id));

            const enriquecida = [...dataServidor, ...soloLocales].map((item: any, idx: number) => {
              const tituloServidor = this.extraerTituloInstalacion(item);
              const tituloCache =
                cacheMap.get(String(item.id)) ||
                this.extraerTituloInstalacion(cacheLista[idx]) ||
                '';
              return {
                ...item,
                titulo: tituloServidor || tituloCache
              };
            });

            this.aplicarInstalaciones(enriquecida);
          } else if (cacheLista.length > 0) {
            this.aplicarInstalaciones(cacheLista);
          }
        });
    }
  }

  private aplicarInstalaciones(data: any[]): void {
    const ordenadas = [...data].sort((a: any, b: any) => (a.orden ?? 0) - (b.orden ?? 0));

    this.instalaciones = ordenadas
      .map((item: any) => ({
        ...item,
        titulo: this.extraerTituloInstalacion(item),
        imagen: this.obtenerUrlAbsoluta(this.extraerUrlCruda(item))
      }))
      .filter((item: any) => !!item.imagen);

    if (this.instalaciones.length > 0) {
      this.totalLugares = this.instalaciones.length;
      this.lugaresArray = Array.from({ length: this.instalaciones.length }, (_, i) => i);
    } else {
      this.totalLugares = 6;
      this.lugaresArray = [0, 1, 2, 3, 4, 5];
    }

    if (this.indiceLugar >= this.totalLugares) {
      this.indiceLugar = 0;
    }
    this.cdr.detectChanges();
  }

  obtenerImagenPrincipal(item: any): string {
    if (item?._imagenPrincipalResuelta !== undefined) {
      return item._imagenPrincipalResuelta;
    }

    let urlRaw = '';
    if (Array.isArray(item?.imagenes) && item.imagenes.length > 0) {
      urlRaw = this.extraerUrlCruda(item.imagenes[0]);
    }

    if (!urlRaw) {
      urlRaw = this.extraerUrlCruda(item);
    }

    const resuelta = this.obtenerUrlAbsoluta(urlRaw);
    if (item && typeof item === 'object') {
      item._imagenPrincipalResuelta = resuelta;
    }
    return resuelta;
  }

  obtenerUrlAbsoluta(url: string): string {
    if (!url) return '';

    if (url.startsWith('data:image') || url.startsWith('blob:')) {
      return url;
    }

    const cleanUrl = url.replace(/([?&])t=\d+&?/, '$1').replace(/[?&]$/, '');

    if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
      return cleanUrl;
    }

    if (cleanUrl.startsWith('assets/') || cleanUrl.startsWith('/assets/')) {
      return cleanUrl.startsWith('/') ? cleanUrl.slice(1) : cleanUrl;
    }

    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const baseUrl = isLocal ? 'http://127.0.0.1:8000' : 'https://colegiolavictoria.pythonanywhere.com';
    const rutaNormalizada = cleanUrl.startsWith('/') ? cleanUrl : `/${cleanUrl}`;
    return `${baseUrl}${rutaNormalizada}`;
  }

  private asignarPublicaciones(data: any[]): void {
    const dataProcesada = data.map((item: any) => {
      const copia = { ...item };
      if (Array.isArray(copia.imagenes) && copia.imagenes.length > 0) {
        copia.imagenes = [...copia.imagenes]
          .sort((a: any, b: any) => (a.orden || 0) - (b.orden || 0))
          .map((img: any) => ({
            ...img,
            imagen: this.obtenerUrlAbsoluta(this.extraerUrlCruda(img))
          }));
      }
      const imgDirecta = this.extraerUrlCruda(copia);
      if (imgDirecta) {
        copia.imagen = this.obtenerUrlAbsoluta(imgDirecta);
      }
      copia._imagenPrincipalResuelta = undefined;
      return copia;
    });

    this.noticias = dataProcesada.filter((p: any) => Number(p.tipo) === 1).slice(0, 3);
    this.comunicados = dataProcesada.filter((p: any) => Number(p.tipo) === 2).slice(0, 3);
    this.convocatorias = dataProcesada.filter((p: any) => Number(p.tipo) === 3).slice(0, 3);
    this.celebraciones = dataProcesada.filter((p: any) => Number(p.tipo) === 4).slice(0, 3);
    this.cdr.detectChanges();
  }

  cargarDatosDesdeServidor(): void {
    const cachedPubs = this.leerCache<any[]>(this.CACHE_PUBS_KEY);
    if (Array.isArray(cachedPubs) && cachedPubs.length > 0) {
      this.asignarPublicaciones(cachedPubs);
    }

    this.pubService
      .obtenerPublicaciones()
      .pipe(
        timeout(this.REQUEST_TIMEOUT_MS),
        catchError((err) => {
          console.warn('Publicaciones: usando caché por red lenta:', err);
          return of(null);
        })
      )
      .subscribe((response: any) => {
        if (!response) return;

        const data = Array.isArray(response) ? response : (response?.results || []);
        this.guardarCache(this.CACHE_PUBS_KEY, data);
        this.asignarPublicaciones(data);
      });
  }

  avanzarPrincipal(direccion: number): void {
    if (this.slidesCarrusel.length === 0) return;

    this.indice += direccion;
    if (this.indice < 0) {
      this.indice = this.slidesCarrusel.length - 1;
    } else if (this.indice >= this.slidesCarrusel.length) {
      this.indice = 0;
    }
    this.cdr.markForCheck();
  }

  mover(direccion: number): void {
    this.avanzarPrincipal(direccion);
    this.reiniciarAutoplayPrincipal();
  }

  iniciarAutoplayPrincipal(): void {
    if (this.autoplayTimer) {
      clearInterval(this.autoplayTimer);
      this.autoplayTimer = undefined;
    }
    if (this.slidesCarrusel.length <= 1) {
      this.progresoPrincipal = 0;
      return;
    }

    this.ngZone.runOutsideAngular(() => {
      this.autoplayTimer = setInterval(() => {
        this.ngZone.run(() => {
          this.progresoPrincipal += this.PASO_PROGRESO;

          if (this.progresoPrincipal >= 100) {
            this.progresoPrincipal = 0;
            this.avanzarPrincipal(1);
          }

          this.cdr.detectChanges();
        });
      }, this.TICK_MS);
    });
  }

  reiniciarAutoplayPrincipal(): void {
    if (this.autoplayTimer) {
      clearInterval(this.autoplayTimer);
      this.autoplayTimer = undefined;
    }
    this.progresoPrincipal = 0;
    this.iniciarAutoplayPrincipal();
    this.cdr.detectChanges();
  }

  avanzarLugar(direccion: number): void {
    if (this.totalLugares <= 0) return;

    this.indiceLugar += direccion;
    if (this.indiceLugar < 0) {
      this.indiceLugar = this.totalLugares - 1;
    } else if (this.indiceLugar >= this.totalLugares) {
      this.indiceLugar = 0;
    }
    this.cdr.markForCheck();
  }

  moverLugar(direccion: number): void {
    this.avanzarLugar(direccion);
    this.iniciarAutoplayLugares();
  }

  irALugar(index: number): void {
    this.indiceLugar = index;
    this.iniciarAutoplayLugares();
    this.cdr.detectChanges();
  }

  iniciarAutoplayLugares(): void {
    if (this.autoplayLugaresTimer) {
      clearInterval(this.autoplayLugaresTimer);
      this.autoplayLugaresTimer = undefined;
    }
    this.ngZone.runOutsideAngular(() => {
      this.autoplayLugaresTimer = setInterval(() => {
        this.ngZone.run(() => {
          this.avanzarLugar(1);
          this.cdr.detectChanges();
        });
      }, 5000);
    });
  }
}
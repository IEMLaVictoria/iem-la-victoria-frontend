import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { NotificacionesToastComponent } from './components/notificaciones-toast/notificaciones-toast';

export type MenuClave = 'institucion' | 'gestion' | 'academica' | 'comunidad' | 'tramites';

export interface AnuncioInicioItem {
  id: string;
  publicacionId?: string | number;
  slug?: string;
  titulo: string;
  imagen: string;
  enlace?: string;
  orden: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NotificacionesToastComponent
  ],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class App implements OnInit, OnDestroy {
  private static readonly STORAGE_KEY = 'publicaciones_iem';
  private static readonly INTERVALO_AUTOPLAY_MS = 4500;
  private static readonly INTERVALO_AUTOPLAY_LENTO_MS = 6500;
  private static readonly RETRASO_LOADER_MS = 220;
  private static readonly TIMEOUT_LOADER_MS = 12000;

  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  private lastScrollTop = 0;
  private routerSub?: Subscription;
  private autoplayTimer?: ReturnType<typeof setInterval>;
  private loaderDelayTimer?: ReturnType<typeof setTimeout>;
  private loaderSafetyTimer?: ReturnType<typeof setTimeout>;
  private readonly imagenesPrecargadas = new Set<string>();
  private readonly imagenesConError = new Set<string>();
  private readonly orientacionPorSrc = new Map<string, boolean>();

  isHeaderHidden = false;
  menuMovilAbierto = false;
  menuInstitucionAbierto = false;
  menuGestionAbierto = false;
  menuAcademicaAbierto = false;
  menuComunidadAbierto = false;
  menuTramitesAbierto = false;

  mostrarLoaderGlobal = false;
  conexionLenta = false;
  prefiereMovimientoReducido = false;

  anunciosInicio: AnuncioInicioItem[] = [];
  anuncioModalAbierto = false;
  indiceAnuncio = 0;
  pausarAutoplayAnuncio = false;
  imagenAnuncioCargando = false;
  anuncioEsVertical = false;

  ngOnInit(): void {
    this.detectarPreferenciasSistema();
    this.retirarBootLoader();
    this.precargarSimbolosInstitucionales();
    this.cargarAnunciosInicio(this.esPaginaInicio);

    this.routerSub = this.router.events
      .pipe(
        filter(
          (event): event is
            | NavigationStart
            | NavigationEnd
            | NavigationCancel
            | NavigationError =>
            event instanceof NavigationStart ||
            event instanceof NavigationEnd ||
            event instanceof NavigationCancel ||
            event instanceof NavigationError
        )
      )
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          this.programarLoaderNavegacion();
          return;
        }

        this.ocultarLoaderNavegacion();
        this.cerrarMenus();
        this.isHeaderHidden = false;
        this.lastScrollTop = Math.max(0, this.getScrollTop());

        if (!this.esPaginaInicio) {
          this.anuncioModalAbierto = false;
          this.sincronizarScrollPagina(false);
          this.detenerAutoplayAnuncios();
        } else {
          this.cargarAnunciosInicio(false);
        }
      });
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
    this.detenerAutoplayAnuncios();
    this.anuncioModalAbierto = false;
    this.sincronizarScrollPagina(false);
    this.ocultarLoaderNavegacion();
  }

  // Retira el splash inicial del index.html una vez que Angular ya montó la vista
  private retirarBootLoader(): void {
    if (typeof document === 'undefined') {
      return;
    }
    const bootEl = document.getElementById('boot-loader');
    if (!bootEl) {
      return;
    }
    const remove = () => {
      bootEl.classList.add('is-hiding');
      setTimeout(() => bootEl.remove(), 260);
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(remove));
    } else {
      remove();
    }
  }

  // Oculta dinámicamente el header y el footer tanto en /login como en /admin
  get esPaginaLogin(): boolean {
    const url = this.router.url || '';
    return url.includes('/login') || url.includes('/admin');
  }

  // Verdadero solo en la portada de inicio
  get esPaginaInicio(): boolean {
    const cleanUrl = (this.router.url || '/').split('?')[0].split('#')[0];
    return cleanUrl === '/' || cleanUrl === '/inicio';
  }

  get anuncioActual(): AnuncioInicioItem | undefined {
    return this.anunciosInicio[this.indiceAnuncio];
  }

  // Evita doble scrollbar en el fondo mientras el modal de anuncios está abierto
  private sincronizarScrollPagina(bloquear: boolean): void {
    if (typeof document === 'undefined') {
      return;
    }
    const debeBloquear =
      bloquear && this.anuncioModalAbierto && !this.esPaginaLogin && this.esPaginaInicio;
    document.body.style.overflow = debeBloquear ? 'hidden' : '';
  }

  // --- Rendimiento, conexión lenta y precarga ---
  private detectarPreferenciasSistema(): void {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.prefiereMovimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    this.detectarCalidadConexion();
  }

  private detectarCalidadConexion(): void {
    if (typeof navigator === 'undefined') {
      return;
    }
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    const tipo = nav.connection?.effectiveType ?? '';
    this.conexionLenta =
      Boolean(nav.connection?.saveData) ||
      tipo === 'slow-2g' ||
      tipo === '2g' ||
      tipo === '3g' ||
      !navigator.onLine;
  }

  private precargarSimbolosInstitucionales(): void {
    if (this.conexionLenta) {
      return;
    }
    this.precargarImagenes(['assets/Escudo y Simbolos/Escudovictoria.png']);
  }

  private precargarImagenes(urls: string[]): void {
    if (typeof Image === 'undefined') {
      return;
    }
    urls.forEach((src) => {
      const limpia = (src || '').trim();
      if (!limpia || this.imagenesPrecargadas.has(limpia) || this.imagenesConError.has(limpia)) {
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.imagenesPrecargadas.add(limpia);
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          this.orientacionPorSrc.set(limpia, img.naturalHeight > img.naturalWidth * 1.12);
        }
        if (this.anuncioActual?.imagen === limpia) {
          this.anuncioEsVertical = this.orientacionPorSrc.get(limpia) ?? false;
          this.imagenAnuncioCargando = false;
          this.cdr.detectChanges();
        }
      };
      img.onerror = () => {
        this.imagenesConError.add(limpia);
        if (this.anuncioActual?.imagen === limpia && this.imagenAnuncioCargando) {
          this.onErrorImagenAnuncio();
        }
      };
      img.src = limpia;
    });
  }

  private programarLoaderNavegacion(): void {
    this.detectarCalidadConexion();
    this.limpiarTimersLoader();

    const retraso = this.conexionLenta ? 60 : App.RETRASO_LOADER_MS;
    this.loaderDelayTimer = setTimeout(() => {
      this.mostrarLoaderGlobal = true;
      this.cdr.detectChanges();
    }, retraso);

    this.loaderSafetyTimer = setTimeout(() => {
      this.ocultarLoaderNavegacion();
    }, App.TIMEOUT_LOADER_MS);
  }

  private limpiarTimersLoader(): void {
    if (this.loaderDelayTimer) {
      clearTimeout(this.loaderDelayTimer);
      this.loaderDelayTimer = undefined;
    }
    if (this.loaderSafetyTimer) {
      clearTimeout(this.loaderSafetyTimer);
      this.loaderSafetyTimer = undefined;
    }
  }

  private ocultarLoaderNavegacion(): void {
    this.limpiarTimersLoader();
    if (this.mostrarLoaderGlobal) {
      this.mostrarLoaderGlobal = false;
      this.cdr.detectChanges();
    }
  }

  // Quita el foco visual pegado después de soltar un clic o toque
  soltarFoco(event: Event): void {
    const target = event.currentTarget as HTMLElement | null;
    target?.blur();
  }

  // Alterna un submenú desplegable y cierra los demás sin cerrar el menú móvil
  alternarMenu(menu: MenuClave): void {
    const estabaAbierto = this.estaAbierto(menu);
    this.cerrarSubmenus();

    if (!estabaAbierto) {
      switch (menu) {
        case 'institucion':
          this.menuInstitucionAbierto = true;
          break;
        case 'gestion':
          this.menuGestionAbierto = true;
          break;
        case 'academica':
          this.menuAcademicaAbierto = true;
          break;
        case 'comunidad':
          this.menuComunidadAbierto = true;
          break;
        case 'tramites':
          this.menuTramitesAbierto = true;
          break;
      }
    }
  }

  private cerrarSubmenus(): void {
    this.menuInstitucionAbierto = false;
    this.menuGestionAbierto = false;
    this.menuAcademicaAbierto = false;
    this.menuComunidadAbierto = false;
    this.menuTramitesAbierto = false;
  }

  cerrarMenus(): void {
    this.cerrarSubmenus();
    this.menuMovilAbierto = false;
  }

  private estaAbierto(menu: MenuClave): boolean {
    switch (menu) {
      case 'institucion':
        return this.menuInstitucionAbierto;
      case 'gestion':
        return this.menuGestionAbierto;
      case 'academica':
        return this.menuAcademicaAbierto;
      case 'comunidad':
        return this.menuComunidadAbierto;
      case 'tramites':
        return this.menuTramitesAbierto;
    }
  }

  private get hayMenuAbierto(): boolean {
    return (
      this.menuInstitucionAbierto ||
      this.menuGestionAbierto ||
      this.menuAcademicaAbierto ||
      this.menuComunidadAbierto ||
      this.menuTramitesAbierto
    );
  }

  private getScrollTop(): number {
    if (typeof window === 'undefined') {
      return 0;
    }
    return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }

  // --- Lógica de anuncios en portada ---
  cargarAnunciosInicio(forzarApertura = false): void {
    if (typeof window === 'undefined') {
      return;
    }

    const raw = window.localStorage.getItem(App.STORAGE_KEY);
    if (!raw) {
      this.limpiarEstadoAnuncios();
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      const lista = Array.isArray(parsed) ? parsed : [];
      const items: AnuncioInicioItem[] = [];

      lista.forEach((pub: any, idx: number) => {
        const marcado = Boolean(
          pub?.mostrarEnInicioAnuncio ??
          pub?.mostrar_en_inicio_anuncio ??
          pub?.anuncioInicio ??
          pub?.es_anuncio_inicio
        );
        if (!marcado) {
          return;
        }

        const publicacionId = pub?.id;
        const slug = pub?.slug ? String(pub.slug).trim() : '';
        const baseId = String(publicacionId ?? slug ?? idx);
        const titulo = String(pub?.titulo ?? pub?.nombre ?? 'Anuncio institucional');
        const enlace = slug
          ? `/publicaciones/${slug}`
          : publicacionId !== undefined && publicacionId !== null
            ? `/publicaciones/${publicacionId}`
            : undefined;
        const orden = Number(pub?.ordenAnuncio ?? pub?.orden_anuncio ?? 0) || 0;

        const imgs: string[] =
          Array.isArray(pub?.imagenes) && pub.imagenes.length > 0
            ? pub.imagenes
            : Array.isArray(pub?.galeria) && pub.galeria.length > 0
              ? pub.galeria
              : pub?.imagen
                ? [pub.imagen]
                : [];

        imgs
          .map((src) => (typeof src === 'string' ? src.trim() : ''))
          .filter((src) => src.length > 0)
          .forEach((imagen, imgIdx) => {
            items.push({
              id: `${baseId}-${imgIdx}`,
              publicacionId,
              slug,
              titulo,
              imagen,
              enlace,
              orden
            });
          });
      });

      items.sort((a, b) => a.orden - b.orden);
      this.anunciosInicio = items;
      this.indiceAnuncio = 0;

      if (items.length === 0) {
        this.limpiarEstadoAnuncios();
        return;
      }

      if (!this.conexionLenta) {
        this.precargarImagenes(items.map((i) => i.imagen));
      }
      this.actualizarEstadoSlideActual();

      if (forzarApertura && this.esPaginaInicio && !this.esPaginaLogin) {
        this.anuncioModalAbierto = true;
        this.sincronizarScrollPagina(true);
        this.iniciarAutoplayAnuncios();
      } else if (!this.esPaginaInicio || this.esPaginaLogin) {
        this.anuncioModalAbierto = false;
        this.sincronizarScrollPagina(false);
        this.detenerAutoplayAnuncios();
      } else if (this.anuncioModalAbierto) {
        this.sincronizarScrollPagina(true);
        this.iniciarAutoplayAnuncios();
      }

      this.cdr.detectChanges();
    } catch {
      this.limpiarEstadoAnuncios();
    }
  }

  private limpiarEstadoAnuncios(): void {
    this.anunciosInicio = [];
    this.anuncioModalAbierto = false;
    this.indiceAnuncio = 0;
    this.imagenAnuncioCargando = false;
    this.anuncioEsVertical = false;
    this.sincronizarScrollPagina(false);
    this.detenerAutoplayAnuncios();
    this.cdr.detectChanges();
  }

  private actualizarEstadoSlideActual(): void {
    const actual = this.anuncioActual?.imagen;
    this.imagenAnuncioCargando = Boolean(
      actual && !this.imagenesPrecargadas.has(actual) && !this.imagenesConError.has(actual)
    );
    this.anuncioEsVertical = actual ? (this.orientacionPorSrc.get(actual) ?? false) : false;
  }

  onImagenAnuncioCargada(event?: Event): void {
    const img = event?.target as HTMLImageElement | null;
    const src = this.anuncioActual?.imagen;

    if (src) {
      this.imagenesPrecargadas.add(src);
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const esVertical = img.naturalHeight > img.naturalWidth * 1.12;
        this.orientacionPorSrc.set(src, esVertical);
        this.anuncioEsVertical = esVertical;
      }
    }

    this.imagenAnuncioCargando = false;
    this.iniciarAutoplayAnuncios();
    this.cdr.detectChanges();
  }

  onErrorImagenAnuncio(): void {
    const src = this.anuncioActual?.imagen;
    if (src) {
      this.imagenesConError.add(src);
    }
    this.imagenAnuncioCargando = false;
    this.iniciarAutoplayAnuncios();
    this.cdr.detectChanges();
  }

  iniciarAutoplayAnuncios(): void {
    this.detenerAutoplayAnuncios();

    if (
      typeof window === 'undefined' ||
      this.prefiereMovimientoReducido ||
      !this.anuncioModalAbierto ||
      !this.esPaginaInicio ||
      this.anunciosInicio.length <= 1 ||
      this.pausarAutoplayAnuncio ||
      this.anuncioEsVertical
    ) {
      return;
    }

    const intervalo = this.conexionLenta ? App.INTERVALO_AUTOPLAY_LENTO_MS : App.INTERVALO_AUTOPLAY_MS;
    this.autoplayTimer = setInterval(() => {
      if (
        !this.anuncioModalAbierto ||
        this.pausarAutoplayAnuncio ||
        this.anunciosInicio.length <= 1 ||
        this.anuncioEsVertical
      ) {
        return;
      }
      this.indiceAnuncio = (this.indiceAnuncio + 1) % this.anunciosInicio.length;
      this.actualizarEstadoSlideActual();
      this.cdr.detectChanges();
    }, intervalo);
  }

  detenerAutoplayAnuncios(): void {
    if (this.autoplayTimer) {
      clearInterval(this.autoplayTimer);
      this.autoplayTimer = undefined;
    }
  }

  onMouseEnterAnuncio(): void {
    this.pausarAutoplayAnuncio = true;
    this.detenerAutoplayAnuncios();
  }

  onMouseLeaveAnuncio(): void {
    this.pausarAutoplayAnuncio = false;
    this.iniciarAutoplayAnuncios();
  }

  cerrarAnuncioModal(): void {
    this.anuncioModalAbierto = false;
    this.pausarAutoplayAnuncio = false;
    this.sincronizarScrollPagina(false);
    this.detenerAutoplayAnuncios();
    this.cdr.detectChanges();
  }

  irADetalleAnuncio(anuncio?: AnuncioInicioItem): void {
    const objetivo = anuncio ?? this.anuncioActual;
    this.cerrarAnuncioModal();
    this.cerrarMenus();

    if (!objetivo) {
      return;
    }

    if (objetivo.enlace && objetivo.enlace.trim().length > 0) {
      this.router.navigateByUrl(objetivo.enlace);
      return;
    }

    const identificador = objetivo.slug || objetivo.publicacionId;
    if (identificador !== undefined && identificador !== null && String(identificador).length > 0) {
      this.router.navigate(['/publicaciones', identificador]);
    }
  }

  anteriorAnuncio(): void {
    if (this.anunciosInicio.length <= 1) {
      return;
    }
    this.indiceAnuncio =
      (this.indiceAnuncio - 1 + this.anunciosInicio.length) % this.anunciosInicio.length;
    this.actualizarEstadoSlideActual();
    this.iniciarAutoplayAnuncios();
    this.cdr.detectChanges();
  }

  siguienteAnuncio(): void {
    if (this.anunciosInicio.length <= 1) {
      return;
    }
    this.indiceAnuncio = (this.indiceAnuncio + 1) % this.anunciosInicio.length;
    this.actualizarEstadoSlideActual();
    this.iniciarAutoplayAnuncios();
    this.cdr.detectChanges();
  }

  seleccionarAnuncio(index: number): void {
    if (index >= 0 && index < this.anunciosInicio.length) {
      this.indiceAnuncio = index;
      this.actualizarEstadoSlideActual();
      this.iniciarAutoplayAnuncios();
      this.cdr.detectChanges();
    }
  }

  @HostListener('window:online')
  @HostListener('window:offline')
  onCambioConectividad(): void {
    this.detectarCalidadConexion();
    if (!this.conexionLenta) {
      this.precargarSimbolosInstitucionales();
      if (this.anunciosInicio.length > 0) {
        this.precargarImagenes(this.anunciosInicio.map((i) => i.imagen));
      }
    }
    this.cdr.detectChanges();
  }

  @HostListener('window:storage', ['$event'])
  onStorageChange(event: StorageEvent): void {
    if (event.key === App.STORAGE_KEY) {
      this.cargarAnunciosInicio(this.esPaginaInicio);
    }
  }

  @HostListener('window:publicaciones_iem_actualizadas')
  onPublicacionesActualizadas(): void {
    this.cargarAnunciosInicio(this.esPaginaInicio);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target || !target.closest('.header')) {
      this.cerrarMenus();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.anuncioModalAbierto) {
      this.cerrarAnuncioModal();
      return;
    }
    this.cerrarMenus();
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    const currentScroll = Math.max(0, this.getScrollTop());
    const delta = currentScroll - this.lastScrollTop;

    if (this.hayMenuAbierto && Math.abs(delta) > 12) {
      this.cerrarSubmenus();
    }

    if (currentScroll <= 80 || this.menuMovilAbierto || this.hayMenuAbierto || this.anuncioModalAbierto) {
      this.isHeaderHidden = false;
    } else if (delta > 6) {
      this.isHeaderHidden = true;
    } else if (delta < -6) {
      this.isHeaderHidden = false;
    }

    this.lastScrollTop = currentScroll;
  }

  scrollToTop(): void {
    if (typeof window === 'undefined') {
      return;
    }
    window.scrollTo({
      top: 0,
      behavior: this.prefiereMovimientoReducido ? 'auto' : 'smooth'
    });
  }
}
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  NgZone,
  OnDestroy,
  OnInit,
  ViewChild,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, ParamMap } from '@angular/router';
import { Subscription, catchError, combineLatest, of, timeout } from 'rxjs';

export type SeccionInstitucion =
  | 'identidad'
  | 'gobierno-escolar'
  | 'talento-humano'
  | 'documentos'
  | 'sedes';

export type DocumentoInstitucionalId = 'manual' | 'pei' | 'siee' | 'pmi';

export type GeneroAvatarMsn = 'mujer' | 'hombre';

export interface IntegranteTalento {
  id: number;
  nombre: string;
  cargo: string;
  genero_avatar: GeneroAvatarMsn;
  foto: string | null;
  enlace?: string;
  descripcion: string;
  orden?: number;
  activo?: boolean;
  fotoFallida?: boolean;
}

export interface DocumentoInstitucional {
  id: DocumentoInstitucionalId;
  titulo: string;
  descripcion: string;
  emoji: string;
  url: string;
  textoBoton?: string;
}

interface DocumentoApiItem {
  id?: number | string;
  clave?: string;
  titulo?: string;
  descripcion?: string;
  url?: string;
}

interface BannerInfo {
  badge: string;
  titulo: string;
  subtitulo: string;
  imagen: string;
  altImagen: string;
}

const ALIAS_SECCION: Record<string, SeccionInstitucion> = {
  identidad: 'identidad',
  simbolos: 'identidad',
  'identidad-simbolos': 'identidad',
  'gobierno-escolar': 'gobierno-escolar',
  gobierno: 'gobierno-escolar',
  gobiernoescolar: 'gobierno-escolar',
  organigrama: 'gobierno-escolar',
  'talento-humano': 'talento-humano',
  talento: 'talento-humano',
  documentos: 'documentos',
  sedes: 'sedes'
};

@Component({
  selector: 'app-institucion',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './institucion.html',
  styleUrls: ['./institucion.css']
})
export class Institucion implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly ngZone = inject(NgZone);

  private readonly CACHE_TALENTO_KEY = 'iem_talento_humano_cache_v1';
  private readonly CACHE_DOCUMENTOS_ENLACES_KEY = 'iem_documentos_enlaces_v1';
  private readonly REQUEST_TIMEOUT_MS = 15000;
  private readonly API_BASE_URL = 'https://colegiolavictoria.pythonanywhere.com';
  private readonly ORGANIGRAMA_ANCHO_BASE = 1220;
  private readonly ORGANIGRAMA_ALTO_BASE = 898;
  private readonly ZOOM_MIN = 0.5;
  private readonly ZOOM_MAX = 2.2;

  private routeSub?: Subscription;
  private talentoSub?: Subscription;
  private docsSub?: Subscription;
  private resizeObserver?: ResizeObserver;
  private organigramaStageEl?: HTMLElement;

  // Estado para paneo (arrastrar con mouse/táctil)
  private panPointerId: number | null = null;
  private panStartX = 0;
  private panStartY = 0;
  private panScrollLeft = 0;
  private panScrollTop = 0;

  @ViewChild('organigramaRef') organigramaRef?: ElementRef<HTMLElement>;
  @ViewChild('audioHimno') audioHimnoRef?: ElementRef<HTMLAudioElement>;

  @ViewChild('organigramaStage')
  set organigramaStageSetter(el: ElementRef<HTMLElement> | undefined) {
    this.organigramaStageEl = el?.nativeElement;
    this.conectarObserverOrganigrama();
  }

  seccionActiva: SeccionInstitucion = 'identidad';
  audioHimnoUrl = encodeURI('assets/audio/Himno IEM La Victoria.mp3');
  reproduciendoHimno = false;
  errorAudioHimno = false;
  imagenBannerError = false;
  estaPantallaCompleta = false;
  pantallaCompletaFallback = false;

  // Zoom y arrastre del organigrama
  zoomOrganigrama = 1;
  arrastrandoOrganigrama = false;

  listaTalento: IntegranteTalento[] = [];
  cargandoTalento = false;

  documentosInstitucionales: DocumentoInstitucional[] = [
    {
      id: 'manual',
      titulo: 'Manual de Convivencia',
      emoji: '📘',
      descripcion:
        'Articulado con la Ley 1620 de 2013 y el Decreto 1965 de 2013 para la promoción de derechos, prevención de violencias y ruta de atención integral.',
      url: '',
      textoBoton: 'Ver documento'
    },
    {
      id: 'pei',
      titulo: 'Proyecto Educativo Institucional (PEI)',
      emoji: '🏫',
      descripcion:
        'Define los principios, horizontes pedagógicos, identidad y lineamientos que orientan la formación integral en la institución.',
      url: '',
      textoBoton: 'Ver documento'
    },
    {
      id: 'siee',
      titulo: 'Sistema Institucional de Evaluación (SIEE)',
      emoji: '🎓',
      descripcion:
        'Aprobado por el Consejo Directivo conforme al Decreto 1290 de 2009; establece criterios, escalas y seguimiento académico.',
      url: '',
      textoBoton: 'Ver documento'
    },
    {
      id: 'pmi',
      titulo: 'Plan de Mejoramiento Institucional (PMI)',
      emoji: '📅',
      descripcion:
        'Instrumento de planeación trienal actualizado anualmente a partir de los resultados de la autoevaluación institucional.',
      url: '',
      textoBoton: 'Ver documento'
    }
  ];

  private readonly banners: Record<SeccionInstitucion, BannerInfo> = {
    identidad: {
      badge: 'NUESTRA INSTITUCIÓN',
      titulo: 'Identidad y Símbolos Institucionales',
      subtitulo:
        'Misión, visión, lema, escudo, bandera e himno que representan nuestra historia y valores.',
      imagen: 'assets/Personajes/Banner/Documentos.png',
      altImagen: 'Personaje institucional I.E.M. La Victoria'
    },
    'gobierno-escolar': {
      badge: 'NUESTRA INSTITUCIÓN',
      titulo: 'Gobierno Escolar',
      subtitulo:
        'Participación democrática de los diferentes estamentos conforme a la Ley 115.',
      imagen: 'assets/Personajes/Banner/Documentos.png',
      altImagen: 'Personaje institucional - Gobierno Escolar'
    },
    'talento-humano': {
      badge: 'NUESTRA INSTITUCIÓN',
      titulo: 'Equipo de Talento Humano',
      subtitulo:
        'Equipo directivo, docente, orientación, inclusión y personal de apoyo institucional.',
      imagen: 'assets/Personajes/Banner/Documentos.png',
      altImagen: 'Personaje institucional - Talento Humano'
    },
    documentos: {
      badge: 'NUESTRA INSTITUCIÓN',
      titulo: 'Documentos Institucionales',
      subtitulo:
        'Manual de Convivencia, PEI, SIEE y PMI que fundamentan nuestra gestión educativa.',
      imagen: 'assets/Personajes/Banner/Documentos.png',
      altImagen: 'Personaje institucional - Documentos'
    },
    sedes: {
      badge: 'NUESTRA INSTITUCIÓN',
      titulo: 'Sedes y Horarios',
      subtitulo:
        'Cobertura en nuestras cuatro sedes ubicadas en el Corregimiento de Catambuco.',
      imagen: 'assets/Personajes/Banner/Documentos.png',
      altImagen: 'Personaje institucional - Sedes y Horarios'
    }
  };

  private readonly onDocumentosEnlacesActualizados = () => {
    this.ngZone.run(() => {
      this.cargarEnlacesDocumentos();
      this.cdr.markForCheck();
    });
  };

  ngOnInit(): void {
    this.cargarEnlacesDocumentos();

    if (typeof window !== 'undefined') {
      window.addEventListener(
        'iem_documentos_enlaces_actualizados',
        this.onDocumentosEnlacesActualizados
      );
      window.addEventListener('storage', this.onDocumentosEnlacesActualizados);
    }

    this.routeSub = combineLatest([
      this.route.paramMap,
      this.route.queryParamMap,
      this.route.data,
      this.route.fragment
    ]).subscribe(
      ([params, queryParams, data, fragment]: [
        ParamMap,
        ParamMap,
        Record<string, unknown>,
        string | null
      ]) => {
        this.imagenBannerError = false;

        const desdeParam = params.get('seccion');
        const desdeQuery = queryParams.get('seccion');
        const desdeData = typeof data['seccion'] === 'string' ? data['seccion'] : null;

        const candidata = this.normalizarSeccion(
          desdeQuery ?? desdeParam ?? desdeData ?? fragment
        );

        this.seccionActiva = candidata ?? 'identidad';

        if (this.seccionActiva !== 'identidad') {
          this.pausarHimno();
        }

        if (this.seccionActiva === 'talento-humano') {
          this.cargarTalentoDesdeApi();
        }

        if (this.seccionActiva === 'documentos') {
          this.cargarEnlacesDocumentos();
        }

        if (
          this.seccionActiva !== 'gobierno-escolar' &&
          (this.estaPantallaCompleta || this.pantallaCompletaFallback)
        ) {
          void this.salirPantallaCompleta();
        }

        if (this.seccionActiva === 'gobierno-escolar') {
          this.zoomOrganigrama = 1;
          this.programarEscalaOrganigrama();
        }

        if (fragment) {
          this.scrollAFragmento(fragment);
        }

        this.cdr.markForCheck();
      }
    );
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    this.talentoSub?.unsubscribe();
    this.docsSub?.unsubscribe();
    this.resizeObserver?.disconnect();
    this.pausarHimno();
    if (typeof window !== 'undefined') {
      window.removeEventListener(
        'iem_documentos_enlaces_actualizados',
        this.onDocumentosEnlacesActualizados
      );
      window.removeEventListener('storage', this.onDocumentosEnlacesActualizados);
    }
    if (
      typeof document !== 'undefined' &&
      document.fullscreenElement === this.organigramaRef?.nativeElement
    ) {
      document.exitFullscreen().catch(() => undefined);
    }
  }

  @HostListener('window:focus')
  onWindowFocus(): void {
    this.cargarEnlacesDocumentos();
    this.cdr.markForCheck();
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.actualizarEscalaOrganigrama();
  }

  trackByPersona(index: number, persona: IntegranteTalento): number | string {
    return persona?.id ?? persona?.nombre ?? index;
  }

  trackByDocId(_index: number, doc: DocumentoInstitucional): DocumentoInstitucionalId {
    return doc.id;
  }

  get zoomOrganigramaPorcentaje(): number {
    return Math.round(this.zoomOrganigrama * 100);
  }

  // =========================================================
  // ENLACES DE DOCUMENTOS INSTITUCIONALES (API + CACHÉ LOCAL)
  // =========================================================
  private leerCacheDocumentos(): Record<string, string> {
    if (typeof localStorage === 'undefined') return {};
    try {
      const raw = localStorage.getItem(this.CACHE_DOCUMENTOS_ENLACES_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
    } catch {
      return {};
    }
  }

  private guardarCacheDocumentos(mapa: Record<string, string>): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(this.CACHE_DOCUMENTOS_ENLACES_KEY, JSON.stringify(mapa));
    } catch {
      // Ignora cuota llena o modo privado
    }
  }

  private aplicarMapaDocumentos(mapa: Record<string, string>): void {
    this.documentosInstitucionales = this.documentosInstitucionales.map((doc) => {
      const cruda = typeof mapa[doc.id] === 'string' ? mapa[doc.id].trim() : '';
      return {
        ...doc,
        url: this.esEnlaceSeguro(cruda) ? cruda : ''
      };
    });
  }

  cargarEnlacesDocumentos(): void {
    // 1. Mostrar inmediatamente lo que haya en caché local
    const mapaCache = this.leerCacheDocumentos();
    this.aplicarMapaDocumentos(mapaCache);
    this.cdr.markForCheck();

    // 2. Consultar el backend para sincronizar en todos los dispositivos
    const apiDocsUrl = `${this.getApiBaseUrl()}/api/documentos-institucionales/`;
    this.docsSub?.unsubscribe();
    this.docsSub = this.http
      .get<DocumentoApiItem[] | { results?: DocumentoApiItem[] }>(apiDocsUrl)
      .pipe(
        timeout(this.REQUEST_TIMEOUT_MS),
        catchError((err) => {
          console.warn('Documentos Institucionales: usando caché por red lenta o error:', err);
          return of(null);
        })
      )
      .subscribe({
        next: (resp) => {
          if (!resp) {
            return;
          }

          const items = Array.isArray(resp) ? resp : (resp?.results ?? []);
          const mapaServidor: Record<string, string> = {};

          for (const item of items) {
            const clave = String(item?.clave ?? '').trim().toLowerCase();
            const url = String(item?.url ?? '').trim();
            if (clave && this.esEnlaceSeguro(url)) {
              mapaServidor[clave] = url;
            }
          }

          this.aplicarMapaDocumentos(mapaServidor);
          this.guardarCacheDocumentos(mapaServidor);
          this.cdr.markForCheck();
        }
      });
  }

  obtenerEnlaceDocumento(id: DocumentoInstitucionalId): string {
    const doc = this.documentosInstitucionales.find((d) => d.id === id);
    const url = (doc?.url ?? '').trim();
    return this.esEnlaceSeguro(url) ? url : '';
  }

  private scrollAFragmento(fragment: string): void {
    if (typeof document === 'undefined') return;
    setTimeout(() => {
      const el = document.getElementById(fragment);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  }

  // =========================================================
  // ORGANIGRAMA: ESCALA, ZOOM Y ARRASTRE
  // =========================================================
  ajustarZoomOrganigrama(delta: number): void {
    const siguiente = Math.min(
      this.ZOOM_MAX,
      Math.max(this.ZOOM_MIN, Number((this.zoomOrganigrama + delta).toFixed(2)))
    );
    this.zoomOrganigrama = siguiente;
    this.actualizarEscalaOrganigrama();
    this.cdr.markForCheck();
  }

  resetearZoomOrganigrama(): void {
    this.zoomOrganigrama = 1;
    if (this.organigramaStageEl) {
      this.organigramaStageEl.scrollLeft = 0;
      this.organigramaStageEl.scrollTop = 0;
    }
    this.actualizarEscalaOrganigrama();
    this.cdr.markForCheck();
  }

  onOrganigramaPointerDown(event: PointerEvent): void {
    const stage = this.organigramaStageEl;
    if (!stage) return;

    const puedeArrastrar =
      this.zoomOrganigrama > 1 || this.estaPantallaCompleta || this.pantallaCompletaFallback;
    if (!puedeArrastrar) return;

    this.arrastrandoOrganigrama = true;
    this.panPointerId = event.pointerId;
    this.panStartX = event.clientX;
    this.panStartY = event.clientY;
    this.panScrollLeft = stage.scrollLeft;
    this.panScrollTop = stage.scrollTop;

    stage.setPointerCapture?.(event.pointerId);
  }

  onOrganigramaPointerMove(event: PointerEvent): void {
    if (!this.arrastrandoOrganigrama || !this.organigramaStageEl) return;
    if (this.panPointerId !== null && event.pointerId !== this.panPointerId) return;

    const dx = event.clientX - this.panStartX;
    const dy = event.clientY - this.panStartY;

    this.organigramaStageEl.scrollLeft = this.panScrollLeft - dx;
    this.organigramaStageEl.scrollTop = this.panScrollTop - dy;
  }

  onOrganigramaPointerUp(event: PointerEvent): void {
    if (!this.arrastrandoOrganigrama) return;
    this.arrastrandoOrganigrama = false;
    this.panPointerId = null;
    this.organigramaStageEl?.releasePointerCapture?.(event.pointerId);
  }

  private conectarObserverOrganigrama(): void {
    this.resizeObserver?.disconnect();

    if (!this.organigramaStageEl) {
      return;
    }

    const wrapper = this.organigramaRef?.nativeElement;

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.actualizarEscalaOrganigrama();
      });
      if (wrapper) {
        this.resizeObserver.observe(wrapper);
      }
      this.resizeObserver.observe(this.organigramaStageEl);
    }

    this.programarEscalaOrganigrama();
  }

  private programarEscalaOrganigrama(): void {
    if (typeof requestAnimationFrame === 'undefined') {
      this.actualizarEscalaOrganigrama();
      return;
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.actualizarEscalaOrganigrama();
      });
    });
  }

  actualizarEscalaOrganigrama(): void {
    const stage = this.organigramaStageEl;
    if (!stage) {
      return;
    }

    const sheet = stage.querySelector('.organigrama-sheet') as HTMLElement | null;
    if (!sheet) {
      return;
    }

    const esFull = this.estaPantallaCompleta || this.pantallaCompletaFallback;
    if (esFull) {
      const escalaFull = Math.min(this.ZOOM_MAX, Math.max(this.ZOOM_MIN, this.zoomOrganigrama));
      sheet.style.setProperty('--org-scale', escalaFull.toFixed(4));
      sheet.style.marginBottom = '0px';
      stage.style.height = 'auto';
      return;
    }

    const anchoDisponible =
      stage.clientWidth || stage.parentElement?.clientWidth || this.ORGANIGRAMA_ANCHO_BASE;
    const escalaBase = Math.min(
      1,
      Math.max(0.22, (anchoDisponible - 8) / this.ORGANIGRAMA_ANCHO_BASE)
    );
    const escala = Math.min(this.ZOOM_MAX, Math.max(0.22, escalaBase * this.zoomOrganigrama));

    sheet.style.setProperty('--org-scale', escala.toFixed(4));

    const altoBase = sheet.offsetHeight || this.ORGANIGRAMA_ALTO_BASE;
    const altoEscalado = Math.ceil(altoBase * escala);

    sheet.style.marginBottom = `${altoEscalado - altoBase}px`;
    stage.style.height = `${altoEscalado}px`;
  }

  // =========================================================
  // AUDIO DEL HIMNO
  // =========================================================
  toggleReproducirHimno(): void {
    const audio = this.audioHimnoRef?.nativeElement;
    if (!audio) {
      return;
    }

    if (audio.paused) {
      this.errorAudioHimno = false;
      if (audio.readyState === 0) {
        audio.load();
      }
      audio.play().catch(() => {
        this.errorAudioHimno = true;
        this.reproduciendoHimno = false;
        this.cdr.markForCheck();
      });
    } else {
      audio.pause();
    }
  }

  onAudioPlay(): void {
    this.reproduciendoHimno = true;
    this.errorAudioHimno = false;
    this.cdr.markForCheck();
  }

  onAudioPause(): void {
    this.reproduciendoHimno = false;
    this.cdr.markForCheck();
  }

  onAudioEnded(): void {
    this.reproduciendoHimno = false;
    this.cdr.markForCheck();
  }

  onErrorAudioHimno(): void {
    this.errorAudioHimno = true;
    this.reproduciendoHimno = false;
    this.cdr.markForCheck();
  }

  private pausarHimno(): void {
    const audio = this.audioHimnoRef?.nativeElement;
    if (audio && !audio.paused) {
      audio.pause();
    }
    this.reproduciendoHimno = false;
  }

  get bannerActual(): BannerInfo {
    return this.banners[this.seccionActiva];
  }

  obtenerFotoPorDefecto(genero: GeneroAvatarMsn | string | null | undefined): string {
    return genero === 'hombre'
      ? 'assets/UsuariosHyM/Hombre.png'
      : 'assets/UsuariosHyM/Mujer.png';
  }

  formatearDescripcionGuiones(descripcion: string | string[] | null | undefined): string[] {
    if (!descripcion) return [];

    const partes = Array.isArray(descripcion)
      ? descripcion.flatMap((d) => String(d).split(/\r?\n/g))
      : String(descripcion).split(/\r?\n|[•·|;]+/g);

    const limpias = partes
      .map((linea) => linea.replace(/^\s*[-—–•·.]+\s*/, '').trim())
      .filter((linea) => linea.length > 0);

    if (limpias.length > 1) {
      return limpias;
    }

    const textoUnico = limpias[0] ?? '';
    if (!textoUnico) return [];

    const porComas = textoUnico
      .split(/,\s*/g)
      .map((p) => p.replace(/^\s*[-—–•·.]+\s*/, '').trim())
      .filter((p) => p.length > 0);

    if (porComas.length > 1) {
      return porComas;
    }

    const porPuntos = textoUnico
      .split(/\.\s+/g)
      .map((p) => p.replace(/^\s*[-—–•·.]+\s*/, '').trim())
      .filter((p) => p.length > 0);

    return porPuntos.length > 1 ? porPuntos : [textoUnico];
  }

  obtenerLineasDescripcion(descripcion: string | null | undefined): string[] {
    return this.formatearDescripcionGuiones(descripcion);
  }

  esEnlaceSeguro(enlace: string | null | undefined): boolean {
    if (!enlace) return false;
    return /^https?:\/\//i.test(enlace.trim());
  }

  private getApiBaseUrl(): string {
    if (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ) {
      return 'http://127.0.0.1:8000';
    }
    return this.API_BASE_URL;
  }

  private obtenerUrlAbsoluta(url: string | null | undefined): string | null {
    if (!url) return null;
    const limpia = url.trim();
    if (!limpia) return null;

    if (
      limpia.startsWith('http://') ||
      limpia.startsWith('https://') ||
      limpia.startsWith('data:') ||
      limpia.startsWith('blob:')
    ) {
      return limpia;
    }
    if (limpia.startsWith('assets/') || limpia.startsWith('/assets/')) {
      return limpia.startsWith('/') ? limpia.slice(1) : limpia;
    }
    const baseUrl = this.getApiBaseUrl();
    return `${baseUrl}${limpia.startsWith('/') ? '' : '/'}${limpia}`;
  }

  private leerCacheTalento(): IntegranteTalento[] | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(this.CACHE_TALENTO_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as IntegranteTalento[]) : null;
    } catch {
      return null;
    }
  }

  private guardarCacheTalento(items: IntegranteTalento[]): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(this.CACHE_TALENTO_KEY, JSON.stringify(items));
    } catch {
      // Ignora cuota llena o modo privado
    }
  }

  cargarTalentoDesdeApi(): void {
    const cached = this.leerCacheTalento();
    if (cached && cached.length > 0) {
      this.listaTalento = cached;
      this.cargandoTalento = false;
      this.cdr.markForCheck();
    } else {
      this.cargandoTalento = true;
    }

    const apiTalentoUrl = `${this.getApiBaseUrl()}/api/talento-humano/`;
    this.talentoSub?.unsubscribe();
    this.talentoSub = this.http
      .get<IntegranteTalento[] | { results?: IntegranteTalento[] }>(apiTalentoUrl)
      .pipe(
        timeout(this.REQUEST_TIMEOUT_MS),
        catchError((err) => {
          console.warn('Talento Humano: usando caché por red lenta o error:', err);
          return of(null);
        })
      )
      .subscribe({
        next: (resp) => {
          if (!resp) {
            this.cargandoTalento = false;
            this.cdr.markForCheck();
            return;
          }

          const items = Array.isArray(resp) ? resp : (resp?.results ?? []);
          const normalizados = items
            .filter((item) => item.activo !== false)
            .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
            .map((item) => {
              const generoNormalizado: GeneroAvatarMsn =
                item.genero_avatar === 'hombre' ? 'hombre' : 'mujer';
              const fotoApi = this.obtenerUrlAbsoluta(item.foto);
              return {
                ...item,
                genero_avatar: generoNormalizado,
                foto: fotoApi ?? this.obtenerFotoPorDefecto(generoNormalizado),
                fotoFallida: false
              };
            });

          this.listaTalento = normalizados;
          this.guardarCacheTalento(normalizados);
          this.cargandoTalento = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Error al cargar Talento Humano:', err);
          if (!cached || cached.length === 0) {
            this.listaTalento = [];
          }
          this.cargandoTalento = false;
          this.cdr.markForCheck();
        }
      });
  }

  async togglePantallaCompleta(): Promise<void> {
    const el = this.organigramaRef?.nativeElement;
    if (!el || typeof document === 'undefined') {
      return;
    }

    try {
      if (!document.fullscreenElement && !this.pantallaCompletaFallback) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
          this.estaPantallaCompleta = true;
        } else {
          this.pantallaCompletaFallback = true;
          this.estaPantallaCompleta = true;
        }
      } else {
        await this.salirPantallaCompleta();
      }
    } catch {
      this.pantallaCompletaFallback = !this.pantallaCompletaFallback;
      this.estaPantallaCompleta = this.pantallaCompletaFallback;
    }

    this.programarEscalaOrganigrama();
  }

  @HostListener('document:fullscreenchange')
  onFullscreenChange(): void {
    if (typeof document === 'undefined') return;
    const active = document.fullscreenElement === this.organigramaRef?.nativeElement;
    if (!active && !this.pantallaCompletaFallback) {
      this.estaPantallaCompleta = false;
    } else if (active) {
      this.estaPantallaCompleta = true;
    }
    this.programarEscalaOrganigrama();
  }

  onErrorFotoTalento(event: Event, integrante: IntegranteTalento): void {
    this.onErrorImagen(event, integrante);
    this.cdr.markForCheck();
  }

  onErrorImagen(event: Event, integrante?: IntegranteTalento): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) {
      return;
    }

    if (img.classList.contains('banner-personaje-img')) {
      this.imagenBannerError = true;
    }

    if (integrante) {
      const fallback = this.obtenerFotoPorDefecto(integrante.genero_avatar);
      const fallbackAbs = this.obtenerUrlAbsoluta(fallback) ?? fallback;
      integrante.fotoFallida = true;
      integrante.foto = fallback;

      if (img.dataset['fallbackApplied'] !== '1' && img.src && !img.src.endsWith(fallback)) {
        img.dataset['fallbackApplied'] = '1';
        img.src = fallbackAbs;
        return;
      }
    }

    img.onerror = null;
    img.style.display = 'none';
  }

  private async salirPantallaCompleta(): Promise<void> {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    }
    this.pantallaCompletaFallback = false;
    this.estaPantallaCompleta = false;
  }

  private normalizarSeccion(valor: string | null | undefined): SeccionInstitucion | null {
    if (!valor) return null;
    const clave = valor.toLowerCase().trim();
    if (ALIAS_SECCION[clave]) {
      return ALIAS_SECCION[clave];
    }
    return this.esSeccionValida(clave) ? clave : null;
  }

  private esSeccionValida(valor: string): valor is SeccionInstitucion {
    return Object.prototype.hasOwnProperty.call(this.banners, valor);
  }
}
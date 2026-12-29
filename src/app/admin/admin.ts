import { Component, OnInit, OnDestroy, HostListener, ChangeDetectorRef, NgZone, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, forkJoin, of } from 'rxjs';
import { PublicacionesService } from '../services/publicaciones.service';
import { NotificacionService } from '../services/notificacion.service';

interface GaleriaItem {
  id?: number;
  url: string;
  file?: File;
  titulo?: string;
}

export type GeneroAvatar = '' | 'mujer' | 'hombre';
export type PlataformaVideo = '' | 'youtube' | 'tiktok' | 'instagram' | 'facebook';

export interface VideoPublicacionItem {
  id?: number;
  titulo: string;
  url: string;
  plataforma: PlataformaVideo;
  orden: number;
}

export interface VideoInicioItem {
  id: number | string;
  titulo: string;
  descripcion: string;
  url: string;
  plataforma: Exclude<PlataformaVideo, ''>;
  miniatura: string;
  orden: number;
  activo: boolean;
}

export interface TalentoHumanoAdminItem {
  id: number;
  nombre: string;
  cargo: string;
  descripcion: string;
  enlace: string;
  foto: string | null;
  genero_avatar: GeneroAvatar;
  orden: number;
  activo: boolean;
}

export type DocumentoInstitucionalId = 'manual' | 'pei' | 'siee' | 'pmi';

export interface DocumentoEnlaceAdminItem {
  id: DocumentoInstitucionalId;
  titulo: string;
  emoji: string;
  url: string;
}

export type ModoGestionAdmin =
  | 'publicacion'
  | 'carrusel'
  | 'instalaciones'
  | 'talento'
  | 'documentos'
  | 'videos';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class Admin implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly cacheInstalacionesKey = 'iem_instalaciones_cache';
  private readonly cachePublicacionesKey = 'publicaciones_iem';
  private readonly cacheDocumentosEnlacesKey = 'iem_documentos_enlaces_v1';
  private readonly cacheVideosInicioKey = 'iem_videos_inicio_v1';

  // Modo de gestión actual
  modoGestion: ModoGestionAdmin = 'publicacion';

  // Modal de confirmación ante cambios sin guardar
  mostrarModalCambiosPendientes: boolean = false;
  private accionPendienteTrasConfirmar: (() => void) | null = null;

  // Flags de cambios sin guardar por sección
  cambiosPublicacionSinGuardar: boolean = false;
  cambiosVideosInicioSinGuardar: boolean = false;

  // Objeto para los datos del formulario de publicación
  publicacion = {
    tipo: '1', // 1: Noticia, 2: Comunicado, 3: Convocatoria, 4: Celebración
    titulo: '',
    descripcion: '',
    contenido: '',
    video_url: '',
    video_plataforma: '' as PlataformaVideo,
    videos: [] as VideoPublicacionItem[],
    mostrarEnInicioAnuncio: false,
    ordenAnuncio: 0
  };

  // Lista unificada para manejar imágenes existentes (con id y url) y nuevas (con file y url temporal)
  galeriaItems: GaleriaItem[] = [];

  // Variable auxiliar para controlar el índice de la tarjeta que se está arrastrando
  indiceArrastrado: number | null = null;

  listaPublicaciones: any[] = [];
  editandoId: number | null = null;

  // --- VARIABLES PARA VIDEOS DE INICIO (VIDEOS Y MOMENTOS DESTACADOS) ---
  videosInicioLista: VideoInicioItem[] = [];
  editandoVideoInicioId: number | string | null = null;
  archivoMiniaturaVideoInicio: File | null = null;
  previewMiniaturaVideoInicio: string = '';
  mensajeVideoInicio: string = '';
  errorVideoInicio: string = '';

  formVideoInicio = {
    titulo: '',
    descripcion: '',
    url: '',
    plataforma: 'youtube' as Exclude<PlataformaVideo, ''>,
    miniatura: '',
    orden: 0,
    activo: true
  };

  // --- VARIABLES PARA EL CARRUSEL PRINCIPAL ---
  tituloCarrusel: string = '';
  subtituloCarrusel: string = '';
  ordenCarrusel: number = 0;
  galeriaCarruselItems: GaleriaItem[] = [];
  indiceArrastradoCarrusel: number | null = null;
  indiceSobreCarrusel: number | null = null;
  slidesCarrusel: any[] = [];

  // --- VARIABLES PARA EL ARRASTRE Y DETECCIÓN DE CAMBIOS EN DIAPOSITIVAS ACTIVAS ---
  indiceArrastradoSlide: number | null = null;
  indiceSobreSlide: number | null = null;
  cambiosSinGuardar: boolean = false;
  guardandoOrden: boolean = false;
  cambiosGuardadosExito: boolean = false;
  private timerEstadoGuardado: ReturnType<typeof setTimeout> | undefined;

  // --- VARIABLES PARA INSTALACIONES ("CONOCE NUESTRAS INSTALACIONES") ---
  tituloInstalacion: string = '';
  galeriaInstalacionesItems: GaleriaItem[] = [];
  indiceArrastradoInstalacion: number | null = null;
  indiceSobreInstalacion: number | null = null;
  indiceArrastradoInstalacionActiva: number | null = null;
  indiceSobreInstalacionActiva: number | null = null;
  listaInstalaciones: any[] = [];
  cambiosInstalacionesSinGuardar: boolean = false;

  // --- VARIABLES PARA TALENTO HUMANO (DOCENTES Y EQUIPO) ---
  talentoLista: TalentoHumanoAdminItem[] = [];
  cargandoTalento: boolean = false;
  guardandoTalento: boolean = false;
  mensajeTalento: string = '';
  errorTalento: string = '';
  editandoTalentoId: number | null = null;
  archivoFotoTalento: File | null = null;
  cambiosTalentoSinGuardar: boolean = false;

  // Drag & drop solo con clic sostenido en el mango ⠿
  indiceMangoTalento: number | null = null;
  indiceArrastradoTalento: number | null = null;
  indiceSobreTalento: number | null = null;

  formTalento = {
    nombre: '',
    cargo: '',
    descripcion: '',
    enlace: '',
    genero_avatar: '' as GeneroAvatar,
    orden: 0,
    activo: true,
    fotoActual: '' as string | null
  };

  // --- VARIABLES PARA ENLACES DE DOCUMENTOS INSTITUCIONALES ---
  docsEnlacesAdmin: DocumentoEnlaceAdminItem[] = [
    { id: 'manual', titulo: 'Manual de Convivencia', emoji: '📘', url: '' },
    { id: 'pei', titulo: 'Proyecto Educativo Institucional (PEI)', emoji: '🏫', url: '' },
    { id: 'siee', titulo: 'Sistema Institucional de Evaluación (SIEE)', emoji: '🎓', url: '' },
    { id: 'pmi', titulo: 'Plan de Mejoramiento Institucional (PMI)', emoji: '📅', url: '' }
  ];
  enlacesDocumentos: Record<DocumentoInstitucionalId, string> = {
    manual: '',
    pei: '',
    siee: '',
    pmi: ''
  };
  private snapshotEnlacesDocumentos = '';
  mensajeDocumentos: string = '';
  errorDocumentos: string = '';

  constructor(
    private router: Router,
    private pubService: PublicacionesService,
    private notificacion: NotificacionService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) {}

  ngOnInit() {
    this.cargarPublicaciones();
    this.cargarCarrusel();
    this.cargarInstalaciones();
    this.cargarTalento();
    this.cargarEnlacesDocumentos();
    this.cargarVideosInicio();
  }

  ngOnDestroy() {
    if (this.timerEstadoGuardado) {
      clearTimeout(this.timerEstadoGuardado);
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent) {
    if (this.hayCambiosPendientes()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  // =========================================================
  // CONTROL DE CAMBIOS PENDIENTES AL SALIR O CAMBIAR DE SECCIÓN
  // =========================================================
  marcarCambiosPendientes() {
    if (this.modoGestion === 'publicacion') {
      this.cambiosPublicacionSinGuardar = true;
    } else if (this.modoGestion === 'carrusel') {
      this.cambiosSinGuardar = true;
      this.cambiosGuardadosExito = false;
    } else if (this.modoGestion === 'instalaciones') {
      this.cambiosInstalacionesSinGuardar = true;
    } else if (this.modoGestion === 'talento') {
      this.cambiosTalentoSinGuardar = true;
    } else if (this.modoGestion === 'videos') {
      this.cambiosVideosInicioSinGuardar = true;
    }
    this.cdr.detectChanges();
  }

  private hayCambiosPendientes(): boolean {
    if (this.modoGestion === 'publicacion') {
      return this.cambiosPublicacionSinGuardar || this.galeriaItems.length > 0;
    }
    if (this.modoGestion === 'carrusel') {
      return (this.cambiosSinGuardar || this.galeriaCarruselItems.length > 0) && !this.guardandoOrden;
    }
    if (this.modoGestion === 'instalaciones') {
      return this.cambiosInstalacionesSinGuardar || this.galeriaInstalacionesItems.length > 0;
    }
    if (this.modoGestion === 'talento') {
      return this.cambiosTalentoSinGuardar && !this.guardandoTalento;
    }
    if (this.modoGestion === 'documentos') {
      return this.hayCambiosDocumentosSinGuardar();
    }
    if (this.modoGestion === 'videos') {
      return this.cambiosVideosInicioSinGuardar || Boolean(this.archivoMiniaturaVideoInicio);
    }
    return false;
  }

  private ejecutarOSolicitarConfirmacion(accion: () => void) {
    if (this.hayCambiosPendientes()) {
      this.accionPendienteTrasConfirmar = accion;
      this.mostrarModalCambiosPendientes = true;
    } else {
      accion();
    }
  }

  confirmarGuardarYContinuar() {
    const accion = this.accionPendienteTrasConfirmar;
    this.mostrarModalCambiosPendientes = false;
    this.accionPendienteTrasConfirmar = null;

    if (this.modoGestion === 'publicacion' && (this.cambiosPublicacionSinGuardar || this.galeriaItems.length > 0)) {
      this.guardarPublicacion(new Event('submit'));
      if (accion) accion();
      return;
    }

    if (this.modoGestion === 'carrusel' && (this.cambiosSinGuardar || this.galeriaCarruselItems.length > 0)) {
      this.guardarCambiosOrden(() => {
        if (accion) accion();
      });
      return;
    }

    if (this.modoGestion === 'instalaciones' && this.cambiosInstalacionesSinGuardar) {
      this.guardarCambiosInstalacionesActivas();
    }

    if (this.modoGestion === 'talento' && this.cambiosTalentoSinGuardar) {
      this.guardarTalento();
    }

    if (this.modoGestion === 'documentos' && this.hayCambiosDocumentosSinGuardar()) {
      if (!this.guardarEnlacesDocumentos()) {
        return;
      }
    }

    if (this.modoGestion === 'videos' && (this.cambiosVideosInicioSinGuardar || this.archivoMiniaturaVideoInicio)) {
      this.guardarVideoInicio(new Event('submit'));
    }

    if (accion) {
      accion();
    }
  }

  descartarCambiosYContinuar() {
    const accion = this.accionPendienteTrasConfirmar;
    this.mostrarModalCambiosPendientes = false;
    this.accionPendienteTrasConfirmar = null;

    if (this.modoGestion === 'publicacion') {
      this.cambiosPublicacionSinGuardar = false;
      this.cancelarEdicion();
    } else if (this.modoGestion === 'carrusel') {
      this.cambiosSinGuardar = false;
      this.galeriaCarruselItems = [];
      this.cargarCarrusel();
    } else if (this.modoGestion === 'instalaciones') {
      this.cambiosInstalacionesSinGuardar = false;
      this.galeriaInstalacionesItems = [];
      this.cargarInstalaciones();
    } else if (this.modoGestion === 'talento') {
      this.cambiosTalentoSinGuardar = false;
      this.limpiarFormTalento();
      this.cargarTalento();
    } else if (this.modoGestion === 'documentos') {
      this.cargarEnlacesDocumentos();
    } else if (this.modoGestion === 'videos') {
      this.cambiosVideosInicioSinGuardar = false;
      this.cancelarEdicionVideoInicio();
    }

    if (accion) {
      accion();
    }
  }

  get tituloActivoCarrusel(): string {
    if (!this.slidesCarrusel || this.slidesCarrusel.length === 0) return '';
    const encontrado = this.slidesCarrusel.find(
      (s: any) => (s?.titulo ?? '').toString().trim().length > 0
    );
    return encontrado ? encontrado.titulo.toString().trim() : '';
  }

  cargarTituloActualEnInput() {
    this.tituloCarrusel = this.tituloActivoCarrusel;
    this.marcarCambios();
  }

  limpiarTituloCarrusel() {
    this.tituloCarrusel = '';
    this.marcarCambios();
  }

  cambiarModo(modo: ModoGestionAdmin) {
    if (modo === this.modoGestion) return;

    this.ejecutarOSolicitarConfirmacion(() => {
      this.modoGestion = modo;
      if (modo === 'carrusel') {
        this.cargarCarrusel();
      } else if (modo === 'instalaciones') {
        this.cargarInstalaciones();
      } else if (modo === 'talento') {
        this.cargarTalento();
      } else if (modo === 'documentos') {
        this.cargarEnlacesDocumentos();
      } else if (modo === 'videos') {
        this.cargarVideosInicio();
      }
    });
  }

  obtenerUrlAbsoluta(url: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
      return url;
    }
    if (url.startsWith('assets/') || url.startsWith('/assets/')) {
      return url.startsWith('/') ? url.slice(1) : url;
    }
    const baseUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://127.0.0.1:8000'
      : '';
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  private getApiTalentoUrl(): string {
    const baseUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://127.0.0.1:8000'
      : '';
    return `${baseUrl}/api/talento-humano/`;
  }

  private getApiDocumentosUrl(): string {
    const baseUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://127.0.0.1:8000'
      : 'https://colegiolavictoria.pythonanywhere.com';
    return `${baseUrl}/api/documentos-institucionales/`;
  }

  // =========================================================
  // VIDEOS DE INICIO (VIDEOS Y MOMENTOS DESTACADOS)
  // =========================================================
  urlNoCoincideConPlataforma(): boolean {
    const url = (this.formVideoInicio.url || '').trim().toLowerCase();
    const plataforma = this.formVideoInicio.plataforma;
    if (!url || !plataforma) return false;

    if (plataforma === 'youtube') {
      return !url.includes('youtube.com') && !url.includes('youtu.be');
    }
    if (plataforma === 'facebook') {
      return !url.includes('facebook.com') && !url.includes('fb.watch');
    }
    if (plataforma === 'tiktok') {
      return !url.includes('tiktok.com') && !url.includes('vm.tiktok.com');
    }
    if (plataforma === 'instagram') {
      return !url.includes('instagram.com');
    }
    return false;
  }

  cargarVideosInicio(): void {
    let cache: VideoInicioItem[] = [];
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(this.cacheVideosInicioKey);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) cache = parsed;
      } catch {
        cache = [];
      }
    }
    this.videosInicioLista = [...cache].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
    this.cambiosVideosInicioSinGuardar = false;

    const svc: any = this.pubService;
    if (typeof svc.obtenerVideosRedes === 'function') {
      svc.obtenerVideosRedes().subscribe({
        next: (lista: any[]) => {
          if (Array.isArray(lista) && lista.length > 0) {
            const normalizados: VideoInicioItem[] = lista.map((v, i) => {
              const urlLimpia = String(v.url || v.url_original || v.video_url || '').trim();
              return {
                id: v.id ?? `api-${i}`,
                titulo: v.titulo || 'Video institucional',
                descripcion: v.descripcion || '',
                url: urlLimpia,
                plataforma: (
                  v.plataforma ||
                  this.detectarPlataformaVideo(urlLimpia) ||
                  'youtube'
                ) as Exclude<PlataformaVideo, ''>,
                miniatura: v.miniatura ? this.obtenerUrlAbsoluta(v.miniatura) : '',
                orden: v.orden ?? i,
                activo: v.activo !== false
              };
            });
            this.videosInicioLista = normalizados.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
            this.guardarCacheVideosInicio(this.videosInicioLista);
            this.cdr.detectChanges();
          }
        },
        error: () => {}
      });
    }
  }

  private guardarCacheVideosInicio(lista: VideoInicioItem[]): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(this.cacheVideosInicioKey, JSON.stringify(lista));
      window.dispatchEvent(new Event('iem_videos_inicio_actualizados'));
    } catch (e) {
      console.warn('No se pudo guardar caché de videos de inicio:', e);
    }
  }

  onMiniaturaVideoInicioSeleccionada(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0] ?? null;
    this.archivoMiniaturaVideoInicio = file;
    this.errorVideoInicio = '';
    if (!file) {
      this.previewMiniaturaVideoInicio = '';
      return;
    }
    if (!file.type.startsWith('image/')) {
      this.errorVideoInicio = 'Selecciona un archivo de imagen válido (JPG, PNG o WebP).';
      if (input) input.value = '';
      return;
    }
    this.cambiosVideosInicioSinGuardar = true;
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.previewMiniaturaVideoInicio = e?.target?.result || '';
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  guardarVideoInicio(event: Event): void {
    event.preventDefault();
    this.mensajeVideoInicio = '';
    this.errorVideoInicio = '';

    const titulo = (this.formVideoInicio.titulo || '').trim();
    const url = (this.formVideoInicio.url || '').trim();
    if (!titulo || !url || !this.esEnlaceSeguro(url)) {
      const msg = 'Ingresa un título y una URL válida (https:// o http://).';
      this.errorVideoInicio = msg;
      this.notificacion.aviso(msg);
      return;
    }

    const plataforma = (
      this.formVideoInicio.plataforma ||
      this.detectarPlataformaVideo(url) ||
      'youtube'
    ) as Exclude<PlataformaVideo, ''>;
    const orden = Math.max(0, Number(this.formVideoInicio.orden) || 0);
    const miniaturaFinal = this.previewMiniaturaVideoInicio || this.formVideoInicio.miniatura || '';

    const itemLocal: VideoInicioItem = {
      id: this.editandoVideoInicioId ?? Date.now(),
      titulo,
      descripcion: (this.formVideoInicio.descripcion || '').trim(),
      url,
      plataforma,
      miniatura: miniaturaFinal,
      orden,
      activo: Boolean(this.formVideoInicio.activo)
    };

    const actualizados =
      this.editandoVideoInicioId !== null
        ? this.videosInicioLista.map((v) => (v.id === this.editandoVideoInicioId ? itemLocal : v))
        : [...this.videosInicioLista, itemLocal];

    this.videosInicioLista = actualizados.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
    this.guardarCacheVideosInicio(this.videosInicioLista);
    this.cambiosVideosInicioSinGuardar = false;

    const svc: any = this.pubService;
    const payload: any = {
      titulo,
      descripcion: itemLocal.descripcion,
      url,
      url_original: url,
      plataforma,
      orden,
      activo: itemLocal.activo
    };

    let cuerpoEnvio: any = payload;
    if (this.archivoMiniaturaVideoInicio) {
      const fd = new FormData();
      fd.append('titulo', titulo);
      fd.append('descripcion', itemLocal.descripcion);
      fd.append('url', url);
      fd.append('url_original', url);
      fd.append('plataforma', plataforma);
      fd.append('orden', String(orden));
      fd.append('activo', itemLocal.activo ? 'true' : 'false');
      fd.append('miniatura', this.archivoMiniaturaVideoInicio);
      cuerpoEnvio = fd;
    }

    const req$ =
      this.editandoVideoInicioId !== null && typeof svc.actualizarVideoRed === 'function'
        ? svc.actualizarVideoRed(this.editandoVideoInicioId, cuerpoEnvio)
        : typeof svc.crearVideoRed === 'function'
          ? svc.crearVideoRed(cuerpoEnvio)
          : null;

    if (req$) {
      req$.subscribe({
        next: () => {
          this.mensajeVideoInicio = 'Video de Inicio guardado en el servidor.';
          this.notificacion.exito(this.mensajeVideoInicio);
          this.cargarVideosInicio();
        },
        error: (err: any) => {
          console.error('Error al guardar video en API:', err);
          this.errorVideoInicio = 'Se guardó en la caché local, pero el servidor rechazó o no respondió al guardado.';
          this.notificacion.info('Video guardado en la vista de Inicio.');
        }
      });
    } else {
      this.mensajeVideoInicio = 'Video de Inicio guardado.';
      this.notificacion.exito(this.mensajeVideoInicio);
    }

    this.cancelarEdicionVideoInicio();
  }

  editarVideoInicio(vid: VideoInicioItem): void {
    this.editandoVideoInicioId = vid.id;
    this.archivoMiniaturaVideoInicio = null;
    this.previewMiniaturaVideoInicio = '';
    this.mensajeVideoInicio = '';
    this.errorVideoInicio = '';
    this.cambiosVideosInicioSinGuardar = false;
    this.formVideoInicio = {
      titulo: vid.titulo,
      descripcion: vid.descripcion || '',
      url: (vid.url || '').trim(),
      plataforma: vid.plataforma || 'youtube',
      miniatura: vid.miniatura || '',
      orden: vid.orden ?? 0,
      activo: vid.activo !== false
    };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  eliminarVideoInicio(id: number | string): void {
    if (!confirm('¿Deseas eliminar este video de Inicio?')) return;
    this.videosInicioLista = this.videosInicioLista.filter((v) => v.id !== id);
    this.guardarCacheVideosInicio(this.videosInicioLista);
    if (this.editandoVideoInicioId === id) {
      this.cancelarEdicionVideoInicio();
    }
    const svc: any = this.pubService;
    if (typeof svc.eliminarVideoRed === 'function') {
      svc.eliminarVideoRed(id).subscribe({ next: () => {}, error: () => {} });
    }
    this.mensajeVideoInicio = 'Video eliminado de Inicio.';
    this.errorVideoInicio = '';
    this.notificacion.exito(this.mensajeVideoInicio);
  }

  cancelarEdicionVideoInicio(): void {
    this.editandoVideoInicioId = null;
    this.archivoMiniaturaVideoInicio = null;
    this.previewMiniaturaVideoInicio = '';
    this.cambiosVideosInicioSinGuardar = false;
    this.formVideoInicio = {
      titulo: '',
      descripcion: '',
      url: '',
      plataforma: 'youtube',
      miniatura: '',
      orden: this.videosInicioLista.length,
      activo: true
    };
  }

  // =========================================================
  // ENLACES DE DOCUMENTOS INSTITUCIONALES
  // =========================================================
  esEnlaceSeguro(enlace: string | null | undefined): boolean {
    if (!enlace) return false;
    return /^https?:\/\//i.test(enlace.trim());
  }

  private sincronizarListaDocsEnlaces(): void {
    for (const item of this.docsEnlacesAdmin) {
      item.url = this.enlacesDocumentos[item.id] ?? '';
    }
  }

  private serializarEnlacesDocumentos(): string {
    return JSON.stringify({
      manual: (this.enlacesDocumentos.manual ?? '').trim(),
      pei: (this.enlacesDocumentos.pei ?? '').trim(),
      siee: (this.enlacesDocumentos.siee ?? '').trim(),
      pmi: (this.enlacesDocumentos.pmi ?? '').trim()
    });
  }

  hayCambiosDocumentosSinGuardar(): boolean {
    return this.serializarEnlacesDocumentos() !== this.snapshotEnlacesDocumentos;
  }

  cargarEnlacesDocumentos(): void {
    this.errorDocumentos = '';
    this.mensajeDocumentos = '';

    let mapa: Record<string, string> = {};
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(this.cacheDocumentosEnlacesKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            mapa = parsed as Record<string, string>;
          }
        }
      } catch {
        mapa = {};
      }
    }

    const ids: DocumentoInstitucionalId[] = ['manual', 'pei', 'siee', 'pmi'];
    for (const id of ids) {
      this.enlacesDocumentos[id] = typeof mapa[id] === 'string' ? mapa[id].trim() : '';
    }
    this.sincronizarListaDocsEnlaces();
    this.snapshotEnlacesDocumentos = this.serializarEnlacesDocumentos();

    this.http
      .get<Array<{ clave?: string; url?: string }> | { results?: Array<{ clave?: string; url?: string }> }>(
        this.getApiDocumentosUrl()
      )
      .subscribe({
        next: (resp) => {
          const items = Array.isArray(resp) ? resp : (resp?.results ?? []);
          const mapaServidor: Record<string, string> = {};

          for (const item of items) {
            const clave = String(item?.clave ?? '').trim().toLowerCase();
            const url = String(item?.url ?? '').trim();
            if (clave) {
              mapaServidor[clave] = url;
            }
          }

          for (const id of ids) {
            this.enlacesDocumentos[id] = typeof mapaServidor[id] === 'string' ? mapaServidor[id] : '';
          }
          this.sincronizarListaDocsEnlaces();
          this.snapshotEnlacesDocumentos = this.serializarEnlacesDocumentos();

          if (typeof localStorage !== 'undefined') {
            try {
              localStorage.setItem(this.cacheDocumentosEnlacesKey, JSON.stringify(mapaServidor));
            } catch {
              // Ignorar error de cuota
            }
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.warn('No se pudieron cargar los documentos desde el servidor, usando caché local:', err);
        }
      });
  }

  limpiarEnlaceDocumento(id: DocumentoInstitucionalId): void {
    if (this.enlacesDocumentos[id] === '') return;
    this.enlacesDocumentos[id] = '';
    this.sincronizarListaDocsEnlaces();
    this.errorDocumentos = '';
    this.mensajeDocumentos = '';
    this.cdr.detectChanges();
  }

  guardarEnlacesDocumentos(): boolean {
    this.errorDocumentos = '';
    this.mensajeDocumentos = '';

    const ids: DocumentoInstitucionalId[] = ['manual', 'pei', 'siee', 'pmi'];
    const limpio: Record<DocumentoInstitucionalId, string> = {
      manual: '',
      pei: '',
      siee: '',
      pmi: ''
    };

    for (const id of ids) {
      const valor = (this.enlacesDocumentos[id] ?? '').trim();
      if (valor && !this.esEnlaceSeguro(valor)) {
        const nombre = this.docsEnlacesAdmin.find((d) => d.id === id)?.titulo ?? id.toUpperCase();
        const msg = `El enlace de "${nombre}" debe iniciar con https:// o http://.`;
        this.errorDocumentos = msg;
        this.notificacion.aviso(msg);
        return false;
      }
      limpio[id] = valor;
      this.enlacesDocumentos[id] = valor;
    }

    this.sincronizarListaDocsEnlaces();

    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(this.cacheDocumentosEnlacesKey, JSON.stringify(limpio));
        window.dispatchEvent(new Event('iem_documentos_enlaces_actualizados'));
      } catch (e) {
        console.warn('No se pudieron guardar los enlaces de documentos en caché:', e);
      }
    }

    const payload = {
      documentos: this.docsEnlacesAdmin.map((doc) => ({
        clave: doc.id,
        titulo: doc.titulo,
        url: limpio[doc.id]
      }))
    };

    this.http
      .post(`${this.getApiDocumentosUrl()}guardar-lote/`, payload)
      .subscribe({
        next: () => {
          this.snapshotEnlacesDocumentos = this.serializarEnlacesDocumentos();
          this.mensajeDocumentos = 'Enlaces de documentos guardados en el servidor correctamente.';
          this.notificacion.exito(this.mensajeDocumentos);
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error al guardar documentos en el servidor:', err);
          this.errorDocumentos = 'Se guardó localmente, pero el servidor rechazó el guardado. Revisa tu conexión.';
          this.notificacion.error('No se pudieron sincronizar los documentos con el servidor.');
          this.cdr.detectChanges();
        }
      });

    return true;
  }

  // =========================================================
  // MÉTODOS DE PUBLICACIONES Y SINCRONIZACIÓN DE ANUNCIOS / VIDEOS
  // =========================================================
  private detectarPlataformaVideo(url: string): PlataformaVideo {
    const u = (url || '').toLowerCase();
    if (!u) return '';
    if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
    if (u.includes('tiktok.com') || u.includes('vm.tiktok.com')) return 'tiktok';
    if (u.includes('instagram.com')) return 'instagram';
    if (u.includes('facebook.com') || u.includes('fb.watch')) return 'facebook';
    return '';
  }

  agregarVideoPublicacion(): void {
    this.publicacion.videos.push({
      titulo: '',
      url: '',
      plataforma: '',
      orden: this.publicacion.videos.length
    });
    this.cambiosPublicacionSinGuardar = true;
  }

  eliminarVideoPublicacion(index: number): void {
    this.publicacion.videos.splice(index, 1);
    this.cambiosPublicacionSinGuardar = true;
  }

  private normalizarPublicacion(pub: any) {
    const mostrarEnInicioAnuncio = Boolean(
      pub?.mostrarEnInicioAnuncio ??
      pub?.mostrar_en_inicio_anuncio ??
      pub?.anuncioInicio ??
      pub?.es_anuncio_inicio ??
      false
    );
    const ordenAnuncio = Number(pub?.ordenAnuncio ?? pub?.orden_anuncio ?? 0) || 0;
    const videoUrl = String(
      pub?.video_url ?? pub?.videoUrl ?? pub?.url_video ?? pub?.enlace_video ?? ''
    ).trim();
    const rawPlataforma = String(
      pub?.video_plataforma ?? pub?.videoPlataforma ?? ''
    ).toLowerCase().trim() as PlataformaVideo;
    const videoPlataforma: PlataformaVideo =
      rawPlataforma || this.detectarPlataformaVideo(videoUrl);

    const videosArr: VideoPublicacionItem[] = Array.isArray(pub?.videos)
      ? pub.videos.map((v: any, idx: number) => ({
          id: v?.id,
          titulo: String(v?.titulo ?? '').trim(),
          url: String(v?.url ?? v?.video_url ?? '').trim(),
          plataforma: (String(v?.plataforma ?? '').toLowerCase().trim() ||
            this.detectarPlataformaVideo(v?.url ?? v?.video_url ?? '')) as PlataformaVideo,
          orden: Number(v?.orden ?? idx) || idx
        }))
      : [];

    return {
      ...pub,
      video_url: videoUrl,
      video_plataforma: videoPlataforma,
      videos: videosArr,
      mostrarEnInicioAnuncio,
      mostrar_en_inicio_anuncio: mostrarEnInicioAnuncio,
      ordenAnuncio,
      orden_anuncio: ordenAnuncio
    };
  }

  private sincronizarCachePublicaciones(lista: any[]) {
    if (typeof window === 'undefined') return;
    try {
      const serializable = lista.map((pub: any) => {
        const normalizada = this.normalizarPublicacion(pub);
        const imgs = Array.isArray(normalizada.imagenes)
          ? normalizada.imagenes
              .map((img: any) => (typeof img === 'string' ? img : img?.imagen))
              .filter((src: any) => typeof src === 'string' && !src.startsWith('data:'))
              .map((src: string) => this.obtenerUrlAbsoluta(src))
          : [];

        const portada = normalizada.imagen && !String(normalizada.imagen).startsWith('data:')
          ? this.obtenerUrlAbsoluta(normalizada.imagen)
          : (imgs[0] || '');

        return {
          id: normalizada.id,
          slug: normalizada.slug,
          tipo: normalizada.tipo,
          titulo: normalizada.titulo,
          descripcion: normalizada.descripcion,
          contenido: normalizada.contenido,
          imagen: portada,
          imagenes: imgs,
          video_url: normalizada.video_url,
          video_plataforma: normalizada.video_plataforma,
          videos: normalizada.videos,
          mostrarEnInicioAnuncio: normalizada.mostrarEnInicioAnuncio,
          mostrar_en_inicio_anuncio: normalizada.mostrarEnInicioAnuncio,
          ordenAnuncio: normalizada.ordenAnuncio,
          orden_anuncio: normalizada.ordenAnuncio
        };
      });

      window.localStorage.setItem(this.cachePublicacionesKey, JSON.stringify(serializable));
      window.dispatchEvent(new Event('publicaciones_iem_actualizadas'));
    } catch (e) {
      console.warn('No se pudo sincronizar caché de publicaciones:', e);
    }
  }

  cargarPublicaciones() {
    this.pubService.obtenerPublicaciones().subscribe({
      next: (response: any) => {
        const lista = Array.isArray(response) ? response : (response?.results || []);
        this.listaPublicaciones = lista.map((pub: any) => this.normalizarPublicacion(pub));
        this.sincronizarCachePublicaciones(this.listaPublicaciones);
      },
      error: (err: any) => {
        console.error('Error al cargar publicaciones del servidor:', err);
      }
    });
  }

  onFileSelected(event: any) {
    const files: FileList = event?.target?.files;
    if (files && files.length > 0) {
      this.cambiosPublicacionSinGuardar = true;
      for (let i = 0; i < files.length; i++) {
        const archivo = files[i];
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.galeriaItems.push({
            url: e.target.result,
            file: archivo
          });
        };
        reader.readAsDataURL(archivo);
      }
      event.target.value = '';
    }
  }

  eliminarImagen(index: number) {
    this.galeriaItems.splice(index, 1);
    this.cambiosPublicacionSinGuardar = true;
  }

  moverImagen(index: number, direccion: number) {
    const nuevoIndex = index + direccion;
    if (nuevoIndex >= 0 && nuevoIndex < this.galeriaItems.length) {
      const temp = this.galeriaItems[index];
      this.galeriaItems[index] = this.galeriaItems[nuevoIndex];
      this.galeriaItems[nuevoIndex] = temp;
      this.cambiosPublicacionSinGuardar = true;
    }
  }

  onDragStart(index: number) {
    this.indiceArrastrado = index;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  onDrop(indexDestino: number) {
    if (this.indiceArrastrado !== null && this.indiceArrastrado !== indexDestino) {
      const itemMovido = this.galeriaItems.splice(this.indiceArrastrado, 1)[0];
      this.galeriaItems.splice(indexDestino, 0, itemMovido);
      this.cambiosPublicacionSinGuardar = true;
    }
    this.indiceArrastrado = null;
  }

  guardarPublicacion(event: Event) {
    event.preventDefault();

    if (!this.publicacion.titulo.trim() || !this.publicacion.descripcion.trim()) {
      this.notificacion.aviso('Por favor completa al menos el título y la descripción.');
      return;
    }

    const videoUrl = (this.publicacion.video_url || '').trim();
    if (videoUrl && !this.esEnlaceSeguro(videoUrl)) {
      this.notificacion.aviso('El enlace de video debe iniciar con https:// o http://.');
      return;
    }

    const videosValidos = (this.publicacion.videos || [])
      .map((v, idx) => ({
        id: v.id,
        titulo: (v.titulo || '').trim(),
        url: (v.url || '').trim(),
        plataforma: (v.plataforma || this.detectarPlataformaVideo(v.url || '') || '') as PlataformaVideo,
        orden: idx
      }))
      .filter((v) => v.url && this.esEnlaceSeguro(v.url));

    const videoPlataforma: PlataformaVideo = videoUrl
      ? (this.publicacion.video_plataforma || this.detectarPlataformaVideo(videoUrl))
      : '';

    const mostrarAnuncio = Boolean(this.publicacion.mostrarEnInicioAnuncio);
    const ordenAnuncio = Math.max(0, Number(this.publicacion.ordenAnuncio) || 0);

    const formData = new FormData();
    formData.append('tipo', String(this.publicacion.tipo));
    formData.append('titulo', this.publicacion.titulo.trim());
    formData.append('descripcion', this.publicacion.descripcion.trim());
    formData.append('contenido', this.publicacion.contenido || '');
    formData.append('video_url', videoUrl);
    formData.append('video_plataforma', videoPlataforma);
    if (videosValidos.length > 0) {
      formData.append('videos_json', JSON.stringify(videosValidos));
    }
    formData.append('mostrar_en_inicio_anuncio', mostrarAnuncio ? 'true' : 'false');
    formData.append('orden_anuncio', String(ordenAnuncio));

    this.galeriaItems.forEach(item => {
      if (item.id !== undefined) {
        formData.append('ids_existentes', String(item.id));
      }
      if (item.file) {
        formData.append('imagenes', item.file);
      }
    });

    if (this.editandoId !== null) {
      this.pubService.actualizarPublicacion(this.editandoId, formData).subscribe({
        next: () => {
          this.notificacion.exito('¡Publicación actualizada con éxito, nueva portada y galería guardadas!');
          this.editandoId = null;
          this.cambiosPublicacionSinGuardar = false;
          this.limpiarFormulario();
          this.cargarPublicaciones();
        },
        error: (err: any) => {
          console.error('Error al actualizar:', err);
          this.notificacion.error('Hubo un error al actualizar la publicación.');
        }
      });
    } else {
      this.pubService.crearPublicacion(formData).subscribe({
        next: () => {
          this.notificacion.exito('¡Publicación creada con éxito y guardada en la base de datos!');
          this.cambiosPublicacionSinGuardar = false;
          this.limpiarFormulario();
          this.cargarPublicaciones();
        },
        error: (err: any) => {
          console.error('Error al crear:', err);
          this.notificacion.error('Hubo un error al crear la publicación.');
        }
      });
    }
  }

  cargarParaEditar(pub: any) {
    const normalizada = this.normalizarPublicacion(pub);
    this.modoGestion = 'publicacion';
    this.editandoId = normalizada.id;
    this.cambiosPublicacionSinGuardar = false;
    this.publicacion = {
      tipo: String(normalizada.tipo),
      titulo: normalizada.titulo,
      descripcion: normalizada.descripcion,
      contenido: normalizada.contenido || '',
      video_url: normalizada.video_url || '',
      video_plataforma: normalizada.video_plataforma || '',
      videos: Array.isArray(normalizada.videos) ? [...normalizada.videos] : [],
      mostrarEnInicioAnuncio: normalizada.mostrarEnInicioAnuncio,
      ordenAnuncio: normalizada.ordenAnuncio
    };

    this.galeriaItems = [];

    if (normalizada.imagenes && normalizada.imagenes.length > 0) {
      const imgsOrdenadas = [...normalizada.imagenes].sort((a: any, b: any) => (a.orden || 0) - (b.orden || 0));
      imgsOrdenadas.forEach((img: any) => {
        this.galeriaItems.push({
          id: img.id,
          url: this.obtenerUrlAbsoluta(img.imagen)
        });
      });
    } else if (normalizada.imagen) {
      this.galeriaItems.push({
        url: this.obtenerUrlAbsoluta(normalizada.imagen)
      });
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarEdicion() {
    this.editandoId = null;
    this.cambiosPublicacionSinGuardar = false;
    this.limpiarFormulario();
  }

  limpiarFormulario() {
    this.publicacion = {
      tipo: '1',
      titulo: '',
      descripcion: '',
      contenido: '',
      video_url: '',
      video_plataforma: '',
      videos: [],
      mostrarEnInicioAnuncio: false,
      ordenAnuncio: 0
    };
    this.galeriaItems = [];
    this.cambiosPublicacionSinGuardar = false;
  }

  eliminarPublicacion(id: number) {
    if (confirm('¿Estás seguro de que deseas eliminar esta publicación del sitio web?')) {
      this.pubService.eliminarPublicacion(id).subscribe({
        next: () => {
          if (this.editandoId === id) {
            this.cancelarEdicion();
          }
          this.notificacion.exito('Publicación eliminada correctamente.');
          this.cargarPublicaciones();
        },
        error: (err: any) => {
          console.error('Error al eliminar:', err);
          this.notificacion.error('No se pudo eliminar la publicación.');
        }
      });
    }
  }

  // =========================================================
  // MÉTODOS PARA GESTIONAR EL CARRUSEL PRINCIPAL
  // =========================================================
  onImagenCarruselSeleccionada(event: any) {
    const files: FileList = event?.target?.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const archivo = files[i];
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.galeriaCarruselItems.push({
            url: e.target.result,
            file: archivo
          });
          this.marcarCambios();
        };
        reader.readAsDataURL(archivo);
      }
      event.target.value = '';
    }
  }

  eliminarImagenCarrusel(index: number) {
    this.galeriaCarruselItems.splice(index, 1);
    this.marcarCambios();
  }

  moverImagenCarrusel(index: number, direccion: number) {
    const nuevoIndex = index + direccion;
    if (nuevoIndex >= 0 && nuevoIndex < this.galeriaCarruselItems.length) {
      const temp = this.galeriaCarruselItems[index];
      this.galeriaCarruselItems[index] = this.galeriaCarruselItems[nuevoIndex];
      this.galeriaCarruselItems[nuevoIndex] = temp;
      this.marcarCambios();
    }
  }

  onDragStartCarrusel(index: number) {
    this.indiceArrastradoCarrusel = index;
    this.indiceSobreCarrusel = index;
  }

  onDragOverCarrusel(event: DragEvent, indexDestino?: number) {
    event.preventDefault();
    if (typeof indexDestino === 'number') {
      this.indiceSobreCarrusel = indexDestino;
    }
  }

  onDragLeaveCarrusel(index: number) {
    if (this.indiceSobreCarrusel === index) {
      this.indiceSobreCarrusel = null;
    }
  }

  onDropCarrusel(indexDestino: number) {
    if (this.indiceArrastradoCarrusel !== null && this.indiceArrastradoCarrusel !== indexDestino) {
      const itemMovido = this.galeriaCarruselItems.splice(this.indiceArrastradoCarrusel, 1)[0];
      this.galeriaCarruselItems.splice(indexDestino, 0, itemMovido);
      this.marcarCambios();
    }
    this.onDragEndCarrusel();
  }

  onDragEndCarrusel() {
    this.indiceArrastradoCarrusel = null;
    this.indiceSobreCarrusel = null;
  }

  guardarSlideCarrusel(event: Event) {
    event.preventDefault();
    if (this.galeriaCarruselItems.length === 0) {
      this.notificacion.aviso('Por favor selecciona al menos una imagen panorámica para el carrusel.');
      return;
    }

    const tituloComun = (this.tituloCarrusel || '').trim();
    const formData = new FormData();
    formData.append('titulo', tituloComun);
    formData.append('subtitulo', this.subtituloCarrusel);
    formData.append('orden', String(this.slidesCarrusel.length));
    formData.append('activo', 'true');

    this.galeriaCarruselItems.forEach(item => {
      if (item.file) {
        formData.append('imagenes', item.file);
      }
    });

    this.pubService.crearCarrusel(formData).subscribe({
      next: () => {
        this.notificacion.exito('¡Imágenes agregadas al carrusel principal con éxito!');
        this.limpiarSoloImagenesCarrusel();
        this.cargarCarrusel();
      },
      error: (err: any) => {
        console.error('Error al guardar en el carrusel:', err);
        this.notificacion.error('Hubo un error al subir las imágenes al carrusel.');
      }
    });
  }

  cargarCarrusel() {
    this.pubService.obtenerCarruselPrincipal().subscribe({
      next: (res: any) => {
        const lista = Array.isArray(res) ? res : (res?.results || []);
        this.slidesCarrusel = [...lista].sort((a: any, b: any) => (a.orden ?? 0) - (b.orden ?? 0));
        this.cambiosSinGuardar = false;

        if (!this.tituloCarrusel.trim() && this.tituloActivoCarrusel) {
          this.tituloCarrusel = this.tituloActivoCarrusel;
        }
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error al cargar elementos del carrusel:', err);
      }
    });
  }

  private reindexarSlides() {
    this.slidesCarrusel.forEach((slide, idx) => {
      slide.orden = idx;
    });
    this.marcarCambios();
  }

  onDragStartSlide(index: number) {
    this.indiceArrastradoSlide = index;
    this.indiceSobreSlide = index;
  }

  onDragOverSlide(event: DragEvent, indexDestino?: number) {
    event.preventDefault();
    if (typeof indexDestino === 'number') {
      this.indiceSobreSlide = indexDestino;
    }
  }

  onDragLeaveSlide(index: number) {
    if (this.indiceSobreSlide === index) {
      this.indiceSobreSlide = null;
    }
  }

  onDropSlide(indexDestino: number) {
    if (this.indiceArrastradoSlide !== null && this.indiceArrastradoSlide !== indexDestino) {
      const itemMovido = this.slidesCarrusel.splice(this.indiceArrastradoSlide, 1)[0];
      this.slidesCarrusel.splice(indexDestino, 0, itemMovido);
      this.reindexarSlides();
    }
    this.onDragEndSlide();
  }

  onDragEndSlide() {
    this.indiceArrastradoSlide = null;
    this.indiceSobreSlide = null;
  }

  moverSlide(index: number, direccion: number) {
    const nuevoIndex = index + direccion;
    if (nuevoIndex >= 0 && nuevoIndex < this.slidesCarrusel.length) {
      const temp = this.slidesCarrusel[index];
      this.slidesCarrusel[index] = this.slidesCarrusel[nuevoIndex];
      this.slidesCarrusel[nuevoIndex] = temp;
      this.reindexarSlides();
    }
  }

  marcarCambios() {
    this.cambiosSinGuardar = true;
    this.cambiosGuardadosExito = false;
    this.cdr.detectChanges();
  }

  guardarCambiosOrden(alTerminar?: () => void) {
    const tieneSlidesActivos = this.slidesCarrusel.length > 0;
    const tieneNuevasImagenes = this.galeriaCarruselItems.length > 0;

    if (!tieneSlidesActivos && !tieneNuevasImagenes) {
      if (alTerminar) alTerminar();
      return;
    }

    this.guardandoOrden = true;
    this.cambiosGuardadosExito = false;
    this.cdr.detectChanges();

    const svc: any = this.pubService;
    const peticiones: Observable<any>[] = [];
    const tituloComun = (this.tituloCarrusel || '').trim();

    if (tieneSlidesActivos) {
      this.slidesCarrusel.forEach((slide, idx) => {
        slide.titulo = tituloComun;
        const payload: any = {
          orden: idx,
          titulo: tituloComun,
          subtitulo: slide.subtitulo ?? ''
        };
        if (slide.activo !== undefined) {
          payload.activo = slide.activo;
        }

        if (typeof svc.actualizarCarrusel === 'function' && slide.id !== undefined) {
          peticiones.push(svc.actualizarCarrusel(slide.id, payload) as Observable<any>);
        } else if (typeof svc.editarCarrusel === 'function' && slide.id !== undefined) {
          peticiones.push(svc.editarCarrusel(slide.id, payload) as Observable<any>);
        }
      });
    }

    if (tieneNuevasImagenes) {
      const formData = new FormData();
      formData.append('titulo', tituloComun);
      formData.append('subtitulo', this.subtituloCarrusel || '');
      formData.append('orden', String(this.slidesCarrusel.length));
      formData.append('activo', 'true');

      this.galeriaCarruselItems.forEach(item => {
        if (item.file) {
          formData.append('imagenes', item.file);
        }
      });

      if (typeof svc.crearCarrusel === 'function') {
        peticiones.push(svc.crearCarrusel(formData) as Observable<any>);
      }
    }

    const fuentes: Observable<any>[] = peticiones.length > 0 ? peticiones : [of(null)];

    forkJoin(fuentes).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.guardandoOrden = false;
          this.cambiosSinGuardar = false;
          this.cambiosGuardadosExito = false;

          if (tieneNuevasImagenes) {
            this.limpiarSoloImagenesCarrusel();
          }

          this.cargarCarrusel();
          this.notificacion.info('Cambios y orden del carrusel guardados con éxito.');
          this.cdr.detectChanges();

          if (alTerminar) {
            alTerminar();
          }
        });
      },
      error: (err: any) => {
        this.ngZone.run(() => {
          console.error('Error al guardar cambios del carrusel:', err);
          this.guardandoOrden = false;
          this.cambiosGuardadosExito = false;
          this.cdr.detectChanges();
          this.notificacion.error('Hubo un error al guardar los cambios del carrusel.');
        });
      }
    });
  }

  eliminarSlide(id: number) {
    if (confirm('¿Estás seguro de eliminar esta imagen del carrusel principal?')) {
      this.pubService.eliminarCarrusel(id).subscribe({
        next: () => {
          this.notificacion.exito('Imagen eliminada del carrusel.');
          this.cargarCarrusel();
        },
        error: (err: any) => {
          console.error('Error al eliminar slide:', err);
          this.notificacion.error('No se pudo eliminar la imagen.');
        }
      });
    }
  }

  private limpiarSoloImagenesCarrusel() {
    this.ordenCarrusel = 0;
    this.galeriaCarruselItems = [];
  }

  limpiarFormularioCarrusel() {
    this.tituloCarrusel = '';
    this.subtituloCarrusel = '';
    this.limpiarSoloImagenesCarrusel();
  }

  // =========================================================
  // MÉTODOS PARA INSTALACIONES ("CONOCE NUESTRAS INSTALACIONES")
  // =========================================================
  private leerCacheInstalaciones(): any[] {
    try {
      const raw = localStorage.getItem(this.cacheInstalacionesKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private guardarCacheInstalaciones(items: any[]) {
    try {
      localStorage.setItem(this.cacheInstalacionesKey, JSON.stringify(items));
    } catch (e) {
      console.warn('No se pudo guardar caché local de instalaciones:', e);
    }
  }

  private notificarInstalacionesActualizadas(items: any[]) {
    try {
      window.dispatchEvent(new CustomEvent('instalacionesActualizadas', { detail: items }));
    } catch (e) {
      console.warn('No se pudo emitir evento de actualización de instalaciones:', e);
    }
  }

  private comprimirImagenBase64(dataUrl: string, maxWidth = 1280, quality = 0.8): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } else {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  cargarInstalaciones(sincronizarServidor = true) {
    const cache = this.leerCacheInstalaciones();
    if (cache.length > 0) {
      this.listaInstalaciones = [...cache].sort((a: any, b: any) => (a.orden ?? 0) - (b.orden ?? 0));
      this.notificarInstalacionesActualizadas(this.listaInstalaciones);
    }
    this.cambiosInstalacionesSinGuardar = false;

    if (!sincronizarServidor) return;

    const svc: any = this.pubService;
    if (typeof svc.obtenerInstalaciones === 'function') {
      svc.obtenerInstalaciones().subscribe({
        next: (res: any) => {
          const listaServidor = Array.isArray(res) ? res : (res?.results || []);
          if (listaServidor.length > 0) {
            const idsServidor = new Set(listaServidor.map((x: any) => x.id));
            const soloLocales = cache.filter((item: any) => !idsServidor.has(item.id));
            this.listaInstalaciones = [...listaServidor, ...soloLocales].sort(
              (a: any, b: any) => (a.orden ?? 0) - (b.orden ?? 0)
            );
            this.guardarCacheInstalaciones(this.listaInstalaciones);
            this.notificarInstalacionesActualizadas(this.listaInstalaciones);
          }
        },
        error: (err: any) => {
          console.error('Error al cargar instalaciones:', err);
        }
      });
    }
  }

  onImagenInstalacionSeleccionada(event: any) {
    const files: FileList = event?.target?.files;
    if (files && files.length > 0) {
      this.cambiosInstalacionesSinGuardar = true;
      for (let i = 0; i < files.length; i++) {
        const archivo = files[i];
        const reader = new FileReader();
        reader.onload = async (e: any) => {
          const urlComprimida = await this.comprimirImagenBase64(e.target.result);
          this.galeriaInstalacionesItems.push({
            url: urlComprimida,
            file: archivo,
            titulo: this.tituloInstalacion.trim() || ''
          });
        };
        reader.readAsDataURL(archivo);
      }
      event.target.value = '';
    }
  }

  eliminarImagenInstalacion(index: number) {
    this.galeriaInstalacionesItems.splice(index, 1);
    this.cambiosInstalacionesSinGuardar = true;
  }

  moverImagenInstalacion(index: number, direccion: number) {
    const nuevoIndex = index + direccion;
    if (nuevoIndex >= 0 && nuevoIndex < this.galeriaInstalacionesItems.length) {
      const temp = this.galeriaInstalacionesItems[index];
      this.galeriaInstalacionesItems[index] = this.galeriaInstalacionesItems[nuevoIndex];
      this.galeriaInstalacionesItems[nuevoIndex] = temp;
      this.cambiosInstalacionesSinGuardar = true;
    }
  }

  onDragStartInstalacion(index: number) {
    this.indiceArrastradoInstalacion = index;
    this.indiceSobreInstalacion = index;
  }

  onDragOverInstalacion(event: DragEvent, indexDestino?: number) {
    event.preventDefault();
    if (typeof indexDestino === 'number') {
      this.indiceSobreInstalacion = indexDestino;
    }
  }

  onDragLeaveInstalacion(index: number) {
    if (this.indiceSobreInstalacion === index) {
      this.indiceSobreInstalacion = null;
    }
  }

  onDropInstalacion(indexDestino: number) {
    if (this.indiceArrastradoInstalacion !== null && this.indiceArrastradoInstalacion !== indexDestino) {
      const itemMovido = this.galeriaInstalacionesItems.splice(this.indiceArrastradoInstalacion, 1)[0];
      this.galeriaInstalacionesItems.splice(indexDestino, 0, itemMovido);
      this.cambiosInstalacionesSinGuardar = true;
    }
    this.indiceArrastradoInstalacion = null;
    this.indiceSobreInstalacion = null;
  }

  onDragEndInstalacion() {
    this.indiceArrastradoInstalacion = null;
    this.indiceSobreInstalacion = null;
  }

  private reindexarInstalacionesActivas() {
    this.listaInstalaciones.forEach((inst, idx) => {
      inst.orden = idx;
    });
    this.guardarCacheInstalaciones(this.listaInstalaciones);
    this.notificarInstalacionesActualizadas(this.listaInstalaciones);
    this.cambiosInstalacionesSinGuardar = true;
  }

  onDragStartInstalacionActiva(index: number) {
    this.indiceArrastradoInstalacionActiva = index;
    this.indiceSobreInstalacionActiva = index;
  }

  onDragOverInstalacionActiva(event: DragEvent, indexDestino?: number) {
    event.preventDefault();
    if (typeof indexDestino === 'number') {
      this.indiceSobreInstalacionActiva = indexDestino;
    }
  }

  onDragLeaveInstalacionActiva(index: number) {
    if (this.indiceSobreInstalacionActiva === index) {
      this.indiceSobreInstalacionActiva = null;
    }
  }

  onDropInstalacionActiva(indexDestino: number) {
    if (
      this.indiceArrastradoInstalacionActiva !== null &&
      this.indiceArrastradoInstalacionActiva !== indexDestino
    ) {
      const itemMovido = this.listaInstalaciones.splice(this.indiceArrastradoInstalacionActiva, 1)[0];
      this.listaInstalaciones.splice(indexDestino, 0, itemMovido);
      this.reindexarInstalacionesActivas();
    }
    this.indiceArrastradoInstalacionActiva = null;
    this.indiceSobreInstalacionActiva = null;
  }

  onDragEndInstalacionActiva() {
    this.indiceArrastradoInstalacionActiva = null;
    this.indiceSobreInstalacionActiva = null;
  }

  moverInstalacionActiva(index: number, direccion: number) {
    const nuevoIndex = index + direccion;
    if (nuevoIndex >= 0 && nuevoIndex < this.listaInstalaciones.length) {
      const temp = this.listaInstalaciones[index];
      this.listaInstalaciones[index] = this.listaInstalaciones[nuevoIndex];
      this.listaInstalaciones[nuevoIndex] = temp;
      this.reindexarInstalacionesActivas();
    }
  }

  cambiarPosicionInstalacionActiva(index: number, nuevaPosicion1Based: number) {
    const total = this.listaInstalaciones.length;
    const destino = Math.max(0, Math.min(total - 1, Number(nuevaPosicion1Based) - 1));
    if (index !== destino && index >= 0 && index < total) {
      const [itemMovido] = this.listaInstalaciones.splice(index, 1);
      this.listaInstalaciones.splice(destino, 0, itemMovido);
      this.reindexarInstalacionesActivas();
    }
  }

  marcarCambiosInstalaciones() {
    this.cambiosInstalacionesSinGuardar = true;
  }

  guardarCambiosInstalacionesActivas() {
    const actualizadas = this.listaInstalaciones.map((item, idx) => ({
      ...item,
      titulo: (item.titulo || '').trim(),
      orden: idx
    }));
    this.listaInstalaciones = actualizadas;
    this.guardarCacheInstalaciones(actualizadas);
    this.notificarInstalacionesActualizadas(actualizadas);
    this.cambiosInstalacionesSinGuardar = false;

    const svc: any = this.pubService;
    if (typeof svc.actualizarInstalacion === 'function') {
      const peticiones = actualizadas.map(item =>
        svc.actualizarInstalacion(item.id, { titulo: item.titulo, orden: item.orden })
      );
      forkJoin(peticiones).subscribe({
        next: () => this.notificacion.exito('¡Títulos y orden de instalaciones actualizados con éxito!'),
        error: () => this.notificacion.info('Títulos y orden actualizados en la vista local.')
      });
    } else {
      this.notificacion.exito('¡Títulos y orden de instalaciones actualizados con éxito!');
    }
  }

  guardarInstalaciones(event: Event) {
    event.preventDefault();
    if (this.galeriaInstalacionesItems.length === 0) {
      this.notificacion.aviso('Selecciona al menos una imagen para la sección de instalaciones.');
      return;
    }

    const actuales = this.leerCacheInstalaciones();
    const nuevasParaCache = this.galeriaInstalacionesItems.map((item, idx) => ({
      id: Date.now() + idx,
      titulo: (item.titulo || this.tituloInstalacion || '').trim(),
      imagen: item.url,
      orden: actuales.length + idx
    }));
    const combinadas = [...actuales, ...nuevasParaCache];
    this.guardarCacheInstalaciones(combinadas);
    this.listaInstalaciones = combinadas;
    this.notificarInstalacionesActualizadas(combinadas);

    const formData = new FormData();
    this.galeriaInstalacionesItems.forEach((item, idx) => {
      const tituloItem = (item.titulo || this.tituloInstalacion || '').trim();
      if (item.file) {
        formData.append('imagenes', item.file);
      }
      formData.append('titulos', tituloItem);
      formData.append('orden', String(actuales.length + idx));
    });

    this.tituloInstalacion = '';
    this.galeriaInstalacionesItems = [];
    this.cambiosInstalacionesSinGuardar = false;

    const svc: any = this.pubService;
    if (typeof svc.crearInstalacion === 'function') {
      svc.crearInstalacion(formData).subscribe({
        next: () => {
          this.notificacion.exito('¡Imágenes de instalaciones guardadas con éxito!');
          this.cargarInstalaciones(true);
        },
        error: (err: any) => {
          console.error('Error al guardar instalaciones en el servidor:', err);
          this.notificacion.info('¡Imágenes guardadas y listas en Inicio!');
        }
      });
    } else {
      this.notificacion.exito('¡Imágenes de instalaciones cargadas y visibles en Inicio!');
    }
  }

  eliminarInstalacion(id: number) {
    if (!confirm('¿Deseas eliminar esta imagen de instalaciones?')) return;

    const filtradas = this.leerCacheInstalaciones().filter((item: any) => item.id !== id);
    this.guardarCacheInstalaciones(filtradas);
    this.listaInstalaciones = filtradas;
    this.notificarInstalacionesActualizadas(filtradas);
    this.cambiosInstalacionesSinGuardar = true;

    const svc: any = this.pubService;
    if (typeof svc.eliminarInstalacion === 'function') {
      svc.eliminarInstalacion(id).subscribe({
        next: () => {
          this.notificacion.exito('Imagen de instalación eliminada.');
          this.cargarInstalaciones(true);
        },
        error: (err: any) => {
          console.error('Error al eliminar instalación:', err);
        }
      });
    }
  }

  // =========================================================
  // MÉTODOS PARA TALENTO HUMANO (DOCENTES Y EQUIPO)
  // =========================================================
  get lineasDescripcionTalento(): string[] {
    return this.separarDescripcionPorComas(this.formTalento.descripcion);
  }

  separarDescripcionPorComas(texto?: string | null): string[] {
    if (!texto) return [];
    return texto
      .split(',')
      .map((parte) => parte.trim())
      .filter((parte) => parte.length > 0);
  }

  cargarTalento() {
    this.cargandoTalento = true;
    this.errorTalento = '';
    this.http
      .get<TalentoHumanoAdminItem[] | { results?: TalentoHumanoAdminItem[] }>(
        `${this.getApiTalentoUrl()}?todos=1`
      )
      .subscribe({
        next: (resp) => {
          const items = Array.isArray(resp) ? resp : (resp?.results ?? []);
          this.talentoLista = [...items].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
          this.cargandoTalento = false;
          this.cambiosTalentoSinGuardar = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error al cargar Talento Humano:', err);
          this.errorTalento = 'No se pudo cargar el listado de Talento Humano.';
          this.cargandoTalento = false;
          this.cdr.detectChanges();
        }
      });
  }

  marcarCambiosTalento() {
    this.cambiosTalentoSinGuardar = true;
  }

  onArchivoTalentoSeleccionado(event: Event) {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0] ?? null;
    if (!file) {
      this.archivoFotoTalento = null;
      return;
    }
    if (!file.type.startsWith('image/')) {
      this.errorTalento = 'Selecciona un archivo de imagen válido (JPG, PNG o WebP).';
      if (input) input.value = '';
      return;
    }
    this.errorTalento = '';
    this.archivoFotoTalento = file;
    this.cambiosTalentoSinGuardar = true;
  }

  guardarTalentoConValidacion(event: Event) {
    event.preventDefault();

    const nombre = this.formTalento.nombre.trim();
    const cargo = this.formTalento.cargo.trim();
    const sexo = this.formTalento.genero_avatar;

    if (!nombre || !cargo || (sexo !== 'hombre' && sexo !== 'mujer')) {
      const msg = 'Completa nombre, cargo y sexo (Hombre o Mujer) antes de guardar.';
      this.errorTalento = msg;
      this.mensajeTalento = '';
      this.notificacion.aviso(msg);
      return;
    }

    this.guardarTalento();
  }

  guardarTalento(event?: Event) {
    if (event) event.preventDefault();

    const nombre = this.formTalento.nombre.trim();
    const cargo = this.formTalento.cargo.trim();
    const sexo = this.formTalento.genero_avatar;

    if (!nombre || !cargo || (sexo !== 'hombre' && sexo !== 'mujer')) {
      const msg = 'Completa nombre, cargo y sexo (Hombre o Mujer) antes de guardar.';
      this.errorTalento = msg;
      this.notificacion.aviso(msg);
      return;
    }

    const descripcionFormateada = this.separarDescripcionPorComas(this.formTalento.descripcion).join(', ');

    const ordenCalculado = this.editandoTalentoId !== null
      ? Math.max(0, Number(this.formTalento.orden) || 0)
      : this.talentoLista.length;

    const fd = new FormData();
    fd.append('nombre', nombre);
    fd.append('cargo', cargo);
    fd.append('descripcion', descripcionFormateada);
    fd.append('enlace', (this.formTalento.enlace || '').trim());
    fd.append('genero_avatar', sexo);
    fd.append('orden', String(ordenCalculado));
    fd.append('activo', this.formTalento.activo ? 'true' : 'false');

    if (this.archivoFotoTalento) {
      fd.append('foto', this.archivoFotoTalento);
    }

    this.guardandoTalento = true;
    this.errorTalento = '';
    this.mensajeTalento = '';

    const apiUrl = this.getApiTalentoUrl();
    const peticion = this.editandoTalentoId !== null
      ? this.http.patch<TalentoHumanoAdminItem>(`${apiUrl}${this.editandoTalentoId}/`, fd)
      : this.http.post<TalentoHumanoAdminItem>(apiUrl, fd);

    peticion.subscribe({
      next: () => {
        this.guardandoTalento = false;
        this.cambiosTalentoSinGuardar = false;
        const msg = this.editandoTalentoId !== null
          ? 'Integrante de Talento Humano actualizado con éxito.'
          : 'Integrante agregado al final de Talento Humano.';
        this.mensajeTalento = msg;
        this.notificacion.exito(msg);
        this.limpiarFormTalento();
        this.cargarTalento();
      },
      error: (err) => {
        console.error('Error al guardar Talento Humano:', err);
        this.guardandoTalento = false;
        this.errorTalento = 'No se pudo guardar en el servidor. Revisa los datos o permisos.';
        this.notificacion.error('Error al guardar integrante de Talento Humano.');
      }
    });
  }

  // --- Drag & drop solo con clic sostenido en el mango ⠿ ---
  activarMangoTalento(index: number) {
    this.indiceMangoTalento = index;
  }

  desactivarMangoTalento() {
    if (this.indiceArrastradoTalento === null) {
      this.indiceMangoTalento = null;
    }
  }

  onDragStartTalento(index: number) {
    if (this.indiceMangoTalento !== index) {
      return;
    }
    this.indiceArrastradoTalento = index;
    this.indiceSobreTalento = index;
  }

  onDragOverTalento(event: DragEvent, indexDestino: number) {
    if (this.indiceArrastradoTalento === null) return;
    event.preventDefault();
    this.indiceSobreTalento = indexDestino;
  }

  onDragLeaveTalento(index: number) {
    if (this.indiceSobreTalento === index) {
      this.indiceSobreTalento = null;
    }
  }

  onDropTalento(indexDestino: number) {
    if (this.indiceArrastradoTalento !== null && this.indiceArrastradoTalento !== indexDestino) {
      const movido = this.talentoLista.splice(this.indiceArrastradoTalento, 1)[0];
      this.talentoLista.splice(indexDestino, 0, movido);
      this.talentoLista.forEach((item, idx) => {
        item.orden = idx;
      });
      this.guardarOrdenTalento();
    }
    this.onDragEndTalento();
  }

  onDragEndTalento() {
    this.indiceArrastradoTalento = null;
    this.indiceSobreTalento = null;
    this.indiceMangoTalento = null;
  }

  private guardarOrdenTalento() {
    const ordenIds = this.talentoLista.map((item) => item.id);
    const url = `${this.getApiTalentoUrl()}reordenar/`;

    this.http.post<{ ok: boolean }>(url, { orden_ids: ordenIds }).subscribe({
      next: () => {
        this.notificacion.exito('Orden de Talento Humano guardado.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al guardar orden de Talento Humano:', err);
        this.notificacion.error('No se pudo guardar el nuevo orden.');
      }
    });
  }

  editarTalento(item: TalentoHumanoAdminItem) {
    this.editandoTalentoId = item.id;
    this.archivoFotoTalento = null;
    this.mensajeTalento = '';
    this.errorTalento = '';
    this.cambiosTalentoSinGuardar = false;
    this.formTalento = {
      nombre: item.nombre,
      cargo: item.cargo,
      descripcion: item.descripcion || '',
      enlace: item.enlace || '',
      genero_avatar: item.genero_avatar || '',
      orden: item.orden ?? 0,
      activo: item.activo ?? true,
      fotoActual: item.foto ? this.obtenerUrlAbsoluta(item.foto) : null
    };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  eliminarTalento(item: TalentoHumanoAdminItem) {
    if (!confirm(`¿Deseas eliminar a ${item.nombre} de Talento Humano?`)) return;

    const apiUrl = this.getApiTalentoUrl();
    this.http.delete(`${apiUrl}${item.id}/`).subscribe({
      next: () => {
        this.notificacion.exito(`Se eliminó a ${item.nombre}.`);
        if (this.editandoTalentoId === item.id) {
          this.limpiarFormTalento();
        }
        this.cargarTalento();
      },
      error: (err) => {
        console.error('Error al eliminar integrante:', err);
        this.notificacion.error('No se pudo eliminar el registro.');
      }
    });
  }

  limpiarFormTalento() {
    this.editandoTalentoId = null;
    this.archivoFotoTalento = null;
    this.cambiosTalentoSinGuardar = false;
    this.formTalento = {
      nombre: '',
      cargo: '',
      descripcion: '',
      enlace: '',
      genero_avatar: '',
      orden: 0,
      activo: true,
      fotoActual: null
    };
  }

  // =========================================================
  // UTILIDADES GENERALES
  // =========================================================
  volverAlInicio() {
    this.ejecutarOSolicitarConfirmacion(() => {
      this.router.navigate(['/']);
    });
  }

  obtenerNombreTipo(tipo: number): string {
    switch (Number(tipo)) {
      case 1: return '📰 Noticia';
      case 2: return '📜 Comunicado';
      case 3: return '📣 Convocatoria';
      case 4: return '🎉 Celebración';
      default: return '📌 General';
    }
  }
}
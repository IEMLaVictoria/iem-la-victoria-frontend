import {
  ChangeDetectorRef,
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  HostListener,
  NgZone,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink, Router, ActivatedRoute, NavigationEnd } from '@angular/router';
import { Subscription, catchError, filter, of, timeout } from 'rxjs';
import { PublicacionesService } from '../services/publicaciones.service';

export type DocumentoInstitucionalId = 'manual' | 'pei' | 'siee' | 'pmi';
export type PlataformaVideo = 'tiktok' | 'instagram' | 'facebook' | 'youtube';
export type FiltroPlataformaVideo = 'todos' | PlataformaVideo;

export interface EnlacesDocumentosInstitucionales {
  manual: string;
  pei: string;
  siee: string;
  pmi: string;
}

export interface VideoRedSocial {
  id: string | number;
  titulo: string;
  descripcion?: string;
  fecha?: string;
  plataforma: PlataformaVideo;
  urlOriginal: string;
  urlCanonica?: string;
  paginaUrl?: string;
  miniaturaUrl?: string;
  embedUrlSegura?: SafeResourceUrl | null;
  cuentaHandle?: string;
  canalNombre?: string;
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
  private readonly sanitizer = inject(DomSanitizer);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly FACEBOOK_OFICIAL_URL =
    'https://www.facebook.com/institucioneducativamunicipallavictoria';
  private readonly YOUTUBE_OFICIAL_URL =
    'https://www.youtube.com/@I.E.MLaVictoria';
  private readonly NOMBRE_INSTITUCION_COMPLETO =
    'Institución Educativa Municipal La Victoria';

  private readonly CACHE_CARRUSEL_KEY = 'iem_carrusel_cache_v1';
  private readonly CACHE_INSTALACIONES_KEY = 'iem_instalaciones_cache';
  private readonly CACHE_PUBS_KEY = 'iem_publicaciones_cache_v1';
  private readonly CACHE_DOCUMENTOS_ENLACES_KEY = 'iem_documentos_enlaces_v1';
  private readonly CACHE_VIDEOS_KEY = 'iem_videos_redes_cache_v1';
  private readonly CACHE_VIDEOS_INICIO_KEY = 'iem_videos_inicio_v1';
  private readonly CACHE_VIDEO_POSTERS_KEY = 'iem_video_posters_v1';
  private readonly REQUEST_TIMEOUT_MS = 15000;
  private readonly TICK_MS = 100;
  private readonly PASO_PROGRESO = 2; // 100 / 2 * 100ms = 5s por slide

  private fragmentSub?: Subscription;
  private navSub?: Subscription;
  private scrollRetryTimer?: ReturnType<typeof setTimeout>;
  private autoplayTimer?: ReturnType<typeof setInterval>;
  private autoplayLugaresTimer?: ReturnType<typeof setInterval>;
  private listenersRegistrados = false;

  // --- CARRUSEL PRINCIPAL DINÁMICO ---
  slidesCarrusel: any[] = [];
  indice = 0;
  progresoPrincipal = 0;

  // --- CARRUSEL DE INSTALACIONES (LUGARES) ---
  instalaciones: any[] = [];
  indiceLugar = 0;
  totalLugares = 6;
  lugaresArray = [0, 1, 2, 3, 4, 5];

  // --- LISTAS DINÁMICAS DESDE EL SERVIDOR (MÁX. 3 RECIENTES EN INICIO) ---
  noticias: any[] = [];
  comunicados: any[] = [];
  convocatorias: any[] = [];
  celebraciones: any[] = [];

  // --- VIDEOS Y REDES SOCIALES (SIGNALS PARA inicio.html) ---
  private readonly videosSignal = signal<VideoRedSocial[]>(this.obtenerVideosIniciales());
  readonly redActiva = signal<FiltroPlataformaVideo>('todos');
  readonly videoSeleccionado = signal<VideoRedSocial | null>(null);
  readonly embedConError = signal(false);
  offsetVideos = 0;

  readonly videosFiltrados = computed(() => {
    const filtro = this.redActiva();
    const lista = this.videosSignal();
    const filtrados =
      filtro === 'todos' ? lista : lista.filter((v) => v.plataforma === filtro);
    return filtrados.slice(0, 5);
  });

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
      this.guardarCache(this.CACHE_INSTALACIONES_KEY, detalle);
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

  private readonly onVideosActualizados = () => {
    this.ngZone.run(() => {
      this.cargarVideosDesdeServidor();
      this.cdr.detectChanges();
    });
  };

  private readonly onStorageSync = (event: StorageEvent) => {
    if (!event.key) return;
    if (event.key === this.CACHE_DOCUMENTOS_ENLACES_KEY) {
      this.onDocumentosEnlacesActualizados();
    } else if (
      event.key === this.CACHE_VIDEOS_KEY ||
      event.key === this.CACHE_VIDEOS_INICIO_KEY ||
      event.key === this.CACHE_VIDEO_POSTERS_KEY
    ) {
      this.onVideosActualizados();
    } else if (event.key === this.CACHE_INSTALACIONES_KEY) {
      this.cargarInstalacionesDesdeServidor();
    }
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
    this.cargarVideosDesdeServidor();

    if (!this.listenersRegistrados) {
      if (typeof window !== 'undefined') {
        window.addEventListener('instalacionesActualizadas', this.onInstalacionesActualizadas);
        window.addEventListener(
          'iem_documentos_enlaces_actualizados',
          this.onDocumentosEnlacesActualizados
        );
        window.addEventListener('iem_videos_inicio_actualizados', this.onVideosActualizados);
        window.addEventListener('storage', this.onStorageSync);
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this.onVisibilityChange);
      }
      this.listenersRegistrados = true;
    }

    this.cargarCarruselDesdeServidor();
    this.cargarInstalacionesDesdeServidor();
    this.cargarDatosDesdeServidor();
  }

  ngAfterViewInit(): void {
    this.fragmentSub?.unsubscribe();
    this.fragmentSub = this.route.fragment.subscribe((fragment) => {
      if (!fragment) return;
      this.scrollToFragmentConReintento(fragment);
    });

    this.navSub?.unsubscribe();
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
    if (this.listenersRegistrados) {
      if (typeof window !== 'undefined') {
        window.removeEventListener('instalacionesActualizadas', this.onInstalacionesActualizadas);
        window.removeEventListener(
          'iem_documentos_enlaces_actualizados',
          this.onDocumentosEnlacesActualizados
        );
        window.removeEventListener('iem_videos_inicio_actualizados', this.onVideosActualizados);
        window.removeEventListener('storage', this.onStorageSync);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', this.onVisibilityChange);
      }
      this.listenersRegistrados = false;
    }
    this.detenerAutoplays();
  }

  // =========================================================
  // TRACKBY PARA *ngFor (REQUERIDO POR inicio.html)
  // =========================================================
  trackByPublicacionId(index: number, item: any): string | number {
    return item?.id ?? item?.imagen ?? index;
  }

  // =========================================================
  // VIDEOS Y REDES SOCIALES
  // =========================================================
  private obtenerVideosIniciales(): VideoRedSocial[] {
    return [
      {
        id: 'yt-1',
        titulo: 'Presentación institucional I.E.M. La Victoria',
        descripcion:
          'Recorrido por nuestra comunidad educativa y proyectos escolares.\n\nConoce las actividades académicas, culturales y tecnológicas de la institución.',
        fecha: 'YouTube',
        plataforma: 'youtube',
        urlOriginal: this.YOUTUBE_OFICIAL_URL,
        paginaUrl: this.YOUTUBE_OFICIAL_URL,
        miniaturaUrl: '',
        cuentaHandle: '@iemlavictoria',
        canalNombre: this.NOMBRE_INSTITUCION_COMPLETO
      },
      {
        id: 'ig-1',
        titulo: 'Momentos en el aula y actividades estudiantiles',
        descripcion: 'Resumen visual de nuestras jornadas en Instagram.',
        fecha: 'Instagram',
        plataforma: 'instagram',
        urlOriginal: 'https://www.instagram.com/',
        paginaUrl: 'https://www.instagram.com/iemlavictoria/',
        miniaturaUrl: '',
        cuentaHandle: '@iemlavictoria',
        canalNombre: this.NOMBRE_INSTITUCION_COMPLETO
      },
      {
        id: 'tt-1',
        titulo: 'Vida victoriana en formato corto',
        descripcion: 'Crónicas rápidas de estudiantes y docentes.',
        fecha: 'TikTok',
        plataforma: 'tiktok',
        urlOriginal: 'https://www.tiktok.com/',
        paginaUrl: 'https://www.tiktok.com/@iemlavictoria',
        miniaturaUrl: '',
        cuentaHandle: '@iemlavictoria',
        canalNombre: this.NOMBRE_INSTITUCION_COMPLETO
      },
      {
        id: 'fb-1',
        titulo: 'Transmisiones y eventos comunitarios',
        descripcion: 'Cobertura de actos cívicos y encuentros con familias.',
        fecha: 'Facebook',
        plataforma: 'facebook',
        urlOriginal: 'https://www.facebook.com/',
        paginaUrl: this.FACEBOOK_OFICIAL_URL,
        miniaturaUrl: '',
        cuentaHandle: '@iemlavictoria',
        canalNombre: this.NOMBRE_INSTITUCION_COMPLETO
      }
    ];
  }

  obtenerNombreCanalModal(video: VideoRedSocial): string {
    const personalizado = (video?.canalNombre || '').toString().trim();
    if (personalizado && personalizado.toLowerCase() !== '@iemlavictoria') {
      return personalizado;
    }
    return this.NOMBRE_INSTITUCION_COMPLETO;
  }

  obtenerParrafosDescripcion(video: VideoRedSocial): string[] {
    const raw = (video?.descripcion || '').toString().trim();
    if (!raw) return [];

    const normalizado = raw.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
    const bloques = normalizado.split(/\n\s*\n/);
    if (bloques.length > 1) {
      return bloques.map((b) => b.trim()).filter(Boolean);
    }

    return normalizado
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
  }

  obtenerUrlSeguirVideo(video: VideoRedSocial): string {
    const plataforma = (video?.plataforma || '').toString().toLowerCase().trim();
    if (plataforma === 'youtube') {
      return this.YOUTUBE_OFICIAL_URL;
    }
    if (video?.paginaUrl && /^https?:\/\//i.test(video.paginaUrl.trim())) {
      return video.paginaUrl.trim();
    }
    return this.obtenerUrlPaginaRed(plataforma);
  }

  obtenerCaratulaVideo(video: VideoRedSocial): string | null {
    if (!video) return null;

    // Prioriza siempre la portada subida/guardada en el panel o caché
    const miniatura = (video.miniaturaUrl || '').trim();
    if (miniatura) {
      return this.obtenerUrlAbsoluta(miniatura);
    }

    // Respaldo automático solo para YouTube si no hay portada personalizada
    if (video.plataforma === 'youtube') {
      const ytId =
        this.extraerIdYoutube(video.urlCanonica || '') ||
        this.extraerIdYoutube(video.urlOriginal || '');
      if (ytId) {
        return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
      }
    }

    return null;
  }

  private cargarVideosDesdeServidor(): void {
    const cachedInicio = this.leerCache<any[]>(this.CACHE_VIDEOS_INICIO_KEY);
    const cachedRedes = this.leerCache<any[]>(this.CACHE_VIDEOS_KEY);
    const cached =
      Array.isArray(cachedInicio) && cachedInicio.length > 0
        ? cachedInicio
        : cachedRedes;

    if (Array.isArray(cached) && cached.length > 0) {
      const activos = cached.filter((item) => item?.activo !== false);
      this.videosSignal.set(activos.map((item, idx) => this.normalizarVideo(item, idx)));
      this.ajustarOffsetVideos();
    }

    const svc: any = this.pubService;
    if (typeof svc.obtenerVideosRedes !== 'function') return;

    svc
      .obtenerVideosRedes()
      .pipe(
        timeout(this.REQUEST_TIMEOUT_MS),
        catchError((err: any) => {
          console.warn('Videos redes: usando caché o respaldo:', err);
          return of(null);
        })
      )
      .subscribe((response: any) => {
        if (!response) return;
        const data = Array.isArray(response) ? response : (response?.results || []);
        if (data.length === 0) return;

        const activos = data.filter((item: any) => item?.activo !== false);
        const normalizados = activos.map((item: any, idx: number) =>
          this.normalizarVideo(item, idx)
        );
        this.guardarCache(this.CACHE_VIDEOS_KEY, activos);
        this.guardarCache(this.CACHE_VIDEOS_INICIO_KEY, activos);
        this.videosSignal.set(normalizados);
        this.ajustarOffsetVideos();
        this.cdr.detectChanges();
      });
  }

  private ajustarOffsetVideos(): void {
    const total = this.videosFiltrados().length;
    if (total <= 3) {
      this.offsetVideos = 0;
      return;
    }
    const maxOffset = total - 3;
    if (this.offsetVideos > maxOffset) {
      this.offsetVideos = maxOffset;
    }
  }

  moverVideos(delta: number): void {
    const total = this.videosFiltrados().length;
    if (total <= 3) {
      this.offsetVideos = 0;
      return;
    }
    const maxOffset = total - 3;
    this.offsetVideos = (this.offsetVideos + delta + (maxOffset + 1)) % (maxOffset + 1);
    this.cdr.markForCheck();
  }

  private obtenerPosterGuardado(id: string | number, urlOriginal: string): string {
    const mapa = this.leerCache<Record<string, string>>(this.CACHE_VIDEO_POSTERS_KEY);
    if (!mapa || typeof mapa !== 'object') return '';
    return mapa[String(id)] || mapa[urlOriginal] || '';
  }

  private guardarPosterVideo(video: VideoRedSocial, posterUrl: string): void {
    if (!posterUrl) return;
    const mapa = this.leerCache<Record<string, string>>(this.CACHE_VIDEO_POSTERS_KEY) ?? {};
    mapa[String(video.id)] = posterUrl;
    if (video.urlOriginal) {
      mapa[video.urlOriginal] = posterUrl;
    }
    this.guardarCache(this.CACHE_VIDEO_POSTERS_KEY, mapa);
  }

  private normalizarVideo(raw: any, index: number): VideoRedSocial {
    const id = raw?.id ?? `video-${index}`;
    const urlOriginal = (
      raw?.urlOriginal ||
      raw?.url_original ||
      raw?.video_url ||
      raw?.url ||
      raw?.enlace ||
      'https://www.youtube.com/'
    ).toString().trim();

    const urlCanonica = (
      raw?.urlCanonica ||
      raw?.url_canonica ||
      ''
    ).toString().trim();

    const plataforma = this.detectarPlataforma(raw?.plataforma, urlOriginal);

    const paginaUrlRaw = (
      raw?.paginaUrl ||
      raw?.pagina_url ||
      raw?.perfil_url ||
      ''
    ).toString().trim();

    const paginaUrl =
      plataforma === 'youtube' ? this.YOUTUBE_OFICIAL_URL : paginaUrlRaw || undefined;

    const miniaturaRaw = (
      raw?.miniaturaUrl ||
      raw?.miniatura_url ||
      raw?.miniatura ||
      raw?.imagen ||
      raw?.portada ||
      raw?.portada_url ||
      ''
    ).toString().trim();

    let miniaturaUrl = miniaturaRaw
      ? this.obtenerUrlAbsoluta(miniaturaRaw)
      : this.obtenerPosterGuardado(id, urlOriginal);

    if (!miniaturaUrl && plataforma === 'youtube') {
      const ytId =
        this.extraerIdYoutube(urlCanonica) || this.extraerIdYoutube(urlOriginal);
      if (ytId) {
        miniaturaUrl = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
      }
    }

    const cuentaHandle = (
      raw?.cuentaHandle ||
      raw?.cuenta_handle ||
      raw?.usuario ||
      '@iemlavictoria'
    ).toString().trim();

    const canalNombre = (
      raw?.canalNombre ||
      raw?.canal_nombre ||
      raw?.canal ||
      this.NOMBRE_INSTITUCION_COMPLETO
    ).toString().trim();

    const urlParaEmbed = urlCanonica || urlOriginal;

    return {
      id,
      titulo: (raw?.titulo || 'Video institucional').toString().trim(),
      descripcion: (raw?.descripcion || '').toString().trim(),
      fecha: (raw?.fecha || raw?.fecha_texto || '').toString().trim(),
      plataforma,
      urlOriginal,
      urlCanonica: urlCanonica || undefined,
      paginaUrl,
      miniaturaUrl,
      embedUrlSegura: this.construirEmbedSeguro(plataforma, urlParaEmbed),
      cuentaHandle,
      canalNombre
    };
  }

  private detectarPlataforma(rawPlataforma: any, url: string): PlataformaVideo {
    const p = (rawPlataforma || '').toString().toLowerCase().trim();
    if (p === 'tiktok' || p === 'instagram' || p === 'facebook' || p === 'youtube') {
      return p;
    }
    const u = url.toLowerCase();
    if (u.includes('tiktok.com') || u.includes('vm.tiktok.com')) return 'tiktok';
    if (u.includes('instagram.com')) return 'instagram';
    if (u.includes('facebook.com') || u.includes('fb.watch')) return 'facebook';
    return 'youtube';
  }

  private extraerIdYoutube(url: string): string | null {
    const match = url.match(
      /(?:youtube\.com\/(?:watch\?.*?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
    );
    return match?.[1] ?? null;
  }

  private construirEmbedSeguro(
    plataforma: PlataformaVideo,
    url: string
  ): SafeResourceUrl | null {
    const limpia = (url || '').trim();
    if (!/^https?:\/\//i.test(limpia)) return null;

    let embedUrl = '';

    if (plataforma === 'youtube') {
      const ytId = this.extraerIdYoutube(limpia);
      if (ytId) {
        embedUrl = `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`;
      }
    } else if (plataforma === 'tiktok') {
      const match = limpia.match(/\/video\/(\d+)/i);
      if (match?.[1]) {
        embedUrl = `https://www.tiktok.com/player/v1/${match[1]}`;
      }
    } else if (plataforma === 'facebook') {
      if (/facebook\.com\/share\//i.test(limpia)) {
        return null;
      }
      const normalizada = limpia.replace(
        /^https?:\/\/(m\.|web\.)?facebook\.com/i,
        'https://www.facebook.com'
      );
      embedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(normalizada)}&show_text=false&width=720`;
    } else if (plataforma === 'instagram') {
      const match = limpia.match(/instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i);
      if (match?.[1] && match?.[2]) {
        embedUrl = `https://www.instagram.com/${match[1].toLowerCase()}/${match[2]}/embed`;
      }
    }

    return embedUrl ? this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl) : null;
  }

  seleccionarRed(red: FiltroPlataformaVideo): void {
    this.offsetVideos = 0;
    this.redActiva.set(red);
  }

  etiquetaRed(plataforma: PlataformaVideo): string {
    switch (plataforma) {
      case 'tiktok':
        return 'TikTok';
      case 'instagram':
        return 'Instagram';
      case 'facebook':
        return 'Facebook';
      case 'youtube':
        return 'YouTube';
    }
  }

  obtenerUrlPaginaRed(plataforma?: string): string {
    const seleccionada = this.videoSeleccionado();
    const target = (plataforma || seleccionada?.plataforma || '').toLowerCase().trim();

    if (
      seleccionada &&
      seleccionada.plataforma === target &&
      seleccionada.paginaUrl &&
      /^https?:\/\//i.test(seleccionada.paginaUrl.trim())
    ) {
      return seleccionada.paginaUrl.trim();
    }

    switch (target) {
      case 'facebook':
        return this.FACEBOOK_OFICIAL_URL;
      case 'instagram':
        return 'https://www.instagram.com/iemlavictoria/';
      case 'tiktok':
        return 'https://www.tiktok.com/@iemlavictoria';
      case 'youtube':
        return this.YOUTUBE_OFICIAL_URL;
      default:
        return this.FACEBOOK_OFICIAL_URL;
    }
  }

  trackByVideoId(_index: number, video: VideoRedSocial): string | number {
    return video.id;
  }

  abrirVideo(video: VideoRedSocial): void {
    const urlLimpia = (video.urlOriginal || '').trim();
    const urlParaEmbed = (video.urlCanonica || urlLimpia).trim();
    const plataforma = this.detectarPlataforma(video.plataforma, urlLimpia);
    const embedUrlSegura = this.construirEmbedSeguro(plataforma, urlParaEmbed);
    const miniaturaUrl =
      (video.miniaturaUrl || '').trim() ||
      this.obtenerPosterGuardado(video.id, urlLimpia) ||
      this.obtenerCaratulaVideo({ ...video, plataforma, urlOriginal: urlLimpia }) ||
      '';

    this.embedConError.set(false);
    if (miniaturaUrl) {
      this.guardarPosterVideo(video, miniaturaUrl);
    }

    this.videoSeleccionado.set({
      ...video,
      urlOriginal: urlLimpia,
      plataforma,
      paginaUrl: plataforma === 'youtube' ? this.YOUTUBE_OFICIAL_URL : video.paginaUrl,
      canalNombre: this.obtenerNombreCanalModal(video),
      miniaturaUrl,
      embedUrlSegura
    });
  }

  onEmbedError(): void {
    this.embedConError.set(true);
  }

  cerrarModal(): void {
    this.embedConError.set(false);
    this.videoSeleccionado.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.videoSeleccionado()) {
      this.cerrarModal();
    }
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
    this.cargarVideosDesdeServidor();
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

    const localGuardado = this.leerCache<any[]>(this.CACHE_INSTALACIONES_KEY);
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

            this.guardarCache(this.CACHE_INSTALACIONES_KEY, enriquecida);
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

    this.iniciarAutoplayLugares();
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

  private obtenerTimestampPublicacion(item: any): number {
    const rawFecha = item?.fecha_creacion || item?.fecha || item?.created_at || '';
    const parsed = rawFecha ? Date.parse(String(rawFecha)) : NaN;
    if (!Number.isNaN(parsed)) return parsed;
    const idNum = Number(item?.id);
    return Number.isFinite(idNum) ? idNum : 0;
  }

  private asignarPublicaciones(data: any[]): void {
    const dataProcesada = data
      .map((item: any) => {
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
      })
      .sort(
        (a: any, b: any) =>
          this.obtenerTimestampPublicacion(b) - this.obtenerTimestampPublicacion(a)
      );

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
    if (typeof document !== 'undefined' && document.hidden) {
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
    if (this.totalLugares <= 1) {
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) {
      return;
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
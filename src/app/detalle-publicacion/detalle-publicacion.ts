import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { ActivatedRoute, ParamMap, RouterLink } from '@angular/router';
import { Subscription, timeout } from 'rxjs';
import { PublicacionesService } from '../services/publicaciones.service';

export interface ImagenPublicacion {
  imagen: string;
  orden?: number;
  [key: string]: unknown;
}

export interface PublicacionDetalle {
  id: number | string;
  slug?: string;
  titulo: string;
  tipo: number;
  descripcion?: string;
  contenido?: string;
  imagen?: string;
  imagenes?: Array<ImagenPublicacion | string>;
  fecha?: string;
  [key: string]: unknown;
}

@Component({
  selector: 'app-detalle-publicacion',
  standalone: true,
  imports: [CommonModule, RouterLink, DecimalPipe],
  templateUrl: './detalle-publicacion.html',
  styleUrls: ['./detalle-publicacion.css']
})
export class DetallePublicacion implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly pubService = inject(PublicacionesService);
  private readonly cdr = inject(ChangeDetectorRef);

  private routeSub?: Subscription;
  private peticionSub?: Subscription;

  private readonly cachePublicacionesKey = 'publicaciones_iem';

  publicacion: PublicacionDetalle | null = null;
  imagenError = false;
  cargando = true;

  // Estado del visor en pantalla completa (lightbox)
  lightboxAbierto = false;
  indiceLightbox = 0;
  zoomLightbox = 1;

  // Ajusta esto a tu entorno de producción/desarrollo (p. ej. Alwaysdata o environment)
  private readonly apiBaseUrl = 'http://127.0.0.1:8000';

  ngOnInit(): void {
    this.routeSub = this.route.paramMap.subscribe((params: ParamMap) => {
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
      this.imagenError = false;
      this.lightboxAbierto = false;
      this.zoomLightbox = 1;
      this.restaurarScrollBody();

      const idParam = params.get('id')?.trim();
      if (!idParam) {
        this.publicacion = null;
        this.cargando = false;
        this.cdr.detectChanges();
        return;
      }

      const desdeCache = this.buscarEnCacheLocal(idParam);
      if (desdeCache) {
        this.publicacion = this.normalizarPublicacion(desdeCache);
        this.cargando = false;
        this.cdr.detectChanges();
      } else {
        this.publicacion = null;
        this.cargando = true;
        this.cdr.detectChanges();
      }

      this.cargarPublicacion(idParam, Boolean(desdeCache));
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    this.peticionSub?.unsubscribe();
    this.restaurarScrollBody();
  }

  private restaurarScrollBody(): void {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
  }

  // --- Visor en pantalla completa con zoom ---
  abrirLightbox(index: number): void {
    const total = this.imagenesNormalizadas.length;
    if (total === 0) {
      return;
    }
    this.indiceLightbox = Math.max(0, Math.min(index, total - 1));
    this.zoomLightbox = 1;
    this.lightboxAbierto = true;

    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
    }
    this.cdr.detectChanges();
  }

  cerrarLightbox(): void {
    this.lightboxAbierto = false;
    this.zoomLightbox = 1;
    this.restaurarScrollBody();
    this.cdr.detectChanges();
  }

  ajustarZoom(delta: number): void {
    const siguiente = Number((this.zoomLightbox + delta).toFixed(2));
    this.zoomLightbox = Math.max(1, Math.min(3.5, siguiente));
  }

  resetZoom(): void {
    this.zoomLightbox = 1;
  }

  alternarZoomDobleClick(): void {
    this.zoomLightbox = this.zoomLightbox > 1 ? 1 : 2;
  }

  anteriorLightbox(): void {
    const total = this.imagenesNormalizadas.length;
    if (total <= 1) {
      return;
    }
    this.indiceLightbox = (this.indiceLightbox - 1 + total) % total;
    this.zoomLightbox = 1;
  }

  siguienteLightbox(): void {
    const total = this.imagenesNormalizadas.length;
    if (total <= 1) {
      return;
    }
    this.indiceLightbox = (this.indiceLightbox + 1) % total;
    this.zoomLightbox = 1;
  }

  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (!this.lightboxAbierto) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cerrarLightbox();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.anteriorLightbox();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.siguienteLightbox();
    }
  }

  // --- Carga y normalización ---
  private cargarPublicacion(identificador: string, yaTeniamosCache: boolean): void {
    this.peticionSub?.unsubscribe();

    this.peticionSub = this.pubService
      .obtenerPublicaciones()
      .pipe(timeout(6000))
      .subscribe({
        next: (response: unknown) => {
          const res = response as { results?: PublicacionDetalle[] } | PublicacionDetalle[];
          const listaPublicaciones = Array.isArray(res) ? res : (res?.results ?? []);
          const encontrada = this.buscarPublicacion(listaPublicaciones, identificador);

          if (encontrada) {
            this.publicacion = this.normalizarPublicacion(encontrada);
          } else if (!yaTeniamosCache) {
            const cacheFallback = this.buscarEnCacheLocal(identificador);
            this.publicacion = cacheFallback ? this.normalizarPublicacion(cacheFallback) : null;
          }

          this.cargando = false;
          this.cdr.detectChanges();
        },
        error: (err: unknown) => {
          console.error('Error al cargar el detalle de la publicación:', err);
          if (!yaTeniamosCache) {
            const cacheFallback = this.buscarEnCacheLocal(identificador);
            this.publicacion = cacheFallback ? this.normalizarPublicacion(cacheFallback) : null;
          }
          this.cargando = false;
          this.cdr.detectChanges();
        }
      });
  }

  private buscarPublicacion(lista: PublicacionDetalle[], identificador: string): PublicacionDetalle | undefined {
    const idNum = Number(identificador);
    const esNumeroValido = !Number.isNaN(idNum) && /^\d+$/.test(identificador);

    return lista.find((p) => {
      if (esNumeroValido && Number(p.id) === idNum) {
        return true;
      }
      if (String(p.id) === identificador) {
        return true;
      }
      return Boolean(p.slug && String(p.slug) === identificador);
    });
  }

  private buscarEnCacheLocal(identificador: string): PublicacionDetalle | undefined {
    if (typeof window === 'undefined') {
      return undefined;
    }
    try {
      const raw = window.localStorage.getItem(this.cachePublicacionesKey);
      if (!raw) {
        return undefined;
      }
      const parsed: unknown = JSON.parse(raw);
      const lista = Array.isArray(parsed) ? (parsed as PublicacionDetalle[]) : [];
      return this.buscarPublicacion(lista, identificador);
    } catch {
      return undefined;
    }
  }

  private normalizarPublicacion(pub: PublicacionDetalle): PublicacionDetalle {
    const rawList = Array.isArray(pub.imagenes) ? [...pub.imagenes] : [];

    rawList.sort((a, b) => {
      const ordenA = typeof a === 'object' && a !== null && typeof a.orden === 'number' ? a.orden : Number.MAX_SAFE_INTEGER;
      const ordenB = typeof b === 'object' && b !== null && typeof b.orden === 'number' ? b.orden : Number.MAX_SAFE_INTEGER;
      return ordenA - ordenB;
    });

    const vistas = new Set<string>();
    const imagenesProcesadas: ImagenPublicacion[] = [];

    for (const item of rawList) {
      const src = typeof item === 'string'
        ? this.obtenerUrlAbsoluta(item)
        : this.obtenerUrlAbsoluta(item?.imagen ?? '');
      if (!src || vistas.has(src)) {
        continue;
      }
      vistas.add(src);
      imagenesProcesadas.push(
        typeof item === 'string'
          ? { imagen: src }
          : { ...item, imagen: src }
      );
    }

    const portadaCandidata = pub.imagen ? this.obtenerUrlAbsoluta(pub.imagen) : '';
    if (portadaCandidata && !vistas.has(portadaCandidata)) {
      imagenesProcesadas.unshift({ imagen: portadaCandidata, orden: 0 });
    }

    const portada = portadaCandidata || (imagenesProcesadas[0]?.imagen ?? '');

    return {
      ...pub,
      imagen: portada,
      imagenes: imagenesProcesadas
    };
  }

  get imagenesNormalizadas(): string[] {
    if (!this.publicacion) {
      return [];
    }

    const vistas = new Set<string>();
    const resultado: string[] = [];

    const agregar = (valor?: string) => {
      if (!valor) {
        return;
      }
      const abs = this.obtenerUrlAbsoluta(valor);
      if (abs && !vistas.has(abs)) {
        vistas.add(abs);
        resultado.push(abs);
      }
    };

    if (typeof this.publicacion.imagen === 'string') {
      agregar(this.publicacion.imagen);
    }

    const rawImgs = Array.isArray(this.publicacion.imagenes) ? this.publicacion.imagenes : [];
    for (const item of rawImgs) {
      agregar(typeof item === 'string' ? item : item?.imagen);
    }

    return resultado;
  }

  get imagenesGaleria(): string[] {
    const urls = this.imagenesNormalizadas;
    return urls.length > 1 ? urls.slice(1) : [];
  }

  get mostrarContenidoExtendido(): boolean {
    const contenido = this.publicacion?.contenido?.trim() ?? '';
    const descripcion = this.publicacion?.descripcion?.trim() ?? '';
    return contenido.length > 0 && contenido !== descripcion;
  }

  obtenerUrlAbsoluta(url: string): string {
    const limpia = (url || '').trim();
    if (!limpia) {
      return '';
    }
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
    const normalizada = limpia.startsWith('/') ? limpia : `/${limpia}`;
    return `${this.apiBaseUrl}${normalizada}`;
  }

  obtenerImagenesGaleria(): ImagenPublicacion[] {
    return this.imagenesGaleria.map((imagen) => ({ imagen }));
  }

  onImagenError(): void {
    this.imagenError = true;
    this.cdr.detectChanges();
  }

  obtenerNombreTipo(tipo: number): string {
    switch (Number(tipo)) {
      case 1:
        return '📰 Noticias';
      case 2:
        return '📜 Comunicados Oficiales';
      case 3:
        return '📣 Convocatorias';
      case 4:
        return '🎉 Celebraciones';
      default:
        return '📌 Institucional';
    }
  }
}
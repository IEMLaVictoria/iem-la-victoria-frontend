import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Data, ParamMap } from '@angular/router';
import { combineLatest } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export type SeccionComunidad =
  | 'bienestar'
  | 'inclusion'
  | 'participacion'
  | 'convivencia'
  | 'servicios'
  | 'familias';

export interface PuntoClaveComunidad {
  readonly titulo: string;
  readonly detalle: string;
}

export interface BannerComunidad {
  readonly badge: string;
  readonly titulo: string;
  readonly subtitulo: string;
  readonly icono: string;
  readonly imagen: string;
  readonly altImagen: string;
  readonly introduccion: string;
  readonly puntosClave: readonly PuntoClaveComunidad[];
}

const IMAGEN_BANNER_DEFAULT = 'assets/Personajes/Banner/Documentos.png';

const SECCIONES_VALIDAS: readonly SeccionComunidad[] = [
  'bienestar',
  'inclusion',
  'participacion',
  'convivencia',
  'servicios',
  'familias',
];

@Component({
  selector: 'app-comunidad',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './comunidad.html',
  styleUrls: ['./comunidad.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Comunidad implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  seccionActiva: SeccionComunidad = 'bienestar';
  imagenBannerError = false;

  private readonly banners: Readonly<Record<SeccionComunidad, BannerComunidad>> = {
    bienestar: {
      badge: 'COMUNIDAD Y BIENESTAR',
      titulo: 'Bienestar Estudiantil',
      subtitulo:
        'Acompañamiento psicosocial, orientación escolar y promoción de hábitos saludables en la IEM La Victoria.',
      icono: '💚',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Bienestar Estudiantil',
      introduccion:
        'El bienestar de nuestros estudiantes es un pilar fundamental para su desarrollo integral y su permanencia escolar en las cuatro sedes de la institución.',
      puntosClave: [
        {
          titulo: 'Orientación Escolar',
          detalle:
            'Acompañamiento socioemocional, apoyo en la toma de decisiones y orientación para el proyecto de vida.',
        },
        {
          titulo: 'Promoción de la Salud',
          detalle:
            'Jornadas de prevención, cuidado de la salud mental y hábitos de vida saludable en articulación con entidades locales.',
        },
        {
          titulo: 'Acompañamiento Académico',
          detalle:
            'Estrategias de seguimiento y apoyo para fortalecer la motivación y el sentido de pertenencia escolar.',
        },
      ],
    },
    inclusion: {
      badge: 'COMUNIDAD Y BIENESTAR',
      titulo: 'Inclusión y Diversidad',
      subtitulo:
        'Atención a la diversidad, ajustes razonables y garantía del derecho a la educación para todos.',
      icono: '🤝',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Inclusión y Diversidad',
      introduccion:
        'La IEM La Victoria es una institución oficial e incluyente que reconoce, valora y atiende la diversidad de sus estudiantes en todos los niveles educativos.',
      puntosClave: [
        {
          titulo: 'Ajustes Razonables (PIAR)',
          detalle:
            'Diseño de estrategias y apoyos pedagógicos personalizados para favorecer la participación y el aprendizaje.',
        },
        {
          titulo: 'Enfoque Diferencial',
          detalle:
            'Respeto por las características culturales, sociales y personales de cada integrante de la comunidad.',
        },
        {
          titulo: 'Cultura de Inclusión',
          detalle:
            'Sensibilización continua a docentes, familias y estudiantes para construir entornos escolares accesibles y solidarios.',
        },
      ],
    },
    participacion: {
      badge: 'COMUNIDAD Y BIENESTAR',
      titulo: 'Participación Comunitaria',
      subtitulo:
        'Espacios de representación, liderazgo estudiantil y trabajo articulado con el entorno de Catambuco.',
      icono: '🗣️',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Participación Comunitaria',
      introduccion:
        'Promovemos una comunidad educativa activa, democrática y comprometida con la transformación positiva de su entorno social y territorial.',
      puntosClave: [
        {
          titulo: 'Participación Estudiantil',
          detalle:
            'Impulso al liderazgo a través del gobierno escolar, personería, contraloría estudiantil y representantes de curso.',
        },
        {
          titulo: 'Vinculación Territorial',
          detalle:
            'Alianzas y actividades conjuntas con juntas, organizaciones comunitarias y entidades del municipio de Pasto.',
        },
        {
          titulo: 'Voluntariado y Servicio Social',
          detalle:
            'Proyectos estudiantiles que fortalecen la solidaridad, la ciudadanía y el compromiso con la comunidad.',
        },
      ],
    },
    convivencia: {
      badge: 'COMUNIDAD Y BIENESTAR',
      titulo: 'Convivencia Escolar',
      subtitulo:
        'Manual de convivencia, resolución pacífica de conflictos y promoción de los derechos humanos.',
      icono: '🕊️',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Convivencia Escolar',
      introduccion:
        'La sana convivencia se construye desde el respeto mutuo, el diálogo y el cumplimiento de acuerdos que protegen la integridad de toda la comunidad educativa.',
      puntosClave: [
        {
          titulo: 'Comité Escolar de Convivencia',
          detalle:
            'Instancia encargada de promover la armonía escolar, prevenir la violencia y activar rutas de atención oportunas.',
        },
        {
          titulo: 'Resolución Pacífica de Conflictos',
          detalle:
            'Estrategias pedagógicas basadas en la mediación, el diálogo y la restauración de relaciones.',
        },
        {
          titulo: 'Rutas de Atención Integral',
          detalle:
            'Protocolos claros para atender situaciones que afecten la convivencia y la protección de niños, niñas y adolescentes.',
        },
      ],
    },
    servicios: {
      badge: 'COMUNIDAD Y BIENESTAR',
      titulo: 'Servicios Complementarios',
      subtitulo:
        'Programas de permanencia escolar como PAE, transporte escolar y apoyo institucional.',
      icono: '🚌',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Servicios Complementarios',
      introduccion:
        'Los servicios complementarios respaldan el acceso y la permanencia de los estudiantes en las distintas sedes de la institución.',
      puntosClave: [
        {
          titulo: 'Programa de Alimentación Escolar (PAE)',
          detalle:
            'Suministro de complemento alimentario para favorecer la nutrición y el rendimiento académico.',
        },
        {
          titulo: 'Transporte Escolar',
          detalle:
            'Apoyo a la movilidad de estudiantes que se desplazan desde sectores rurales hacia la institución.',
        },
        {
          titulo: 'Bienestar en Sedes',
          detalle:
            'Coordinación continua en las sedes La Victoria, Santa María, Cruz de Amarillo y San Antonio de Acuyuyo.',
        },
      ],
    },
    familias: {
      badge: 'COMUNIDAD Y BIENESTAR',
      titulo: 'Escuelas de Familias y Egresados',
      subtitulo:
        'Acompañamiento a padres y cuidadores, y fortalecimiento del vínculo con nuestros egresados.',
      icono: '👨‍👩‍👧‍👦',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Escuelas de Familias y Egresados',
      introduccion:
        'La alianza entre familia, escuela y egresados enriquece el proceso formativo y consolida el sentido de pertenencia hacia la IEM La Victoria.',
      puntosClave: [
        {
          titulo: 'Escuelas de Padres y Familias',
          detalle:
            'Encuentros formativos sobre crianza afectiva, acompañamiento escolar y prevención de riesgos.',
        },
        {
          titulo: 'Red de Egresados',
          detalle:
            'Espacios para mantener el contacto con exalumnos, compartir experiencias y motivar a las nuevas generaciones.',
        },
        {
          titulo: 'Corresponsabilidad Educativa',
          detalle:
            'Trabajo conjunto entre acudientes y docentes para el seguimiento académico y convivencial.',
        },
      ],
    },
  };

  get bannerActual(): BannerComunidad {
    return this.banners[this.seccionActiva];
  }

  ngOnInit(): void {
    combineLatest([this.route.paramMap, this.route.queryParamMap, this.route.data])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([params, queryParams, data]: [ParamMap, ParamMap, Data]) => {
        this.imagenBannerError = false;

        const candidata =
          params.get('seccion') ??
          queryParams.get('seccion') ??
          (typeof data['seccion'] === 'string' ? data['seccion'] : null);

        const normalizada = candidata?.trim().toLowerCase() ?? null;
        this.seccionActiva =
          normalizada && this.esSeccionValida(normalizada) ? normalizada : 'bienestar';

        this.cdr.markForCheck();
      });
  }

  trackByTitulo(_index: number, item: PuntoClaveComunidad): string {
    return item.titulo;
  }

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img || img.dataset['fallbackApplied'] === 'true') {
      return;
    }

    if (img.classList.contains('banner-personaje-img')) {
      this.imagenBannerError = true;
    }

    img.dataset['fallbackApplied'] = 'true';
    img.style.display = 'none';
    this.cdr.markForCheck();
  }

  private esSeccionValida(valor: string): valor is SeccionComunidad {
    return SECCIONES_VALIDAS.some((seccion) => seccion === valor);
  }
}
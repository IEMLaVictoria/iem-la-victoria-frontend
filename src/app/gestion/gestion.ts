import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Data, ParamMap, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest } from 'rxjs';

export type SeccionGestion =
  | 'transparencia'
  | 'gestiones'
  | 'presupuesto'
  | 'contratacion'
  | 'planeacion'
  | 'politicas'
  | 'funciones';

export type SlugProyectoInstitucional =
  | 'prae'
  | 'tiempo-libre'
  | 'pescc'
  | 'derechos-humanos'
  | 'pegr'
  | 'ppp-fresas'
  | 'pesv'
  | 'pileo'
  | 'tic';

export interface ProyectoInstitucional {
  slug: SlugProyectoInstitucional;
  sigla: string;
  nombre: string;
  descripcionCorta: string;
  descripcionPdf: string;
}

interface PuntoClaveGestion {
  titulo: string;
  detalle: string;
}

interface BannerGestion {
  badge: string;
  titulo: string;
  subtitulo: string;
  icono: string;
  imagen: string;
  altImagen: string;
  introduccion: string;
  puntosClave: PuntoClaveGestion[];
}

const IMAGEN_BANNER_DEFAULT = 'assets/Personajes/Banner/Documentos.png';

const SECCIONES_GESTION_VALIDAS: readonly SeccionGestion[] = [
  'transparencia',
  'gestiones',
  'presupuesto',
  'contratacion',
  'planeacion',
  'politicas',
  'funciones',
];

@Component({
  selector: 'app-gestion',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './gestion.html',
  styleUrls: ['./gestion.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Gestion implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  seccionActiva: SeccionGestion = 'transparencia';
  imagenBannerError = false;

  readonly proyectosInstitucionales: readonly ProyectoInstitucional[] = [
    {
      slug: 'prae',
      sigla: 'PRAE',
      nombre: 'Proyecto Educativo Ambiental',
      descripcionCorta: 'Iniciativa ambiental escolar vinculada al territorio y al PEI.',
      descripcionPdf:
        'Descripción del Proyecto Educativo Ambiental (PRAE) según el PEI de la I.E.M. La Victoria.',
    },
    {
      slug: 'tiempo-libre',
      sigla: 'RECREACIÓN',
      nombre: 'Proyecto de Aprovechamiento del Tiempo Libre, Recreación y Deportes',
      descripcionCorta: 'Espacios formativos, deportivos y recreativos para la comunidad.',
      descripcionPdf:
        'Descripción del Proyecto de Aprovechamiento del Tiempo Libre, Recreación y Deportes según el PEI.',
    },
    {
      slug: 'pescc',
      sigla: 'PESCC',
      nombre: 'Proyecto de Educación para la Sexualidad y Construcción de Ciudadanía',
      descripcionCorta: 'Formación integral en convivencia, afectividad y ciudadanía.',
      descripcionPdf:
        'Descripción del PESCC según el PEI de la I.E.M. La Victoria.',
    },
    {
      slug: 'derechos-humanos',
      sigla: 'DD. HH.',
      nombre: 'Proyecto de Derechos Humanos y Construcción de Ciudadanía',
      descripcionCorta: 'Promoción de derechos, participación y resolución pacífica.',
      descripcionPdf:
        'Descripción del Proyecto de Derechos Humanos y Construcción de Ciudadanía según el PEI.',
    },
    {
      slug: 'pegr',
      sigla: 'PEGR',
      nombre: 'Plan Escolar de Gestión del Riesgo',
      descripcionCorta: 'Prevención, preparación y respuesta ante emergencias escolares.',
      descripcionPdf:
        'Descripción del Plan Escolar de Gestión del Riesgo (PEGR) según el PEI.',
    },
    {
      slug: 'ppp-fresas',
      sigla: 'PPP',
      nombre: 'Proyecto Pedagógico Productivo (PPP) — Fresas',
      descripcionCorta:
        '“Fortalecimiento de las competencias básicas, ciudadanas, ambientales y laborales mediante la producción y comercialización de fresas”.',
      descripcionPdf:
        'La I.E.M. La Victoria desarrolla el proyecto pedagógico productivo denominado “Fortalecimiento de las competencias básicas, ciudadanas, ambientales y laborales mediante la producción y comercialización de fresas”.',
    },
    {
      slug: 'pesv',
      sigla: 'PESV',
      nombre: 'Plan Estratégico de Seguridad Vial',
      descripcionCorta: 'Cultura de movilidad segura en desplazamientos escolares.',
      descripcionPdf:
        'Descripción del Plan Estratégico de Seguridad Vial (PESV) según el PEI.',
    },
    {
      slug: 'pileo',
      sigla: 'PILEO',
      nombre: 'Proyecto de Lectura, Escritura, Oralidad y Bilingüismo',
      descripcionCorta: 'Fortalecimiento comunicativo en lengua materna y segunda lengua.',
      descripcionPdf:
        'Descripción del PILEO según el PEI de la I.E.M. La Victoria.',
    },
    {
      slug: 'tic',
      sigla: 'TIC',
      nombre: 'Proyecto de Tecnologías de la Información y la Comunicación',
      descripcionCorta: 'Integración pedagógica y responsable de tecnologías digitales.',
      descripcionPdf:
        'Descripción del Proyecto de TIC según el PEI de la I.E.M. La Victoria.',
    },
  ];

  private readonly banners: Readonly<Record<SeccionGestion, BannerGestion>> = {
    transparencia: {
      badge: 'GESTIÓN Y TRANSPARENCIA',
      titulo: 'Transparencia y Acceso a la Información',
      subtitulo:
        'Sección orientada a la publicación, claridad y consulta de la información institucional de la IEM La Victoria.',
      icono: '🔍',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Transparencia y Acceso a la Información',
      introduccion:
        'La I.E.M. La Victoria promueve una gestión abierta, clara y accesible para estudiantes, familias, docentes y ciudadanía, facilitando la consulta de información pública, normativa y procesos administrativos.',
      puntosClave: [
        {
          titulo: 'Acceso a la Información Pública',
          detalle:
            'Disponibilidad de información institucional básica, canales de contacto oficial y orientación para consultas ciudadanas.',
        },
        {
          titulo: 'Publicidad y Rendición Clara',
          detalle:
            'Difusión ordenada de normativas, planes, informes y actuaciones administrativas relevantes para la comunidad educativa.',
        },
        {
          titulo: 'Participación y Control Social',
          detalle:
            'Canales abiertos para veeduría, sugerencias, peticiones y seguimiento de los procesos escolares.',
        },
      ],
    },
    gestiones: {
      badge: 'GESTIÓN Y TRANSPARENCIA',
      titulo: 'Gestiones Institucionales',
      subtitulo:
        'Articulación de las áreas de gestión directiva, académica, administrativa-financiera y comunitaria.',
      icono: '🗂️',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Gestiones Institucionales',
      introduccion:
        'El quehacer de la I.E.M. La Victoria se organiza en las cuatro áreas de gestión de la Guía 34 en sus sedes La Victoria, Santa María, Cruz de Amarillo y San Antonio de Acuyuyo.',
      puntosClave: [
        {
          titulo: 'Gestión Directiva',
          detalle:
            'Orientación estratégica del PEI, liderazgo institucional, articulación con el gobierno escolar y convivencia.',
        },
        {
          titulo: 'Gestión Académica',
          detalle:
            'Diseño curricular, planes de área, prácticas pedagógicas, evaluación de aprendizajes y seguimiento estudiantil.',
        },
        {
          titulo: 'Gestión Administrativa y Financiera',
          detalle:
            'Administración de recursos FOSE y SGP, talento humano, planta física, sedes, matrícula, archivo y soportes contables.',
        },
        {
          titulo: 'Gestión de la Comunidad',
          detalle:
            'Participación de padres de familia, proyección social, prevención de riesgos, inclusión y alianzas.',
        },
      ],
    },
    presupuesto: {
      badge: 'GESTIÓN Y TRANSPARENCIA',
      titulo: 'Presupuesto Institucional',
      subtitulo:
        'Seguimiento a la planeación presupuestal, modificaciones y ejecución de recursos.',
      icono: '💰',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Presupuesto Institucional',
      introduccion:
        'La administración financiera se realiza mediante los Fondos de Servicios Educativos (FOSE) conforme al Decreto 4807 de 2011, la Ley 715 de 2001 y el Decreto 1075 de 2015.',
      puntosClave: [
        {
          titulo: 'Presupuesto General y Aprobación',
          detalle:
            'Formulación anual en noviembre para la vigencia del 1.º de enero al 31 de diciembre y aprobación por el Consejo Directivo.',
        },
        {
          titulo: 'Adiciones y Modificaciones',
          detalle:
            'Registro y sustento de ajustes presupuestales requeridos durante la vigencia escolar.',
        },
        {
          titulo: 'Avance de Ejecución Presupuestal',
          detalle:
            'Control periódico de ingresos, compromisos y pagos, manteniendo cuentas independientes para el SGP.',
        },
      ],
    },
    contratacion: {
      badge: 'GESTIÓN Y TRANSPARENCIA',
      titulo: 'Contratación',
      subtitulo:
        'Plan anual de adquisiciones, procesos contractuales, formatos y seguimiento de ejecución.',
      icono: '📄',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Contratación',
      introduccion:
        'Los procesos de adquisición de bienes y servicios se gestionan bajo criterios de planeación, legalidad, oportunidad y respaldo documental.',
      puntosClave: [
        {
          titulo: 'Plan Anual de Adquisiciones (PAA)',
          detalle:
            'Programación de las necesidades de bienes, insumos, materiales y servicios proyectados para la vigencia.',
        },
        {
          titulo: 'Procesos y Documentos Contractuales',
          detalle:
            'Organización de estudios, cotizaciones, formatos, contratos, actas de inicio, supervisión y liquidación.',
        },
        {
          titulo: 'Ejecución y Seguimiento',
          detalle:
            'Verificación del cumplimiento oportuno de lo contratado en beneficio de la operación institucional.',
        },
      ],
    },
    planeacion: {
      badge: 'GESTIÓN Y TRANSPARENCIA',
      titulo: 'Planeación y Seguimiento',
      subtitulo:
        'Informes de gestión, rendición de cuentas y reportes periódicos de quejas y reclamos.',
      icono: '📊',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Planeación y Seguimiento',
      introduccion:
        'El seguimiento continuo permite evaluar el cumplimiento del PMI trienal, el POA anual y el PEI, fortaleciendo la mejora institucional.',
      puntosClave: [
        {
          titulo: 'Informes de Gestión',
          detalle:
            'Consolidación de avances académicos, cobertura SIMAT, histórico SABER 11 (2022–2024) y proyectos institucionales.',
        },
        {
          titulo: 'Rendición de Cuentas',
          detalle:
            'Espacios y reportes dirigidos a la comunidad educativa para presentar resultados, retos y proyecciones.',
        },
        {
          titulo: 'Reportes Trimestrales de PQRS',
          detalle:
            'Consolidado y seguimiento de peticiones, quejas, reclamos y sugerencias (Anexo 10) e indicadores del Programa de Incentivos (Anexo 11).',
        },
      ],
    },
    politicas: {
      badge: 'GESTIÓN Y TRANSPARENCIA',
      titulo: 'Políticas y Control',
      subtitulo:
        'Lineamientos de integridad, prevención de la corrupción, seguridad de la información y control.',
      icono: '🛡️',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Políticas y Control',
      introduccion:
        'La institución adopta prácticas de control interno y cuidado de la información para proteger los datos de la comunidad y garantizar procesos transparentes.',
      puntosClave: [
        {
          titulo: 'Ética Pública y Salvaguardas',
          detalle:
            'Lineamientos de integridad, reserva en la RAI y enlaces de referencia cuando la entidad competente publique planes anticorrupción.',
        },
        {
          titulo: 'Seguridad de la Información y Datos',
          detalle:
            'Resguardo responsable de registros académicos y datos personales conforme a la Ley 1581 de 2012.',
        },
        {
          titulo: 'Manuales y Procedimientos de Control',
          detalle:
            'Estandarización de procesos, PEGR, COPASST y revisiones preventivas para minimizar riesgos operativos.',
        },
      ],
    },
    funciones: {
      badge: 'GESTIÓN Y TRANSPARENCIA',
      titulo: 'Funciones y Deberes',
      subtitulo:
        'Organización de roles, responsabilidades y manual de funciones articulado con la estructura institucional.',
      icono: '📋',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Funciones y Deberes',
      introduccion:
        'Clarificar las funciones y deberes de cada rol facilita el trabajo en equipo, la corresponsabilidad y la articulación con el organigrama institucional.',
      puntosClave: [
        {
          titulo: 'Estructura y Organigrama',
          detalle:
            'Líneas de coordinación entre directivos, docentes, orientación, secretaría y apoyo; consulta el organigrama completo en la sección Gobierno Escolar.',
        },
        {
          titulo: 'Manual de Funciones Específico',
          detalle:
            'Referencia a la normativa docente vigente y al Manual de Funciones y Competencias Laborales de Servidores Públicos del Municipio de Pasto.',
        },
        {
          titulo: 'Deberes y Corresponsabilidad',
          detalle:
            'Derechos, deberes y participación del Gobierno Escolar establecidos en el Manual de Convivencia y el PEI.',
        },
      ],
    },
  };

  ngOnInit(): void {
    combineLatest([this.route.paramMap, this.route.data])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([params, data]: [ParamMap, Data]) => {
        this.imagenBannerError = false;
        const desdeParam = params.get('seccion')?.trim().toLowerCase() ?? null;
        const desdeData =
          typeof data['seccion'] === 'string' ? data['seccion'].trim().toLowerCase() : null;
        const candidata = desdeParam || desdeData;

        this.seccionActiva =
          candidata && this.esSeccionValida(candidata) ? candidata : 'transparencia';
        this.cdr.markForCheck();
      });
  }

  get bannerActual(): BannerGestion {
    return this.banners[this.seccionActiva];
  }

  protected onCardMouseMove(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    if (!target) {
      return;
    }

    const rect = target.getBoundingClientRect();
    const x = Math.max(0, Math.min(event.clientX - rect.left, rect.width));
    const y = Math.max(0, Math.min(event.clientY - rect.top, rect.height));

    target.style.setProperty('--mx', `${x}px`);
    target.style.setProperty('--my', `${y}px`);
  }

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) {
      return;
    }

    if (img.classList.contains('banner-personaje-img')) {
      this.imagenBannerError = true;
    }

    img.onerror = null;
    img.style.display = 'none';
    this.cdr.markForCheck();
  }

  private esSeccionValida(valor: string): valor is SeccionGestion {
    return (SECCIONES_GESTION_VALIDAS as readonly string[]).includes(valor);
  }
}
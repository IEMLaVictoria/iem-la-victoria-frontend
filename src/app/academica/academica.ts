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
import { combineLatest } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export type SeccionAcademica =
  | 'programas'
  | 'curriculo'
  | 'proyectos'
  | 'recursos'
  | 'evaluacion'
  | 'modalidades'
  | 'alianzas';

export type CategoriaAlianzaKey = 'universidad' | 'territorial' | 'tecnica';

export interface AlianzaEstrategicaItem {
  readonly id: string;
  readonly nombre: string;
  readonly siglaFallback: string;
  readonly categoria: string;
  readonly categoriaKey: CategoriaAlianzaKey;
  readonly logo: string;
  readonly altLogo: string;
  readonly descripcion: string;
  readonly ejes: readonly string[];
  readonly alcance: string;
  readonly sitioWeb?: string;
}

export interface PuntoClaveAcademica {
  readonly titulo: string;
  readonly detalle: string;
}

export interface BannerAcademica {
  readonly badge: string;
  readonly titulo: string;
  readonly subtitulo: string;
  readonly icono: string;
  readonly imagen: string;
  readonly altImagen: string;
  readonly introduccion: string;
  readonly puntosClave: readonly PuntoClaveAcademica[];
}

export interface ProyectoTransversalItem {
  readonly id: string;
  readonly icono: string;
  readonly sigla: string;
  readonly nombre: string;
  readonly ruta: string;
}

export interface AreaCurricularItem {
  readonly codigo: string;
  readonly nombre: string;
  readonly ciclo: 'basica' | 'media';
  readonly nota?: string;
}

export interface PilarCurricularItem {
  readonly etiqueta: string;
  readonly titulo: string;
  readonly descripcion: string;
}

const IMAGEN_BANNER_DEFAULT = 'assets/Personajes/Banner/Documentos.png';
const RUTA_LOGOS_CONVENIOS = 'assets/logosconvenios';

const SECCIONES_VALIDAS: readonly SeccionAcademica[] = [
  'programas',
  'curriculo',
  'proyectos',
  'recursos',
  'evaluacion',
  'modalidades',
  'alianzas',
];

@Component({
  selector: 'app-academica',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './academica.html',
  styleUrls: ['./academica.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Academica implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  seccionActiva: SeccionAcademica = 'programas';
  imagenBannerError = false;
  private readonly logosFallidos = new Set<string>();

  readonly areasBasicas: readonly AreaCurricularItem[] = [
    { codigo: '01', nombre: 'Humanidades, Lengua Castellana e Idiomas Extranjeros', ciclo: 'basica' },
    { codigo: '02', nombre: 'Matemáticas', ciclo: 'basica' },
    {
      codigo: '03',
      nombre: 'Ciencias Sociales, Historia, Geografía, Constitución Política y Democracia',
      ciclo: 'basica',
    },
    { codigo: '04', nombre: 'Ciencias Naturales y Educación Ambiental', ciclo: 'basica' },
    { codigo: '05', nombre: 'Tecnología e Informática', ciclo: 'basica' },
    { codigo: '06', nombre: 'Educación Ética y Valores Humanos', ciclo: 'basica' },
    { codigo: '07', nombre: 'Educación Religiosa', ciclo: 'basica' },
    { codigo: '08', nombre: 'Educación Física, Recreación y Deporte', ciclo: 'basica' },
    { codigo: '09', nombre: 'Educación Artística', ciclo: 'basica' },
  ];

  readonly areasMediaAdicionales: readonly AreaCurricularItem[] = [
    {
      codigo: 'M1',
      nombre: 'Ciencias Económicas y Políticas',
      ciclo: 'media',
      nota: 'Profundización 10.º y 11.º',
    },
    {
      codigo: 'M2',
      nombre: 'Filosofía',
      ciclo: 'media',
      nota: 'Profundización 10.º y 11.º',
    },
  ];

  readonly pilaresCurriculares: readonly PilarCurricularItem[] = [
    {
      etiqueta: 'Enfoque',
      titulo: 'Crítico-Social y Escuela Activa',
      descripcion:
        'Aprendizaje contextualizado (aprendo, practico, aplico) con diálogo de saberes y pensamiento crítico.',
    },
    {
      etiqueta: 'Inclusión',
      titulo: 'Flexibilización y PIAR',
      descripcion:
        'Ajustes razonables y ritmos diferenciados conforme al Decreto 1421 de 2017 y diversidad del aula.',
    },
    {
      etiqueta: 'Evaluación',
      titulo: 'Formativa (SIEE)',
      descripcion:
        'Seguimiento continuo, rúbricas, portafolios y autoevaluación bajo el Decreto 1290 de 2009.',
    },
  ];

  readonly proyectosTransversales: readonly ProyectoTransversalItem[] = [
    { id: 'prae', icono: '🌱', sigla: 'PRAE', nombre: 'Ambiental', ruta: '/proyectos/prae' },
    { id: 'tiempo-libre', icono: '⚽', sigla: 'Tiempo Libre', nombre: 'Deportes', ruta: '/proyectos/tiempo-libre' },
    { id: 'pescc', icono: '🤝', sigla: 'PESCC', nombre: 'Sexualidad', ruta: '/proyectos/pescc' },
    { id: 'derechos-humanos', icono: '⚖️', sigla: 'Derechos Humanos', nombre: 'Ciudadanía', ruta: '/proyectos/derechos-humanos' },
    { id: 'pegr', icono: '⚠️', sigla: 'PEGR', nombre: 'Gestión Riesgo', ruta: '/proyectos/pegr' },
    { id: 'ppp-fresas', icono: '🍓', sigla: 'PPP', nombre: 'Prod. Productivo', ruta: '/proyectos/ppp-fresas' },
    { id: 'pesv', icono: '🚦', sigla: 'PESV', nombre: 'Seguridad Vial', ruta: '/proyectos/pesv' },
    { id: 'pileo', icono: '📖', sigla: 'PILEO', nombre: 'Lectura y Oralidad', ruta: '/proyectos/pileo' },
    { id: 'tic', icono: '💻', sigla: 'TIC', nombre: 'Tecnologías', ruta: '/proyectos/tic' },
  ];

  readonly alianzasEstrategicas: readonly AlianzaEstrategicaItem[] = [
    {
      id: 'cesmag',
      nombre: 'Universidad CESMAG',
      siglaFallback: 'UNICESMAG',
      categoria: 'Educación Superior',
      categoriaKey: 'universidad',
      logo: `${RUTA_LOGOS_CONVENIOS}/Cesmag.png`,
      altLogo: 'Logo de la Universidad CESMAG',
      descripcion:
        'Vinculación académica y de prácticas formativas que respalda el bienestar socioemocional, la orientación y la actividad física escolar.',
      ejes: [
        'Programa de Psicología (acompañamiento y orientación).',
        'Licenciatura en Educación Física (deporte y recreación).',
      ],
      alcance: 'Prácticas y proyección social',
      sitioWeb: 'https://www.unicesmag.edu.co',
    },
    {
      id: 'udenar',
      nombre: 'Universidad de Nariño',
      siglaFallback: 'UDENAR',
      categoria: 'Educación Superior',
      categoriaKey: 'universidad',
      logo: `${RUTA_LOGOS_CONVENIOS}/Udenar.png`,
      altLogo: 'Logo de la Universidad de Nariño',
      descripcion:
        'Articulación con enfoque rural y ambiental para fortalecer los procesos agropecuarios, de sostenibilidad y de innovación en el territorio.',
      ejes: [
        'Programa de Ingeniería Agroforestal.',
        'Apoyo a iniciativas ambientales y de contexto rural.',
      ],
      alcance: 'Investigación y extensión rural',
      sitioWeb: 'https://www.udenar.edu.co',
    },
    {
      id: 'alcaldia-pasto',
      nombre: 'Alcaldía de Pasto',
      siglaFallback: 'ALCALDÍA',
      categoria: 'Entidad Territorial',
      categoriaKey: 'territorial',
      logo: `${RUTA_LOGOS_CONVENIOS}/Alcaldia.png`,
      altLogo: 'Logo de la Alcaldía de Pasto',
      descripcion:
        'Coordinación intersecretarial para garantizar calidad educativa, políticas ambientales, salud preventiva y fomento deportivo.',
      ejes: [
        'Secretaría de Educación Municipal (SEM Pasto).',
        'Secretaría de Agricultura y Medio Ambiente.',
        'Secretaría de Salud y Pasto Deporte.',
      ],
      alcance: 'Cobertura, salud y deporte',
      sitioWeb: 'https://www.pasto.gov.co',
    },
    {
      id: 'sena',
      nombre: 'Servicio Nacional de Aprendizaje (SENA)',
      siglaFallback: 'SENA',
      categoria: 'Articulación Técnica',
      categoriaKey: 'tecnica',
      logo: `${RUTA_LOGOS_CONVENIOS}/Sena.png`,
      altLogo: 'Logo del Servicio Nacional de Aprendizaje SENA',
      descripcion:
        'Formación técnica articulada con la media académica para brindar competencias digitales aplicables al sector productivo.',
      ejes: [
        'Técnico en sistemas teleinformáticos en grado Undécimo.',
        'Preparación para la empleabilidad y continuidad técnica.',
      ],
      alcance: 'Media técnica articulada',
      sitioWeb: 'https://www.sena.edu.co',
    },
  ];

  private readonly banners: Readonly<Record<SeccionAcademica, BannerAcademica>> = {
    programas: {
      badge: 'OFERTA ACADÉMICA',
      titulo: 'Programas y Niveles Educativos',
      subtitulo:
        'Información sobre grados (preescolar, básica y media), jornadas, ciclos y articulación institucional.',
      icono: '🎓',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Programas y Niveles Educativos',
      introduccion:
        'La institución ofrece una formación integral y continua en los ciclos de preescolar, básica y media académica en el Corregimiento de Catambuco.',
      puntosClave: [
        { titulo: 'Preescolar y Primaria', detalle: 'Jardín, Transición y Primero a Quinto con acompañamiento integral.' },
        { titulo: 'Secundaria y Media', detalle: 'Sexto a Noveno y Media Académica en Décimo y Once.' },
        {
          titulo: 'Jornada y Articulación',
          detalle: 'Preescolar en Jornada Única, demás niveles en Jornada Mañana y articulación SENA en grado Undécimo.',
        },
      ],
    },
    curriculo: {
      badge: 'OFERTA ACADÉMICA',
      titulo: 'Plan de Estudios y Currículo',
      subtitulo: 'Estructura curricular fundamentada en los lineamientos del Ministerio de Educación Nacional.',
      icono: '📚',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Plan de Estudios y Currículo',
      introduccion:
        'Estructura curricular fundamentada en los lineamientos del Ministerio de Educación Nacional para el desarrollo cognitivo y humano.',
      puntosClave: [
        {
          titulo: 'Educación Básica',
          detalle: 'Áreas fundamentales y obligatorias orientadas al desarrollo de competencias básicas y ciudadanas.',
        },
        {
          titulo: 'Educación Media',
          detalle: 'Profundización académica en Décimo y Once junto con Ciencias Económicas, Políticas y Filosofía.',
        },
      ],
    },
    proyectos: {
      badge: 'OFERTA ACADÉMICA',
      titulo: 'Proyectos Pedagógicos Transversales',
      subtitulo: 'Estrategias institucionales obligatorias que impactan el desarrollo social, ambiental y humano.',
      icono: '🌱',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Proyectos Pedagógicos Transversales',
      introduccion:
        'Estrategias institucionales obligatorias que impactan el desarrollo social, ambiental y humano de la comunidad educativa.',
      puntosClave: [
        { titulo: 'Ambiente y Sostenibilidad', detalle: 'PRAE, PEGR, PESV y PPP integrados al quehacer escolar.' },
        { titulo: 'Lectura, Convivencia y TIC', detalle: 'PILEO, PESCC, Derechos Humanos, Tiempo Libre y TIC.' },
      ],
    },
    recursos: {
      badge: 'OFERTA ACADÉMICA',
      titulo: 'Recursos Educativos',
      subtitulo: 'Materiales de apoyo, guías, recursos digitales y herramientas educativas para el aula.',
      icono: '💻',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Recursos Educativos',
      introduccion:
        'La institución promueve el uso de recursos pedagógicos y herramientas tecnológicas para fortalecer los procesos de enseñanza y aprendizaje.',
      puntosClave: [
        { titulo: 'Material Didáctico y Guías', detalle: 'Apoyo curricular para el trabajo en clase y el refuerzo autónomo de los estudiantes.' },
        { titulo: 'Herramientas Digitales y TIC', detalle: 'Integración de recursos interactivos y entornos educativos en las áreas de formación.' },
      ],
    },
    evaluacion: {
      badge: 'OFERTA ACADÉMICA',
      titulo: 'Evaluación y Calidad Educativa',
      subtitulo: 'Enfoque formativo crítico-social e histórico de resultados en las pruebas SABER 11.',
      icono: '📊',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Evaluación y Calidad Educativa',
      introduccion:
        'Bajo el enfoque crítico-social, la evaluación es dinámica y formativa, enfocada en detectar las ayudas necesarias para que el estudiante resuelva problemas de forma autónoma.',
      puntosClave: [
        { titulo: 'Evaluación Formativa', detalle: 'Seguimiento continuo al proceso de aprendizaje y acompañamiento oportuno.' },
        { titulo: 'Histórico SABER 11', detalle: 'Seguimiento de promedios y clasificaciones institucionales de 2022 a 2024.' },
      ],
    },
    modalidades: {
      badge: 'OFERTA ACADÉMICA',
      titulo: 'Modalidades',
      subtitulo: 'Formación académica integral y articulación técnica para los estudiantes.',
      icono: '🧩',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Modalidades',
      introduccion:
        'La IEM La Victoria desarrolla su propuesta bajo modalidad Académica en calendario A, articulada con procesos formativos técnicos y comunitarios.',
      puntosClave: [
        { titulo: 'Modalidad Académica', detalle: 'Preparación sólida para la educación superior y el proyecto de vida de los estudiantes.' },
        { titulo: 'Articulación con el SENA', detalle: 'Formación técnica complementaria en sistemas para grado Undécimo.' },
      ],
    },
    alianzas: {
      badge: 'OFERTA ACADÉMICA',
      titulo: 'Alianzas y Convenios Estratégicos',
      subtitulo: 'Vínculos interinstitucionales con universidades, entidades municipales y el SENA.',
      icono: '🤝',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Alianzas y Convenios Estratégicos',
      introduccion:
        'La institución establece vínculos interinstitucionales para fortalecer la proyección académica, técnica y humana.',
      puntosClave: [
        { titulo: 'Educación Superior', detalle: 'Convenios y articulación con Universidad CESMAG y Universidad de Nariño.' },
        { titulo: 'Entidades Aliadas', detalle: 'Trabajo conjunto con Alcaldía de Pasto y SENA.' },
      ],
    },
  };

  get totalUniversidadesVinculadas(): number {
    return this.alianzasEstrategicas.filter((item) => item.categoriaKey === 'universidad').length;
  }

  get bannerActual(): BannerAcademica {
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
          normalizada && this.esSeccionValida(normalizada) ? normalizada : 'programas';

        this.cdr.markForCheck();
      });
  }

  trackById(_index: number, item: { id: string }): string {
    return item.id;
  }

  trackByCodigo(_index: number, item: AreaCurricularItem): string {
    return item.codigo;
  }

  trackByTitulo(_index: number, item: { titulo: string }): string {
    return item.titulo;
  }

  trackByTexto(_index: number, item: string): string {
    return item;
  }

  trackByAlianza(_index: number, item: AlianzaEstrategicaItem): string {
    return item.id;
  }

  esLogoFallido(id: string): boolean {
    return this.logosFallidos.has(id);
  }

  onErrorLogoAlianza(id: string): void {
    if (this.logosFallidos.has(id)) {
      return;
    }
    this.logosFallidos.add(id);
    this.cdr.markForCheck();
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

  private esSeccionValida(valor: string): valor is SeccionAcademica {
    return SECCIONES_VALIDAS.some((seccion) => seccion === valor);
  }
}
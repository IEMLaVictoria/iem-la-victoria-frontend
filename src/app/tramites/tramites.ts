import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, ParamMap } from '@angular/router';
import { Subscription, combineLatest } from 'rxjs';

export type SeccionTramites =
  | 'matriculas'
  | 'certificados'
  | 'pqrs'
  | 'notas'
  | 'biblioteca'
  | 'horarios';

interface PuntoClaveTramites {
  titulo: string;
  detalle: string;
}

interface BannerTramites {
  badge: string;
  titulo: string;
  subtitulo: string;
  icono: string;
  imagen: string;
  altImagen: string;
  introduccion: string;
  puntosClave: PuntoClaveTramites[];
}

const IMAGEN_BANNER_DEFAULT = 'assets/Personajes/Banner/Documentos.png';

@Component({
  selector: 'app-tramites',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tramites.html',
  styleUrls: ['./tramites.css']
})
export class Tramites implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private routeSub?: Subscription;

  seccionActiva: SeccionTramites = 'matriculas';
  imagenBannerError = false;

  private readonly banners: Record<SeccionTramites, BannerTramites> = {
    matriculas: {
      badge: 'TRÁMITES Y SERVICIOS',
      titulo: 'Inscripciones y Matrículas',
      subtitulo: 'Requisitos, fechas y pasos para el ingreso de estudiantes nuevos y renovación de matrícula.',
      icono: '📝',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Inscripciones y Matrículas',
      introduccion: 'La IEM La Victoria garantiza un proceso de inscripción y matrícula organizado, transparente y oportuno en sus cuatro sedes del Corregimiento de Catambuco.',
      puntosClave: [
        {
          titulo: 'Estudiantes Nuevos',
          detalle: 'Presentación de documento de identidad, certificados escolares anteriores, carné de vacunación (preescolar y primaria) y soporte de salud.'
        },
        {
          titulo: 'Renovación de Matrícula',
          detalle: 'Actualización de datos personales, acudientes y firma del compromiso institucional para estudiantes antiguos.'
        },
        {
          titulo: 'Traslados y Retiros',
          detalle: 'Gestión formal en secretaría académica junto con la actualización en el sistema oficial SIMAT.'
        }
      ]
    },
    certificados: {
      badge: 'TRÁMITES Y SERVICIOS',
      titulo: 'Certificados y Constancias',
      subtitulo: 'Solicitud de constancias de estudio, certificados de notas, paz y salvos y diplomas.',
      icono: '📄',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Certificados y Constancias',
      introduccion: 'La secretaría académica expide los documentos oficiales que certifican la trayectoria escolar de estudiantes activos y egresados.',
      puntosClave: [
        {
          titulo: 'Constancias de Estudio',
          detalle: 'Acreditación de matrícula activa para trámites de salud, subsidios, cajas de compensación o entidades oficiales.'
        },
        {
          titulo: 'Certificados de Calificaciones',
          detalle: 'Expedición de sábanas o certificados de años cursados y aprobados en la institución.'
        },
        {
          titulo: 'Duplicados y Actas de Grado',
          detalle: 'Orientación para la solicitud de actas de grado, diplomas o copias autenticadas de archivo institucional.'
        }
      ]
    },
    pqrs: {
      badge: 'TRÁMITES Y SERVICIOS',
      titulo: 'PQRSDF',
      subtitulo: 'Peticiones, Quejas, Reclamos, Sugerencias, Denuncias y Felicitaciones de la comunidad educativa.',
      icono: '📬',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - PQRSDF',
      introduccion: 'Ponemos a disposición de padres de familia, estudiantes, egresados y ciudadanía los canales oficiales para radicar sus solicitudes y realizar seguimiento oportuno.',
      puntosClave: [
        {
          titulo: 'Radicación Clara y Oportuna',
          detalle: 'Indica nombre completo, número de contacto, descripción de la solicitud y sede relacionada.'
        },
        {
          titulo: 'Seguimiento Trimestral',
          detalle: 'Todas las PQRSDF son registradas y analizadas para mejorar continuamente los procesos institucionales.'
        },
        {
          titulo: 'Canales de Envío',
          detalle: 'Correo electrónico oficial contacto@iemlavictoria.edu.co o radicación presencial en secretaría.'
        }
      ]
    },
    notas: {
      badge: 'TRÁMITES Y SERVICIOS',
      titulo: 'Sistema de Notas y Boletines',
      subtitulo: 'Consulta de desempeño académico por periodos escolares y entrega de informes.',
      icono: '📊',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Sistema de Notas y Boletines',
      introduccion: 'El seguimiento periódico de las calificaciones permite a las familias acompañar de cerca el proceso formativo de sus hijos en el marco del SIEE.',
      puntosClave: [
        {
          titulo: 'Informes por Periodo',
          detalle: 'Entrega de boletines con valoración académica y convivencial al finalizar cada periodo escolar.'
        },
        {
          titulo: 'Planes de Apoyo',
          detalle: 'Orientación y actividades de refuerzo para los estudiantes que requieran superar dificultades académicas.'
        },
        {
          titulo: 'Atención a Acudientes',
          detalle: 'Espacios programados con directores de grupo y docentes para dialogar sobre el avance escolar.'
        }
      ]
    },
    biblioteca: {
      badge: 'TRÁMITES Y SERVICIOS',
      titulo: 'Biblioteca y Servicios Escolares',
      subtitulo: 'Préstamo de material bibliográfico, consulta en sala y apoyo a proyectos de lectura.',
      icono: '📚',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Biblioteca y Servicios Escolares',
      introduccion: 'Nuestros espacios de lectura y consulta apoyan el desarrollo de los proyectos pedagógicos transversales y el fortalecimiento de la lectoescritura.',
      puntosClave: [
        {
          titulo: 'Consulta en Sala',
          detalle: 'Acceso a libros de texto, literatura, diccionarios y material de referencia para estudiantes y docentes.'
        },
        {
          titulo: 'Préstamo Externo',
          detalle: 'Servicio de préstamo domiciliario cumpliendo con el cuidado y la devolución oportuna de los ejemplares.'
        },
        {
          titulo: 'Apoyo a PILEO',
          detalle: 'Actividades de animación a la lectura, escritura y oralidad en articulación con las áreas académicas.'
        }
      ]
    },
    horarios: {
      badge: 'TRÁMITES Y SERVICIOS',
      titulo: 'Canales y Horarios de Atención',
      subtitulo: 'Información de contacto, ubicación y horarios de atención al público en la IEM La Victoria.',
      icono: '🕒',
      imagen: IMAGEN_BANNER_DEFAULT,
      altImagen: 'Personaje institucional - Canales y Horarios de Atención',
      introduccion: 'Conoce nuestros medios oficiales de contacto y los horarios en los que atendemos presencialmente a la comunidad en el Corregimiento de Catambuco.',
      puntosClave: [
        {
          titulo: 'Horario de Atención',
          detalle: 'Lunes a Viernes de 7:00 AM a 1:00 PM en la sede principal Vereda La Victoria, Catambuco.'
        },
        {
          titulo: 'Teléfono y Correo Oficial',
          detalle: 'Línea institucional: 3007737222 · Correo: contacto@iemlavictoria.edu.co.'
        },
        {
          titulo: 'Atención Presencial',
          detalle: 'Secretaría, coordinación y rectoría atienden trámites administrativos y consultas de familias.'
        }
      ]
    }
  };

  ngOnInit(): void {
    this.routeSub = combineLatest([this.route.paramMap, this.route.data]).subscribe(
      ([params, data]: [ParamMap, Record<string, unknown>]) => {
        this.imagenBannerError = false;
        const desdeParam = params.get('seccion');
        const desdeData = typeof data['seccion'] === 'string' ? data['seccion'] : null;
        const candidata = desdeParam ?? desdeData;

        this.seccionActiva =
          candidata && this.esSeccionValida(candidata) ? candidata : 'matriculas';
      }
    );
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  get bannerActual(): BannerTramites {
    return this.banners[this.seccionActiva];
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
  }

  private esSeccionValida(valor: string): valor is SeccionTramites {
    return Object.prototype.hasOwnProperty.call(this.banners, valor);
  }
}
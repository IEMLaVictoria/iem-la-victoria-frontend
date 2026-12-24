import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

interface SedeTic {
  nombre: string;
  vereda: string;
  dane: string;
  cobertura: string;
}

interface EjeTic {
  id: 'pedagogia' | 'articulacion' | 'inclusion' | 'comunicacion';
  titulo: string;
  resumen: string;
  fundamentoPei: string;
  acciones: string[];
}

interface LineaFormacionTic {
  id: string;
  ciclo: string;
  grados: string;
  enfoque: string;
  acciones: string[];
}

@Component({
  selector: 'app-proyecto-tic',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './proyecto-tic.html',
  styleUrl: './proyecto-tic.css'
})
export class ProyectoTic {
  readonly institucion = 'Institución Educativa Municipal La Victoria';
  readonly ubicacion = 'Corregimiento de Catambuco — San Juan de Pasto, Nariño';
  readonly codigoDanePrincipal = '252001003258';
  readonly referenciaPei = 'PEI 2025 · Cap. IV (4.3, 4.4, 4.5, 4.6 · Anexo 5)';

  readonly ejeActivoId = signal<EjeTic['id']>('pedagogia');

  readonly sedes: SedeTic[] = [
    {
      nombre: 'Sede Principal La Victoria',
      vereda: 'Vereda La Victoria · Sector Cruz Amarilla',
      dane: '252001003258',
      cobertura: 'Preescolar, Básica Primaria, Secundaria, Media y articulación SENA (11°)'
    },
    {
      nombre: 'Sede Cruz de Amarillo',
      vereda: 'Vereda Cruz de Amarillo · Catambuco',
      dane: '252001001352',
      cobertura: 'Preescolar y Básica Primaria'
    },
    {
      nombre: 'Sede Santa María',
      vereda: 'Vereda Santa María · Catambuco',
      dane: '252001001000',
      cobertura: 'Preescolar y Básica Primaria'
    },
    {
      nombre: 'Sede San Antonio de Acuyuyo',
      vereda: 'Vereda San Antonio de Acuyuyo · Catambuco',
      dane: '252001003428',
      cobertura: 'Preescolar y Básica Primaria'
    }
  ];

  readonly ejes: EjeTic[] = [
    {
      id: 'pedagogia',
      titulo: 'Aprendizaje Mediado por TIC y Enfoque Crítico Social',
      resumen:
        'Integra recursos digitales en el aula bajo el paradigma sociocrítico y la Escuela Activa para fortalecer el pensamiento crítico, la indagación y la resolución de problemas rurales.',
      fundamentoPei: 'Numeral 4.4 (Proyectos transversales), 4.3 (Área de Tecnología e Informática) y 4.6 (Opción didáctica 9).',
      acciones: [
        'Articulación de herramientas digitales con las secuencias didácticas y guías de autoaprendizaje.',
        'Uso de medios audiovisuales, simulaciones y repositorios en el aula sin perder el diálogo crítico.',
        'Evaluación formativa apoyada en rúbricas, portafolios y evidencias digitales.'
      ]
    },
    {
      id: 'articulacion',
      titulo: 'Articulación Media Técnica con el SENA',
      resumen:
        'Conecta la formación en Tecnología e Informática con el programa Técnico en Sistemas Teleinformáticos para grado 11°, ampliando competencias laborales y digitales.',
      fundamentoPei: 'Numeral 1.1 (Identidad institucional), 1.6 (Aspecto educativo) y 5.2 (Relaciones interinstitucionales).',
      acciones: [
        'Preparación progresiva en lógica, soporte técnico, redes y cultura digital.',
        'Proyectos aplicados vinculados al contexto comunitario y al portal institucional.',
        'Seguimiento conjunto entre docentes de área, directivas y aliados interinstitucionales.'
      ]
    },
    {
      id: 'inclusion',
      titulo: 'Flexibilización Curricular y Accesibilidad Digital',
      resumen:
        'Aprovecha recursos tecnológicos para adaptar ritmos, formatos y apoyos en concordancia con la Ley 1618 de 2013, el Decreto 1421 de 2017 y los PIAR.',
      fundamentoPei: 'Numeral 2.6 (Lineamientos de inclusión educativa) y 4.5 (Flexibilización curricular, opción 5).',
      acciones: [
        'Diseño de materiales digitales adaptables para estudiantes con barreras o talentos excepcionales.',
        'Apoyo coordinado con el Comité de Inclusión, orientación escolar y gestores de inclusión.',
        'Priorización de la pertinencia pedagógica frente a brechas de conectividad rural.'
      ]
    },
    {
      id: 'comunicacion',
      titulo: 'Comunicación Institucional y Ciudadanía Digital',
      resumen:
        'Complementa los canales tradicionales de la IEM La Victoria con medios digitales responsables para informar a familias y prevenir riesgos como el ciberacoso.',
      fundamentoPei: 'Numeral 5.4 (Medios de comunicación) y 5.8 (Prevención de riesgos psicosociales y RAI).',
      acciones: [
        'Difusión de circulares, convocatorias y producciones escolares en el portal y redes oficiales.',
        'Articulación con el Manual de Convivencia y la Ruta de Atención Integral (RAI) ante ciberbullying.',
        'Promoción del uso ético, seguro y verificable de información en internet.'
      ]
    }
  ];

  readonly ejeSeleccionado = computed<EjeTic>(
    () => this.ejes.find(e => e.id === this.ejeActivoId()) ?? this.ejes[0]
  );

  readonly ciclos: LineaFormacionTic[] = [
    {
      id: 'basica-primaria',
      ciclo: 'Preescolar y Básica Primaria',
      grados: 'Jardín, Transición a 5°',
      enfoque: 'Aproximación lúdica, alfabetización inicial y cuidado de equipos.',
      acciones: [
        'Actividades guiadas con apoyo audiovisual y exploración de entornos digitales.',
        'Vinculación con rincones de aprendizaje y proyectos transversales como PILEO y PRAE.'
      ]
    },
    {
      id: 'secundaria',
      ciclo: 'Básica Secundaria',
      grados: '6° a 9°',
      enfoque: 'Indagación, producción digital y trabajo colaborativo por proyectos.',
      acciones: [
        'Búsqueda crítica de información, elaboración de piezas multimedia y ética en red.',
        'Integración transversal con matemáticas, ciencias, humanidades y el PPP de fresas.'
      ]
    },
    {
      id: 'media-sena',
      ciclo: 'Educación Media y SENA',
      grados: '10° y 11°',
      enfoque: 'Profundización técnica, pensamiento computacional y proyección laboral.',
      acciones: [
        'Articulación con Técnico en Sistemas Teleinformáticos (grado 11°).',
        'Documentación de proyectos, sustentación y uso responsable de plataformas.'
      ]
    }
  ];

  readonly contacto = {
    dependencia: 'Área de Tecnología e Informática · Proyecto Pedagógico Transversal TIC',
    rectora: 'Mg. Dora Inés Estrada López',
    telefono: '3007737222',
    correo: 'ie.lavictoriapasto@gmail.com'
  };

  seleccionarEje(id: EjeTic['id']): void {
    this.ejeActivoId.set(id);
  }

  onCardMouseMove(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    target.style.setProperty('--mx', `${x.toFixed(1)}%`);
    target.style.setProperty('--my', `${y.toFixed(1)}%`);
  }

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) return;
    img.style.display = 'none';
  }
}

export { ProyectoTic as TicComponent };
import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

interface SedePileo {
  nombre: string;
  vereda: string;
  dane: string;
}

interface EjePileo {
  id: 'lectura' | 'escritura' | 'oralidad' | 'bilinguismo';
  titulo: string;
  resumen: string;
  acciones: string[];
}

interface CicloPileo {
  id: string;
  ciclo: string;
  grados: string;
  enfoque: string;
  acciones: string[];
}

@Component({
  selector: 'app-pileo',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './proyecto-pileo.html',
  styleUrl: './proyecto-pileo.css'
})
export class ProyectoPileo {
  readonly institucion = 'Institución Educativa Municipal La Victoria';
  readonly ubicacion = 'Corregimiento de Catambuco — San Juan de Pasto, Nariño';

  readonly ejeActivoId = signal<EjePileo['id']>('lectura');

  readonly sedes: SedePileo[] = [
    { nombre: 'Sede Principal La Victoria', vereda: 'Sector Cruz Amarilla', dane: '252001001481' },
    { nombre: 'Sede Cruz de Amarillo', vereda: 'Catambuco', dane: '252001001482' },
    { nombre: 'Sede Santa María', vereda: 'Catambuco', dane: '252001001483' },
    { nombre: 'Sede San Antonio de Acuyuyo', vereda: 'Catambuco', dane: '252001001484' }
  ];

  readonly ejes: EjePileo[] = [
    {
      id: 'lectura',
      titulo: 'Lectura Crítica y Comprensiva',
      resumen:
        'Supera la decodificación mecánica para fortalecer el análisis del entorno rural, la argumentación y la lectura de textos literarios, científicos y digitales.',
      acciones: [
        'Círculos de lectura en aulas y rincones de aprendizaje.',
        'Análisis crítico de noticias, medios y fuentes digitales.',
        'Guías de autoaprendizaje bajo la secuencia Aprendo, Practico, Aplico.'
      ]
    },
    {
      id: 'escritura',
      titulo: 'Escritura con Sentido y Producción Textual',
      resumen:
        'Impulsa la escritura como medio de indagación, memoria comunitaria y articulación con proyectos de aula, tecnología e investigación escolar.',
      acciones: [
        'Producción de crónicas, relatos rurales, ensayos y diarios de campo.',
        'Portafolios, rúbricas y retroalimentación formativa continua.',
        'Publicación de piezas escritas en carteleras y el portal institucional.'
      ]
    },
    {
      id: 'oralidad',
      titulo: 'Oralidad, Escucha y Participación',
      resumen:
        'Fomenta el diálogo horizontal, la defensa de ideas y la resolución pacífica de conflictos en espacios escolares y comunitarios.',
      acciones: [
        'Debates, foros estudiantiles y presentaciones en actos cívicos.',
        'Tertulias intergeneracionales sobre la historia de Catambuco.',
        'Exposición oral y argumentación en proyectos transversales.'
      ]
    },
    {
      id: 'bilinguismo',
      titulo: 'Bilingüismo y Lenguas Extranjeras',
      resumen:
        'Articula el área de Humanidades con recursos interactivos para ampliar el horizonte comunicativo más allá del contexto local.',
      acciones: [
        'Vocabulario funcional, juegos y retos comunicativos en inglés.',
        'Señalización bilingüe de espacios y actividades de aula.',
        'Práctica auditiva y lectora apoyada en herramientas TIC.'
      ]
    }
  ];

  readonly ejeSeleccionado = computed<EjePileo>(
    () => this.ejes.find(e => e.id === this.ejeActivoId()) ?? this.ejes[0]
  );

  readonly ciclos: CicloPileo[] = [
    {
      id: 'inicial-primaria',
      ciclo: 'Preescolar y Básica Primaria',
      grados: 'Transición a 5°',
      enfoque: 'Percepción, juego y acercamiento afectivo al lenguaje.',
      acciones: [
        'Lectura en voz alta y narración de cuentos locales.',
        'Rincones de lectura y escritura en las cuatro sedes.'
      ]
    },
    {
      id: 'secundaria',
      ciclo: 'Básica Secundaria',
      grados: '6° a 9°',
      enfoque: 'Indagación, estructura textual y trabajo colaborativo.',
      acciones: [
        'Comprensión inferencial y producción de textos expositivos.',
        'Debates temáticos vinculados a convivencia y entorno.'
      ]
    },
    {
      id: 'media',
      ciclo: 'Educación Media',
      grados: '10° y 11°',
      enfoque: 'Pensamiento crítico, investigación y proyección académica.',
      acciones: [
        'Lectura crítica y comprensión en lengua extranjera tipo Saber 11.',
        'Sustentación oral de proyectos y escritura académica.'
      ]
    }
  ];

  readonly contacto = {
    dependencia: 'Área de Humanidades, Lengua Castellana e Idiomas Extranjeros — PILEO',
    telefono: '3007737222',
    correo: 'ie.lavictoriapasto@gmail.com'
  };

  seleccionarEje(id: EjePileo['id']): void {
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

export { ProyectoPileo as PileoComponent };
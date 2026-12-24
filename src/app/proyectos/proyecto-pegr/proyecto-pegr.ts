import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface SedePegr {
  nombre: string;
  vereda: string;
  dane: string;
  principal?: boolean;
}

export interface EjeRiesgoPegr {
  id: 'fisicos' | 'psicosociales';
  titulo: string;
  resumen: string;
  acciones: string[];
}

export interface ContactoPegr {
  dependencia: string;
  telefono: string;
  correo: string;
}

@Component({
  selector: 'app-proyecto-pegr',
  imports: [RouterLink],
  templateUrl: './proyecto-pegr.html',
  styleUrl: './proyecto-pegr.css',
})
export class ProyectoPegr {
  readonly institucion = 'Institución Educativa Municipal La Victoria';
  readonly ubicacion = 'Corregimiento de Catambuco, Pasto';

  readonly sedes: readonly SedePegr[] = [
    {
      nombre: 'Sede La Victoria (Principal)',
      vereda: 'Vereda La Victoria',
      dane: '252001003258',
      principal: true,
    },
    {
      nombre: 'Sede Santa María',
      vereda: 'Vereda Santa María',
      dane: '252001001000',
    },
    {
      nombre: 'Sede Cruz de Amarillo',
      vereda: 'Vereda Cruz de Amarillo',
      dane: '252001001352',
    },
    {
      nombre: 'Sede San Antonio de Acuyuyo',
      vereda: 'Vereda San Antonio de Acuyuyo',
      dane: '252001003428',
    },
  ];

  readonly ejes: readonly EjeRiesgoPegr[] = [
    {
      id: 'fisicos',
      titulo: 'Prevención de Riesgos Físicos',
      resumen:
        'Orientado a proteger a la comunidad educativa ante amenazas de origen natural o antrópico propias del entorno escolar y rural, en articulación con los Instructivos de Evacuación y el COPASST.',
      acciones: [
        'Identificación de amenazas y vulnerabilidades físicas por sede educativa.',
        'Socialización de rutas de evacuación, puntos de encuentro y señalización.',
        'Ejecución de jornadas informativas, preventivas y simulacros escolares.',
        'Cuidado y prevención en el acceso vial y el servicio de transporte escolar.',
      ],
    },
    {
      id: 'psicosociales',
      titulo: 'Prevención de Riesgos Psicosociales',
      resumen:
        'Enfocado en identificar y atender factores que afecten el desarrollo individual y colectivo de los estudiantes, garantizando el ejercicio de los Derechos Humanos (DDHH) y Derechos Sexuales y Reproductivos (DHSR).',
      acciones: [
        'Prevención de acoso escolar (bullying), ciberbullying y violencia intrafamiliar.',
        'Prevención de conducta suicida, consumo de sustancias psicoactivas (SPA) y maltrato infantil.',
        'Prevención de embarazo en adolescentes, violencia sexual y enfermedades de transmisión sexual.',
        'Acompañamiento desde Orientación Escolar, Ética y Valores, y Escuelas de Familia.',
      ],
    },
  ];

  readonly contacto: ContactoPegr = {
    dependencia: 'Rectoría – I.E.M. La Victoria',
    telefono: '3007737222',
    correo: 'cemvictoria@sempasto.gov.co',
  };

  onCardMouseMove(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    if (!target) {
      return;
    }

    const rect = target.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    target.style.setProperty('--mx', `${x}px`);
    target.style.setProperty('--my', `${y}px`);
  }

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img || img.dataset['fallbackApplied'] === 'true') {
      return;
    }

    img.dataset['fallbackApplied'] = 'true';
    img.src = 'assets/Escudovictoria.ico';
  }
}
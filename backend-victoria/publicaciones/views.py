import re
from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from .models import (
    CarruselPrincipal,
    DocumentoInstitucional,
    ImagenPublicacion,
    Instalacion,
    Publicacion,
    TalentoHumano,
    VideoRedSocial,
)
from .serializers import (
    CarruselPrincipalSerializer,
    DocumentoInstitucionalSerializer,
    InstalacionSerializer,
    PublicacionSerializer,
    TalentoHumanoSerializer,
    VideoRedSocialSerializer,
)

_REEMPLAZOS_ES_CO = [
    (re.compile(r'\binformatica\b', re.IGNORECASE), 'informática'),
    (re.compile(r'\barea\b', re.IGNORECASE), 'área'),
    (re.compile(r'\bmatematicas\b', re.IGNORECASE), 'matemáticas'),
    (re.compile(r'\beducacion\b', re.IGNORECASE), 'educación'),
    (re.compile(r'\btecnologia\b', re.IGNORECASE), 'tecnología'),
    (re.compile(r'\bpsicologia\b', re.IGNORECASE), 'psicología'),
    (re.compile(r'\borientacion\b', re.IGNORECASE), 'orientación'),
    (re.compile(r'\binclusion\b', re.IGNORECASE), 'inclusión'),
    (re.compile(r'\badministracion\b', re.IGNORECASE), 'administración'),
    (re.compile(r'\bcoordinacion\b', re.IGNORECASE), 'coordinación'),
    (re.compile(r'\bsofia\b', re.IGNORECASE), 'Sofía'),
    (re.compile(r'\bmaria\b', re.IGNORECASE), 'María'),
    (re.compile(r'\bjose\b', re.IGNORECASE), 'José'),
    (re.compile(r'\bangel\b', re.IGNORECASE), 'Ángel'),
]


def _corregir_texto_es_co(texto: str) -> str:
    resultado = (texto or '').strip()
    for patron, reemplazo in _REEMPLAZOS_ES_CO:
        def _sustituir(match):
            origen = match.group(0)
            if origen and origen[0].isupper():
                return reemplazo[0].upper() + reemplazo[1:]
            return reemplazo
        resultado = patron.sub(_sustituir, resultado)
    return resultado


class PublicacionViewSet(viewsets.ModelViewSet):
    queryset = Publicacion.objects.all().order_by('-fecha_creacion', '-id')
    serializer_class = PublicacionSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def perform_create(self, serializer):
        publicacion = serializer.save()
        imagenes_files = self.request.FILES.getlist('imagenes')

        for orden, archivo in enumerate(imagenes_files):
            img_obj = ImagenPublicacion.objects.create(
                publicacion=publicacion,
                imagen=archivo,
                orden=orden,
            )
            if orden == 0:
                publicacion.imagen = img_obj.imagen
                publicacion.save(update_fields=['imagen'])

    def perform_update(self, serializer):
        publicacion = serializer.save()

        has_ids_existentes = (
            'ids_existentes' in self.request.data or 'ids_existentes' in self.request.POST
        )
        ids_existentes = (
            self.request.data.getlist('ids_existentes')
            if hasattr(self.request.data, 'getlist') and 'ids_existentes' in self.request.data
            else self.request.POST.getlist('ids_existentes')
        )
        imagenes_files = self.request.FILES.getlist('imagenes')

        if has_ids_existentes:
            ids_ints = [int(i) for i in ids_existentes if str(i).isdigit()]
            publicacion.imagenes.exclude(id__in=ids_ints).delete()

            for nuevo_orden, img_id in enumerate(ids_ints):
                ImagenPublicacion.objects.filter(
                    id=img_id,
                    publicacion=publicacion,
                ).update(orden=nuevo_orden)

        if imagenes_files:
            max_orden = publicacion.imagenes.count()
            for i, archivo in enumerate(imagenes_files):
                ImagenPublicacion.objects.create(
                    publicacion=publicacion,
                    imagen=archivo,
                    orden=max_orden + i,
                )

        primera_img = publicacion.imagenes.order_by('orden', 'id').first()
        publicacion.imagen = primera_img.imagen if primera_img else None
        publicacion.save(update_fields=['imagen'])


class CarruselPrincipalViewSet(viewsets.ModelViewSet):
    queryset = CarruselPrincipal.objects.filter(activo=True).order_by('orden', 'id')
    serializer_class = CarruselPrincipalSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        titulo = request.data.get('titulo', '')
        subtitulo = request.data.get('subtitulo', '')

        try:
            orden_base = int(request.data.get('orden', 0) or 0)
        except (ValueError, TypeError):
            orden_base = 0

        imagenes_files = (
            request.FILES.getlist('imagenes')
            or request.FILES.getlist('imagen')
            or (
                request.data.getlist('imagenes')
                if hasattr(request.data, 'getlist')
                else []
            )
        )

        if not imagenes_files:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)
            headers = self.get_success_headers(serializer.data)
            return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

        creados = []
        for i, archivo in enumerate(imagenes_files):
            slide = CarruselPrincipal.objects.create(
                titulo=titulo,
                subtitulo=subtitulo,
                orden=orden_base + i,
                activo=True,
                imagen=archivo,
            )
            creados.append(self.get_serializer(slide).data)

        return Response(
            {
                'message': 'Imágenes del carrusel agregadas con éxito',
                'items': creados,
            },
            status=status.HTTP_201_CREATED,
        )


class InstalacionViewSet(viewsets.ModelViewSet):
    queryset = Instalacion.objects.all().order_by('orden', 'id')
    serializer_class = InstalacionSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        titulos = (
            request.data.getlist('titulos')
            if hasattr(request.data, 'getlist')
            else []
        )
        titulo_general = request.data.get('titulo', '')

        try:
            orden_base = int(request.data.get('orden', self.queryset.count()) or 0)
        except (ValueError, TypeError):
            orden_base = self.queryset.count()

        imagenes_files = (
            request.FILES.getlist('imagenes')
            or request.FILES.getlist('imagen')
            or []
        )

        if not imagenes_files:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)
            headers = self.get_success_headers(serializer.data)
            return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

        creados = []
        for idx, archivo in enumerate(imagenes_files):
            titulo_item = titulos[idx] if idx < len(titulos) else titulo_general
            inst = Instalacion.objects.create(
                titulo=(titulo_item or '').strip(),
                imagen=archivo,
                orden=orden_base + idx,
            )
            creados.append(self.get_serializer(inst).data)

        return Response(creados, status=status.HTTP_201_CREATED)


class TalentoHumanoViewSet(viewsets.ModelViewSet):
    queryset = TalentoHumano.objects.all().order_by('orden', 'nombre', 'id')
    serializer_class = TalentoHumanoSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        qs = TalentoHumano.objects.all().order_by('orden', 'nombre', 'id')
        incluir_inactivos = self.request.query_params.get('todos') in ('1', 'true', 'True')
        if self.action == 'list' and not incluir_inactivos:
            return qs.filter(activo=True)
        return qs

    def _validar_y_normalizar_payload(self, request, instancia=None):
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)

        nombre_raw = data.get('nombre', instancia.nombre if instancia else '')
        cargo_raw = data.get('cargo', instancia.cargo if instancia else '')
        desc_raw = data.get('descripcion', instancia.descripcion if instancia else '')
        sexo_raw = (data.get('genero_avatar', instancia.genero_avatar if instancia else '') or '').strip().lower()

        nombre = _corregir_texto_es_co(str(nombre_raw))
        cargo = _corregir_texto_es_co(str(cargo_raw))
        descripcion = _corregir_texto_es_co(str(desc_raw))

        errores = {}
        if not nombre:
            errores['nombre'] = ['Selecciona o rellena el formulario completamente: indica el nombre completo.']
        if not cargo:
            errores['cargo'] = ['Selecciona o rellena el formulario completamente: indica el cargo o área.']
        if sexo_raw not in ('hombre', 'mujer'):
            errores['genero_avatar'] = ['Selecciona el sexo (Hombre o Mujer) antes de guardar.']

        if errores:
            return None, errores

        data['nombre'] = nombre
        data['cargo'] = cargo
        data['descripcion'] = descripcion
        data['genero_avatar'] = sexo_raw
        return data, None

    def create(self, request, *args, **kwargs):
        data, errores = self._validar_y_normalizar_payload(request)
        if errores:
            return Response(errores, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        instancia = self.get_object()
        partial = True
        data, errores = self._validar_y_normalizar_payload(request, instancia=instancia)
        if errores:
            return Response(errores, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(instancia, data=data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(serializer.data)

    @action(detail=False, methods=['post'], url_path='reordenar')
    def reordenar(self, request):
        orden_ids = request.data.get('orden_ids', [])
        if not isinstance(orden_ids, list) or not orden_ids:
            return Response(
                {'ok': False, 'error': 'Debes enviar una lista válida en orden_ids.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            ids_enteros = [int(i) for i in orden_ids]
        except (TypeError, ValueError):
            return Response(
                {'ok': False, 'error': 'Todos los IDs deben ser numéricos.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            for indice, pk in enumerate(ids_enteros):
                TalentoHumano.objects.filter(pk=pk).update(orden=indice)

        return Response({'ok': True, 'total': len(ids_enteros)})


class VideoRedSocialViewSet(viewsets.ModelViewSet):
    queryset = VideoRedSocial.objects.all().order_by('orden', '-fecha_creacion', '-id')
    serializer_class = VideoRedSocialSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        qs = VideoRedSocial.objects.all().order_by('orden', '-fecha_creacion', '-id')
        incluir_inactivos = self.request.query_params.get('todos') in ('1', 'true', 'True')
        if self.action == 'list' and not incluir_inactivos:
            return qs.filter(activo=True)

        plataforma = (self.request.query_params.get('plataforma') or '').strip().lower()
        if plataforma in ('tiktok', 'instagram', 'facebook', 'youtube'):
            qs = qs.filter(plataforma=plataforma)
        return qs

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)


class DocumentoInstitucionalViewSet(viewsets.ModelViewSet):
    queryset = DocumentoInstitucional.objects.all().order_by('id')
    serializer_class = DocumentoInstitucionalSerializer
    parser_classes = [JSONParser, FormParser]
    lookup_field = 'clave'

    @action(detail=False, methods=['put', 'post'], url_path='guardar-lote')
    def guardar_lote(self, request):
        items = request.data if isinstance(request.data, list) else request.data.get('documentos', [])
        if not isinstance(items, list):
            return Response(
                {'error': 'Envía una lista de documentos o un objeto con "documentos".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        claves_validas = dict(DocumentoInstitucional.CLAVE_CHOICES)
        guardados = []

        with transaction.atomic():
            for entry in items:
                if not isinstance(entry, dict):
                    continue
                clave = str(entry.get('clave') or entry.get('id') or '').strip().lower()
                if clave not in claves_validas:
                    continue

                url = str(entry.get('url') or '').strip()
                titulo = str(entry.get('titulo') or claves_validas[clave]).strip()
                descripcion = str(entry.get('descripcion') or '').strip()

                obj, _ = DocumentoInstitucional.objects.update_or_create(
                    clave=clave,
                    defaults={
                        'titulo': titulo,
                        'descripcion': descripcion,
                        'url': url,
                    },
                )
                guardados.append(self.get_serializer(obj).data)

        return Response({'ok': True, 'documentos': guardados}, status=status.HTTP_200_OK)
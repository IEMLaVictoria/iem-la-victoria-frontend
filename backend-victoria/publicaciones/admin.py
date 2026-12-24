from django.contrib import admin
from django.utils.html import format_html

from .models import (
    CarruselPrincipal,
    ImagenPublicacion,
    Instalacion,
    Publicacion,
    TalentoHumano,
)


# Permite gestionar las imágenes secundarias dentro del formulario de la publicación
class ImagenPublicacionInline(admin.TabularInline):
    model = ImagenPublicacion
    extra = 3  # Muestra 3 espacios vacíos para subir imágenes por defecto
    fields = ['imagen', 'orden']


@admin.register(Publicacion)
class PublicacionAdmin(admin.ModelAdmin):
    list_display = [
        'titulo',
        'tipo',
        'mostrar_en_inicio_anuncio',
        'orden_anuncio',
        'fecha_creacion',
    ]
    list_editable = ['mostrar_en_inicio_anuncio', 'orden_anuncio']
    list_filter = ['tipo', 'mostrar_en_inicio_anuncio', 'fecha_creacion']
    search_fields = ['titulo', 'descripcion', 'contenido']
    ordering = ['-fecha_creacion', '-id']

    fieldsets = (
        (
            'Información general',
            {
                'fields': ('tipo', 'titulo', 'descripcion', 'contenido', 'imagen'),
            },
        ),
        (
            'Anuncio emergente en Inicio',
            {
                'fields': ('mostrar_en_inicio_anuncio', 'orden_anuncio'),
                'description': (
                    'Si está marcado, esta publicación se mostrará en el modal/carrusel '
                    'al abrir la página de inicio (independiente de su tipo).'
                ),
            },
        ),
    )

    inlines = [ImagenPublicacionInline]


@admin.register(CarruselPrincipal)
class CarruselPrincipalAdmin(admin.ModelAdmin):
    list_display = ['id', 'titulo', 'orden', 'activo']
    list_editable = ['orden', 'activo']
    search_fields = ['titulo', 'subtitulo']
    list_filter = ['activo']
    ordering = ['orden', 'id']


@admin.register(Instalacion)
class InstalacionAdmin(admin.ModelAdmin):
    list_display = ['id', 'titulo', 'orden', 'fecha_creacion']
    list_editable = ['orden']
    search_fields = ['titulo']
    ordering = ['orden', 'id']


@admin.register(TalentoHumano)
class TalentoHumanoAdmin(admin.ModelAdmin):
    list_display = [
        'miniatura_admin',
        'nombre',
        'cargo',
        'genero_avatar',
        'orden',
        'activo',
    ]
    list_editable = ['genero_avatar', 'orden', 'activo']
    list_filter = ['genero_avatar', 'activo']
    search_fields = ['nombre', 'cargo', 'descripcion']
    ordering = ['orden', 'nombre']

    fieldsets = (
        (
            'Datos del integrante',
            {
                'fields': ('nombre', 'cargo', 'descripcion', 'enlace'),
            },
        ),
        (
            'Fotografía y avatar estilo MSN',
            {
                'fields': ('foto', 'genero_avatar', 'vista_previa_foto'),
                'description': (
                    'Si no subes una fotografía (o si falla), el portal usará el avatar '
                    'estilo MSN según el género seleccionado (mujer: cabello largo; '
                    'hombre: sin cabello).'
                ),
            },
        ),
        (
            'Visibilidad y orden',
            {
                'fields': ('orden', 'activo'),
            },
        ),
    )

    readonly_fields = ['vista_previa_foto']

    @admin.display(description='Foto')
    def miniatura_admin(self, obj):
        if obj.foto:
            return format_html(
                '<img src="{}" alt="{}" style="width:44px;height:44px;object-fit:cover;border-radius:8px;" />',
                obj.foto.url,
                obj.nombre,
            )
        etiqueta = 'MSN Mujer' if obj.genero_avatar == 'mujer' else 'MSN Hombre'
        return format_html(
            '<span style="display:inline-block;padding:4px 8px;border-radius:6px;'
            'background:#dcecfb;color:#0f172a;font-size:11px;font-weight:700;">{}</span>',
            etiqueta,
        )

    @admin.display(description='Vista previa')
    def vista_previa_foto(self, obj):
        if obj.foto:
            return format_html(
                '<img src="{}" alt="{}" style="max-width:180px;max-height:180px;object-fit:cover;border-radius:10px;border:1px solid #cbd5e1;" />',
                obj.foto.url,
                obj.nombre,
            )
        return 'Sin foto cargada — se mostrará el avatar MSN en el portal.'
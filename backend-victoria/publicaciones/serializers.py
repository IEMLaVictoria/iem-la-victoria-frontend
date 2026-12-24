from rest_framework import serializers

from .models import (
    CarruselPrincipal,
    ImagenPublicacion,
    Instalacion,
    Publicacion,
    TalentoHumano,
)


class ImagenPublicacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImagenPublicacion
        fields = ['id', 'imagen', 'orden']


class PublicacionSerializer(serializers.ModelSerializer):
    # Permitir que el contenido y la imagen principal sean completamente opcionales
    contenido = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    imagen = serializers.ImageField(required=False, allow_null=True)

    # Campo anidado para devolver todas las imágenes de la galería múltiple
    imagenes = ImagenPublicacionSerializer(many=True, read_only=True)

    class Meta:
        model = Publicacion
        fields = '__all__'  # Incluye tipo, titulo, descripcion, contenido, imagen, fecha_creacion e imagenes


class CarruselPrincipalSerializer(serializers.ModelSerializer):
    class Meta:
        model = CarruselPrincipal
        fields = '__all__'


class InstalacionSerializer(serializers.ModelSerializer):
    titulo = serializers.CharField(required=False, allow_blank=True, default='')
    orden = serializers.IntegerField(required=False, default=0)

    class Meta:
        model = Instalacion
        fields = '__all__'


class TalentoHumanoSerializer(serializers.ModelSerializer):
    descripcion = serializers.CharField(required=False, allow_blank=True, default='')
    enlace = serializers.URLField(required=False, allow_blank=True, default='')
    foto = serializers.ImageField(required=False, allow_null=True)
    genero_avatar = serializers.ChoiceField(
        choices=['mujer', 'hombre'],
        required=False,
        default='mujer',
    )
    orden = serializers.IntegerField(required=False, default=0)
    activo = serializers.BooleanField(required=False, default=True)

    class Meta:
        model = TalentoHumano
        fields = [
            'id',
            'nombre',
            'cargo',
            'descripcion',
            'enlace',
            'foto',
            'genero_avatar',
            'orden',
            'activo',
            'fecha_creacion',
        ]
        read_only_fields = ['fecha_creacion']
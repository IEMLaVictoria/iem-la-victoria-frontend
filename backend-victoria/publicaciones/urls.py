from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CarruselPrincipalViewSet,
    DocumentoInstitucionalViewSet,
    InstalacionViewSet,
    PublicacionViewSet,
    TalentoHumanoViewSet,
    VideoRedSocialViewSet,
)

router = DefaultRouter()
router.register(r'publicaciones', PublicacionViewSet, basename='publicacion')
router.register(r'carrusel', CarruselPrincipalViewSet, basename='carrusel')
router.register(r'instalaciones', InstalacionViewSet, basename='instalaciones')
router.register(r'talento-humano', TalentoHumanoViewSet, basename='talento-humano')
router.register(r'videos-redes', VideoRedSocialViewSet, basename='videos-redes')
router.register(
    r'documentos-institucionales',
    DocumentoInstitucionalViewSet,
    basename='documento-institucional',
)

urlpatterns = [
    path('', include(router.urls)),
]
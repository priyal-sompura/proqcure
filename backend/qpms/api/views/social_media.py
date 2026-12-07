from rest_framework.permissions import IsAuthenticated 
from rest_framework.response import Response
from rest_framework import status, viewsets

from qpms.base.mixins import ModelViewSet , ConnectListModelMixin
from qpms.models import  SocialMedia ,CompanySocialMedia
from qpms.serializers import SocialMediaSerializer , CompanySocialMediaSerializer


class SocialMediaViewSet(ConnectListModelMixin, viewsets.GenericViewSet):
    queryset = SocialMedia.objects.all()
    serializer_class = SocialMediaSerializer 
    permission_classes = (IsAuthenticated,)


class CompanySocialMediaViewSet(ModelViewSet):
    queryset = CompanySocialMedia.objects.all()
    serializer_class = CompanySocialMediaSerializer 
    permission_classes = (IsAuthenticated,)        

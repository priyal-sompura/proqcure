from rest_framework.response import Response
from qpms.serializers import ContactUsSerializer
from rest_framework.permissions import AllowAny
from rest_framework import mixins, viewsets, status
from qpms.models import ContactUs


class ContactUsViewSet(mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = ContactUsSerializer
    permission_classes = (AllowAny,)
    queryset = ContactUs.objects.all()

    def create(self, request):
        serializer = self.serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data, status=status.HTTP_201_CREATED)

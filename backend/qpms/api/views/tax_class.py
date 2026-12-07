from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status, filters
from qpms.base.mixins import ModelViewSet

from qpms.models import TaxClass ,TypeChoices
from qpms.serializers import TaxClassSerializer


class TaxClassAPIView(ModelViewSet):
    serializer_class = TaxClassSerializer
    permission_classes = (IsAuthenticated,)
    queryset = TaxClass.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('name','value',)
    ordering_fields = ('name','type','value','created_at', 'updated_at',)
    ordering = ('-created_at',)
    
    def get_queryset(self):
        return self.queryset.filter(organization_id=self.request.query_params.get('organization_id'))

    def validate_percentage_value(self, serializer):
        if serializer.validated_data.get('type') == TypeChoices.PERCENTAGE:
            value = serializer.validated_data.get('value')
            if not 0 <= value <= 100:
                return Response({
                    "error": "Please ensure that the value for the Percentage type is within the range of 0 to 100.",
                    'show': True
                }, status=status.HTTP_400_BAD_REQUEST)
        return None

    def create(self, request, *args, **kwargs):
        if hasattr(request.data, '_mutable'):
            request.data._mutable = True

        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        if hasattr(request.data, '_mutable'):
            request.data._mutable = False

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        validation_response = self.validate_percentage_value(serializer)
        if validation_response:
            return validation_response

        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)

        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)

        validation_response = self.validate_percentage_value(serializer)
        if validation_response:
            return validation_response

        self.perform_update(serializer)

        if getattr(instance, '_prefetched_objects_cache', None):
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

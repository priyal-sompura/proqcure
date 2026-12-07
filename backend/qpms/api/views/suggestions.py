from django.http import QueryDict
from rest_framework import status
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet
from rest_framework.permissions import IsAuthenticated


from qpms.base.mixins import ConnectCreateModelMixin,ConnectListModelMixin
from qpms.models import Suggestions
from qpms.serializers import SuggestionsSerializer


class SuggestionsViewSet(ConnectCreateModelMixin,ConnectListModelMixin,GenericViewSet):
    queryset = Suggestions.objects.all()
    serializer_class = SuggestionsSerializer 
    permission_classes = (IsAuthenticated,)
    
    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        user_id = self.request.user.id
        
        if organization_id:
            return self.queryset.filter(organization_id=organization_id)
        elif user_id:
            return self.queryset.filter(user_id=self.request.user.id)
        else:
            return Suggestions.objects.none()

    def create(self, request, *args, **kwargs):
        mutable_data = QueryDict('', mutable=True)
        mutable_data.update(request.data)
        mutable_data['created_by'] = request.user.id
        mutable_data['updated_by'] = request.user.id
        mutable_data['user'] = request.user.id
        serializer = self.get_serializer(data=mutable_data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

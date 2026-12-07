from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework import filters
from django.db.models import Count

from qpms.models import ProQCureCategory
from qpms.serializers import ProQCureCategorySerializer
from qpms.base.mixins import ConnectListModelMixin


class ProQCureCategoryViewSet(ConnectListModelMixin, viewsets.GenericViewSet):
    queryset = ProQCureCategory.objects.all()
    serializer_class = ProQCureCategorySerializer 
    permission_classes = (IsAuthenticated,)
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('name',)
    ordering_fields = ('name','status','created_at',)

    def get_queryset(self):
        parent_id = self.request.query_params.get('parent_id')
        ordering = self.request.query_params.get('ordering', None)
        queryset = self.queryset

        if not parent_id:
            queryset = self.queryset.filter(parent_category__isnull=True)
        elif parent_id:
            queryset = self.queryset.filter(parent_category_id=parent_id)
        else:
            queryset = self.queryset.none()

        if parent_id:
            queryset = queryset.filter(parent_category_id=parent_id)

        queryset = queryset.annotate(active_products_count=Count('category_products', distinct=True))
        if ordering:
            queryset = queryset.order_by(ordering)

        return queryset
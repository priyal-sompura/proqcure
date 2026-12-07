from rest_framework.mixins import ListModelMixin
from rest_framework.viewsets import GenericViewSet
from rest_framework.permissions import IsAuthenticated

from qpms.models import (
    Product
)
from qpms.serializers import(
    ProductSerializer
)


class ProductsViewSet(ListModelMixin, GenericViewSet):
    serializer_class = ProductSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Product.objects.all()

    def get_queryset(self):
        return self.queryset.order_by('name')
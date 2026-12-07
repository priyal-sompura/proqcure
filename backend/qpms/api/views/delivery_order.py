import base64
from django.db import transaction
from django.core.files.base import ContentFile
from rest_framework.permissions import IsAuthenticated
from rest_framework import status, filters, views, viewsets, mixins
from rest_framework.response import Response

from qpms.models import DeliveryOrder ,DeliveryOrderItem
from qpms.models.organization import Company, CompanyType
from qpms.serializers import (
    DeliveryOrderSerializer, DeliveryOrderItemSerializer, CustomerDeliveryOrderSerializer, PriceComaprisionSupplierSerializer
)
from qpms.base.mixins import ModelViewSet
from qpms.tasks import send_email_function


class DeliveryOrderViewSet(ModelViewSet):
    queryset = DeliveryOrder.objects.all()
    serializer_class = DeliveryOrderSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = (filters.SearchFilter,filters.OrderingFilter,)
    search_fields = ('delivery_number','purchase_order__purchase_order_number','purchase_order__quotation__inquiry__material_requisition__customer__name',)
    ordering = ('-created_at')

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        use_type = self.request.query_params.get('use_type')
        purchase_order_id = self.request.query_params.get('purchase_order_id')

        if organization_id and use_type and use_type == 'do-supplier':
            company = Company.objects.filter(organization_id=organization_id, type=CompanyType.SUPPLIER).first()
            if company:
                if purchase_order_id: 
                    queryset = queryset.filter(supplier=company,purchase_order_id=purchase_order_id)
                else:
                    queryset = queryset.filter().distinct()
            else:
                queryset = queryset.none()
            return queryset

        if organization_id and not use_type:
            queryset = self.queryset.filter(purchase_order__quotation__inquiry__material_requisition__customer__organization_id=organization_id)
            return queryset


    def create(self, request, *args, **kwargs):
        delivery_order_data = request.data.get('delivery_order_item', [])

        if hasattr(request.data, '_mutable'):
            request.data._mutable = True

        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id 

        for item in delivery_order_data:
            delivery_order_qty = item.get('delivery_order_qty')
            if int(delivery_order_qty) < 1:
                return Response({'error': "Delivery order qty. cannot be 0 or negative.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        if 'attachement' in request.data and request.data['attachement'] and request.data['attachement'].startswith('data'):
            format, imgstr = request.data['attachement'].split(';base64,')
            ext = format.split('/')[-1]
            attachement = ContentFile(base64.b64decode(
                imgstr), name='temp.' + ext)
            request.data['attachement'] = attachement
        else:
            if 'attachement' in request.data:
                del request.data['attachement']

        with transaction.atomic():
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)

            delivery_orders_item_data = []
            for delivery_order_item in delivery_order_data:
                delivery_orders_item_data.append(
                    DeliveryOrderItem(
                        delivery_order_id=serializer.instance.id,
                        purchase_order_item_id=delivery_order_item.get('purchase_order_item', None),
                        delivery_order_qty=delivery_order_item.get('delivery_order_qty', None),
                        purchase_order_qty=delivery_order_item.get('purchase_order_qty', None),
                        status=delivery_order_item.get('status', None),
                        remark=delivery_order_item.get('remark', None)
                    )
                )
            DeliveryOrderItem.objects.bulk_create(delivery_orders_item_data)

            # emails = [
            #     serializer.instance.created_by.email,
            #     serializer.instance.purchase_order.quotation.inquiry.created_by.email,
            #     serializer.instance.purchase_order.quotation.inquiry.project.created_by.email,
            # ]
            # for email in emails:
            #     context = {
            #         # 'logo':logo,
            #     }
            #     send_email_function.delay(
            #         [email], 'test', context
            #     )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class DeliveryOrderItemViewSet(ModelViewSet):
    queryset = DeliveryOrderItem.objects.all()
    serializer_class = DeliveryOrderItemSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = (
        'purchase_order_item__quotation_item__sku', 'purchase_order_item__quotation_item__product__name', 'purchase_order_item__quotation_item__product__description',
    )
    ordering = ('-created_at')

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        delivery_id = self.request.query_params.get('delivery_id')

        if organization_id:
            queryset = self.queryset.filter(delivery_order__purchase_order__quotation__inquiry__project__organization_id=organization_id)
        if delivery_id:
            queryset = self.queryset.filter(delivery_order_id=delivery_id)

        return queryset


class CustomerDOViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = CustomerDeliveryOrderSerializer
    permission_classes = (IsAuthenticated,)
    queryset = DeliveryOrder.objects.all()
    filter_backends = (filters.SearchFilter,filters.OrderingFilter,)
    search_fields = (
        'delivery_number', 'delivery_date', 'purchase_order__purchase_order_number', 'purchase_order__purchase_order_date', 'supplier__name',
    )
    ordering = ('-created_at')

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        purchase_order_id = self.request.query_params.get('purchase_order_id')
        project_id = self.request.query_params.get('project_id')
        supplier_id = self.request.query_params.get('supplier_id')
        company = Company.objects.filter(organization_id=organization_id, type=CompanyType.CUSTOMER).first()
        if company:
            queryset = queryset.filter(purchase_order__quotation__inquiry__material_requisition__customer_id=company.id)
            if purchase_order_id:
                queryset = queryset.filter(purchase_order__id=purchase_order_id)
            if supplier_id:
                queryset = queryset.filter(supplier_id=supplier_id)
            if project_id:
                queryset = queryset.filter(purchase_order__quotation__inquiry__project_id=project_id)
        else:
            queryset = queryset.none()
        return queryset


class DOSupplierListAPIView(views.APIView):
    serializer_class = PriceComaprisionSupplierSerializer
    permission_classes = (IsAuthenticated,)
    queryset = DeliveryOrder.objects.all()

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        queryset = self.queryset.filter(
            purchase_order__quotation__inquiry__project__organization_id=organization_id
        ).values_list('supplier_id', flat=True)
        suppliers = Company.objects.filter(id__in=list(set(queryset)))
        suppliers_data = self.serializer_class(suppliers, many=True).data
        return Response({'results': suppliers_data}, status=status.HTTP_200_OK)

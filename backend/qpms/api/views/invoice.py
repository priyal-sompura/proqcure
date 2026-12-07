import base64
from django.db import transaction
from django.core.files.base import ContentFile
from rest_framework.permissions import IsAuthenticated
from rest_framework import status, views, viewsets, mixins, filters
from rest_framework.response import Response

from qpms.models import Invoice ,InvoiceItem, DeliveryOrder, DeliveryOrderItem, PurchaseOrder, Company, CompanyType, Invoice, InvoiceStatus
from qpms.serializers import InvoiceSerializer ,InvoiceItemSerializer, DeliveryOrderListforInvoiceSerializer, DeliveryOrderItemsInvoiceSerializer, SupplierDetailsPOSerializer, CustomerInvoiceSerializer, ProjectPOSerializer
from qpms.base.mixins import ModelViewSet
from qpms.tasks import send_email_function


class InvoiceViewSet(ModelViewSet):
    queryset = Invoice.objects.all()
    serializer_class = InvoiceSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = (filters.SearchFilter,filters.OrderingFilter,)
    search_fields = (
        'invoice_no', 'purchase_order__purchase_order_number', 'purchase_order__quotation__inquiry__material_requisition__customer__name',
        'delivery_order__delivery_number', 'purchase_order__quotation__inquiry__project__name', 'purchase_order__quotation__inquiry__project__code',
        'purchase_order__quotation__quotation_items__sku', 'purchase_order__quotation__quotation_items__product__name',
        'purchase_order__quotation__quotation_items__product__description',
    )
    ordering = ('-created_at')

    def get_queryset(self):
        return self.queryset.filter(supplier__organization_id=self.request.query_params.get('organization_id'))

    def create(self, request, *args, **kwargs):
        delivery_order_items = request.data.get('delivery_order_item', [])

        if hasattr(request.data, '_mutable'):
            request.data._mutable = True

        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id 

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
            serializer.save()

            invoice_item_data = []
            for delivery_order_item in delivery_order_items:
                invoice_item_data.append(
                    InvoiceItem(
                        invoice_id=serializer.instance.id,
                        delivery_order_item_id=delivery_order_item.get('id'),
                        products_tax_class=delivery_order_item.get('products_tax_class', None),
                        invoice_qty=delivery_order_item.get('invoice_qty'),
                        unit_price=delivery_order_item.get('unit_price')
                    )
                )
            InvoiceItem.objects.bulk_create(invoice_item_data)

            emails = [
                serializer.instance.created_by.email,                
                serializer.instance.purchase_order.quotation.inquiry.created_by.email,
                serializer.instance.purchase_order.quotation.inquiry.project.created_by.email,
            ]
            for email in emails:
                context = {
                    # 'logo':logo,
                }
                send_email_function.delay(
                    [email], 'test', context
                )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class InvoiceItemViewSet(ModelViewSet):
    queryset = InvoiceItem.objects.all()
    serializer_class = InvoiceItemSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = (
        'delivery_order_item__purchase_order_item__quotation_item__sku',
        'delivery_order_item__purchase_order_item__quotation_item__product__name',
        'delivery_order_item__purchase_order_item__quotation_item__product__description',
    )
    ordering = ('-created_at')

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        invoice_id = self.request.query_params.get('invoice_id')

        queryset = self.queryset.filter(invoice__supplier__organization_id=organization_id)
        if invoice_id:
            queryset = queryset.filter(invoice_id=invoice_id)

        return queryset


class InvoiceFetchDataViewSet(views.APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        data = request.data
        purchase_order_id = data.get('purchase_order_id', None)
        delivery_order_ids = data.get('delivery_order_ids', None)

        if purchase_order_id:
            new_response = {}
            existing_delivery_order_ids = list(set(Invoice.objects.filter(purchase_order_id=purchase_order_id).values_list('delivery_order', flat=True)))

            purchase_order = PurchaseOrder.objects.filter(id=purchase_order_id).first()
            delivery_order = DeliveryOrder.objects.filter(purchase_order_id=purchase_order_id).exclude(id__in=existing_delivery_order_ids)
            delivery_order_items = DeliveryOrderItem.objects.filter(delivery_order_id__in=delivery_order.values_list('id', flat=True))

            delivery_order_response = DeliveryOrderListforInvoiceSerializer(delivery_order, many=True).data
            delivery_order_items_response = DeliveryOrderItemsInvoiceSerializer(delivery_order_items, many=True).data

            new_response['delivery_order'] = delivery_order_response
            new_response['delivery_order_item'] = delivery_order_items_response
            new_response['other_expenses'] = purchase_order.other_expenses if purchase_order and purchase_order.other_expenses else None
            new_response['discount'] = purchase_order.quotation.discount if purchase_order and purchase_order.quotation else None
            new_response['remark'] = purchase_order.remark if purchase_order and purchase_order.remark else None
            new_response['purchase_order_number'] = purchase_order.purchase_order_number if purchase_order and purchase_order.purchase_order_number else None
            new_response['purchase_order_date'] = purchase_order.purchase_order_date if purchase_order and purchase_order.purchase_order_date else None
            new_response['customer_details'] = SupplierDetailsPOSerializer(purchase_order.quotation.inquiry.material_requisition.customer).data
            new_response['project'] = ProjectPOSerializer(purchase_order.quotation.inquiry.project).data
            new_response['quotation_number'] = purchase_order.quotation.quotation_number if purchase_order and purchase_order.quotation and purchase_order.quotation.quotation_number else None

            if delivery_order_ids:
                delivery_order_items = DeliveryOrderItem.objects.filter(delivery_order_id__in=delivery_order_ids)
                delivery_order_items_response = DeliveryOrderItemsInvoiceSerializer(delivery_order_items, many=True).data
                new_response['delivery_order_item'] = delivery_order_items_response

            return Response(new_response, status=status.HTTP_200_OK)
        return Response({'error': 'Something went wrong'}, status=status.HTTP_400_BAD_REQUEST)


class CustomerInvoiceViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = CustomerInvoiceSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Invoice.objects.all()
    filter_backends = (filters.SearchFilter,filters.OrderingFilter,)
    search_fields = ('invoice_no', 'purchase_order__purchase_order_number', 'supplier__name', 'delivery_order__delivery_number', 'purchase_order__quotation__inquiry__project__name', 'purchase_order__quotation__inquiry__project__code',)
    ordering = ('-created_at')

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        company = Company.objects.filter(organization_id=organization_id, type=CompanyType.CUSTOMER).first()
        if company:
            queryset = queryset.filter(purchase_order__quotation__inquiry__material_requisition__customer_id=company.id)
        else:
            queryset = queryset.none()
        return queryset

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        status_value = request.data.get('status')

        if status_value is None:
            return Response({'error': 'Status field is required for update.'}, status=status.HTTP_400_BAD_REQUEST)
        if not isinstance(status_value, int):
            return Response({'error': 'Invalid status value. Must be an integer.'}, status=status.HTTP_400_BAD_REQUEST)
        if status_value not in dict(InvoiceStatus.choices):
            return Response({'error': 'Invalid status value.'}, status=status.HTTP_400_BAD_REQUEST)

        instance.status = status_value
        instance.save()
        serializer = self.get_serializer(instance)

        return Response(serializer.data)

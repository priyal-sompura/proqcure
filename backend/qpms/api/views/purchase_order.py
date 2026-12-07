import base64
from django.utils import timezone
from django.db import transaction
from django.db.models import Q
from django.core.files.base import ContentFile
from rest_framework import status, filters, views, viewsets, mixins
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from qpms.models import Quotation, PurchaseOrder ,PurchaseOrderItem, Company, CompanyType
from qpms.serializers import (
    PurchaseOrderSerializer, PurchaseOrderItemSerializer, InquiryPurchaseOrderSerializer, SupplierPurchaseOrderSerializer, PurchaseOrderDetailSerializer,
    PriceComaprisionSupplierSerializer
)
from qpms.base.mixins import ModelViewSet
from qpms.tasks import send_email_function


class PurchaseOrderViewSet(ModelViewSet):
    serializer_class = PurchaseOrderSerializer
    permission_classes = (IsAuthenticated,)
    queryset = PurchaseOrder.objects.all()
    filter_backends = (filters.SearchFilter,filters.OrderingFilter,)
    search_fields = ('purchase_order_number', 'supplier__name','quotation__inquiry__project__name', 'quotation__inquiry__project__code','quotation__inquiry__material_requisition__mr_number',)
    ordering = ('-created_at')

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return PurchaseOrderDetailSerializer
        return PurchaseOrderSerializer

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        project_id = self.request.query_params.get('project_id')
        mr_id = self.request.query_params.get('mr_id')
        inquiry_id = self.request.query_params.get('inquiry_id')
        supplier_id = self.request.query_params.get('supplier_id')
        ordering = self.request.query_params.get('ordering')

        if organization_id:
            queryset = self.queryset.filter(quotation__inquiry__material_requisition__customer__organization_id=organization_id)
            if project_id:
                queryset = queryset.filter(quotation__inquiry__project_id=project_id)
            if inquiry_id:
                queryset = queryset.filter(quotation__inquiry_id=inquiry_id)
            if supplier_id:
                queryset =queryset.filter(quotation__supplier_id=supplier_id)
            if mr_id:
                queryset = queryset.filter(quotation__inquiry__material_requisition_id=mr_id)
            if ordering:
                ordering_map = {
                    'part_no': 'quotation__quotation_items__sku',
                    '-part_no': '-quotation__quotation_items__sku',
                    'product_name': 'quotation__quotation_items__product__name',
                    '-product_name': '-quotation__quotation_items__product__name',
                    'po_qty': 'purchase_order_item__po_qty',
                    '-po_qty': '-purchase_order_item__po_qty',
                    'quotation_qty': 'purchase_order_item__quotation_qty',
                    '-quotation_qty': '-purchase_order_item__quotation_qty',
                }
                queryset = queryset.order_by(ordering_map.get(ordering, '-created_at'))
        else:
            queryset = queryset.none()

        return queryset

    def create(self, request, *args, **kwargs):
        purchase_order_item_data = request.data.get('purchase_order_items', [])
        is_draft = request.data.get('is_draft', True)

        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        for item in purchase_order_item_data:
            po_qty = item.get('po_qty')
            if int(po_qty) < 1:
                return Response({'error': "Purchase order qty. cannot be 0 or negative.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        if not is_draft:
            request.data['sent_by'] = request.user.id
            request.data['send_at'] = timezone.now()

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
            purchase_order_items = []
            for purchase_order_item in purchase_order_item_data:
                purchase_order_items.append(
                    PurchaseOrderItem(
                        purchase_order_id=serializer.instance.id,
                        quotation_item_id=purchase_order_item.get('quotation_item', None),
                        unit_price=purchase_order_item.get('unit_price', None),
                        po_qty=purchase_order_item.get('po_qty', None),
                        quotation_qty =purchase_order_item.get('quotation_qty', None),
                        due_date = purchase_order_item.get('due_date', None)
                    )
                )
            PurchaseOrderItem.objects.bulk_create(purchase_order_items)

            # emails = [
            #     # serializer.instance.created_by.email,
            #     # serializer.instance.quotation.inquiry.created_by.email,
            #     # serializer.instance.quotation.inquiry.project.created_by.email,
            #     serializer.instance.supplier.organization.owner.email
            # ]

            # for email in emails:
            context = {
                # 'logo':logo,
                'supplier_name':serializer.instance.quotation.supplier.name,
                'purchase_order_number':serializer.instance.purchase_order_number,
                'purchase_order_date':serializer.instance.created_at.strftime('%Y-%m-%d'),
                'customer_name':serializer.instance.quotation.inquiry.material_requisition.customer.name
            }
            send_email_function.delay(
                [serializer.instance.supplier.organization.owner.email], 'Purchase_Order', context
                
            )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        purchase_order_item_data = request.data.get('purchase_order_items', [])
        partial = kwargs.pop('partial', False)
        instance = self.get_object()

        if not instance.is_draft:
            return Response({'error': "Purchase-Order update is not permitted.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        request.data['sent_by'] = request.user.id
        request.data['send_at'] = timezone.now()
        request.data['updated_by'] = request.user.id

        for item in purchase_order_item_data:
            po_qty = item.get('po_qty', None)
            if not po_qty or int(po_qty) < 1:
                return Response({'error': 'Po qty. cannot be 0 or negative.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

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
            serializer = self.get_serializer(instance, data=request.data, partial=partial)
            serializer.is_valid(raise_exception=True)
            serializer.save()

            for purchase_order_item in purchase_order_item_data:
                existing_purchase_order_item_data = PurchaseOrderItem.objects.filter(id=purchase_order_item.get('id', None)).first()
                if existing_purchase_order_item_data:
                    existing_purchase_order_item_data.po_qty = purchase_order_item.get('po_qty', None)
                    existing_purchase_order_item_data.due_date = purchase_order_item.get('due_date', None)
                    existing_purchase_order_item_data.save()

        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)


class PurchaseOrderItemViewSet(ModelViewSet):
    serializer_class = PurchaseOrderItemSerializer
    permission_classes = (IsAuthenticated,)
    queryset = PurchaseOrderItem.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = (
        'quotation_item__product__name', 'quotation_item__product__description', 'quotation_item__product__sku',
    )
    ordering = ('-created_at')

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        purchase_order = self.request.query_params.get('purchase_order')
        queryset = self.queryset.filter(purchase_order__quotation__inquiry__project__organization_id=organization_id)

        if purchase_order:
            queryset = queryset.filter(purchase_order_id=purchase_order)

        return queryset


class InquiryPurchaseOrderViewSet(views.APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        quotation_id = request.data.get('quotation_id')
        inquiry_items_ids = request.data.get('inquiry_items_ids')

        if quotation_id and inquiry_items_ids:
            return Response(InquiryPurchaseOrderSerializer(
                Quotation.objects.filter(id=quotation_id).first(),
                context={'inquiry_items_ids': inquiry_items_ids}
            ).data, status=status.HTTP_200_OK)
        return Response({'error': 'Please select valid Items!'}, status=status.HTTP_400_BAD_REQUEST)


class SupplierPOViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    serializer_class = SupplierPurchaseOrderSerializer
    permission_classes = (IsAuthenticated,)
    queryset = PurchaseOrder.objects.all()
    filter_backends = (filters.SearchFilter,filters.OrderingFilter,)
    search_fields = ('purchase_order_number','quotation__inquiry__material_requisition__customer__name',)
    ordering = ('-created_at')

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        inquiry_id = self.request.query_params.get('inquiry_id')
        company = Company.objects.filter(organization_id=organization_id, type=CompanyType.SUPPLIER).first()
        if company:
            queryset = queryset.filter(supplier_id=company.id)
            if inquiry_id:
                queryset = queryset.filter(quotation__inquiry_id=inquiry_id)
        else:
            queryset = queryset.none()
        return queryset


class POSupplierListAPIView(views.APIView):
    serializer_class = PriceComaprisionSupplierSerializer
    permission_classes = (IsAuthenticated,)
    queryset = PurchaseOrder.objects.all()

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        queryset = self.queryset.filter(
            quotation__inquiry__project__organization_id=organization_id
        ).values_list('supplier_id', flat=True)
        suppliers = Company.objects.filter(id__in=list(set(queryset)))
        suppliers_data = self.serializer_class(suppliers, many=True).data
        return Response({'results': suppliers_data}, status=status.HTTP_200_OK)

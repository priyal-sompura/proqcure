from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Sum, FloatField, F, IntegerField, Q
from rest_framework import serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from qpms.models import PurchaseOrder, PurchaseOrderItem, DeliveryOrderItem


class DashboardPurchaseOrderSeriallizer(serializers.ModelSerializer):
    total_purchase_order_issued =serializers.SerializerMethodField()
    total_value_of_purchase_order_issued = serializers.SerializerMethodField()
    total_received_items = serializers.SerializerMethodField() 
    total_value_of_received_items = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrder
        fields = (
            'purchase_order_number', 'total_purchase_order_issued', 'total_value_of_purchase_order_issued',
            'total_received_items', 'total_value_of_received_items',
        )

    def get_total_purchase_order_issued(self, obj):
        return obj.purchase_order_item.all().count()

    def get_total_value_of_purchase_order_issued(self, obj):
        total_value = obj.purchase_order_item.all().aggregate(
                total_value=Sum(F('po_qty') * F('unit_price'), output_field=FloatField())
            )['total_value'] or 0
        return total_value

    def get_total_value_of_received_items(self, obj):
        total_po_items = obj.purchase_order_item.all()
        count = 0
        for item in total_po_items:
            total_do_items = item.purchase_order_item_delivery_order_items.all().aggregate(
                total_do_items=Sum(F('delivery_order_qty'), output_field=FloatField())
            )['total_do_items'] or 0
            if total_do_items and total_do_items == item.po_qty:
                count += 1
        per = (count / total_po_items.count()) * 100 if total_po_items and count else 0
        return f'{per} %'

    def get_total_received_items(self, obj):
        total_po_items = obj.purchase_order_item.all()
        value = 0
        for item in total_po_items:
            value += item.purchase_order_item_delivery_order_items.all().aggregate(
                total_do_items=Sum(F('delivery_order_qty') * item.unit_price, output_field=FloatField())
            )['total_do_items'] or 0
        return value


class DashboardPurchaseOrderAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        supplier_id = request.query_params.get('supplier_id')
        project_id = request.query_params.get('project_id')

        if not organization_id:
            return Response({"detail": "Organization ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        purchase_order = PurchaseOrder.objects.filter(
            quotation__inquiry__material_requisition__customer__organization_id=organization_id,
        )

        if supplier_id:
            purchase_order = purchase_order.filter(supplier_id=supplier_id)
        if project_id:
            purchase_order = purchase_order.filter(quotation__inquiry__project_id=project_id)

        serializer = DashboardPurchaseOrderSeriallizer(purchase_order, many=True)

        return Response({'result':serializer.data}, status=status.HTTP_200_OK)

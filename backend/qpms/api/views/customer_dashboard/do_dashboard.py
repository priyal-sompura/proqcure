from datetime import datetime
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated

from qpms.models import DeliveryItemStatus, DeliveryOrderItem

class DashboardDeliveryOrderSerializer(serializers.ModelSerializer):
    do_status = serializers.SerializerMethodField()
    product_name = serializers.ReadOnlyField(source='purchase_order_item.quotation_item.inquiry_item.material_requisition_items.boq_item.product_name')
    product_description = serializers.ReadOnlyField(source='purchase_order_item.quotation_item.inquiry_item.material_requisition_items.boq_item.product_description')
    sku = serializers.ReadOnlyField(source='purchase_order_item.quotation_item.inquiry_item.material_requisition_items.boq_item.part_no')
    supplier_name = serializers.ReadOnlyField(source='purchase_order_item.purchase_order.supplier.name')
    purchase_order_date = serializers.ReadOnlyField(source='purchase_order_item.purchase_order.purchase_order_date')
    due_date = serializers.ReadOnlyField(source='purchase_order_item.due_date')


    class Meta:
        model = DeliveryOrderItem
        fields = ('supplier_name','due_date','purchase_order_date','do_status', 'product_name', 'product_description', 'sku',)

    def get_do_status(self, obj):
        return DeliveryItemStatus(obj.status).label


class DashboardDeliveryOrderAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        project_id = request.query_params.get('project_id')
        mr_id = self.request.query_params.get('mr_id')

        if not organization_id:
            return Response({"detail": "Organization ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        delivery_orders = DeliveryOrderItem.objects.filter(
            delivery_order__purchase_order__quotation__inquiry__project__organization_id=organization_id,
            purchase_order_item__due_date=datetime.now().date()
        )

        if project_id:
            delivery_orders = delivery_orders.filter(purchase_order_item__quotation_item__inquiry_item__inquiry__project_id=project_id)
        if mr_id :
            delivery_orders = delivery_orders.filter(purchase_order_item__quotation_item__inquiry_item__material_requisition_items__material_requisition_id=mr_id)

        serializer = DashboardDeliveryOrderSerializer(delivery_orders, many=True)

        return Response({'result': serializer.data}, status=status.HTTP_200_OK)

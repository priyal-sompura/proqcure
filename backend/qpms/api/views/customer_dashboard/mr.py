from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Sum, FloatField, F,IntegerField
from rest_framework import serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated,AllowAny

from qpms.models import MaterialRequisition,InquiryItem, DeliveryOrderItem, DeliveryItemStatus, PurchaseOrder, PurchaseOrderItem

class MRDashboardSerializer(serializers.ModelSerializer):
    mr_completion_rate = serializers.SerializerMethodField()
    po_status=serializers.SerializerMethodField()
    delayed_items_count = serializers.SerializerMethodField()
    on_time_completion_rate = serializers.SerializerMethodField()

    class Meta:
        model = MaterialRequisition
        fields = ('mr_number','mr_completion_rate', 'po_status', 'delayed_items_count', 'on_time_completion_rate')

    def get_mr_completion_rate(self, obj):
        material_requisitions_items = obj.material_requisitions_items.all()
        matching_count = 0
        for mr_item in material_requisitions_items:
            inquiry_items_count = InquiryItem.objects.filter(material_requisition_items_id=mr_item.id).aggregate(
                total_qty=Sum('inq_qty')
            )['total_qty']
            if inquiry_items_count and inquiry_items_count == mr_item.mr_qty:
                matching_count += 1
        return f'{matching_count}/{obj.material_requisitions_items.all().count()}' if obj.material_requisitions_items.all().count() else '0/0'

    def get_po_status(self, obj):
        for mr_item in obj.material_requisitions_items.all():
            total_po_qty = PurchaseOrderItem.objects.filter(
                quotation_item__inquiry_item__material_requisition_items_id=mr_item.id
            ).aggregate(total_qty=Sum('po_qty'))['total_qty']
            if total_po_qty and total_po_qty == mr_item.mr_qty:
                return 'Completed'
            elif total_po_qty:
                return 'In Progress'
            else:
                return 'Pending'

    def get_delayed_items_count(self, obj):
        delayed_items = obj.material_requisitions_items.all().exclude(
            id__in=DeliveryOrderItem.objects.filter(
                status=DeliveryItemStatus.NOT_DELIVERED,
                purchase_order_item__quotation_item__inquiry_item__material_requisition_items_id=obj.id
            ).values_list('purchase_order_item__quotation_item__inquiry_item__material_requisition_items_id', flat=True)
        ).count()
        return delayed_items

    def get_on_time_completion_rate(self, obj):
        total_items = obj.material_requisitions_items.count()
        delayed_items = self.get_delayed_items_count(obj)
        on_time_items = total_items - delayed_items
        return f'{(on_time_items / total_items * 100) if total_items > 0 else 0:.2f} %'


class MRDashboardAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        project_id = request.query_params.get('project_id')

        if not organization_id:
            return Response({"detail": "Organization ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        mr_queryset = MaterialRequisition.objects.filter(customer__organization_id=organization_id)
        if project_id:
            mr_queryset = mr_queryset.filter(boq__project_id=project_id)

        serializer = MRDashboardSerializer(mr_queryset, many=True)

        return Response({'result': serializer.data}, status=status.HTTP_200_OK)

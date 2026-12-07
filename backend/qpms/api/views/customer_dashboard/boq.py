from datetime import datetime
from django.db.models import Sum, FloatField, F
from rest_framework import serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from qpms.models import BOQ, MaterialRequisitionItems, DeliveryOrderItem, DeliveryItemStatus


class BOQDashboardSerializer(serializers.ModelSerializer):
    boq_items_count = serializers.SerializerMethodField()
    boq_completion = serializers.SerializerMethodField()
    boq_budget = serializers.SerializerMethodField()
    mr_budget = serializers.SerializerMethodField()
    delayed_items_count = serializers.SerializerMethodField()
    on_time_completion_rate = serializers.SerializerMethodField()

    class Meta:
        model = BOQ
        fields = ('boq_items_count', 'boq_completion', 'boq_budget', 'mr_budget', 'delayed_items_count', 'on_time_completion_rate',)

    def get_boq_items_count(self, obj):
        return obj.boq_items.all().count()

    def get_boq_completion(self, obj):
        boq_items = obj.boq_items.all()
        matching_count = 0
        for boq_item in boq_items:
            mr_items_count = MaterialRequisitionItems.objects.filter(boq_item_id=boq_item.id).aggregate(
                total_qty=Sum('mr_qty')
            )['total_qty']
            if mr_items_count and mr_items_count == boq_item.boq_qty:
                matching_count += 1
        return matching_count

    def get_boq_budget(self, obj):
        return obj.boq_items.aggregate(
            total_cost=Sum(F('boq_qty') * F('price'), output_field=FloatField())
        )['total_cost'] or 0

    def get_mr_budget(self, obj):
        boq_items = obj.boq_items.all()
        total_cost = 0
        for boq_item in boq_items:
            total_cost += MaterialRequisitionItems.objects.filter(boq_item_id=boq_item.id).aggregate(
                total_cost=Sum(F('mr_qty') * boq_item.price, output_field=FloatField())
            )['total_cost'] or 0
        return total_cost

    def get_delayed_items_count(self, obj):
        delayed_items = obj.boq_items.all().exclude(
            id__in=DeliveryOrderItem.objects.filter(
                status=DeliveryItemStatus.NOT_DELIVERED,
                purchase_order_item__due_date__lte=datetime.now().date(),
                purchase_order_item__quotation_item__inquiry_item__material_requisition_items__boq_item__boq_id=obj.id
            ).values_list('purchase_order_item__quotation_item__inquiry_item__material_requisition_items__boq_item_id', flat=True)
        ).count()
        return delayed_items

    def get_on_time_completion_rate(self, obj):
        total_items = obj.boq_items.count()
        delayed_items = self.get_delayed_items_count(obj)
        on_time_items = total_items - delayed_items
        return f'{(on_time_items / total_items * 100) if total_items > 0 else 0:.2f} %'


class BOQDashboardAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        project_id = request.query_params.get('project_id')

        if not organization_id:
            return Response({"detail": "Organization ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        boq_queryset = BOQ.objects.filter(customer__organization_id=organization_id)
        if project_id:
            boq_queryset = boq_queryset.filter(project_id=project_id)

        serializer = BOQDashboardSerializer(boq_queryset, many=True)

        boq_items_count = 0
        boq_completion_count = 0
        total_boq_budget = 0
        total_mr_budget = 0
        delayed_items_count = 0
        on_time_completion_rate_sum = 0

        for item in serializer.data:
            boq_items_count += item['boq_items_count']
            boq_completion_count += item['boq_completion']
            total_boq_budget += item['boq_budget']
            total_mr_budget += item['mr_budget']
            delayed_items_count += item['delayed_items_count']
            on_time_completion_rate_sum += float(item['on_time_completion_rate'].replace('%', '').strip())

        total_boqs = len(serializer.data)
        on_time_completion_rate = on_time_completion_rate_sum / total_boqs if total_boqs > 0 else 0

        response = {
            'boq_completion_rate': f'{boq_completion_count}/{boq_items_count}' if boq_items_count > 0 else '0/0',
            'budget_utilization': f'{total_mr_budget}/{total_boq_budget}' if total_boq_budget > 0 else '0/0',
            'delayed_items_count': delayed_items_count,
            'on_time_completion_rate': f'{on_time_completion_rate:.2f} %'
        }

        return Response({'result': response}, status=status.HTTP_200_OK)

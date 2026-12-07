from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Sum, FloatField, F
from rest_framework import serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from qpms.models import Project, Quotation, PurchaseOrder, PurchaseOrderItem


class ProjectSummarySerializer(serializers.ModelSerializer):
    estimated_cost = serializers.SerializerMethodField()
    procured_products = serializers.SerializerMethodField()
    pending_procure_cost = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = ('name', 'estimated_cost', 'procured_products', 'pending_procure_cost',)

    def get_estimated_cost(self, obj):
        return obj.total_estimated_cost if obj.total_estimated_cost else 0

    def get_procured_products(self, obj):
        inquiries = obj.project_inquiry.values_list('id', flat=True)
        quotations = Quotation.objects.filter(inquiry_id__in=inquiries).values_list('id', flat=True)
        po_ids = PurchaseOrder.objects.filter(quotation_id__in=quotations).values_list('id', flat=True)
        procured_products = PurchaseOrderItem.objects.filter(
            purchase_order_id__in=po_ids
        ).aggregate(
            total_cost=Sum(F('po_qty') * F('unit_price'), output_field=FloatField())
        )['total_cost'] or 0
        return procured_products

    def get_pending_procure_cost(self, obj):
        estimated_cost = obj.total_estimated_cost or 0
        procured_products = self.get_procured_products(obj)
        return estimated_cost - procured_products


class ProjectSummaryAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        project_id = request.query_params.get('project_id')

        if not organization_id:
            return Response({"detail": "Organization ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        projects = Project.objects.filter(organization_id=organization_id , parent_project__isnull=True)

        if project_id:
            projects = Project.objects.filter(id=project_id, organization_id=organization_id)

        serializer = ProjectSummarySerializer(projects, many=True)

        data = serializer.data
        response = {
            'total_projects': projects.count(),
            'total_estimated_cost': sum(item['estimated_cost'] for item in data),
            'total_procured_products': sum(item['procured_products'] for item in data),
            'total_cost_of_pending_to_procure': sum(item['pending_procure_cost'] for item in data)
        }

        return Response({'result': response}, status=status.HTTP_200_OK)

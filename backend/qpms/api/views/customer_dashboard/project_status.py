from django.db.models import Sum,F,FloatField
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated

from qpms.models import Project, Quotation, PurchaseOrder, PurchaseOrderItem, BOQItems, BOQ, MaterialRequisitionItems, MaterialRequisition


class ProjectStatusSerializer(serializers.ModelSerializer):
    estimated_cost = serializers.FloatField(source='total_estimated_cost')
    procured_products = serializers.SerializerMethodField()
    boq_cost = serializers.SerializerMethodField()
    mr_cost = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = ('name','code', 'estimated_cost','boq_cost','mr_cost','procured_products',) 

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

    def get_boq_cost(self, obj):
        project_id = obj.id
        boq_ids = BOQ.objects.filter(project_id=project_id).values_list('id', flat=True)
        boq_cost = BOQItems.objects.filter(
            boq_id__in=boq_ids 
        ).aggregate(
            total_cost=Sum(F('boq_qty') * F('price'), output_field=FloatField())
        )['total_cost'] or 0
        return boq_cost

    def get_mr_cost(self,obj):
        project_id = obj.id
        boq_ids = BOQ.objects.filter(project_id=project_id).values_list('id', flat=True)
        mr_ids = MaterialRequisition.objects.filter(boq_id__in=boq_ids).values_list('id', flat=True)
        mr_cost = MaterialRequisitionItems.objects.filter(
            material_requisition_id__in=mr_ids
        ).aggregate(
            total_cost=Sum(F('mr_qty') * F('boq_item__price'), output_field=FloatField())
        )['total_cost'] or 0
        return mr_cost


class ProjectStatusAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        project_id = request.query_params.get('project_id')

        if not organization_id:
            return Response({"detail": "Organization ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        projects = Project.objects.filter(organization_id=organization_id).order_by('-total_estimated_cost')[:5]

        if project_id:
            projects = Project.objects.filter(id=project_id, organization_id=organization_id).order_by('-total_estimated_cost')[:5]

        serializer = ProjectStatusSerializer(projects, many=True)

        transformed_result = {
            "result": [
                {
                    "name": "Project Name",
                    "value": [item["name"] for item in serializer.data]
                },
                {
                    "name": "Project Code",
                    "value": [item["code"] for item in serializer.data]
                },
                {
                    "name": "Estimated Cost",
                    "value": [item["estimated_cost"] for item in serializer.data]
                },
                {
                    "name": "BOQ Cost",
                    "value": [item["boq_cost"] for item in serializer.data]
                },
                {
                    "name": "MR Cost",
                    "value": [item["mr_cost"] for item in serializer.data]
                },
                {
                    "name": "Procured Products",
                    "value": [item["procured_products"] for item in serializer.data]
                }
            ]
        }

        return Response(transformed_result, status=status.HTTP_200_OK)

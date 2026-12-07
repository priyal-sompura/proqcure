from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Sum, FloatField, F, IntegerField, Q
from rest_framework import serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from qpms.models import Invoice


class InvoiceStatusAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        supplier_id = request.query_params.get('supplier_id')
        project_id = request.query_params.get('project_id')
        mr_id = request.query_params.get('mr_id')

        if not organization_id:
            return Response({"detail": "Organization ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        invoices = Invoice.objects.filter(
            purchase_order__quotation__inquiry__material_requisition__customer__organization_id=organization_id,
            due_date=datetime.now().date()
        )

        if supplier_id:
            invoices = invoices.filter(supplier_id=supplier_id)
        if project_id:
            invoices = invoices.filter(purchase_order__quotation__inquiry__project_id=project_id)
        if mr_id:
            invoices = invoices.filter(purchase_order__quotation__inquiry__material_requisition_id=mr_id)

        response = {
            'total_invoices': invoices.count(),
            'total_values': invoices.aggregate(
                total_value=Sum('amount', output_field=FloatField())
            )['total_value'] or 0
        }

        return Response({'result': response}, status=status.HTTP_200_OK)

from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Sum, FloatField, F,IntegerField
from rest_framework import serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from qpms.models import Inquiry, InquiryItemSupplier

class InquiryDashboardSeralizer(serializers.ModelSerializer):
    inquiries_in_process = serializers.SerializerMethodField()
    inquiry_supplier_count =  serializers.SerializerMethodField()
    quotation_count =  serializers.SerializerMethodField()

    class Meta:
        model = Inquiry
        fields = ('inquiries_in_process', 'inquiry_supplier_count', 'quotation_count')

    def get_inquiries_in_process(self, obj):
        return Inquiry.objects.filter(is_draft=False).count()

    def get_in_process_inquiry(self, obj):
        return Inquiry.objects.filter(is_draft=False).values('inq_number', 'date')

    def get_inquiry_supplier_count(self, obj):
        return InquiryItemSupplier.objects.filter(inquiry_item__in=Inquiry.objects.filter(is_draft=False)).values('supplier').distinct().count()

    def get_quotation_count(self, obj):
        return InquiryItemSupplier.objects.filter(inquiry_item__in=Inquiry.objects.filter(is_draft=False)).count()


class InquiryDashboardAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        project_id = request.query_params.get('project_id')
        mr_id = request.query_params.get('mr_id')

        if not organization_id:
            return Response({"detail": "Organization ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        inquiries = Inquiry.objects.filter(
            material_requisition__customer__organization_id=organization_id,
            is_draft=False
        )

        if project_id:
            inquiries = inquiries.filter(project_id=project_id)
        if mr_id:
            inquiries = inquiries.filter(material_requisition_id=mr_id)

        inquiries_in_process = inquiries.count()
        inquiry_item_ids = inquiries.values_list('inquiry_items__id', flat=True)
        inquiry_supplier_count = InquiryItemSupplier.objects.filter(inquiry_item__id__in=inquiry_item_ids).values('supplier').distinct().count()
        quotation_count = InquiryItemSupplier.objects.filter(inquiry_item__id__in=inquiry_item_ids).count()

        response = {
            'inquiries_in_process': inquiries_in_process,
            'inquiry_supplier_count': inquiry_supplier_count,
            'quotation_count': quotation_count
        }
        return Response({'result': response}, status=status.HTTP_200_OK)

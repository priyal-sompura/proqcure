from operator import itemgetter
from django.db.models import Sum,F,FloatField
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from qpms.models import PurchaseOrderItem, ProQCureProduct, ProQCureCategory


class CategorySpendAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        category_id = request.query_params.get('category_id')

        if not organization_id:
            return Response({"detail": "Organization ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        purchase_order_items = PurchaseOrderItem.objects.filter(
            purchase_order__quotation__inquiry__material_requisition__customer__organization_id=organization_id
        ).annotate(
            part_no=F('quotation_item__inquiry_item__material_requisition_items__boq_item__part_no')
        ).values('part_no').distinct()

        proqcure_products = ProQCureProduct.objects.filter(
            supplier__organization_id=organization_id,
            sku__in=purchase_order_items.values_list('part_no', flat=True)
        ).values('sku', 'category')

        sku_total_amounts = purchase_order_items.values('part_no').annotate(
            total_amount=Sum(F('po_qty') * F('unit_price'), output_field=FloatField())
        )

        category_totals = {}
        # for category_data in proqcure_products.values('category', 'category__name').distinct():
        #     category_name = category_data['category__name']
        #     skus_in_category = proqcure_products.filter(category=category_data['category']).values_list('sku', flat=True)
        #     total_amount_for_category = sum(sku_total_amounts.get(part_no=sku)['total_amount'] for sku in skus_in_category)
        #     category_totals[category_name] = total_amount_for_category

        category_datas = ProQCureCategory.objects.all().values('id', 'name').order_by('-id')
        if category_id:
            category_datas = ProQCureCategory.objects.filter(id=category_id).values('id', 'name')

        for category_data in category_datas:
            category_name = category_data['name']
            skus_in_category = proqcure_products.filter(category=category_data['id']).values_list('sku', flat=True).distinct()
            total_amount = 0
            for sku in skus_in_category:
                for sku_amount in sku_total_amounts.filter(part_no=sku):
                    total_amount += sku_amount['total_amount']
            category_totals[category_name] = total_amount

        top_categories = dict(sorted(category_totals.items(), key=itemgetter(1), reverse=True)[:10])

        return Response({'result': top_categories}, status=status.HTTP_200_OK)

from django.db.models import Sum, F, FloatField
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from qpms.models import PurchaseOrderItem, ProQCureProduct, ProQCureCategory, CompanyType


class CategorySpendSupplierAPIView(APIView):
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
        ).values('part_no', 'purchase_order__supplier__name', 'purchase_order__supplier_id').distinct()

        proqcure_products = ProQCureProduct.objects.filter(
            supplier__organization_id=organization_id,
            supplier__type=CompanyType.CUSTOMER,
            sku__in=purchase_order_items.values_list('part_no', flat=True)
        ).values('sku', 'category')

        sku_total_amounts = purchase_order_items.values('part_no', 'purchase_order__supplier__name', 'purchase_order__supplier_id').annotate(
            total_amount=Sum(F('po_qty') * F('unit_price'), output_field=FloatField())
        )

        category_totals = []
        category_datas = ProQCureCategory.objects.all().values('id', 'name').order_by('-id')
        if category_id:
            category_datas = category_datas.filter(id=category_id)

        for category_data in category_datas:
            category_name = category_data['name']
            category_id = category_data['id']
            skus_in_category = proqcure_products.filter(category=category_id).values_list('sku', flat=True).distinct()

            total_amount = 0
            supplier_totals = {}

            for sku in skus_in_category:
                for sku_amount in sku_total_amounts.filter(part_no=sku):
                    total_amount += sku_amount['total_amount']
                    supplier_id = sku_amount['purchase_order__supplier_id']
                    supplier_name = sku_amount['purchase_order__supplier__name']

                    if supplier_id in supplier_totals:
                        supplier_totals[supplier_id]['supplier_total_amount'] += sku_amount['total_amount']
                    else:
                        supplier_totals[supplier_id] = {
                            'supplier_name': supplier_name,
                            'supplier_total_amount': sku_amount['total_amount']
                        }

            top_suppliers = sorted(supplier_totals.values(), key=lambda x: x['supplier_total_amount'], reverse=True)[:3]
            category_totals.append({
                'category_name': category_name,
                'category_amount': total_amount,
                'top_suppliers': top_suppliers
            })

        top_categories = sorted(category_totals, key=lambda x: x['category_amount'], reverse=True)[:10]

        return Response({'result': top_categories}, status=status.HTTP_200_OK)

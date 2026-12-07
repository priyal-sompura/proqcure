from django.db.models import Sum, FloatField, F
from rest_framework import serializers

from qpms.models import QuotationItemStatus, Quotation, QuotationItem, InquiryItem, QuotationItemsSpecification, QuotationSupplierUOMConversion, PurchaseOrderApprovalSatatus, PurchaseOrderItem
from qpms.serializers.purchase_order import SupplierDetailsPOSerializer, ProjectPOSerializer
from qpms.serializers import InquiryItemSerializer


class QuotationInquiryItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = InquiryItem
        fields = '__all__'


class QuotationItemsSpecificationsSerializer(serializers.ModelSerializer):
    product_specification_name = serializers.ReadOnlyField(source='product_specification.product_specification.name')
    product_specification_value = serializers.ReadOnlyField(source='product_specification.value')

    class Meta:
        model = QuotationItemsSpecification
        fields = ('id', 'quotation_item', 'product_specification_name', 'product_specification_value', 'is_matched', 'comment')


class QuotationItemSerializer(serializers.ModelSerializer):
    quotation_items_specification = serializers.SerializerMethodField()
    product_name = serializers.ReadOnlyField(source='product.name')
    product_description = serializers.ReadOnlyField(source='product.description')
    inq_number =serializers.ReadOnlyField(source='inquiry_item.inquiry.inq_number')
    inq_qty = serializers.ReadOnlyField(source='inquiry_item.inq_qty')
    supplier_uom = serializers.ReadOnlyField(source='product.uom')
    supplier_uom_rate = serializers.SerializerMethodField()
    remaining_qty = serializers.SerializerMethodField()
    inquiry_item_data = serializers.SerializerMethodField()

    class Meta:
        model = QuotationItem
        fields = (
            'id', 'quotation_items_specification', 'inq_number', 'inq_qty', 'product_name', 'product_description', 'uom', 'quotation', 'inquiry_item',
            'product', 'sku', 'unit_price', 'validity_end_date', 'remaining_qty','quotation_qty', 'inquiry_item_data', 'delivery_due_date', 'discount_type',
            'discount_value', 'products_tax_class', 'supplier_uom', 'supplier_uom_rate', 'supplier_quotation_qty',
        )

    def get_remaining_qty(self, obj):
        total_po_qty = obj.po_quotation_item.all().aggregate(total_po_qty=Sum('po_qty'))['total_po_qty'] or 0
        if obj.quotation_qty is None:
            return 0
        remaining_qty = int(obj.quotation_qty) - total_po_qty
        return remaining_qty

    def get_inquiry_item_data(self, obj):
        request = self.context['request']
        return InquiryItemSerializer(obj.inquiry_item, context={'request': request}).data if obj.inquiry_item else []

    def get_quotation_items_specification(self, obj):
        request = self.context['request']
        return QuotationItemsSpecificationsSerializer(
            obj.quotation_items_specification.all().order_by('id'),
            many=True,
            context={'request': request}
        ).data if obj.quotation_items_specification.all() else []

    def get_supplier_uom_rate(self, obj):
        uom_data = QuotationSupplierUOMConversion.objects.filter(
            quotation_id=obj.quotation.id, to_uom=obj.uom if obj and obj.uom else None,
            from_uom=obj.product.uom if obj and obj.product and obj.product.uom else None
        ).first()
        return round((uom_data.to_uom_rate) / (uom_data.from_uom_rate), 2) if uom_data else None


class CustomerQuotationSerializer(serializers.ModelSerializer):
    inq_number = serializers.ReadOnlyField(source='inquiry.inq_number')
    currency_name = serializers.SerializerMethodField()
    project = serializers.SerializerMethodField()
    quotation_items = serializers.SerializerMethodField()
    quotation_status = serializers.SerializerMethodField()
    supplier_details = serializers.SerializerMethodField()

    class Meta:
        model = Quotation
        fields = '__all__'

    def get_currency_name(self, obj):
        if obj.currency:
            return obj.currency.name
        elif obj.supplier.currency:
            return obj.supplier.currency.name
        return None

    def get_project(self, obj):
        return ProjectPOSerializer(obj.inquiry.project).data

    def get_quotation_status(self, obj):
        quotation_item_qty = obj.quotation_items.all().aggregate(total_quotation_qty=Sum('quotation_qty'))['total_quotation_qty'] or 0
        inq_item_ids = obj.quotation_items.values_list('inquiry_item_id', flat=True)
        total_inq_qty = InquiryItem.objects.filter(id__in=inq_item_ids).aggregate(total_inq_qty=Sum('inq_qty'))['total_inq_qty'] or 0

        total_pos = PurchaseOrderItem.objects.filter(
            quotation_item__quotation_id=obj.id,
            quotation_item__inquiry_item_id__in=list(set(inq_item_ids)), purchase_order__approval_status=PurchaseOrderApprovalSatatus.APPROVED
        )
        current_suppliers_po_qty = total_pos.filter(purchase_order__supplier_id=obj.supplier_id).aggregate(total_po_qty=Sum('po_qty'))['total_po_qty'] or 0
        total_po_qty = total_pos.aggregate(total_po_qty=Sum('po_qty'))['total_po_qty'] or 0

        if current_suppliers_po_qty == quotation_item_qty:
            return 'Accepted'

        if total_pos.count() > 0 and current_suppliers_po_qty < quotation_item_qty:
            return 'Partially Accepted'

        if total_pos.count() == 0 or total_po_qty < total_inq_qty:
            return 'Pending'

        if total_po_qty == total_inq_qty and current_suppliers_po_qty == 0:
            return 'Rejected'

        return 'Pending'

    def get_supplier_details(self, obj):
        return SupplierDetailsPOSerializer(obj.supplier).data

    def get_quotation_items(self, obj):
        request = self.context['request']
        return QuotationItemSerializer(
            obj.quotation_items.all().order_by('id'),
            many=True,
            context={'request': request}
        ).data if obj.quotation_items.all() else []


class QuotationSerializer(serializers.ModelSerializer):
    inq_number = serializers.ReadOnlyField(source='inquiry.inq_number')
    customer_name = serializers.ReadOnlyField(source='inquiry.material_requisition.customer.name')
    currency_name = serializers.SerializerMethodField()
    quotation_items = serializers.SerializerMethodField()
    quotation_status = serializers.SerializerMethodField()
    total_po_amount = serializers.SerializerMethodField()
    total_quotation_revision = serializers.SerializerMethodField()

    class Meta:
        model = Quotation
        fields = (
            'id', 'customer_name', 'quotation_date', 'currency_name', 'quotation_status', 'inquiry', 'inq_number', 'supplier', 'quotation_number', 'other_expenses',
            'is_draft', 'terms', 'send_by', 'send_at', 'quotation_items', 'total_quotation_amount', 'total_po_amount', 'created_by', 'updated_by', 'currency',
            'discount', 'remark', 'total_quotation_revision', 'quotation_revision',
        )

    def get_currency_name(self, obj):
        if obj.currency:
            return obj.currency.name
        elif obj.supplier.currency:
            return obj.supplier.currency.name
        return None

    def get_quotation_status(self, obj):
        quotation_item_qty = obj.quotation_items.all().aggregate(total_quotation_qty=Sum('quotation_qty'))['total_quotation_qty'] or 0
        inq_item_ids = obj.quotation_items.values_list('inquiry_item_id', flat=True)
        total_inq_qty = InquiryItem.objects.filter(id__in=inq_item_ids).aggregate(total_inq_qty=Sum('inq_qty'))['total_inq_qty'] or 0

        total_pos = PurchaseOrderItem.objects.filter(
            quotation_item__quotation_id=obj.id,
            quotation_item__inquiry_item_id__in=list(set(inq_item_ids)), purchase_order__approval_status=PurchaseOrderApprovalSatatus.APPROVED
        )
        current_suppliers_po_qty = total_pos.filter(purchase_order__supplier_id=obj.supplier_id).aggregate(total_po_qty=Sum('po_qty'))['total_po_qty'] or 0
        total_po_qty = total_pos.aggregate(total_po_qty=Sum('po_qty'))['total_po_qty'] or 0

        if current_suppliers_po_qty == quotation_item_qty:
            return 'Accepted'

        if total_pos.count() > 0 and current_suppliers_po_qty < quotation_item_qty:
            return 'Partially Accepted'

        if total_pos.count() == 0 or total_po_qty < total_inq_qty:
            return 'Under Review'

        if total_po_qty == total_inq_qty and current_suppliers_po_qty == 0:
            return 'Rejected'

        return 'Under Review'

    def get_total_po_amount(self, obj):
        if obj.po_quotation.all().exists():
            total_po_amount = obj.po_quotation.all().filter(
                approval_status=PurchaseOrderApprovalSatatus.APPROVED, is_draft=False
            ).aggregate(total_po_amount=Sum('purchase_order_amount'))['total_po_amount'] or 0
            return total_po_amount
        return 0

    def get_quotation_items(self, obj):
        request = self.context['request']
        return QuotationItemSerializer(
            obj.quotation_items.all().order_by('id'),
            many=True,
            context={'request': request}
        ).data if obj.quotation_items.all() else []

    def get_total_quotation_revision(self, obj):
        quotation_revision = Quotation.objects.filter(
            supplier_id=obj.supplier_id, quotation_number=obj.quotation_number
        ).order_by('-quotation_revision').first()
        if quotation_revision:
            return quotation_revision.quotation_revision
        return 0

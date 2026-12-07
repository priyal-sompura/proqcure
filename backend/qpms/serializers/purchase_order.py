from django.db.models import Sum, F
from rest_framework import serializers

from qpms.models import (
    PurchaseOrder, PurchaseOrderItem, InquiryItem, Quotation, QuotationItem, BOQItems, Project, BOQItemsSpecification, Company, DeliveryItemStatus,
    CompanyType, DiscountChoices, DeliveryOrder, Invoice
)
from qpms.serializers import WorkAddressSerializer


class SupplierDetailsPOSerializer(serializers.ModelSerializer):
    currency_name = serializers.ReadOnlyField(source='currency.name')
    billing_address_data = serializers.SerializerMethodField()
    business_address_data = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = ('id', 'name', 'currency_name', 'billing_address_data', 'business_address_data', 'phone_number', 'email',)

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        if 'exclude_id' in self.context and self.context['exclude_id']:
            representation.pop('id', None)
        return representation

    def get_billing_address_data(self, obj):
        return WorkAddressSerializer(obj.billing_address).data if obj.billing_address else None

    def get_business_address_data(self, obj):
        return WorkAddressSerializer(obj.business_address).data if obj.business_address else None


class ProductPOSerializer(serializers.ModelSerializer):
    product_specification_data = serializers.SerializerMethodField()

    class Meta:
        model = BOQItems
        fields = ('part_no', 'product_name', 'product_description', 'product_specification_data', 'uom',)

    def get_product_specification_data(self, obj):
        if obj.boqitems_specifications.all():
            return BOQItemsSpecificationPOSerializer(obj.boqitems_specifications.all(), many=True).data
        return None


class InquiryItemsforPOSerializer(serializers.ModelSerializer):
    product = serializers.SerializerMethodField()
    project = serializers.SerializerMethodField()
    inq_number = serializers.ReadOnlyField(source='inquiry.inq_number')
    inq_date = serializers.ReadOnlyField(source='inquiry.date')

    class Meta:
        model = InquiryItem
        fields = ('id', 'inq_qty', 'inq_number','inq_date', 'product', 'project',)

    def get_product(self, obj):
        return ProductPOSerializer(obj.material_requisition_items.boq_item).data

    def get_project(self, obj):
        return ProjectPOSerializer(obj.inquiry.project).data


class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    discount_type = serializers.ReadOnlyField(source='quotation_item.discount_type')
    discount_value = serializers.ReadOnlyField(source='quotation_item.discount_value')
    product = serializers.SerializerMethodField()
    products_tax_class = serializers.SerializerMethodField()
    do_qty = serializers.SerializerMethodField()
    inv_qty = serializers.SerializerMethodField()
    remaining_qty = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrderItem
        fields = (
            'id', 'po_qty', 'quotation_qty', 'unit_price', 'due_date', 'product','remaining_qty', 'products_tax_class', 'discount_type', 'do_qty', 'inv_qty', 'discount_value',
        )

    def get_product(self, obj):
        return ProductPOSerializer(obj.quotation_item.inquiry_item.material_requisition_items.boq_item).data

    def get_products_tax_class(self, obj):
        return obj.quotation_item.products_tax_class if obj.quotation_item and obj.quotation_item.products_tax_class else None

    def get_do_qty(self, obj):
        delivery_orders = DeliveryOrder.objects.filter(purchase_order__purchase_order_item=obj)
        total_do_qty = delivery_orders.aggregate(total_do_qty=Sum('delivery_order_item__delivery_order_qty'))['total_do_qty']
        return total_do_qty if total_do_qty is not None else 0

    def get_inv_qty(self, obj):
        invoices = Invoice.objects.filter(delivery_order__purchase_order__purchase_order_item=obj)
        total_invoice_qty = invoices.aggregate(total_invoice_qty=Sum('invoice_item__invoice_qty'))['total_invoice_qty']
        return total_invoice_qty if total_invoice_qty is not None else 0

    def get_remaining_qty(self, obj):
        total_delivery_order_qty = obj.purchase_order_item_delivery_order_items.all().aggregate(total_delivery_order_qty=Sum('delivery_order_qty'))['total_delivery_order_qty'] or 0
        if obj.po_qty is None:
            return 0
        remaining_qty = int(obj.po_qty) - total_delivery_order_qty
        return remaining_qty


class PurchaseOrderSerializer(serializers.ModelSerializer):
    mr_number = serializers.ReadOnlyField(source='quotation.inquiry.material_requisition.mr_number')
    quotation_number = serializers.ReadOnlyField(source='quotation.quotation_number')
    supplier_data = serializers.SerializerMethodField()
    purchase_order_items = serializers.SerializerMethodField()
    project = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrder
        fields = '__all__'

    def get_supplier_data(self, obj):
        return SupplierDetailsPOSerializer(obj.supplier).data

    def get_purchase_order_items(self, obj):
        return PurchaseOrderItemSerializer(obj.purchase_order_item.all(), many=True).data if obj.purchase_order_item else None

    def get_project(self, obj):
        return ProjectPOSerializer(obj.quotation.inquiry.project).data


class SupplierPurchaseOrderItemSerializer(serializers.ModelSerializer):
    discount_type = serializers.ReadOnlyField(source='quotation_item.discount_type')
    discount_value = serializers.ReadOnlyField(source='quotation_item.discount_value')
    quotation_qty = serializers.ReadOnlyField(source='quotation_item.quotation_qty')
    product = serializers.SerializerMethodField()
    products_tax_class = serializers.SerializerMethodField()
    do_qty = serializers.SerializerMethodField()
    do_status = serializers.SerializerMethodField()
    remaining_qty = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrderItem
        fields = (
            'id', 'po_qty', 'quotation_qty', 'unit_price', 'due_date', 'product', 'products_tax_class', 'discount_type', 'discount_value',
            'do_qty', 'do_status', 'remaining_qty', 'quotation_qty',
        )

    def get_product(self, obj):
        return ProductPOSerializer(obj.quotation_item.inquiry_item.material_requisition_items.boq_item).data

    def get_products_tax_class(self, obj):
        return obj.quotation_item.products_tax_class if obj.quotation_item and obj.quotation_item.products_tax_class else None

    def get_do_qty(self, obj):
        total_delivery_order_qty = obj.purchase_order_item_delivery_order_items.all().aggregate(total_delivery_order_qty=Sum('delivery_order_qty'))['total_delivery_order_qty'] or 0
        return total_delivery_order_qty

    def get_do_status(self, obj):
        total_delivery_order_qty = obj.purchase_order_item_delivery_order_items.all().filter(
            status=DeliveryItemStatus.DELIVERED
        ).aggregate(
            total_delivery_order_qty=Sum('delivery_order_qty')
        )['total_delivery_order_qty'] or 0

        po_qty = obj.po_qty
        if po_qty == total_delivery_order_qty:
            return 'Delivered'

        if total_delivery_order_qty == 0:
            return 'Pending'

        return 'Partly Delivered'

    def get_remaining_qty(self, obj):
        request = self.context.get('request', None)
        organization_id = request.query_params.get('organization_id')
        company = Company.objects.filter(organization_id=organization_id, type=CompanyType.SUPPLIER).first() or None
        total_delivery_order_qty = obj.purchase_order_item_delivery_order_items.all().filter(
            delivery_order__supplier_id=company.id
        ).aggregate(total_delivery_order_qty=Sum('delivery_order_qty'))['total_delivery_order_qty'] or 0
        if obj.po_qty is None:
            return 0
        remaining_qty = int(obj.po_qty) - total_delivery_order_qty
        return remaining_qty


class SupplierPurchaseOrderSerializer(serializers.ModelSerializer):
    quotation_number = serializers.ReadOnlyField(source='quotation.quotation_number')
    discount = serializers.ReadOnlyField(source='quotation.discount')
    customer_details = serializers.SerializerMethodField()
    purchase_order_items = serializers.SerializerMethodField()
    project = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrder
        fields = (
            'id', 'purchase_order_number', 'purchase_order_date', 'terms', 'is_draft', 'customer_details', 'purchase_order_items', 'purchase_order_amount',
            'quotation_number', 'project', 'attachement', 'approval_status', 'remark', 'notes', 'discount', 'other_expenses', 'quotation_id'
        )

    def get_customer_details(self, obj):
        return SupplierDetailsPOSerializer(obj.quotation.inquiry.material_requisition.customer, context={'exclude_id': True}).data

    def get_purchase_order_items(self, obj):
        request = self.context.get('request', None)
        return SupplierPurchaseOrderItemSerializer(obj.purchase_order_item.all(), context={'request': request}, many=True).data

    def get_project(self, obj):
        return ProjectPOSerializer(obj.quotation.inquiry.project).data


class BOQItemsSpecificationPOSerializer(serializers.ModelSerializer):
    name = serializers.ReadOnlyField(source='product_specification.name')

    class Meta:
        model = BOQItemsSpecification
        fields = ('name', 'value',)


class ProjectPOSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = ('id', 'name', 'details', 'code',)


class QuotationItemsforPOSerializer(serializers.ModelSerializer):
    inquiry_item_data = serializers.SerializerMethodField()

    class Meta:
        model = QuotationItem
        fields = (
            'id', 'quotation_qty', 'inquiry_item_data', 'unit_price', 'products_tax_class', 'delivery_due_date', 'validity_end_date',
            'sku', 'uom', 'discount_type', 'discount_value',
        )

    def get_inquiry_item_data(self, obj):
        return InquiryItemsforPOSerializer(obj.inquiry_item).data


class InquiryPurchaseOrderSerializer(serializers.ModelSerializer):
    quotation_item_data = serializers.SerializerMethodField()
    supplier_data = serializers.SerializerMethodField()
    currency_name = serializers.SerializerMethodField()

    class Meta:
        model = Quotation
        fields = (
            'id', 'quotation_number', 'quotation_date', 'terms', 'other_expenses', 'remark', 'quotation_item_data', 'supplier_data',
            'discount', 'currency_name', 'total_quotation_amount',
        )

    def get_quotation_item_data(self, obj):
        inquiry_items_ids = self.context.get('inquiry_items_ids')
        return QuotationItemsforPOSerializer(obj.quotation_items.all().filter(inquiry_item_id__in=inquiry_items_ids), many=True).data

    def get_supplier_data(self, obj):
        if obj.supplier:
            return SupplierDetailsPOSerializer(obj.supplier).data

    def get_currency_name(self, obj):
        return obj.currency.name if obj.currency and obj.currency.name else None


class PurchaseOrderItemDetailSerializer(serializers.ModelSerializer):
    quotation_qty = serializers.ReadOnlyField(source='quotation_item.quotation_qty')
    discount_type = serializers.ReadOnlyField(source='quotation_item.discount_type')
    discount_value = serializers.ReadOnlyField(source='quotation_item.discount_value')
    inquiry_item_data = serializers.SerializerMethodField()
    products_tax_class = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrderItem
        fields = (
            'id', 'po_qty', 'quotation_qty', 'unit_price', 'due_date', 'inquiry_item_data', 'quotation_item', 'products_tax_class', 'discount_type',
            'discount_value',
        )

    def get_inquiry_item_data(self, obj):
        return InquiryItemsforPOSerializer(obj.quotation_item.inquiry_item).data

    def get_products_tax_class(self, obj):
        return obj.quotation_item.products_tax_class if obj.quotation_item and obj.quotation_item.products_tax_class else None


class PurchaseOrderDetailSerializer(serializers.ModelSerializer):
    quotation = serializers.ReadOnlyField(source='quotation.id')
    quotation_number = serializers.ReadOnlyField(source='quotation.quotation_number')
    quotation_date = serializers.ReadOnlyField(source='quotation.quotation_date')
    purchase_order_remark = serializers.ReadOnlyField(source='remark')
    remark = serializers.ReadOnlyField(source='quotation.remark')
    purchase_order_terms = serializers.ReadOnlyField(source='terms')
    terms = serializers.ReadOnlyField(source='quotation.terms')
    discount = serializers.ReadOnlyField(source='quotation.discount')
    currency_name = serializers.ReadOnlyField(source='quotation.currency.name')
    quotation_item_data = serializers.SerializerMethodField()
    supplier_data = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrder
        fields = (
            'id', 'quotation', 'purchase_order_number', 'purchase_order_date', 'purchase_order_terms', 'quotation_number', 'quotation_date', 'is_draft',
            'terms', 'quotation_item_data', 'purchase_order_amount', 'supplier_data', 'approval_status', 'discount', 'purchase_order_remark', 'remark',
            'other_expenses', 'notes', 'currency_name', 'attachement',
        )

    def get_quotation_item_data(self, obj):
        return PurchaseOrderItemDetailSerializer(obj.purchase_order_item.all(), many= True).data if obj.purchase_order_item else None

    def get_supplier_data(self, obj):
        if obj.supplier:
            return SupplierDetailsPOSerializer(obj.supplier).data

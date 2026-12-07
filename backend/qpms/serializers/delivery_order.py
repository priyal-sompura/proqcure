from rest_framework import serializers

from django.db.models import Sum
from qpms.models import DeliveryOrder, DeliveryOrderItem, DeliveryItemStatus, QuotationItem, QuotationItemsSpecification
from qpms.serializers import SupplierDetailsPOSerializer, ProjectPOSerializer


class DeliveryOrderItemSerializer(serializers.ModelSerializer):
    product = serializers.SerializerMethodField()
    delivery_number = serializers.ReadOnlyField(source='delivery_order.delivery_number')
    inq_number = serializers.ReadOnlyField(source='delivery_order.purchase_order.quotation.inquiry.inq_number')
    inq_qty = serializers.ReadOnlyField(source='purchase_order_item.quotation_item.inquiry_item.inq_qty')
    po_qty = serializers.ReadOnlyField(source='purchase_order_item.po_qty')
    invoice_price = serializers.SerializerMethodField()
    products_tax_class = serializers.SerializerMethodField()
    remaining_qty =serializers.SerializerMethodField()
    invoice_qty = serializers.SerializerMethodField()

    class Meta:
        model = DeliveryOrderItem
        fields = '__all__'

    def get_product(self, obj):
        return ProductDOSerializer(obj.purchase_order_item.quotation_item).data

    def get_invoice_price(self, obj):
        return 100

    def get_products_tax_class(self, obj):
        return obj.purchase_order_item.quotation_item.products_tax_class if obj.purchase_order_item.quotation_item and obj.purchase_order_item.quotation_item.products_tax_class else None

    def get_invoice_qty(self, obj):
        total_invoice_qty = obj.delivery_order_item_invoice_item.all().aggregate(total_invoice_qty=Sum('invoice_qty'))['total_invoice_qty']
        return total_invoice_qty if total_invoice_qty else None

    def get_remaining_qty(self, obj):
        total_invoice_qty = obj.delivery_order_item_invoice_item.all().aggregate(total_invoice_qty=Sum('invoice_qty'))['total_invoice_qty'] or 0
        if obj.delivery_order_qty is None:
            return 0
        remaining_qty = int(obj.delivery_order_qty) - total_invoice_qty
        return remaining_qty


class DeliveryOrderSerializer(serializers.ModelSerializer):
    delivery_order_item = DeliveryOrderItemSerializer(read_only=True, many=True)
    purchase_order_number = serializers.ReadOnlyField(source='purchase_order.purchase_order_number')
    purchase_order_date = serializers.ReadOnlyField(source='purchase_order.purchase_order_date')
    delivery_order_status = serializers.SerializerMethodField()
    customer_details = serializers.SerializerMethodField()

    class Meta:
        model = DeliveryOrder
        fields = '__all__'

    def get_delivery_order_status(self, obj):
        delivered_count = obj.delivery_order_item.all().filter(status=DeliveryItemStatus.DELIVERED).count()
        total_count = obj.delivery_order_item.all().count()
        if delivered_count == total_count:
            return "Approved"
        return "Pending"

    def get_customer_details(self, obj):
        return SupplierDetailsPOSerializer(obj.purchase_order.quotation.inquiry.material_requisition.customer, context={'exclude_id': True}).data


class QuotationItemsSpecificationPOSerializer(serializers.ModelSerializer):
    name = serializers.ReadOnlyField(source='product_specification.product_specification.name')
    value = serializers.ReadOnlyField(source='product_specification.value')

    class Meta:
        model = QuotationItemsSpecification
        fields = ('name', 'value', 'is_matched', 'comment',)


class ProductDOSerializer(serializers.ModelSerializer):
    part_no = serializers.ReadOnlyField(source='sku')
    product_name = serializers.ReadOnlyField(source='product.name')
    product_description = serializers.ReadOnlyField(source='product.description')
    product_specification_data = serializers.SerializerMethodField()

    class Meta:
        model = QuotationItem
        fields = (
            'part_no', 'unit_price', 'product_name', 'product_description', 'product_specification_data', 'uom', 'delivery_due_date',
            'validity_end_date',
        )

    def get_product_specification_data(self, obj):
        if obj.quotation_items_specification.all():
            return QuotationItemsSpecificationPOSerializer(obj.quotation_items_specification.all(), many=True).data
        return None


class CustomerDeliveryOrderItemSerializer(serializers.ModelSerializer):
    product = serializers.SerializerMethodField()
    products_tax_class = serializers.SerializerMethodField()

    class Meta:
        model = DeliveryOrderItem
        fields = (
            'id', 'delivery_order_qty', 'purchase_order_qty', 'status', 'product', 'products_tax_class', 'remark',
        )

    def get_product(self, obj):
        return ProductDOSerializer(obj.purchase_order_item.quotation_item).data

    def get_products_tax_class(self, obj):
        return obj.purchase_order_item.quotation_item.products_tax_class if obj.purchase_order_item.quotation_item and obj.purchase_order_item.quotation_item.products_tax_class else None


class CustomerDeliveryOrderSerializer(serializers.ModelSerializer):
    delivery_order_item = serializers.SerializerMethodField()
    supplier_details = serializers.SerializerMethodField()
    delivery_order_status = serializers.SerializerMethodField()
    purchase_order_number = serializers.ReadOnlyField(source='purchase_order.purchase_order_number')
    purchase_order_date = serializers.ReadOnlyField(source='purchase_order.purchase_order_date')
    project = serializers.SerializerMethodField()

    class Meta:
        model = DeliveryOrder
        fields = '__all__'
        
    def get_supplier_details(self, obj):
        return SupplierDetailsPOSerializer(obj.supplier, context={'exclude_id': True}).data

    def get_delivery_order_item(self, obj):
        return CustomerDeliveryOrderItemSerializer(obj.delivery_order_item.all(), many=True).data

    def get_delivery_order_status(self, obj):
        delivered_count = obj.delivery_order_item.all().filter(status=DeliveryItemStatus.DELIVERED).count()
        total_count = obj.delivery_order_item.all().count()
        if delivered_count == total_count:
            return "Delivered"
        if delivered_count == 0:
            return "Not Delivered"
        return "Partially Delivered"

    def get_project(self, obj):
        return ProjectPOSerializer(obj.purchase_order.quotation.inquiry.project).data

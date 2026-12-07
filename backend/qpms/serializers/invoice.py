from rest_framework import serializers

from qpms.models import Invoice, InvoiceItem, DeliveryOrder, DeliveryOrderItem
from qpms.serializers import ProductDOSerializer, SupplierDetailsPOSerializer, ProjectPOSerializer


class InvoiceItemSerializer(serializers.ModelSerializer):
    product = serializers.SerializerMethodField()
    remark = serializers.ReadOnlyField(source='delivery_order_item.remark')
    discount_type = serializers.ReadOnlyField(source='delivery_order_item.purchase_order_item.quotation_item.discount_type')
    discount_value = serializers.ReadOnlyField(source='delivery_order_item.purchase_order_item.quotation_item.discount_value')

    class Meta:
        model = InvoiceItem
        fields = (
            'id', 'delivery_order_item', 'products_tax_class', 'invoice_qty', 'unit_price', 'product', 'discount_type', 'discount_value',
            'remark',
        )

    def get_product(self, obj):
        return ProductDOSerializer(obj.delivery_order_item.purchase_order_item.quotation_item).data


class InvoiceSerializer(serializers.ModelSerializer):
    project = serializers.SerializerMethodField()
    invoice_item =InvoiceItemSerializer(read_only=True,many=True)
    purchase_order_number = serializers.ReadOnlyField(source='purchase_order.purchase_order_number')
    purchase_order_date = serializers.ReadOnlyField(source='purchase_order.purchase_order_date')
    customer_detail = serializers.SerializerMethodField()
    delivery_order_numbers = serializers.SerializerMethodField()

    class Meta:
        model = Invoice
        fields = '__all__'

    def get_project(self, obj):
        return ProjectPOSerializer(obj.purchase_order.quotation.inquiry.project).data

    def get_customer_detail(self, obj):
        return SupplierDetailsPOSerializer(obj.purchase_order.quotation.inquiry.material_requisition.customer).data

    def get_delivery_order_numbers(self, obj):
        return list(set(obj.delivery_order.all().values_list('delivery_number', flat=True))) if obj and obj.delivery_order else None


class DeliveryOrderListforInvoiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeliveryOrder
        fields = ('id', 'delivery_number', 'delivery_date',)


class DeliveryOrderItemsInvoiceSerializer(serializers.ModelSerializer):
    product = serializers.SerializerMethodField()
    products_tax_class = serializers.SerializerMethodField()
    discount_type = serializers.SerializerMethodField()
    discount_value = serializers.SerializerMethodField()
    delivery_number = serializers.ReadOnlyField(source='delivery_order.delivery_number')
    delivery_date = serializers.ReadOnlyField(source='delivery_order.delivery_date')
    unit_price = serializers.ReadOnlyField(source='purchase_order_item.unit_price')

    class Meta:
        model = DeliveryOrderItem
        fields = (
            'id', 'delivery_order_qty', 'purchase_order_qty', 'status', 'product', 'products_tax_class', 'delivery_number',
            'delivery_date', 'unit_price', 'discount_type', 'discount_value',
        )

    def get_product(self, obj):
        return ProductDOSerializer(obj.purchase_order_item.quotation_item).data

    def get_products_tax_class(self, obj):
        return obj.purchase_order_item.quotation_item.products_tax_class if obj.purchase_order_item.quotation_item and obj.purchase_order_item.quotation_item.products_tax_class else None

    def get_discount_type(self, obj):
        return obj.purchase_order_item.quotation_item.discount_type if obj.purchase_order_item.quotation_item and obj.purchase_order_item.quotation_item.discount_type else None

    def get_discount_value(self, obj):
        return obj.purchase_order_item.quotation_item.discount_value if obj.purchase_order_item.quotation_item and obj.purchase_order_item.quotation_item.discount_value else None


class CustomerInvoiceSerializer(serializers.ModelSerializer):
    project = serializers.SerializerMethodField()
    invoice_item =InvoiceItemSerializer(read_only=True,many=True)
    purchase_order_number = serializers.ReadOnlyField(source='purchase_order.purchase_order_number')
    purchase_order_date = serializers.ReadOnlyField(source='purchase_order.purchase_order_date')
    supplier_details = serializers.SerializerMethodField()
    delivery_order_numbers = serializers.SerializerMethodField()

    class Meta:
        model = Invoice
        fields = (
            'id', 'invoice_no', 'invoice_date', 'other_expenses', 'remark', 'amount', 'status', 'purchase_order_number', 'purchase_order_date',
            'invoice_item', 'supplier_details', 'note', 'due_date', 'delivery_order_numbers', 'project', 'discount', 'terms', 'attachement',
        )

    def get_project(self, obj):
        return ProjectPOSerializer(obj.purchase_order.quotation.inquiry.project).data

    def get_supplier_details(self, obj):
        return SupplierDetailsPOSerializer(obj.purchase_order.supplier).data

    def get_delivery_order_numbers(self, obj):
        return list(set(obj.delivery_order.all().values_list('delivery_number', flat=True))) if obj and obj.delivery_order else None

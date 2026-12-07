from rest_framework import serializers

from qpms.models import (
    ProQCureProductSpecifications, ProQCureProduct, ProductVariation, ProductTaxClass, ProductMedia, Company, ImportProduct,
    SupplierUOMConversion, InquiryItem, ProQCureCategory
)


class ProQCureProductSpecificationsSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProQCureProductSpecifications
        fields = '__all__'


class ProductVariationSerializer(serializers.ModelSerializer):
    product_specification_name = serializers.ReadOnlyField(source='product_specification.name')

    class Meta:
        model = ProductVariation
        fields = '__all__'


class ProductTaxClassSerializer(serializers.ModelSerializer):
    tax_class_name = serializers.ReadOnlyField(source='tax_class.name')
    tax_class_type = serializers.ReadOnlyField(source='tax_class.type')

    class Meta:
        model = ProductTaxClass
        fields = ('id', 'tax_class_name', 'tax_class_type', 'value', 'tax_class',)


class ProductMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductMedia
        fields = ('id', 'image',)


class ProQCureProductSerializer(serializers.ModelSerializer):
    products_tax_class = ProductTaxClassSerializer(many=True, read_only=True)
    product_variations = ProductVariationSerializer(many=True, read_only=True)
    product_media = ProductMediaSerializer(many=True, read_only=True)
    assigned_categories = serializers.SerializerMethodField()

    class Meta:
        model = ProQCureProduct
        fields = '__all__'
    
    def get_assigned_categories(self, obj):
        categories = obj.category.all()
        if categories:
            return list(categories.values_list('name', flat=True))
        return None


class ProQCureProductSkuSeriallizer(serializers.ModelSerializer):
    part_no = serializers.ReadOnlyField(source='sku')
    product_name = serializers.ReadOnlyField(source='name')
    product_description = serializers.ReadOnlyField(source='description')
    product_price = serializers.ReadOnlyField(source='price')
    product_variations = ProductVariationSerializer(many=True, read_only=True)
    products_tax_class = ProductTaxClassSerializer(many=True, read_only=True)
    customer_uom_rate = serializers.SerializerMethodField()
    supplier_uom_rate = serializers.SerializerMethodField()

    class Meta:
        model = ProQCureProduct
        fields = (
            'id', 'part_no', 'product_name', 'product_description', 'product_price', 'product_variations', 'uom', 'products_tax_class',
            'discount_type', 'discount_value', 'customer_uom_rate', 'supplier_uom_rate',
        )

    def get_supplier_uom_rate(self, obj):
        inquiry_item_id = self.context.get('inquiry_item_id', None)
        organization_id = self.context.get('organization_id', None)
        inquiry_item = InquiryItem.objects.filter(
            id=inquiry_item_id, inquiry__organization_id=organization_id
        ).first()
        if inquiry_item:
            supplier_uom_rate = SupplierUOMConversion.objects.filter(
                from_uom=obj.uom,
                to_uom=inquiry_item.material_requisition_items.boq_item.uom,
            ).first()
            return supplier_uom_rate.from_uom_rate if supplier_uom_rate and supplier_uom_rate.from_uom_rate else None
        return None

    def get_customer_uom_rate(self, obj):
        inquiry_item_id = self.context.get('inquiry_item_id', None)
        organization_id = self.context.get('organization_id', None)
        inquiry_item = InquiryItem.objects.filter(
            id=inquiry_item_id, inquiry__organization_id=organization_id
        ).first()
        if inquiry_item:
            customer_uom_rate = SupplierUOMConversion.objects.filter(
                from_uom=inquiry_item.material_requisition_items.boq_item.uom,
                to_uom=obj.uom
            ).first()
            return customer_uom_rate.to_uom_rate if customer_uom_rate and customer_uom_rate.to_uom_rate else None
        return None


class SupplierInquiryCustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ('id','name')


class ImportProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImportProduct
        fields = '__all__'

    def validate_product_import_sheet(self, value):
        if not value.name.endswith('.xls') and not value.name.endswith('.xlsx'):
            raise serializers.ValidationError("Only Excel files (.xls or .xlsx) are allowed.")
        return value

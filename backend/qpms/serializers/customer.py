from django.db.models import Sum,F,FloatField
from rest_framework import serializers

from qpms.models import (
    FavouriteSupplierGroup, FavouriteSupplier, BOQ, BOQItems, MaterialRequisition, MaterialRequisitionItems, Inquiry, InquiryItem, InquiryItemSupplier,
    BOQItemsSpecification, Company, CompanyType ,ProQCureProduct, ProductStatusChoices, CustomOnboardingSuppliers, DiscountChoices, Member, DeliveryOrder,
    Invoice
)
from qpms.models.quotation import Quotation, QuotationItem
from qpms.serializers.supplier import ProQCureProductSpecificationsSerializer
from qpms.serializers import WorkAddressSerializer
from qpms.utils.get_all_parent_categories import get_all_parent_categories


class FavouriteSupplierGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = FavouriteSupplierGroup
        fields = '__all__'


class FavouriteSupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = FavouriteSupplier
        fields = '__all__'


class BOQItemsSpecificationSerializer(serializers.ModelSerializer):
    product_specification = ProQCureProductSpecificationsSerializer()

    class Meta:
        model = BOQItemsSpecification
        fields = '__all__'


class BOQItemsSerializer(serializers.ModelSerializer):
    boq_number = serializers.ReadOnlyField(source='boq.boq_number')
    boqitems_specifications = serializers.SerializerMethodField()
    mr_qty = serializers.SerializerMethodField()
    inq_qty = serializers.SerializerMethodField()
    do_qty = serializers.SerializerMethodField()
    inv_qty = serializers.SerializerMethodField()
    remaining_qty = serializers.SerializerMethodField()

    class Meta:
        model = BOQItems
        fields = '__all__'

    def update(self, instance, validated_data):
        instance.boq_qty = validated_data.get('boq_qty', instance.boq_qty)
        instance.save()
        return instance

    def get_boqitems_specifications(self, obj):
        return BOQItemsSpecificationSerializer(obj.boqitems_specifications.all(), many=True).data

    def get_mr_qty(self, obj):
        total_mr_qty = MaterialRequisitionItems.objects.filter(boq_item_id=obj.id).aggregate(total_mr_qty=Sum('mr_qty'))['total_mr_qty']
        return total_mr_qty if total_mr_qty else 0

    def get_inq_qty(self, obj):
        inquiries = Inquiry.objects.filter(material_requisition__boq=obj.boq)
        total_inq_qty = inquiries.aggregate(total_inq_qty=Sum('inquiry_items__inq_qty'))['total_inq_qty']
        return total_inq_qty if total_inq_qty is not None else 0

    def get_do_qty(self, obj):
        delivery_orders = DeliveryOrder.objects.filter(
            purchase_order__quotation__inquiry__material_requisition__boq=obj.boq
        )
        total_do_qty = delivery_orders.aggregate(total_do_qty=Sum('delivery_order_item__delivery_order_qty'))['total_do_qty']
        return total_do_qty if total_do_qty is not None else 0

    def get_inv_qty(self, obj):
        invoices = Invoice.objects.filter(
            delivery_order__purchase_order__quotation__inquiry__material_requisition__boq=obj.boq
        )
        total_invoice_qty = invoices.aggregate(total_invoice_qty=Sum('invoice_item__invoice_qty'))['total_invoice_qty']
        return total_invoice_qty if total_invoice_qty is not None else 0

    def get_remaining_qty(self, obj):
        total_mr_qty = obj.boq_material_requisition_items.all().aggregate(total_mr_qty=Sum('mr_qty'))['total_mr_qty'] or 0
        if obj.boq_qty is None:
            return 0
        remaining_qty = int(obj.boq_qty) - total_mr_qty
        return remaining_qty


class BOQSerializer(serializers.ModelSerializer):
    total_boq_amount =serializers.SerializerMethodField()
    boq_items = serializers.SerializerMethodField()
    project_name = serializers.ReadOnlyField(source='project.name')
    project_code =serializers.ReadOnlyField(source='project.code')
    project_details =serializers.ReadOnlyField(source='project.details')

    class Meta:
        model = BOQ
        fields = '__all__'

    def get_boq_items(self, obj):
        return BOQItemsSerializer(obj.boq_items.all().order_by('id'), many=True).data if obj.boq_items.all() else []

    def get_total_boq_amount(self, obj):
        total_boq_amount = BOQItems.objects.filter(
            boq_id=obj.id 
        ).aggregate(
            total_cost=Sum(F('boq_qty') * F('price'), output_field=FloatField())
        )['total_cost'] or 0
        return total_boq_amount


class MaterialRequisitionItemsSerializer(serializers.ModelSerializer):
    boq_item_data = serializers.SerializerMethodField()
    supplier_list =serializers.SerializerMethodField()
    mr_attachement = serializers.SerializerMethodField()
    boq_attachement = serializers.SerializerMethodField()
    remaining_qty = serializers.SerializerMethodField()
    mr_number = serializers.ReadOnlyField(source='material_requisition.mr_number')

    class Meta:
        model = MaterialRequisitionItems
        fields = '__all__'

    def get_supplier_list(self, obj):
        if 'request' in self.context:
            response = []
            query_params = self.context['request'].query_params
            organization_id = query_params.get('organization_id', None)
            if organization_id:
                sku = obj.boq_item.part_no if obj.boq_item and obj.boq_item.part_no else None
                if sku:
                    product = ProQCureProduct.objects.filter(
                        sku=sku, supplier__organization_id=organization_id
                    ).first()
                    if product and product.category:
                        category_ids = list(product.category.all().values_list('id', flat=True))
                        all_category_ids = get_all_parent_categories(category_ids)
                        supplier_ids = ProQCureProduct.objects.filter(
                            category__id__in=all_category_ids, status=ProductStatusChoices.ACTIVE
                        ).exclude(id=product.id).values_list('supplier_id', flat=True)
                        if product:
                            companies = Company.objects.filter(
                                id__in=list(set(supplier_ids)), type=CompanyType.SUPPLIER
                            ).exclude(organization_id=organization_id)
                            for company in companies:
                                response.append({
                                    "id": company.id,
                                    "name": company.name,
                                    "is_custom_supplier": False
                                })
                custom_suppliers = CustomOnboardingSuppliers.objects.filter(organization_id=organization_id)
                if custom_suppliers:
                    for supplier in custom_suppliers:
                        response.append({
                            "id": supplier.id,
                            "name": supplier.company_name,
                            "is_custom_supplier": True
                        })
                return response
        return None

    def get_boq_item_data(self, obj):
        return BOQItemsSerializer(obj.boq_item).data if obj and obj.boq_item else None

    def get_mr_attachement(self, obj):
        request = self.context.get('request')
        return request.build_absolute_uri(obj.material_requisition.attachement.url) if request and obj.material_requisition and obj.material_requisition.attachement else None

    def get_boq_attachement(self, obj):
        request = self.context.get('request')
        return request.build_absolute_uri(obj.material_requisition.boq.attachement.url) if request and obj.material_requisition.boq and obj.material_requisition.boq.attachement else None

    def get_remaining_qty(self, obj):
        total_inq_qty = obj.material_requisition_items_inquiry_items.all().aggregate(total_inq_qty=Sum('inq_qty'))['total_inq_qty'] or 0
        if obj.mr_qty is None:
            return 0
        remaining_qty = int(obj.mr_qty) - total_inq_qty
        return remaining_qty


class MaterialRequisitionSerializer(serializers.ModelSerializer):
    boq_no = serializers.ReadOnlyField(source='boq.boq_number')
    material_requisitions_items = serializers.SerializerMethodField()
    project_name = serializers.ReadOnlyField(source='boq.project.name')
    project_code =serializers.ReadOnlyField(source='boq.project.code')
    project_details =serializers.ReadOnlyField(source='boq.project.details')

    class Meta:
        model = MaterialRequisition
        fields = '__all__'

    def get_material_requisitions_items(self, obj):
        return MaterialRequisitionItemsSerializer(obj.material_requisitions_items.all().order_by('id'), many=True).data if obj.material_requisitions_items.all() else []


class QuotationItemSerializer(serializers.ModelSerializer):
    supplier_name = serializers.ReadOnlyField(source='quotation.supplier.name')
    supplier = serializers.ReadOnlyField(source='quotation.supplier.id')

    class Meta:
        model = QuotationItem
        fields = ('id', 'selling_price', 'supplier','supplier_name', 'inquiry_item', 'delivery_due_date', 'validity_end_date',)


class InquiryItemSerializer(serializers.ModelSerializer):
    part_no = serializers.ReadOnlyField(source='material_requisition_items.boq_item.part_no')
    product_name = serializers.ReadOnlyField(source='material_requisition_items.boq_item.product_name')
    product_description = serializers.ReadOnlyField(source='material_requisition_items.boq_item.product_description')
    product_size = serializers.ReadOnlyField(source='material_requisition_items.boq_item.product_size')
    uom = serializers.ReadOnlyField(source='material_requisition_items.boq_item.uom')
    price = serializers.ReadOnlyField(source='material_requisition_items.boq_item.price')
    product_specification_data = serializers.SerializerMethodField()
    supplier = serializers.SerializerMethodField()
    custom_supplier = serializers.SerializerMethodField()
    supplier_data = serializers.SerializerMethodField()
    is_disable = serializers.SerializerMethodField()
    # customer_remaining_qty = serializers.SerializerMethodField()
    remaining_qty = serializers.SerializerMethodField()

    class Meta:
        model = InquiryItem
        fields = '__all__'

    def get_product_specification_data(self, obj):
        if obj.material_requisition_items.boq_item and obj.material_requisition_items.boq_item.boqitems_specifications.all():
            return BOQItemsSpecificationSerializer(obj.material_requisition_items.boq_item.boqitems_specifications.all(), many=True).data
        return None

    def get_supplier(self, obj):
        suppliers = obj.inquiry_items_suppliers.all().values_list('supplier', flat=True)
        filtered_suppliers = [supplier for supplier in suppliers if supplier is not None]
        return filtered_suppliers if filtered_suppliers else []

    def get_custom_supplier(self, obj):
        suppliers = obj.inquiry_items_suppliers.all().values_list('custom_supplier_id', flat=True)
        filtered_suppliers = [supplier for supplier in suppliers if supplier is not None]
        return filtered_suppliers if filtered_suppliers else []

    def get_supplier_data(self, obj):
        suppliers = obj.inquiry_items_suppliers.all()
        supplier_names = []
        for supplier in suppliers:
            if supplier.supplier:
                supplier_names.append({'id':supplier.supplier.id, 'supplier': supplier.supplier.name, 'is_custom_supplier': False})
            elif supplier.custom_supplier:
                supplier_names.append({'id': supplier.custom_supplier.id, 'custom_supplier': supplier.custom_supplier.company_name, 'is_custom_supplier': True})
        return supplier_names

    def get_is_disable(self, obj):
        query_params = self.context['request'].query_params
        organization_id = query_params.get('organization_id', None)
        total_quotation_qty = obj.inquiry_item_quotations.all().filter(
            quotation__supplier__organization_id=organization_id
        ).aggregate(total_quotation_qty=Sum('quotation_qty'))['total_quotation_qty'] or 0
        if total_quotation_qty > 0 and total_quotation_qty == obj.inq_qty:
            return True
        return False

    # def get_customer_remaining_qty(self, obj):
    #     total_created_qty = InquiryItem.objects.filter(inquiry_id=obj.inquiry.id).aggregate(total_inq_qty=Sum('inq_qty'))['total_inq_qty'] or 0
    #     if total_created_qty:
    #         return int(obj.mr_qty) - total_created_qty
    #     return None

    def get_remaining_qty(self, obj):
        # from django.db.models import OuterRef, Subquery
        # query_params = self.context['request'].query_params
        # organization_id = query_params.get('organization_id', None)
        # supplier = Company.objects.filter(organization_id=organization_id, type=CompanyType.SUPPLIER).first()

        # latest_revision = Quotation.objects.filter(
        #     inquiry_id=obj.inquiry_id,
        #     supplier_id=OuterRef('supplier_id'),
        #     quotation_number=OuterRef('quotation_number')
        # ).order_by('-quotation_revision').values('quotation_revision')[:1]

        # quotations = Quotation.objects.filter(quotation_revision=latest_revision).values_list('id', flat=True).distinct()

        # inquiry_item_quotations = QuotationItem.objects.filter(quotation_id__in=quotations, inquiry_item_id=obj.id, quotation__supplier_id=supplier.id)

        # total_quotation_qty = inquiry_item_quotations.aggregate(total_quotation_qty=Sum('quotation_qty'))['total_quotation_qty'] or 0
        # if obj.inq_qty is None:
        #     return 0
        # remaining_qty = int(obj.inq_qty) - total_quotation_qty
        return 0


class InquirySerializer(serializers.ModelSerializer):
    project_name = serializers.ReadOnlyField(source='project.name')
    project_description = serializers.ReadOnlyField(source='project.details')
    project_code = serializers.ReadOnlyField(source='project.code')
    mr_number = serializers.ReadOnlyField(source='material_requisition.mr_number')
    customer_name = serializers.SerializerMethodField()
    customer_address = serializers.SerializerMethodField()
    customer_phone_number = serializers.SerializerMethodField()
    customer_email = serializers.SerializerMethodField()
    customer_currency = serializers.SerializerMethodField()
    inquiry_items = serializers.SerializerMethodField()
    quotation_status = serializers.SerializerMethodField()

    class Meta:
        model = Inquiry
        fields = '__all__'

    def get_customer_name(self, obj):
        if obj.material_requisition and obj.material_requisition.customer and obj.material_requisition.customer.name:
            return obj.material_requisition.customer.name
        return None

    def get_customer_address(self, obj):
        if obj.material_requisition and obj.material_requisition.customer and obj.material_requisition.customer.business_address:
            return WorkAddressSerializer(obj.material_requisition.customer.business_address).data
        return None

    def get_customer_phone_number(self, obj):
        if obj.material_requisition and obj.material_requisition.customer and obj.material_requisition.created_by:
            member = Member.objects.filter(
                organization_id=obj.material_requisition.customer.organization_id,
                user_id=obj.material_requisition.created_by_id
            ).first()
            return member.phone_number if member else None
        return None

    def get_customer_email(self, obj):
        if obj.material_requisition and obj.material_requisition.customer and obj.material_requisition.created_by:
            member = Member.objects.filter(
                organization_id=obj.material_requisition.customer.organization_id,
                user_id=obj.material_requisition.created_by_id
            ).first()
            return member.email if member else None
        return None

    def get_customer_currency(self, obj):
        if obj.material_requisition and obj.material_requisition.customer and obj.material_requisition.customer.currency and obj.material_requisition.customer.currency.name:
            return obj.material_requisition.customer.currency.name
        return None

    def get_quotation_status(self, obj):
        # inquiry_items = obj.inquiry_items.all()

        # remaining_qty = 0
        # total_qty = 0

        # for item in inquiry_items:
        #     total_qty += item.inq_qty
        #     remaining_qty += InquiryItemSerializer(item, context=self.context).get_remaining_qty(item)

        # if remaining_qty > 0 and remaining_qty < total_qty:
        #     return "Partially Quoted"
        # elif remaining_qty <= 0:
        #     return "Completed"
        # else:
        return "Pending"

    def get_inquiry_items(self, obj):
        request = self.context['request']
        use_type = request.query_params.get('use_type', None)
        organization_id = request.query_params.get('organization_id', None)
        if use_type and organization_id and use_type == 'supplier-inquiry':
            company = Company.objects.filter(organization_id=organization_id, type=CompanyType.SUPPLIER).first()
            if company:
                inquiry_item_supplier=InquiryItemSupplier.objects.filter(supplier_id=company.id).values_list('inquiry_item_id', flat=True)
                inquiry_items = InquiryItem.objects.filter(inquiry_id=obj.id, id__in=inquiry_item_supplier, inquiry__is_draft=False)
                return InquiryItemSerializer(inquiry_items.order_by('id'), many=True, context={'request': request}).data if obj.inquiry_items.all() else []
        return InquiryItemSerializer(obj.inquiry_items.all().order_by('id'), many=True, context={'request': request}).data if obj.inquiry_items.all() else []


class InquiryItemSupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = InquiryItemSupplier
        fields = '__all__'


class PriceComaprisionSupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ('id', 'name',)


class PriceComaprisionSerializer(serializers.ModelSerializer):
    part_no = serializers.ReadOnlyField(source='material_requisition_items.boq_item.part_no')
    product_name = serializers.ReadOnlyField(source='material_requisition_items.boq_item.product_name')
    product_description = serializers.ReadOnlyField(source='material_requisition_items.boq_item.product_description')
    product_size = serializers.ReadOnlyField(source='material_requisition_items.boq_item.product_size')
    inq_date = serializers.ReadOnlyField(source='inquiry.date')
    inq_number = serializers.ReadOnlyField(source='inquiry.inq_number')
    project_name =serializers.ReadOnlyField(source='inquiry.project.name')
    project_description =serializers.ReadOnlyField(source='inquiry.project.details')
    uom = serializers.ReadOnlyField(source='material_requisition_items.boq_item.uom')
    product_specification_data = serializers.SerializerMethodField()
    quotations = serializers.SerializerMethodField()

    class Meta:
        model = InquiryItem
        fields = (
            'id', 'inq_qty', 'part_no','inq_number','inq_date','product_name','product_description', 'product_size','uom','project_name','project_description','product_specification_data',
            'quotations'
        )

    def get_product_specification_data(self, obj):
        if obj.material_requisition_items.boq_item and obj.material_requisition_items.boq_item.boqitems_specifications.all():
            return BOQItemsSpecificationSerializer(obj.material_requisition_items.boq_item.boqitems_specifications.all().order_by('id'), many=True).data
        return None

    def get_quotations(self, obj):
        from qpms.serializers import QuotationItemsSpecificationsSerializer
        # inquiry_item_quotations = obj.inquiry_item_quotations.all().order_by('id')
        response = []
        from django.db.models import OuterRef, Subquery

        latest_revision = Quotation.objects.filter(
            inquiry_id=obj.inquiry_id,
            supplier_id=OuterRef('supplier_id'),
            quotation_number=OuterRef('quotation_number')
        ).order_by('-quotation_revision').values('quotation_revision')[:1]

        quotations = Quotation.objects.filter(quotation_revision=latest_revision).values_list('id', flat=True).distinct()

        inquiry_item_quotations = QuotationItem.objects.filter(quotation_id__in=quotations, inquiry_item_id=obj.id)
 
        if inquiry_item_quotations:
            for inquiry_item_quotation in inquiry_item_quotations:
                response.append({
                    'id': inquiry_item_quotation.quotation.id,
                    'supplier': inquiry_item_quotation.quotation.supplier.id,
                    'supplier_name': inquiry_item_quotation.quotation.supplier.name,
                    'quotation_number': inquiry_item_quotation.quotation.quotation_number,
                    'quotation_date': inquiry_item_quotation.quotation.quotation_date,
                    'terms': inquiry_item_quotation.quotation.terms,
                    'other_expenses': inquiry_item_quotation.quotation.other_expenses,
                    'discount': inquiry_item_quotation.quotation.discount,
                    'remark': inquiry_item_quotation.quotation.remark,
                    'currency_name': inquiry_item_quotation.quotation.currency.name if inquiry_item_quotation.quotation.currency else None,
                    'currency': inquiry_item_quotation.quotation.currency.id if inquiry_item_quotation.quotation.currency else None,
                    'quotation_qty': inquiry_item_quotation.quotation_qty,
                    'supplier_quotation_qty': inquiry_item_quotation.supplier_quotation_qty,
                    'quotation_uom': inquiry_item_quotation.uom,
                    'unit_price': inquiry_item_quotation.unit_price,
                    'validity_end_date': inquiry_item_quotation.validity_end_date,
                    'delivery_due_date': inquiry_item_quotation.delivery_due_date,
                    'sku': inquiry_item_quotation.sku,
                    'product_name': inquiry_item_quotation.product.name if inquiry_item_quotation and inquiry_item_quotation.product and inquiry_item_quotation.product.name else None,
                    'product_description': inquiry_item_quotation.product.description if inquiry_item_quotation and inquiry_item_quotation.product and inquiry_item_quotation.product.description else None,
                    'products_tax_class': inquiry_item_quotation.products_tax_class,
                    'discount_type': inquiry_item_quotation.discount_type if inquiry_item_quotation.discount_type else DiscountChoices.NO_DISCOUNT,
                    'discount_value': inquiry_item_quotation.discount_value if inquiry_item_quotation.discount_value else None,
                    'quotation_product_specification_data': QuotationItemsSpecificationsSerializer(
                        inquiry_item_quotation.quotation_items_specification.all(), many=True
                    ).data if inquiry_item_quotation and inquiry_item_quotation.quotation_items_specification else None
                })
        return response

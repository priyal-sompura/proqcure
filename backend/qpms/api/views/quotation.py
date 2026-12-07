from django.db import transaction
from rest_framework.exceptions import ValidationError
from rest_framework import mixins, viewsets, status, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from qpms.base.mixins import ModelViewSet
from qpms.models import (
    Quotation, QuotationItem, QuotationItemsSpecification, ProductTaxClass, Company, CompanyType, DiscountChoices, SupplierUOMConversion,
    QuotationSupplierUOMConversion, PurchaseOrder
)
from qpms.serializers import QuotationSerializer, QuotationItemSerializer, ProductTaxClassSerializer ,CustomerQuotationSerializer
from qpms.tasks import send_email_function


class QuotationViewSet(ModelViewSet):
    serializer_class = QuotationSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Quotation.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('quotation_number','inquiry__inq_number','inquiry__material_requisition__customer__name',)
    ordering = ('-created_at',)

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        inquiry_id = self.request.query_params.get('inquiry_id')
        quotation_id = self.request.query_params.get('quotation_id')
        is_revision = self.request.query_params.get('is_revision', False)
        queryset = self.queryset.filter(supplier__organization_id=organization_id)
        if is_revision and quotation_id:
            quotation = queryset.filter(id=quotation_id).first()
            if quotation:
                queryset = queryset.filter(
                    quotation_number=quotation.quotation_number, quotation_revision__gt=1
                ).exclude(id=quotation_id)
                return queryset
        if inquiry_id:
            queryset = queryset.filter(inquiry_id=inquiry_id)
        return queryset.filter(quotation_revision=1)

    def create(self, request, *args, **kwargs):
        organization_id = self.request.query_params.get('organization_id')
        quotation_item_data = request.data.pop('quotation_items', [])
        quotation_uom_conversion_data = request.data.pop('uom_conversions', [])

        company = Company.objects.filter(id=request.data['supplier']).first()

        if not company.currency:
            return Response({'error': "Please add valid currency for your company!", "show": True}, status=status.HTTP_400_BAD_REQUEST)

        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id
        request.data['currency'] = company.currency.id if company else None

        for item in quotation_item_data:
            quotation_qty = item.get('quotation_qty')
            if int(quotation_qty) < 1:
                return Response({'error': "Quotation qty. cannot be 0 or negative.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        existing_quotation = Quotation.objects.filter(
            quotation_number=request.data['quotation_number'],
            supplier_id=request.data['supplier']
        ).order_by('-quotation_revision')
        if existing_quotation.exists():
            if not existing_quotation.first().quotation_revision:
                request.data['quotation_revision'] = int(1)
            else:
                request.data['quotation_revision'] = int(existing_quotation.first().quotation_revision) + 1
        else:
            request.data['quotation_revision'] = int(1)
        if existing_quotation.first():
            if PurchaseOrder.objects.filter(quotation_id=existing_quotation.first().id):
                return Response({'error': "PO is already generated for this quotation.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
 
        with transaction.atomic():
            serializer = self.get_serializer(data=request.data, context={'request': request})
            serializer.is_valid(raise_exception=True)
            serializer.save()
            instance = serializer.instance

            for quotation_item in quotation_item_data:
                quotation_item_specification_data = quotation_item.get('quotation_item_specification', [])
                product_id = quotation_item.get('product')
                quotation_item_tax_data = ProductTaxClassSerializer(
                    ProductTaxClass.objects.filter(product_id=product_id), many=True
                ).data
                quotation_item_instance = QuotationItem(
                    quotation_id=instance.id,
                    inquiry_item_id=quotation_item.get('inquiry_item'),
                    product_id=quotation_item.get('product'),
                    sku=quotation_item.get('sku'),
                    quotation_qty=quotation_item.get('quotation_qty'),
                    supplier_quotation_qty=quotation_item.get('supplier_quotation_qty'),
                    unit_price=quotation_item.get('unit_price'),
                    validity_end_date=quotation_item.get('validity_end_date', None),
                    discount_type=quotation_item.get('discount_type', DiscountChoices.NO_DISCOUNT),
                    discount_value=quotation_item.get('discount_value', None),
                    products_tax_class=quotation_item_tax_data if quotation_item_tax_data else None,
                    delivery_due_date=quotation_item.get('delivery_due_date', None),
                    uom=quotation_item.get('uom', None)
                )
                quotation_item_instance.save()

                quotation_item_specifications = [
                    QuotationItemsSpecification(
                        quotation_item_id=quotation_item_instance.id,
                        product_specification_id=spec.get('product_specification'),
                        is_matched=spec.get('is_matched', False),
                        comment=spec.get('comment', None)
                    )
                    for spec in quotation_item_specification_data
                ]
                QuotationItemsSpecification.objects.bulk_create(quotation_item_specifications)

            create_quotation_supplier_uom_conversion = [
                QuotationSupplierUOMConversion(
                    organization_id=organization_id,
                    quotation_id=instance.id,
                    from_uom=uom_conversion['from_uom'],
                    to_uom=uom_conversion['to_uom'],
                    from_uom_rate=uom_conversion['from_uom_rate'],
                    to_uom_rate=uom_conversion['to_uom_rate']
                )
                for uom_conversion in quotation_uom_conversion_data
            ]

            QuotationSupplierUOMConversion.objects.bulk_create(create_quotation_supplier_uom_conversion)

            create_supplier_uom_conversion = []
            for uom_conversion in quotation_uom_conversion_data:
                existing_supplier_uom_conversion = SupplierUOMConversion.objects.filter(
                    organization_id=organization_id, from_uom=uom_conversion['from_uom'], to_uom=uom_conversion['to_uom']
                ).first()
                if existing_supplier_uom_conversion:
                    existing_supplier_uom_conversion.from_uom_rate = uom_conversion['from_uom_rate']
                    existing_supplier_uom_conversion.to_uom_rate = uom_conversion['to_uom_rate']
                    existing_supplier_uom_conversion.save()
                else:
                    company = Company.objects.filter(organization_id=organization_id, type=CompanyType.SUPPLIER).first()
                    create_supplier_uom_conversion.append(
                        SupplierUOMConversion(
                            organization_id=organization_id,
                            company_id=company.id if company else None,
                            from_uom=uom_conversion['from_uom'],
                            to_uom=uom_conversion['to_uom'],
                            from_uom_rate=uom_conversion['from_uom_rate'],
                            to_uom_rate=uom_conversion['to_uom_rate']
                        )
                    )

            SupplierUOMConversion.objects.bulk_create(create_supplier_uom_conversion)

            emails = [
                serializer.instance.inquiry.created_by.email,
                serializer.instance.inquiry.project.organization.owner.email,
            ]
            quotation_date = serializer.instance.created_at
            q_date = quotation_date.strftime('%Y-%m-%d')
            inq_date = serializer.instance.inquiry.created_at
            i_date = inq_date.strftime('%Y-%m-%d')

            for email in emails:
                context = {
                    'customer_name': serializer.instance.inquiry.material_requisition.customer.name,
                    'quotation_number': serializer.instance.quotation_number,
                    'validity_end_date': q_date,
                    'supplier_name': serializer.instance.supplier.name,
                    'inq_number': serializer.instance.inquiry.inq_number,
                    'date': i_date,
                }
                send_email_function.delay([email], 'Quotation', context)

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class QuotationItemViewSet(ModelViewSet):
    serializer_class = QuotationItemSerializer
    permission_classes = (IsAuthenticated,)
    queryset = QuotationItem.objects.all()

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        quotation_id = self.request.query_params.get('quotation_id')
        use_type = self.request.query_params.get('use_type')

        if organization_id:
            if not use_type:
                queryset = queryset.filter(quotation__inquiry__project__organization_id=organization_id)
            elif use_type and use_type == 'supplier-quotation':
                queryset = queryset.filter(quotation__supplier__organization_id=organization_id)

            if quotation_id:
                queryset = queryset.filter(quotation_id=quotation_id)
            return queryset
        else:
            return queryset.none()


class CustomerQuotationViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = CustomerQuotationSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Quotation.objects.all()
    filter_backends = (filters.SearchFilter,filters.OrderingFilter,)
    search_fields = ('quotation_number', 'inquiry__inq_number', 'supplier__name',)
    ordering = ('-created_at')

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        supplier_id = self.request.query_params.get('supplier_id')
        inquiry_id = self.request.query_params.get('inquiry_id')
        project_id = self.request.query_params.get('project_id')
        company = Company.objects.filter(organization_id=organization_id, type=CompanyType.CUSTOMER).first()
        if company:
            queryset = queryset.filter(inquiry__material_requisition__customer_id=company.id)
            if supplier_id:
                queryset = queryset.filter(supplier_id=supplier_id)
            if project_id:
                queryset = queryset.filter(inquiry__project_id=project_id)
            if inquiry_id:
                queryset = queryset.filter(inquiry__id=inquiry_id)
        else:
            queryset = queryset.none()
        return queryset

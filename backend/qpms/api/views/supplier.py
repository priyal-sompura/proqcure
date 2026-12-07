from django.db import transaction
import base64
from django.core.files.base import ContentFile
from django.db.models import Q
from qpms.base.mixins import ConnectCreateModelMixin
from openpyxl import load_workbook
from qpms.tasks import process_batch

from rest_framework import status, filters, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView


from qpms.models import (
    ProQCureProductSpecifications ,ProQCureProduct ,ProductTaxClass,Company, CompanyType, InquiryItem, InquiryItemSupplier, ProductMedia,
    ProductVariation, Inquiry, MaterialRequisition, ImportProduct, TaxClass, ProQCureCategory, ProductStatusChoices
)
from qpms.serializers import (
    ProQCureProductSpecificationsSerializer, ProQCureProductSerializer, ProQCureProductSkuSeriallizer,
    SupplierInquiryCustomerSerializer, ImportProductSerializer
)
from qpms.base.mixins import ModelViewSet


class ProQCureProductSpecificationsViewSet(ModelViewSet):
    serializer_class = ProQCureProductSpecificationsSerializer
    permission_classes = (IsAuthenticated,)
    queryset = ProQCureProductSpecifications.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('name',)
    ordering_fields = ('name','created_at', 'updated_at',)
    ordering = ('-created_at',)

    def get_queryset(self):
        return self.queryset.filter(organization_id=self.request.query_params.get('organization_id'))

    def list(self, request, *args, **kwargs):
        all_result = self.request.query_params.get('all_result', False)
        queryset = self.filter_queryset(self.get_queryset().distinct().order_by('id'))

        page = self.paginate_queryset(queryset)

        if not all_result and page is not None:
            serializer = self.get_serializer(page, many=True)

            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'next': None,
            'previous': None,
            'count': queryset.count(),
            'results': serializer.data
        })


class ProQCureSKUProductAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        organization_id = request.query_params.get('organization_id')
        products = ProQCureProduct.objects.filter(supplier__organization_id=organization_id, status=ProductStatusChoices.ACTIVE)
        response = []
        for product in products:
            response.append({
                'id': product.id,
                'sku': product.sku
            })
        return Response({'data': response}, status=status.HTTP_200_OK )


class ProQCureProductSkuAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        organization_id = self.request.query_params.get('organization_id')
        inquiry_item_id = self.request.query_params.get('inquiry_item_id', None)
        product = ProQCureProduct.objects.filter(
            supplier__organization_id=organization_id,
            sku=request.data.get('sku')
        ).first()
        return Response(ProQCureProductSkuSeriallizer(
            product, context={
                'inquiry_item_id': inquiry_item_id,
                'organization_id': organization_id
            }
        ).data, status=status.HTTP_200_OK )


class ProQCureProductViewSet(ModelViewSet):
    serializer_class = ProQCureProductSerializer
    permission_classes = (IsAuthenticated,)
    queryset = ProQCureProduct.objects.all()
    filter_backends = (filters.OrderingFilter,)
    ordering_fields = ('name','sku','price','status','category__name')
    ordering = ('-created_at')

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        category_id = self.request.query_params.get('category_id')
        type = self.request.query_params.get('type')
        search = self.request.query_params.get('search', None)
        if organization_id:
            queryset = self.queryset.filter(supplier__organization_id=organization_id)
            if type:
                queryset = queryset.filter(supplier__type=type)
            if category_id:
                queryset = queryset.filter(category__in=[category_id])
            if search:
                queryset = queryset.filter(
                    Q(name__icontains=search) | Q(sku__icontains=search) | 
                    Q(description__icontains=search) | Q(category__name__icontains=search)
                )
            return queryset
        return self.queryset.none()

    def create(self, request, *args, **kwargs):
        multiple_images = request.data.pop('multiple_images', [])
        if len(multiple_images) > 5:
            return Response({"error": "You can only upload a maximum of 5 media files.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        product_variation_data = request.data.pop('product_variations', [])
        product_tax_class_data = request.data.pop('products_tax_class', [])

        if hasattr(request.data, '_mutable'):
            request.data._mutable = True

        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        if 'image' in request.data and request.data['image'] and request.data['image'].startswith('data'):
            format, imgstr = request.data['image'].split(';base64,')
            ext = format.split('/')[-1]
            image = ContentFile(base64.b64decode(
                imgstr), name='temp.' + ext)
            request.data['image'] = image
        else:
            if 'image' in request.data:
                del request.data['image']

        if hasattr(request.data, '_mutable'):
            request.data._mutable = False

        with transaction.atomic():
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)

            product_tax_classs = []
            for product_tax_class in product_tax_class_data:
                product_tax_classs.append(
                    ProductTaxClass(
                        product_id=serializer.instance.id,
                        tax_class_id=product_tax_class.get('tax_class', None),
                        value=product_tax_class.get('value', None)
                    )
                )
            ProductTaxClass.objects.bulk_create(product_tax_classs)        

            product_variations = []
            for product_variation in product_variation_data:
                product_variations.append(
                    ProductVariation(
                        product_id=serializer.instance.id,
                        product_specification_id=product_variation.get('product_specification', None),
                        value=product_variation.get('product_variations_value', None)
                    )
                )
            ProductVariation.objects.bulk_create(product_variations)

            if len(multiple_images) > 0:
                media_images = []
                for multiple_images_data in multiple_images:
                    format, imgstr = multiple_images_data['image'].split(';base64,')
                    ext = format.split('/')[-1]
                    image = ContentFile(base64.b64decode(imgstr), name='temp.' + ext)
                    media_images.append(
                        ProductMedia(
                            product_id = serializer.instance.id,
                            image=image
                        )
                    )
                ProductMedia.objects.bulk_create(media_images)

            headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        multiple_images = request.data.pop('multiple_images', [])

        if len(multiple_images) > 5:
            return Response({"error": "You can only upload a maximum of 5 media files.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        product_variation_data = request.data.pop('product_variations', [])
        product_tax_class_data = request.data.pop('products_tax_class', [])
        media_delete_ids = request.data.pop('media_delete_ids', [])
        variation_delete_ids = request.data.pop('variation_delete_ids', [])
        tax_delete_ids = request.data.pop('tax_delete_ids', [])

        if hasattr(request.data, '_mutable'):
            request.data._mutable = True

        request.data['updated_by'] = request.user.id

        if 'image' in request.data and request.data['image'] and request.data['image'].startswith('data'):
            format, imgstr = request.data['image'].split(';base64,')
            ext = format.split('/')[-1]
            image = ContentFile(base64.b64decode(
                imgstr), name='temp.' + ext)
            request.data['image'] = image
        else:
            if 'image' in request.data:
                del request.data['image']

        if hasattr(request.data, '_mutable'):
            request.data._mutable = False

        with transaction.atomic():
            serializer = self.get_serializer(instance, data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)

        if tax_delete_ids:
            ProductTaxClass.objects.filter(id__in=tax_delete_ids, product_id=instance.id).delete()

        for product_tax_class in product_tax_class_data:
            existing_tax_class = ProductTaxClass.objects.filter(
                product_id=instance.id,
                tax_class_id=product_tax_class.get('tax_class', None)
            ).first()
            if existing_tax_class:
                existing_tax_class.value = product_tax_class.get('value', None)
                existing_tax_class.save()
            else:
                ProductTaxClass.objects.create(
                    product_id=instance.id,
                    tax_class_id=product_tax_class.get('tax_class', None),
                    value=product_tax_class.get('value', None)
                )

        if variation_delete_ids:
            ProductVariation.objects.filter(id__in=variation_delete_ids, product_id=instance.id).delete()

        for product_variation in product_variation_data:
            existing_variation = ProductVariation.objects.filter(
                product_id=instance.id,
                product_specification_id=product_variation.get('product_specification', None)
            ).first()
            if existing_variation:
                existing_variation.value = product_variation.get('product_variations_value', None)
                existing_variation.save()
            else:
                ProductVariation.objects.create(
                    product_id=instance.id,
                    product_specification_id=product_variation.get('product_specification', None),
                    value=product_variation.get('product_variations_value', None)
                )

        if media_delete_ids:
            ProductMedia.objects.filter(id__in=media_delete_ids, product_id=instance.id).delete()

        if len(multiple_images) > 0:
            media_images = []
            for multiple_images_data in multiple_images:
                format, imgstr = multiple_images_data['image'].split(';base64,')
                ext = format.split('/')[-1]
                image = ContentFile(base64.b64decode(imgstr), name='temp.' + ext)
                media_images.append(
                    ProductMedia(
                        product_id=instance.id,
                        image=image
                    )
                )
            ProductMedia.objects.bulk_create(media_images)

        return Response(serializer.data)


class SupplierInquiryCustomerViewSet(ModelViewSet):
    serializer_class = SupplierInquiryCustomerSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Company.objects.all()

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        company = Company.objects.filter(organization_id=organization_id, type=CompanyType.SUPPLIER).first()
        if company:
            inquiry_items=InquiryItemSupplier.objects.filter(supplier_id=company.id).values_list('inquiry_item_id', flat=True)
            inquiry = InquiryItem.objects.filter(id__in=inquiry_items).values_list('inquiry_id', flat=True)
            materialrequisition = Inquiry.objects.filter(id__in=inquiry).values_list('material_requisition_id', flat=True)
            company = MaterialRequisition.objects.filter(id__in=materialrequisition).values_list('customer_id', flat=True)
            queryset = queryset.filter(id__in=company).distinct()
            return queryset
        return queryset.none()


class ImportProductViewset(ConnectCreateModelMixin, viewsets.GenericViewSet):
    queryset = ImportProduct.objects.all()
    serializer_class =  ImportProductSerializer
    permission_classes = (IsAuthenticated,)

    def create(self, request, *args, **kwargs):
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id
        request.data['company'] = request.query_params.get('company_id')

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        instance = serializer.instance
        wb = load_workbook(filename=instance.product_import_sheet.path, read_only=True)
        ws = wb.active
        rows = []
        for row in ws.iter_rows(values_only=True):
            rows.append(row)
        if rows:
            rows.pop(0)

        product_names = set()
        product_skus = set()
        tax_classes = {}
        for index, row in enumerate(rows, start=2):
            specification_keys = []
            category_set = set()
            in_row_tax_class = []

            if row[0]:
                if row[0] in product_skus:
                    return Response({'error': f"Please don't use same Product Skus Twice! Please look into row {index}", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
                else:
                    product_skus.add(row[0])

            if row[5]:
                categories = [category.strip() for category in row[5].split(',')]
                for category in categories:
                    if not ProQCureCategory.objects.filter(name=category).exists():
                        return Response({'error': f"Category '{category}' in row {index} does not exist. Please add valid Category!", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
                    if category in category_set:
                        return Response({'error': f"Please don't use the same Category '{category}' twice in row {index}", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
                    category_set.add(category)

            if row[6]:
                for specifications in row[6].split(';'):
                    parts = specifications.split(':')
                    if len(parts) != 2:
                        return Response({'error': f"Invalid specification format in row {index}: '{specifications}'", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
                    key, value = map(str.strip, parts)
                    if key in specification_keys:
                        return Response({'error': f"Please don't use same Specification Twice! Please look into row {index}", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
                    else:
                        specification_keys.append(key)

            if row[11]:
                for tax_class in row[11].split(';'):
                    key, value = map(str.strip, tax_class.split(':'))
                    if key in in_row_tax_class:
                        return Response({'error': f"Please don't use same Tax Class Twice! Please look into row {index}", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
                    elif key in tax_classes:
                        if tax_classes[key] != int(value):
                            return Response({'error': f"Duplicate value for Tax class '{key}':'{value}' (Row {index}).", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
                    else:
                        in_row_tax_class.append(key)
                        tax_classes[key] = int(value)
                        existing_tax_class = TaxClass.objects.filter(
                            organization=instance.company.organization, name=key
                        ).first()
                        if existing_tax_class and existing_tax_class.value != int(value):
                            return Response({'error': f"Please don't use different value for the same tax class! Please look into row {index}", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        process_batch.delay(instance.company.id, instance.company.organization.id, instance.id, rows)

        return Response(serializer.data, status=status.HTTP_201_CREATED)

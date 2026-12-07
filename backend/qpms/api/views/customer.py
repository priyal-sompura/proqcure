import base64
from decimal import Decimal, ROUND_HALF_UP
from django.utils import timezone
from django.http import QueryDict
from django.core.files.base import ContentFile
from django.db import transaction
from django.db.models import Sum, F, FloatField, Q, Prefetch
from rest_framework import status, filters, mixins, viewsets, views
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from qpms.models import (
    FavouriteSupplierGroup, MaterialRequisition, MaterialRequisitionItems, CompanyType, BOQ, BOQItems, FavouriteSupplier, Inquiry, InquiryItem,
    InquiryItemSupplier, Company, Project, BOQItemsSpecification, ProQCureProductSpecifications, Member, Quotation, CurrencyConversion, Currency,
    QuotationItem, DiscountChoices, InquiryCurrencyConversion
)
from qpms.serializers import (
    FavouriteSupplierGroupSerializer, MaterialRequisitionSerializer, MaterialRequisitionItemsSerializer,
    BOQSerializer, BOQItemsSerializer, FavouriteSupplierSerializer, InquirySerializer, InquiryItemSerializer, InquiryItemSupplierSerializer,
    PriceComaprisionSerializer, PriceComaprisionSupplierSerializer, InquiryCurrencyConversionSerializer
)
from qpms.base.mixins import ModelViewSet
from qpms.tasks import send_email_function


class FavouriteSupplierGroupViewSet(ModelViewSet):
    serializer_class = FavouriteSupplierGroupSerializer
    permission_classes = (IsAuthenticated,)
    queryset = FavouriteSupplierGroup.objects.all()

    def get_queryset(self):
        return self.queryset.filter(supplier__organization_id=self.request.query_params.get('organization_id'))


class FavouriteSupplierViewSet(ModelViewSet):
    serializer_class = FavouriteSupplierSerializer
    permission_classes = (IsAuthenticated,)
    queryset = FavouriteSupplier.objects.all()

    def get_queryset(self):
        return self.queryset.filter(supplier__organization_id=self.request.query_params.get('organization_id'))


class MaterialRequisitionViewSet(ModelViewSet):
    serializer_class = MaterialRequisitionSerializer
    permission_classes = (IsAuthenticated,)
    queryset = MaterialRequisition.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('mr_number', 'boq__project__code', 'boq__project__name', 'boq__project__details', 'boq__boq_number',)
    ordering_fields = ('mr_number', 'mr_date', 'boq__project__code', 'boq__project__name', 'boq__project__details', 'created_at',)
    ordering = ('-created_at')

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        project_id = self.request.query_params.get('project_id')
        boq_id = self.request.query_params.get('boq_id')
        queryset = self.queryset.filter(customer__organization_id=organization_id)
        if boq_id:
            queryset = queryset.filter(boq_id=boq_id)
        if project_id:
            queryset = queryset.filter(boq__project_id=project_id)
        return queryset

    def create(self, request, *args, **kwargs):
        material_requisitions_items_data = request.data.get('material_requisitions_items', [])
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        existing_mr = self.queryset.filter(
            customer_id=request.data['customer'], mr_number=request.data['mr_number'], boq_id=request.data['boq']
        ).exists()
        if existing_mr:
            return Response({'error': 'MR with this number already exists for the BOQ.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        for item_data in material_requisitions_items_data:
            if 'mr_qty' in item_data and int(item_data['mr_qty']) < 1:
                return Response({'error': "MR qty. cannot be 0 or negative.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
            total_existing_mr_qty = MaterialRequisitionItems.objects.filter(boq_item_id=item_data['boq_item']).aggregate(total_existing_mr_qty=Sum('mr_qty'))['total_existing_mr_qty'] or 0
            total_boq_qty = BOQItems.objects.filter(id=item_data['boq_item']).values_list('boq_qty', flat=True).first() or 0
            total_item_qty = total_existing_mr_qty + item_data['mr_qty']
            remaining_limit = total_boq_qty - total_existing_mr_qty
            if total_boq_qty and total_item_qty > total_boq_qty:
                return Response({'error': f"Remaining quantity: {remaining_limit}. Total quantity of MR Items exceeds total quantity of BOQ Items.", "show": True}, status=status.HTTP_400_BAD_REQUEST)

        if 'attachement' in request.data and request.data['attachement'] and request.data['attachement'].startswith('data'):
            format, imgstr = request.data['attachement'].split(';base64,')
            ext = format.split('/')[-1]
            attachement = ContentFile(base64.b64decode(
                imgstr), name='temp.' + ext)
            request.data['attachement'] = attachement
        else:
            if 'attachement' in request.data:
                del request.data['attachement']

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        material_requisitions_items = []
        for material_requisitions_item in material_requisitions_items_data:
            material_requisitions_items.append(
                MaterialRequisitionItems(
                    material_requisition_id=serializer.instance.id,
                    boq_item_id=material_requisitions_item.get('boq_item', None),
                    boq_qty=material_requisitions_item.get('boq_qty', None),
                    mr_qty=material_requisitions_item.get('mr_qty', None)
                )
            )
        MaterialRequisitionItems.objects.bulk_create(material_requisitions_items)

        emails = [
            serializer.instance.created_by.email,
            serializer.instance.boq.created_by.email,
            serializer.instance.boq.project.created_by.email,
            ]
        for email in emails:
            member = Member.objects.filter(user_id=serializer.instance.boq.project.created_by.id).first()
            member_first_name = member.first_name if member else "Member"
            boq_date = serializer.instance.created_at
            date = boq_date.strftime('%Y-%m-%d')
            context={
                'member' :member_first_name,
                'date' :date,
                'mr_number': serializer.instance.mr_number,
                'boq_number': serializer.instance.boq.boq_number,
                'project_no': serializer.instance.boq.project.code,
                'project_name': serializer.instance.boq.project.name,
                # 'logo':logo,
            }
            send_email_function.delay(
                [email], 'MR', context
            )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class MaterialRequisitionItemsViewSet(ModelViewSet):
    serializer_class = MaterialRequisitionItemsSerializer
    permission_classes = (IsAuthenticated,)
    queryset = MaterialRequisitionItems.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('boq_item__part_no', 'boq_item__product_name', 'boq_item__product_description',)
    ordering_fields = (
        'boq_item__part_no', 'boq_item__product_name', 'boq_item__product_description', 'boq_qty',
        'boq_item__uom', 'mr_qty', 'created_at', 'updated_at',
    )
   

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        project_id = self.request.query_params.get('project_id')
        boq_id = self.request.query_params.get('boq_id')
        material_requisition_id = self.request.query_params.get('material_requisition_id')

        queryset = self.queryset.filter(material_requisition__customer__organization_id=organization_id)

        if project_id:
            queryset = queryset.filter(material_requisition__boq__project_id=project_id)
        if boq_id:
            queryset = queryset.filter(boq_item__boq_id=boq_id)
        if material_requisition_id:
            queryset = queryset.filter(material_requisition_id=material_requisition_id)
        return queryset

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        request.data['updated_by'] = request.user.id

        mr_qty = request.data.get('mr_qty', instance.mr_qty)
        if int(mr_qty) < 1:
            return Response({'error': 'MR qty. cannot be 0 or negative.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        total_current_mr_qty = self.queryset.filter(boq_item_id=instance.boq_item.id).exclude(id=instance.id).aggregate(total_mr_qty=Sum('mr_qty'))['total_mr_qty'] or 0
        total_boq_qty = instance.boq_item.boq_qty
        remaining_limit = total_boq_qty - total_current_mr_qty
        if total_current_mr_qty + int(request.data.get('mr_qty', instance.mr_qty)) > total_boq_qty:
            return Response({'error': f"Remaining quantity: {remaining_limit}. Total MR quantity exceeds the total BOQ quantity.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        if hasattr(instance, '_prefetched_objects_cache'):
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)


class BOQViewSet(ModelViewSet):
    serializer_class = BOQSerializer
    permission_classes = (IsAuthenticated,)
    queryset = BOQ.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('boq_number', 'project__name', 'project__code',)
    ordering_fields = ('boq_number', 'date', 'project__name', 'project__code', 'created_at',)
    ordering = ('-created_at')

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        project_id = self.request.query_params.get('project_id')
        queryset = self.queryset.filter(customer__organization_id=organization_id)
        if project_id:
            queryset = self.queryset.filter(project_id=project_id)
        return queryset

    def create(self, request, *args, **kwargs):
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        for item in request.data.get('boq_items', []):
            due_date = item.get('due_date')
            if due_date and timezone.datetime.strptime(due_date , '%Y-%m-%d').date() < timezone.now().date():
                return Response({'error': 'Required date cannot be in the past.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)
            boq_qty = item.get('boq_qty')
            if int(boq_qty) < 1:
                return Response({'error': 'Boq qty. cannot be 0 or negative.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        existing_boq = self.queryset.filter(
            customer_id=request.data['customer'], boq_number=request.data['boq_number'], project_id=request.data['project']
        ).exists()
        if existing_boq:
            return Response({'error': 'BOQ with this number already exists for the project.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        project = Project.objects.filter(id=request.data['project']).first()
        if project.total_estimated_cost is None:
            return Response({'error': "Please enter the project's total estimated cost before creating the BOQ.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        total_existing_cost = BOQItems.objects.filter(
            boq__project_id=request.data['project'], boq__customer_id=request.data['customer']
        ).aggregate(total_existing_cost=Sum(F('boq_qty') * F('price'), output_field=FloatField()))['total_existing_cost'] or 0

        boq_item_data = request.data.get('boq_items', [])

        if project:
            total_cost = 0
            for boq_item in boq_item_data:
                total_cost += boq_item['boq_qty'] * boq_item['price']
            if float(total_cost) + float(total_existing_cost) > float(project.total_estimated_cost):
                return Response({'error': "Total estimated cost of BOQ Items exceeds selected project's total estimated cost limit.", "show": True}, status=status.HTTP_400_BAD_REQUEST)

        if 'attachement' in request.data and request.data['attachement'] and request.data['attachement'].startswith('data'):
            format, imgstr = request.data['attachement'].split(';base64,')
            ext = format.split('/')[-1]
            attachement = ContentFile(base64.b64decode(
                imgstr), name='temp.' + ext)
            request.data['attachement'] = attachement
        else:
            if 'attachement' in request.data:
                del request.data['attachement']

        with transaction.atomic():
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save()

            for boq_item in boq_item_data:
                product_specification_data = boq_item.pop('product_specification', None)
                boq_item_instance = BOQItems.objects.create(
                    boq=serializer.instance, **boq_item)

                if product_specification_data:
                    boq_item_specifications = []
                    for product_specification in product_specification_data:
                        specification_id = product_specification.get('key')
                        specification_obj = ProQCureProductSpecifications.objects.filter(id=specification_id).first()
                        if specification_obj:
                            boq_item_specifications.append(
                                BOQItemsSpecification(
                                    boq_item=boq_item_instance,
                                    product_specification=specification_obj,
                                    value=product_specification.get('value')
                                )
                            )
                    BOQItemsSpecification.objects.bulk_create(boq_item_specifications)

            emails = [
                serializer.instance.created_by.email,
                serializer.instance.project.created_by.email
                ]
            for email in emails:
                member = Member.objects.filter(organization_id=request.query_params.get('organization_id'), user_id=request.user.id).first()
                if member:
                    designation_name = member.designation.name if member and member.designation else 'No Designation'
                    boq_date = serializer.instance.created_at
                    date = boq_date.strftime('%Y-%m-%d')
                    context={
                        # 'logo':logo,
                        'first_name': member.user.first_name,
                        'designation': designation_name,
                        'boq_date': date,
                        'boq_number': serializer.instance.boq_number,
                        'project_no': serializer.instance.project.code,
                        'project_name': serializer.instance.project.name
                    }
                    send_email_function.delay(
                        [email], 'BOQ', context
                    )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class BOQItemsViewSet(ModelViewSet):
    serializer_class = BOQItemsSerializer
    permission_classes = (IsAuthenticated,)
    queryset = BOQItems.objects.all()
    filter_backends = (filters.OrderingFilter,filters.SearchFilter)
    search_fields = ('part_no', 'product_name', 'product_description',)
    ordering_fields = ('part_no', 'product_name', 'product_description' , 'created_at', 'updated_at',)

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        boq_id = self.request.query_params.get('boq_id')
        project_id = self.request.query_params.get('project_id')
        queryset = self.queryset.filter(boq__customer__organization_id=organization_id)
        if project_id:
            queryset = self.queryset.filter(boq__project_id=project_id)
        if boq_id:
            queryset = self.queryset.filter(boq_id=boq_id)
        return queryset

    def list(self, request, *args, **kwargs):
        active = self.request.query_params.get('active')
        all_result = self.request.query_params.get('all_result', False)
        queryset = self.filter_queryset(self.get_queryset())
        if active:
            serializer = self.get_serializer(queryset, many=True)
            filtered_data = [item for item in serializer.data if item['remaining_qty'] > 0]
            return Response({
                'next': None,
                'previous': None,
                'count': len(filtered_data),
                'results': filtered_data
            })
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

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        request.data['updated_by'] = request.user.id

        boq_qty = request.data.get('boq_qty', instance.boq_qty)
        if int(boq_qty) < 1:
            return Response({'error': 'Boq qty. cannot be 0 or negative.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        boq_items = BOQItems.objects.filter(boq__project_id=instance.boq.project.id).exclude(id=instance.id)
        total_cost = boq_items.aggregate(total_cost=Sum(F('boq_qty') * F('price'), output_field=FloatField()))['total_cost'] or 0
        final_total_cost = float(total_cost) + (float(request.data.get('boq_qty', 0)) * float(instance.price))

        project = Project.objects.filter(id=instance.boq.project.id).first()
        if project and final_total_cost > float(project.total_estimated_cost):
            return Response({'error': "Total estimated cost of BOQ Items exceeds selected project's total estimated cost limit.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        total_mr_qty = MaterialRequisitionItems.objects.filter(boq_item_id=instance.id).aggregate(
            total_mr_qty=Sum('mr_qty', output_field=FloatField())
        )['total_mr_qty'] or 0

        if float(request.data.get('boq_qty', instance.boq_qty)) < total_mr_qty:
            return Response({'error': 'BOQ quantity cannot be less than total MR quantity.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        if hasattr(instance, '_prefetched_objects_cache'):
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)


class InquiryViewSet(ModelViewSet):
    serializer_class = InquirySerializer
    permission_classes = (IsAuthenticated,)
    queryset = Inquiry.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('inq_number', 'project__name', 'project__details',)
    ordering_fields = ('inq_number', 'date', 'project__name', 'is_draft', 'project__details', 'created_at', 'updated_at','is_draft')
    ordering = ('-created_at')

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        use_type = self.request.query_params.get('use_type')
        project_id = self.request.query_params.get('project_id')
        boq_id = self.request.query_params.get('boq_id')
        customer_id = self.request.query_params.get('customer_id')
        material_requisition_id = self.request.query_params.get('material_requisition_id')

        if organization_id and use_type and use_type == 'supplier-inquiry':
            company = Company.objects.filter(organization_id=organization_id, type=CompanyType.SUPPLIER).first()
            if company:
                inquiry_item_supplier=InquiryItemSupplier.objects.filter(supplier_id=company.id).values_list('inquiry_item_id', flat=True)
                inquiry_item = InquiryItem.objects.filter(id__in=inquiry_item_supplier).values_list('inquiry_id', flat=True)    
                queryset = queryset.filter(id__in=inquiry_item, is_draft=False).distinct()
                if customer_id:
                    queryset = queryset.filter(material_requisition__customer_id=customer_id)
            else:
                queryset = queryset.none()
            return queryset

        if organization_id and not use_type:
            queryset = queryset.filter(material_requisition__customer__organization_id=organization_id)
            if project_id:
                queryset = queryset.filter(material_requisition__boq__project_id=project_id)
            if boq_id:
                queryset = queryset.filter(material_requisition__boq_id=boq_id)
            if material_requisition_id:
                queryset = queryset.filter(material_requisition_id=material_requisition_id)

            return queryset

        return queryset.none()

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        organization_id = self.request.query_params.get('organization_id')
        inquiry_items_data = request.data.pop('inquiry_items', [])
        inquiry_id = request.data.pop('id', None)

        for item_data in inquiry_items_data:
            inq_qty = item_data.get('inq_qty')
            if int(inq_qty) < 1:
                return Response({'error': "Inquiry qty. cannot be 0 or negative.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        if self.queryset.filter(
            organization_id=organization_id,
            inq_number=request.data.get('inq_number', None),
            is_draft=False
        ).exists():
            return Response({'error': "Inquiry with same number is already exist", "show": True}, status=status.HTTP_400_BAD_REQUEST)

        supplier_present = any([item_data.get('supplier') or item_data.get('custom_supplier') for item_data in inquiry_items_data])
        if not supplier_present:
            return Response({'error': "Please select one supplier for each inquiry item.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        request.data['updated_by'] = request.user.id
        request.data['organization'] = organization_id

        if not inquiry_id:
            request.data['created_by'] = request.user.id
            serializer = self.get_serializer(data=request.data, context={'request': request})
        else:
            instance = self.queryset.filter(id=inquiry_id).first()
            if not instance.is_draft:
                return Response({'error': "This Inquiry shouldn't be updatable!", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
            serializer = self.get_serializer(instance, data=request.data, context={'request': request})

        serializer.is_valid(raise_exception=True)
        inquiry_instance = serializer.save()

        inquiry_item_suppliers = []
        for item_data in inquiry_items_data:
            if 'inq_qty' in item_data and not item_data['inq_qty']:
                return Response({'error': "inq_qty is required for each inquiry item.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

            supplier_ids = item_data.pop('supplier', [])
            custom_supplier_ids = item_data.pop('custom_supplier', [])

            item_instance, created = InquiryItem.objects.update_or_create(
                inquiry_id=inquiry_instance.id,
                material_requisition_items_id=item_data.get('material_requisition_items'),
                defaults={
                    'created_by_id': request.user.id,
                    'updated_by_id': request.user.id,
                    'mr_qty': item_data.get('mr_qty'),
                    'inq_qty': item_data.get('inq_qty'),
                    'due_date': item_data.get('due_date')
                }
            )

            if item_instance.inq_qty and item_instance.mr_qty and item_instance.inq_qty > item_instance.mr_qty:
                inquiry_instance.delete()
                return Response({'error': "Total Inquiry Quantity exceeds the total Quantity of MR!", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

            existing_suppliers = InquiryItemSupplier.objects.filter(inquiry_item_id=item_instance.id)
            existing_supplier_ids = set(existing_suppliers.values_list('supplier_id', flat=True))
            existing_custom_supplier_ids = set(existing_suppliers.values_list('custom_supplier_id', flat=True))

            new_supplier_ids = set(supplier_ids)
            new_custom_supplier_ids = set(custom_supplier_ids)

            suppliers_to_delete = existing_suppliers.filter(
                Q(supplier_id__in=existing_supplier_ids - new_supplier_ids) |
                Q(custom_supplier_id__in=existing_custom_supplier_ids - new_custom_supplier_ids)
            )
            suppliers_to_add = [
                InquiryItemSupplier(
                    created_by_id=request.user.id,
                    updated_by_id=request.user.id,
                    inquiry_item_id=item_instance.id,
                    supplier_id=supplier_id,
                    is_send=request.data.get('is_draft', None)
                ) for supplier_id in new_supplier_ids - existing_supplier_ids
            ] + [
                InquiryItemSupplier(
                    created_by_id=request.user.id,
                    updated_by_id=request.user.id,
                    inquiry_item_id=item_instance.id,
                    custom_supplier_id=custom_supplier_id,
                    is_send=request.data.get('is_draft', None)
                ) for custom_supplier_id in new_custom_supplier_ids - existing_custom_supplier_ids
            ]

            suppliers_to_delete.delete()
            InquiryItemSupplier.objects.bulk_create(suppliers_to_add)

        context = {
            'customer_name': serializer.instance.material_requisition.customer.name,
            'inq_number': serializer.instance.inq_number,
            'date': serializer.instance.date.strftime('%Y-%m-%d'),
        }

        inquiry_items = serializer.instance.inquiry_items.all().values_list('id', flat=True)
        inquiry_item_suppliers = InquiryItemSupplier.objects.filter(inquiry_item_id__in=inquiry_items)
        for inquiry_item_supplier in inquiry_item_suppliers:
            if inquiry_item_supplier.supplier:
                context['supplier_name'] = inquiry_item_supplier.supplier.name
                send_email_function.delay(
                    [inquiry_item_supplier.supplier.organization.owner.email], 'Inquiry', context
                )

        return Response(serializer.data, status=status.HTTP_201_CREATED)


class InquiryItemViewSet(ModelViewSet):
    serializer_class = InquiryItemSerializer
    permission_classes = (IsAuthenticated,)
    queryset = InquiryItem.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = (
        'inquiry__inq_number', 'material_requisition_items__boq_item__boq__boq_number', 'material_requisition_items__boq_item__part_no',
        'material_requisition_items__boq_item__product_name', 'material_requisition_items__boq_item__product_description', 'inquiry__project__name',
    )
    ordering_fields = ('inquiry__inq_number', 'inquiry__date', 'inquiry__project_name',)

    def get_queryset(self):
        queryset = self.queryset
        organization_id = self.request.query_params.get('organization_id')
        project_id = self.request.query_params.get('project_id')
        boq_id = self.request.query_params.get('boq_id')
        material_requisition_id = self.request.query_params.get('material_requisition_id')
        inquiry_id = self.request.query_params.get('inquiry_id')
        use_type = self.request.query_params.get('use_type')

        if organization_id and not use_type:
            queryset = queryset.filter(material_requisition_items__material_requisition__customer__organization_id=organization_id)
            if inquiry_id:
                queryset = queryset.filter(inquiry_id=inquiry_id)
            if project_id:
                queryset = queryset.filter(material_requisition_items__material_requisition__boq__project_id=project_id)
            if boq_id:
                queryset = queryset.filter(material_requisition_items__material_requisition__boq_id=boq_id)
            if material_requisition_id:
                queryset = queryset.filter(material_requisition_items__material_requisition_id=material_requisition_id)
            return queryset
        elif organization_id and use_type:
            if use_type == 'supplier-inquiry' and inquiry_id:
                company = Company.objects.filter(organization_id=organization_id, type=CompanyType.SUPPLIER).first()
                if company:
                    inquiry_item_supplier=InquiryItemSupplier.objects.filter(supplier_id=company.id).values_list('inquiry_item_id', flat=True)
                    queryset = queryset.filter(id__in=inquiry_item_supplier, inquiry_id=inquiry_id)
                    return queryset
        else:
            return queryset.none()

    def create(self, request, *args, **kwargs):
        mutable_data = QueryDict('', mutable=True)
        mutable_data.update(request.data)
        mutable_data['created_by'] = request.user.id
        mutable_data['updated_by'] = request.user.id
        serializer = self.get_serializer(data=mutable_data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        request.data['updated_by'] = request.user.id
        serializer = self.get_serializer(instance, data=request.data, partial=partial, context={'request': request})
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)


class InquiryItemSupplierViewSet(ModelViewSet):
    serializer_class = InquiryItemSupplierSerializer
    permission_classes = (IsAuthenticated,)
    queryset = InquiryItemSupplier.objects.all()

    def get_queryset(self):
        return self.queryset.filter(
            supplier__organization_id=self.request.query_params.get('organization_id'))


class PriceComparisionSupplierViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = PriceComaprisionSupplierSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Company.objects.all()

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        inquiry_id = self.request.query_params.get('inquiry_id')

        if not inquiry_id or not organization_id:
            return self.queryset.none()

        inquiry = Inquiry.objects.filter(id=inquiry_id, project__organization_id=organization_id).first()
        inquiry_items = InquiryItem.objects.filter(inquiry_id=inquiry.id).values_list('id', flat=True)
        supplier_ids = InquiryItemSupplier.objects.filter(inquiry_item_id__in=list(set(inquiry_items))).values_list('supplier', flat=True)
        queryset = self.queryset.filter(id__in=list(set(supplier_ids)))

        return queryset


class PriceComparisionforInquiryViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = PriceComaprisionSerializer
    permission_classes = (IsAuthenticated,)
    queryset = InquiryItem.objects.all()

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        inquiry_id = self.request.query_params.get('inquiry_id')
        queryset = self.queryset.filter(material_requisition_items__material_requisition__customer__organization_id=organization_id)

        if inquiry_id:
            queryset = queryset.filter(inquiry_id=inquiry_id)

        return queryset


class PriceComparisionforCurrencyConversionAPIView(views.APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        inquiry_id = request.query_params.get('inquiry_id')
        organization_id = request.query_params.get('organization_id')
        response = []

        if inquiry_id:
            inquiry_currency_conversion = InquiryCurrencyConversion.objects.filter(inquiry_id=inquiry_id, organization_id=organization_id)
            if inquiry_currency_conversion.exists():
                return Response({
                    'inquiry': inquiry_id,
                    'result': InquiryCurrencyConversionSerializer(inquiry_currency_conversion, many=True).data
                }, status=status.HTTP_200_OK)

            company = Company.objects.filter(organization_id=organization_id, type=CompanyType.CUSTOMER).first()
            quotation_currencies = Quotation.objects.filter(inquiry_id=inquiry_id).values_list('currency', flat=True).distinct()

            quotation_currencies = [quotation_currency for quotation_currency in quotation_currencies if quotation_currency is not None]

            currency_conversions = CurrencyConversion.objects.filter(
                organization_id=organization_id, from_currency_id__in=quotation_currencies,
            ).select_related('from_currency')

            conversion_dict = {conversion.from_currency.id: conversion for conversion in currency_conversions}

            for currency_id in quotation_currencies:
                currency_conversion = conversion_dict.get(currency_id)
                if currency_conversion:
                    response.append({
                        "id": currency_conversion.id,
                        "from_currency_name": currency_conversion.from_currency.name,
                        "to_currency_name": company.currency.name if company.currency else None,
                        "from_currency": currency_conversion.from_currency.pk,
                        "to_currency": company.currency.pk if company.currency else None,
                        "rate": currency_conversion.rate
                    })
                else:
                    from_currency_name = Currency.objects.filter(id=currency_id).first()
                    response.append({
                        "id": None,
                        "from_currency_name": from_currency_name.name if from_currency_name else None,
                        "to_currency_name": company.currency.name if company.currency else None,
                        "from_currency": from_currency_name.pk if from_currency_name else None,
                        "to_currency": company.currency.pk if company.currency else None,
                        "rate": None
                    })

        return Response({'result': response}, status=status.HTTP_200_OK)


class CurrencyConversionBulkUpdateViewSet(views.APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        organization_id = request.query_params.get('organization_id')
        inquiry_id = request.query_params.get('inquiry_id')
        company = Company.objects.filter(organization_id=organization_id, type=CompanyType.CUSTOMER).first()
        payload = request.data

        existing_inquiry_cc = {
            (cc.from_currency_id, cc.to_currency_id): cc
            for cc in InquiryCurrencyConversion.objects.filter(
                organization_id=organization_id, inquiry_id=inquiry_id
            )
        }
        existing_cc = {
            (cc.from_currency_id, cc.to_currency_id): cc
            for cc in CurrencyConversion.objects.filter(
                organization_id=organization_id
            )
        }

        inquiry_currency_conversion_new_entries = []
        inquiry_currency_conversion_existing_entries = []
        currency_conversion_new_entries = []
        currency_conversion_existing_entries = []

        for entry in payload:
            inquiry_key = (entry['from_currency'], entry['to_currency'])
            if inquiry_key in existing_inquiry_cc:
                existing_inquiry_cc[inquiry_key].rate = entry['rate']
                inquiry_currency_conversion_existing_entries.append(existing_inquiry_cc[inquiry_key])
            else:
                inquiry_currency_conversion_new_entries.append(
                    InquiryCurrencyConversion(
                        organization_id=organization_id,
                        inquiry_id=inquiry_id,
                        from_currency_id=entry['from_currency'],
                        to_currency_id=entry['to_currency'],
                        rate=entry['rate']
                    )
                )

            if inquiry_key in existing_cc:
                existing_cc[inquiry_key].rate = entry['rate']
                currency_conversion_existing_entries.append(existing_cc[inquiry_key])
            else:
                currency_conversion_new_entries.append(
                    CurrencyConversion(
                        organization_id=organization_id,
                        company_id=company.id,
                        from_currency_id=entry['from_currency'],
                        to_currency_id=entry['to_currency'],
                        rate=entry['rate']
                    )
                )

        with transaction.atomic():
            if currency_conversion_new_entries:
                CurrencyConversion.objects.bulk_create(currency_conversion_new_entries)
            if inquiry_currency_conversion_new_entries:
                InquiryCurrencyConversion.objects.bulk_create(inquiry_currency_conversion_new_entries)

            if currency_conversion_existing_entries:
                CurrencyConversion.objects.bulk_update(currency_conversion_existing_entries, ['rate'])
            if inquiry_currency_conversion_existing_entries:
                InquiryCurrencyConversion.objects.bulk_update(inquiry_currency_conversion_existing_entries, ['rate'])

        return Response({"message": "Operation completed successfully."}, status=status.HTTP_200_OK)


class SupplierQuotationAnalyserAPIView(views.APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        inquiry_id = request.query_params.get('inquiry_id')
        response = []
        quotations = Quotation.objects.filter(inquiry_id=inquiry_id).prefetch_related(
            'supplier', 'currency', Prefetch('quotation_items', queryset=QuotationItem.objects.all())
        )

        for quotation in quotations:
            quotation_amount = 0
            quotation_amount_after_discount = 0
            other_charges = 0
            discount_amount = 0
            for quotation_item in quotation.quotation_items.all():
                total_amount = quotation_item.unit_price
                tax_class_total = 0
                if quotation_item.discount_type == DiscountChoices.DISCOUNT_PERCENTAGE:
                    total_amount -= round((quotation_item.discount_value * quotation_item.unit_price) / 100, 2)
                elif quotation_item.discount_type == DiscountChoices.FIXED_DISCOUNT_PRICE:
                    total_amount -= round(quotation_item.discount_value, 2)

                if quotation_item.products_tax_class:
                    for tax_class in quotation_item.products_tax_class:
                        tax_class_type = int(tax_class['tax_class_type'])
                        tax_value = float(tax_class['value'])
                        if tax_class_type == 1:
                            tax_class_total += round((tax_value * total_amount) / 100, 2)
                        elif tax_class_type == 2:
                            tax_class_total += round(tax_value, 2)
                quotation_amount += (total_amount + tax_class_total) * quotation_item.quotation_qty if total_amount and quotation_item.quotation_qty else None

            if quotation.discount:
                for discount in quotation.discount:
                    discount_value = discount['value']
                    if discount_value is not None and discount_value != '':
                        discount_value = float(discount_value)
                        if discount['is_percentage']:
                            discount_amount += (discount_value * quotation_amount) / 100
                        else:
                            discount_amount += discount_value

            quotation_amount_after_discount = quotation_amount - discount_amount

            if quotation.other_expenses:
                for other_expense in quotation.other_expenses:
                    expense_value = other_expense['value']
                    if expense_value is not None and expense_value != '':
                        expense_value = float(expense_value)
                        if other_expense['is_percentage']:
                            other_charges += (expense_value * quotation_amount_after_discount) / 100
                        else:
                            other_charges += expense_value

            other_charges_percentage = (other_charges * 100) / quotation_amount_after_discount if quotation_amount_after_discount != 0 else 0

            response.append({
                'supplier_name': quotation.supplier.name if quotation.supplier and quotation.supplier.name else None,
                'quotation_amount': round(quotation_amount, 2),
                'discount_amount': round(discount_amount, 2),
                'addititonal_charges': round(other_charges, 2),
                'addititonal_charges_percentage': round(other_charges_percentage, 2),
                'total_amount': round(quotation_amount - discount_amount + other_charges, 2),
                'currency': quotation.currency.id if quotation.currency else None,
                'currency_name': quotation.currency.name if quotation.currency else None
            })
        return Response(response, status=status.HTTP_200_OK)

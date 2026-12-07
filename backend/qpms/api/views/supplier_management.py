from django.db.models import Q
from rest_framework.views import APIView
from rest_framework import status, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from qpms.base.mixins import ModelViewSet
from qpms.models import CustomOnboardingSuppliers, CustomSuppliersCompanyAddress, Company, CompanyType, Member, Country, Organization
from qpms.serializers import CustomOnboardingSuppliersSerializer
from qpms.tasks import send_email_function


class CustomOnboardingSuppliersViewSet(ModelViewSet):
    queryset = CustomOnboardingSuppliers.objects.all()
    serializer_class = CustomOnboardingSuppliersSerializer 
    permission_classes = (IsAuthenticated,)
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('contact_name','company_email_address','company_phone_number','company_name')
    ordering_fields = ('contact_name','company_email_address','company_name')
    ordering = ('-created_at')

    def get_queryset(self):
        return self.queryset.filter(organization_id=self.request.query_params.get('organization_id'))

    def create(self, request, *args, **kwargs):
        supplier_company_address_data = request.data.get('supplier_address', None)
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        if supplier_company_address_data:
            address_data = supplier_company_address_data[0]
            CustomSuppliersCompanyAddress.objects.create(
                custom_onboarding_suppliers_id=serializer.instance.id,
                country_id=address_data.get('country_id'),
                state=address_data.get('state'),
                city=address_data.get('city'),
                postal_code=address_data.get('postal_code'),
                address_line_1=address_data.get('address_line_1'),
                address_line_2=address_data.get('address_line_2')
            )

        context = {
            # 'logo':logo,
            'supplier_name':serializer.instance.contact_name,
            'buyer_company_name':serializer.instance.company_name
        }
        send_email_function.delay(
            [serializer.instance.email_address], 'Supplier_To_Customer_Invitation', context
        )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class InquiryCustomSupplierAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_country_info(self, address):
        if address and address.country:
            country = Country.objects.filter(Q(name__icontains=address.country) | Q(id=int(address.country))).first()
            if country:
                return country.name, country.id
        return None, None

    def get(self, request):
        user_id = request.user.id
        organization_id = request.query_params.get('organization_id')

        member = Member.objects.filter(organization_id=organization_id, user_id=user_id).select_related('work_address__address').first()
        companies = Company.objects.filter(type=CompanyType.SUPPLIER).prefetch_related('organization')
        data = []

        country_name = None
        country_id = None

        if member:
            if member.work_address:
                country_name, country_id = self.get_country_info(member.work_address.address)
            else:
                company = Company.objects.filter(organization_id=organization_id, type=CompanyType.CUSTOMER).select_related('business_address__address').first()
                if company and company.business_address:
                    country_name, country_id = self.get_country_info(company.business_address.address)

        organization_ids = Organization.objects.filter(
            Q(work_addresses__address__country=country_name) | Q(work_addresses__address__country=country_id)
        ).values_list('id', flat=True)

        filtered_companies = companies.filter(organization_id__in=organization_ids)
        for company in filtered_companies:
            data.append({
                'id': company.id,
                'name': company.name,
                'is_custom_supplier': False
            })

        custom_suppliers = CustomOnboardingSuppliers.objects.filter(
            organization_id=organization_id
        ).filter(
            Q(supplier_company_address__country__name=country_name) | 
            Q(supplier_company_address__country_id=country_id)
        )

        for custom_supplier in custom_suppliers:
            data.append({
                'id': custom_supplier.id,
                'name': custom_supplier.company_name,
                'is_custom_supplier': True
            })

        return Response({'results': data}, status=status.HTTP_200_OK)

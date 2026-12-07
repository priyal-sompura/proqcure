from django.utils import timezone
import logging, uuid, base64
from datetime import datetime, date
from urllib.parse import urlparse
from venv import logger
from django.conf import settings
from django.db import transaction
from django.db.models import Q
from django.core.files.base import ContentFile
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from django.http import QueryDict
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status, filters


from qpms.base.mixins import ModelViewSet, MutableModelViewSet
from qpms.models import (
    Company, WorkAddress,  Organization, User, Address, CompanyDocuments, CurrencyConversion, Department, Designation, MemberType, Member,
    MemberStatus, Role, CompanyDocuments, RoleArtifactMapping, SupplierUOMConversion
    #,  Plan,
)
from qpms.models.qpms import Artifact
from qpms.serializers import (
    WorkAddressSerializer, CompanySerializer, OrganizationSerializer, AddressSerializer, CompanyDocumentsSerializer, DepartmentSerializer, DesignationSerializer,
    MemberTypeSerializer, OrganizationMemberSerializer, RegistrationSerializer, RoleSerializer, RoleArtifactMappingSerializer, CurrencyConversionSerializer,
    SupplierUOMConversionSerializer
    # , AddressSerializer
)
from qpms.utils.constants import ADMINROLE
from qpms.tasks import send_email_function
# from qpms.tasks import send_fcm_push_notification


logger = logging.getLogger(__name__)


class CompanyViewSet(MutableModelViewSet):
    serializer_class = CompanySerializer
    permission_classes = (IsAuthenticated,)
    queryset = Company.objects.all()

    def get_queryset(self):
        type = self.request.query_params.get('type')
        queryset = self.queryset.all().filter(
            Q(organization__owner_id=self.request.user.id) | Q(organization__organization_members__user_id=self.request.user.id)
        ).distinct()
        if type:
            queryset = self.queryset.filter(type=int(type))
        return queryset

    @action(detail=False, methods=['post'])
    def validate_data(self, request):
        code = request.data.get('code')

        organization_id = request.data.get('organization_id')
        organizations = Organization.objects.all()
        if organization_id:
            organizations = organizations.exclude(id=organization_id)

        if organizations.filter(email=request.data.get('email')).exists():
            return Response({'email': ['This Email is associated with another organization.Please add another one!'], 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        if organizations.filter(code=code, owner=request.user.id).exists():
            return Response({'code': ['This code is already in use by you for your different Organization.'], 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'success': True}, status=status.HTTP_200_OK)

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        if 'join_also_as_cutomer' in request.data and request.data['join_also_as_cutomer'] == False:
            if hasattr(request.data, '_mutable'):
                request.data._mutable = True

            request.data['created_by'] = request.user.id
            request.data['updated_by'] = request.user.id

            organization = Organization.objects.filter(owner_id=request.user.id).first()
            if not organization:
                organization = Organization.objects.create(owner_id=request.user.id)

            request.data['organization'] = organization.id

            if 'logo' in request.data and request.data['logo'] and request.data['logo'].startswith('data'):
                format, imgstr = request.data['logo'].split(';base64,')
                ext = format.split('/')[-1]
                logo = ContentFile(base64.b64decode(
                    imgstr), name='temp.' + ext)
                request.data['logo'] = logo
            else:
                if 'logo' in request.data:
                    del request.data['logo']

            if hasattr(request.data, '_mutable'):
                request.data._mutable = False


            serializer = self.get_serializer(data=request.data, context={'request': request})
            serializer.is_valid(raise_exception=True)
            created_company = serializer.save()

            return Response(CompanySerializer(created_company, context={'request': request}).data, status=status.HTTP_201_CREATED)

        elif 'join_also_as_cutomer' in request.data and request.data['join_also_as_cutomer'] == True:
            organization = Organization.objects.filter(owner_id=request.user.id).first()
            if not organization:
                organization = Organization.objects.create(owner_id=request.user.id)

            request.data['organization_id'] = organization.id

            if 'organization_id' in request.data and request.data['organization_id']:
                existing_company = self.queryset.filter(
                    organization_id=request.data['organization_id']).first()
                if existing_company and existing_company.type == request.data['type']:
                    return Response({'error': 'Company with this type already exists!'}, status=status.HTTP_400_BAD_REQUEST)
                new_company = Company.objects.create(
                    organization_id=request.data['organization_id'],
                    billing_address=existing_company.billing_address if existing_company.billing_address else None,
                    business_address=existing_company.business_address if existing_company.business_address else None,
                    type=request.data['type'],
                    name=existing_company.name,
                    code=existing_company.name,
                    logo=existing_company.logo if existing_company and existing_company.logo else None,
                    business_structure=existing_company.business_structure if existing_company and existing_company.business_structure else None,
                    industry=existing_company.industry,
                    description=existing_company.description,
                    email=existing_company.email,
                    phone_number=existing_company.phone_number,
                    working_days=existing_company.working_days,
                    show_product_in_proqcure_mart=existing_company.show_product_in_proqcure_mart
                )
                return Response(CompanySerializer(new_company, context={'request': request}).data, status=status.HTTP_201_CREATED)
            else:
                return Response({'error': 'Organization not found!'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(request.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()

        if hasattr(request.data, '_mutable'):
            request.data._mutable = True
            request.data['updated_by'] = request.user.id
        else:
            request.data['updated_by'] = request.user.id

        if 'logo' in request.data and request.data['logo'] and request.data['logo'].startswith('data'):
            format, imgstr = request.data['logo'].split(';base64,')
            ext = format.split('/')[-1]
            logo = ContentFile(base64.b64decode(imgstr), name='temp.' + ext)
            request.data['logo'] = logo
        else:
            if 'logo' in request.data and urlparse(request.data['logo']).path == instance.logo.url or instance.logo == None:
                request.data['logo'] = instance.logo
            else:
                request.data['logo'] = None

        if hasattr(request.data, '_mutable'):
            request.data._mutable = False

        request.data['organization'] = instance.organization.id

        serializer = self.get_serializer(instance, data=request.data, context={'request': request}, partial=partial)
        serializer.is_valid(raise_exception=True)
        created_company = serializer.save()

        # serializer = self.get_serializer(instance, data=request.data, context={'request': request}, partial=partial)
        # serializer.is_valid(raise_exception=True)
        # serializer.save()
        # serializer.instance.billing_address_id = request.data['billing_address']
        # serializer.instance.business_address_id = request.data['business_address']
        # serializer.save()

        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        return Response({'error': "You can't Delete the Company.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)


class CompanyDocumentsViewSet(MutableModelViewSet):
    serializer_class = CompanyDocumentsSerializer
    permission_classes = (IsAuthenticated,)
    queryset = CompanyDocuments.objects.all()

    def get_queryset(self):
        return self.queryset.filter(company__organization_id=self.request.query_params.get('organization_id'))

    def create(self, request, *args, **kwargs):
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        identification_expiry_str = request.data.get('identification_expiry')
        if identification_expiry_str:
            identification_expiry = datetime.strptime(identification_expiry_str, '%Y-%m-%d').date()
            if identification_expiry < date.today():
                return Response({"error": "The expiry date cannot be in the past.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        if 'identification_file' in request.data and request.data['identification_file'] and request.data['identification_file'].startswith('data'):
            format, imgstr = request.data['identification_file'].split(';base64,')
            ext = format.split('/')[-1]
            identification_file = ContentFile(base64.b64decode(
                imgstr), name='temp.' + ext)
            request.data['identification_file'] = identification_file
        else:
            if 'identification_file' in request.data:
                del request.data['identification_file']

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class OrganizationMemberViewSet(MutableModelViewSet):
    serializer_class = OrganizationMemberSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Member.objects.all()
    filter_backends = ( filters.OrderingFilter,)
    ordering_fields = ('first_name', 'email', 'date_of_joining', 'org_member_id',)
    ordering = ('-created_at')
    
    def get_queryset(self):
        queryset = self.queryset  
        organization_id = self.request.query_params.get('organization_id')
        name_param = self.request.query_params.get('name')
        email = self.request.query_params.get('email')
        status = self.request.query_params.get('status')

        if organization_id:
            queryset = queryset.filter(organization_id=organization_id)

        if name_param:
            name_param = ' '.join(name_param.strip().split())
            name_parts = name_param.split()
            if len(name_parts) == 2:
                first_name, last_name = name_parts
                queryset = queryset.filter(
                    (Q(first_name__icontains=first_name) & Q(last_name__icontains=last_name)) |
                    (Q(first_name__icontains=last_name) & Q(last_name__icontains=first_name))
                ).exclude(status=MemberStatus.INACTIVE)
            else:
                queryset = queryset.filter(
                    Q(first_name__icontains=name_param) | Q(last_name__icontains=name_param)
                ).exclude(status=MemberStatus.INACTIVE)

        if email:
            queryset = queryset.filter(email=email)

        if status:
            queryset = queryset.filter(status=status)

        return queryset

    # def check_subscription(self, organization_id, member_id=None):
    #     if member_id:
    #         existing_members_count = self.queryset.filter(organization_id=organization_id, status=MemberStatus.ACTIVE, id=member_id)
    #         if existing_members_count:
    #             return None
    #     existing_members_count = self.queryset.filter(organization_id=organization_id, status=MemberStatus.ACTIVE).count()
    #     subscriptions = Subscription.objects.filter(organization_id=organization_id, is_active=True)
    #     allowed_users = 0
    #     for subscription in subscriptions:
    #         allowed_users += subscription.meta.get('ALLOW_USER', 0)

    #     if existing_members_count > (int(allowed_users) - 1):
    #         return JsonResponse({
    #             'error': 'Maximum allowed users reached for this organization',
    #             'show': True
    #         }, status=400)
    #     return None

    def create(self, request, *args, **kwargs):
        organization_id = self.request.query_params.get('organization_id')

        if hasattr(request.data, '_mutable'):
            request.data._mutable = True

        # response = self.check_subscription(request.data['organization'])
        # if response:
        #     return response

        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id
        user_data = request.data.get('user')

        birthday = request.data.get('birthday')

        if birthday:
            today = timezone.now().date().isoformat()
            if birthday > today:
                return Response({'error': ('The date of birth cannot be in the future.'), 'show': True}, status=status.HTTP_400_BAD_REQUEST)
            if birthday == today:
                return Response({'error': ('The date of birth cannot be today.'), 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        if 'profile_image' in request.data and request.data['profile_image'] and request.data['profile_image'].startswith('data'):
            format, imgstr = request.data['profile_image'].split(';base64,')
            ext = format.split('/')[-1]
            profile_image = ContentFile(base64.b64decode(imgstr), name='temp.' + ext)
            request.data['profile_image'] = profile_image
        else:
            if 'profile_image' in request.data:
                del request.data['profile_image']

        organization = Organization.objects.get(id=organization_id)
        existing_user = User.objects.filter(email=user_data['email']).first()
        if existing_user:
            if User.objects.filter(phone_number=request.data['phone_number']).exclude(id=existing_user.id).exists():
                return Response({'error': 'User with this phone number already exists.', 'show':True}, status=status.HTTP_400_BAD_REQUEST)
            user_data['phone_number'] = request.data['phone_number']
            user_data['password'] = existing_user.password
        else:
            user_data['phone_number'] = request.data['phone_number']

        registration_serializer = RegistrationSerializer(instance=existing_user, data=user_data)
        registration_serializer.is_valid(raise_exception=True)
        registration_instance = registration_serializer.save()

        request.data['user'] = registration_serializer.instance.id
        # if existing_user and existing_user == organization.owner:
        #     request.data['role'] = Role.objects.get(
        #         organization=organization, is_system_used_key=True, api_endpoints=ADMINROLE).pk

        if hasattr(request.data, '_mutable'):
            request.data._mutable = False

        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            self.perform_create(serializer)
        else:
            registration_instance.delete()
            serializer.is_valid(raise_exception=True)

        if organization.owner == serializer.instance.user:
            serializer.instance.status = MemberStatus.ACTIVE
            serializer.instance.save()

        headers = self.get_success_headers(serializer.data)
        user = serializer.instance.user

        if existing_user != organization.owner:
            if existing_user:
                context={
                    # 'logo': logo,
                    'first_name': user.first_name,
                    'organization_name': organization.name,
                    'verification_url': f'{settings.DEFAULT_SITE_DOMAIN}/auth/login'
                }
                send_email_function.delay(
                    [user.email], 'existing_member', context
                )

            else:
                email_verification = user.email_verifications.create(
                    email=user.email,
                    verification_key=uuid.uuid4()
                )

                forgot_password = user.change_password.create(
                    verification_key=uuid.uuid4()
                )
                data = serializer.data

                context = {
                    # 'logo': logo,
                    'first_name': data['first_name'],
                    'verification_url': f'{settings.DEFAULT_SITE_DOMAIN}/auth/change-password/{forgot_password.verification_key}/?email_verification_key={email_verification.verification_key}'
                }
                send_email_function.delay(
                    [user.email], 'member_verification', context
                )

        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()

        data = request.data

        if hasattr(data, '_mutable'):
            data._mutable = True

        data['updated_by'] = request.user.id

        user_data = data.pop('user')

        if 'profile_image' in request.data and request.data['profile_image'] and request.data['profile_image'].startswith('data'):
            format, imgstr = request.data['profile_image'].split(';base64,')
            ext = format.split('/')[-1]
            profile_image = ContentFile(base64.b64decode(imgstr), name='temp.' + ext)
            request.data['profile_image'] = profile_image
        else:
            if 'profile_image' in request.data and urlparse(request.data['profile_image']).path == instance.profile_image.url or instance.profile_image == None:
                request.data['profile_image'] = instance.profile_image
            else:
                request.data['profile_image'] = None

        if hasattr(data, '_mutable'):
            data._mutable = False

        if 'user' in request.data:
            if request.data['user'] == instance.organization.owner_id:
                if 'status' in request.data and request.data['status'] == MemberStatus.INACTIVE:
                    return Response({'error': "You are trying to update Admin status!!", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
        else:
            if instance.user_id == instance.organization.owner_id:
                if 'status' in request.data and request.data['status'] == MemberStatus.INACTIVE:
                    return Response({'error': "You are trying to update Admin status!!", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        uesr_instance = User.objects.get(id=user_data['id'])
        user_data['password'] = uesr_instance.password
        registration_serializer = RegistrationSerializer(instance=uesr_instance, data=user_data)
        registration_serializer.is_valid(raise_exception=True)
        registration_serializer.save()

        if 'address' in data:
            address_data = data.pop('address')
            if address_data.get('id') != None:
                member_address = Address.objects.filter(id=address_data['id']).first()
                address_serializer = AddressSerializer(instance=member_address, data=address_data)
                address_serializer.is_valid(raise_exception=True)
                address_serializer.save()
            else:
                address_serializer = AddressSerializer(data=address_data)
                address_serializer.is_valid(raise_exception=True)
                address_serializer.save()

            request.data['address'] = address_serializer.instance.id

        # if uesr_instance == instance.organization.owner:
        #     role = Role.objects.filter(organization_id=instance.organization.id, is_system_used_key=True).first()
        #     if 'role' in data and role and not int(data['role']) == role.pk:
        #         return Response({'error': "You can't use another role excluding ADMIN for Admin User!", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        data['user'] = registration_serializer.instance.id
        serializer = self.get_serializer(instance=instance, data=data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        if getattr(instance, '_prefetched_objects_cache', None):
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.status == MemberStatus.ACTIVE:
            return Response({'error': "This Member is currently Active.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MemberProfileViewSet(APIView):
    serializer_class = OrganizationMemberSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Member.objects.all()

    def get(self, request):
        queryset = self.queryset.filter(
            organization_id=self.request.query_params.get('organization_id'))
        user = queryset.filter(
            user_id=request.user.id,
            organization_id=self.request.query_params.get('organization_id')
        ).first()
        serializer = self.serializer_class(
            context={'request': request}, instance=user)
        return Response(serializer.data, status=status.HTTP_200_OK)


class MemberTypeViewSet(ModelViewSet):
    serializer_class = MemberTypeSerializer
    permission_classes = (IsAuthenticated,)
    queryset = MemberType.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('name',)
    ordering_fields = ('name', 'updated_at',)
    ordering = ('-created_at', 'name',)

    def get_queryset(self):
        queryset = self.queryset.filter(
            organization_id=self.request.query_params.get('organization_id'))
        return queryset

    def create(self, request, *args, **kwargs):
        mutable_data = QueryDict('', mutable=True)
        mutable_data.update(request.data)
        mutable_data['created_by'] = request.user.id
        mutable_data['updated_by'] = request.user.id
        serializer = self.get_serializer(data=mutable_data)
        # request.data['created_by'] = request.user.id
        # request.data['updated_by'] = request.user.id
        # serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)

        try:
            membertype = serializer.instance
            send_fcm_push_notification.delay(
                "New Member-Type Added",
                f"A New Member-Type {membertype.name} is Added in Your Organization.",
                [membertype.organization.owner_id],
            )
        except Exception as e:
            logger.error(
                f"MemberTypeViewSet send_fcm_push_notification_create {str(e)}")

        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        request.data['updated_by'] = request.user.id
        serializer = self.get_serializer(
            instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        try:
            membertype = serializer.instance
            send_fcm_push_notification.delay(
                "Member-Type Updated ",
                f"Member-Type {membertype.name} is Updated in Your Organization.",
                [membertype.organization.owner_id],
            )
        except Exception as e:
            logger.error(
                f"MemberTypeViewSet send_fcm_push_notification_update {str(e)}")

        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        total_members = instance.organization_members.all().count()
        if total_members > 0:
            return Response({'error': f'Total {total_members} Member Active for this Organization. Please Update their Status', 'show': True}, status=status.HTTP_400_BAD_REQUEST)
        self.perform_destroy(instance)
        try:
            send_fcm_push_notification.delay(
                "Member-Type Deleted",
                f"A Member-Type {instance.name} is Deleted in Your Organization.",
                [instance.organization.owner_id]
            )
        except Exception as e:
            logger.error(
                f"MemberTypeViewSet send_fcm_push_notification_delete {str(e)}")

        return Response(status=status.HTTP_204_NO_CONTENT)


class DepartmentViewSet(ModelViewSet):
    serializer_class = DepartmentSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Department.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('name',)
    ordering_fields = ('name', 'updated_at',)
    ordering = ('-created_at', 'name',)

    def get_permissions(self):
        permission_classes = self.permission_classes
        if self.action == 'list':
            permission_classes = (IsAuthenticated,)
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        queryset = self.queryset.filter(
            organization_id=self.request.query_params.get('organization_id'))
        return queryset

    def create(self, request, *args, **kwargs):
        # request.data['created_by'] = request.user.id
        # request.data['updated_by'] = request.user.id
        # serializer = self.get_serializer(data=request.data)
        mutable_data = QueryDict('', mutable=True)
        mutable_data.update(request.data)
        mutable_data['created_by'] = request.user.id
        mutable_data['updated_by'] = request.user.id
        serializer = self.get_serializer(data=mutable_data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)

        try:
            department = serializer.instance
            send_fcm_push_notification.delay(
                "New Departments Added",
                f"A New Department {department.name} is Added in Your Organization.",
                [department.organization.owner_id],
            )
        except Exception as e:
            logger.error(
                f"DepartmentViewSet send_fcm_push_notification_create {str(e)}")

        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        request.data['updated_by'] = request.user.id
        serializer = self.get_serializer(
            instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        try:
            department = serializer.instance
            send_fcm_push_notification.delay(
                "Department Updated ",
                f"Department {department.name} is Updated in Your Organization.",
                [department.organization.owner_id],
            )
        except Exception as e:
            logger.error(
                f"DepartmentViewSet send_fcm_push_notification_update {str(e)}")

        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        total_members = instance.department_members.all().count()
        if total_members > 0:
            return Response({'error': f'Total {total_members} Member associate with this Department', 'show': True}, status=status.HTTP_400_BAD_REQUEST)
        self.perform_destroy(instance)
        try:
            send_fcm_push_notification.delay(
                "Department Deleted",
                f"A Department {instance.name} is Deleted in Your Organization.",
                [instance.organization.owner_id]
            )
        except Exception as e:
            logger.error(
                f"DepartmentViewSet send_fcm_push_notification_delete {str(e)}")

        return Response(status=status.HTTP_204_NO_CONTENT)


class DesignationViewSet(ModelViewSet):
    serializer_class = DesignationSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Designation.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('name',)
    ordering_fields = ('name', 'updated_at',)
    ordering = ('-created_at', 'name',)

    def get_permissions(self):
        permission_classes = self.permission_classes
        if self.action == 'list':
            permission_classes = (IsAuthenticated,)
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        queryset = self.queryset.filter(
            organization_id=self.request.query_params.get('organization_id'))
        return queryset

    def create(self, request, *args, **kwargs):
        mutable_data = QueryDict('', mutable=True)
        mutable_data.update(request.data)
        mutable_data['created_by'] = request.user.id
        mutable_data['updated_by'] = request.user.id
        serializer = self.get_serializer(data=mutable_data)
        # request.data['created_by'] = request.user.id
        # request.data['updated_by'] = request.user.id
        # serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)

        try:
            designation = serializer.instance
            send_fcm_push_notification.delay(
                "New Designation Added",
                f"A New Designation {designation.name} is Added in Your Organization.",
                [designation.organization.owner_id],
            )

        except Exception as e:
            logger.error(
                f"DesignationViewSet send_fcm_push_notification_create {str(e)}")
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        request.data['updated_by'] = request.user.id
        serializer = self.get_serializer(
            instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        try:
            designation = serializer.instance
            send_fcm_push_notification.delay(
                "Designation Updated ",
                f"Designation {designation.name} is Updated in Your Organization.",
                [designation.organization.owner_id],
            )
        except Exception as e:
            logger.error(
                f"DesignationViewSet send_fcm_push_notification_update {str(e)}")

        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        total_members = instance.designation_members.all().count()
        if total_members > 0:
            return Response({'error': f'Total {total_members} Member associate with this Designation', 'show': True}, status=status.HTTP_400_BAD_REQUEST)
        self.perform_destroy(instance)
        try:
            send_fcm_push_notification.delay(
                "Designation Deleted",
                f"A Designation {instance.name} is Deleted in Your Organization.",
                [instance.organization.owner_id]
            )
        except Exception as e:
            logger.error(
                f"DesignationViewSet send_fcm_push_notification_delete {str(e)}")

        return Response(status=status.HTTP_204_NO_CONTENT)


class WorkAddressViewSet(ModelViewSet):
    serializer_class = WorkAddressSerializer
    permission_classes = (IsAuthenticated,)
    queryset = WorkAddress.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('title',)
    ordering_fields = ('title', 'updated_at',)
    ordering = ('-created_at', 'title',)

    def get_permissions(self):
        permission_classes = self.permission_classes
        if self.action == 'list':
            permission_classes = (IsAuthenticated,)
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        queryset = self.queryset.filter(
            organization_id=self.request.query_params.get('organization_id'))
        return queryset

    def create(self, request, *args, **kwargs):
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        headers = self.get_success_headers(serializer.data)

        organization = Company.objects.filter(
            id=instance.organization.id, billing_address=None).first()

        if organization:
            organization.billing_address = instance
            organization.save()

        try:
            workaddress = serializer.instance
            # send_fcm_push_notification.delay(
            # "New Work-Address Added",
            # f"A New Work-Address {workaddress.title} is Added in Your Organization.",
            # [workaddress.organization.owner_id],
            # )
        except Exception as e:
            logger.error(f"WorkAddressViewSet send_fcm_push_notification_create {str(e)}")

        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        request.data['updated_by'] = request.user.id
        serializer = self.get_serializer(
            instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        try:
            workaddress = serializer.instance
            # send_fcm_push_notification.delay(
            #     "Work-Address Updated ",
            #     f"Work-Address {workaddress.name} is Updated in Your Organization.",
            #     [workaddress.organization.owner_id],
            # )
        except Exception as e:
            logger.error(
                f"WorkAddressViewSet send_fcm_push_notification_update {str(e)}")

        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        total_members = instance.member_workaddresses.all().count()
        if total_members > 0:
            return Response({'error': f'Total {total_members} Member associate with this Work-Address', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        billing_address_organizations = instance.billing_address_organizations.all().count()
        if billing_address_organizations:
            return Response({'error': f"This Address is associate with your Company's Billing Address", 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        business_address_organizations = instance.business_address_organizations.all().count()
        if business_address_organizations:
            return Response({'error': f"This Address is associate with your Company's Business Address", 'show': True}, status=status.HTTP_400_BAD_REQUEST)
        self.perform_destroy(instance)
        # try:
        #     send_fcm_push_notification.delay(
        #         "Work-Address Deleted",
        #         f"A Work-Address {instance.name} is Deleted in Your Organization.",
        #         [instance.organization.owner_id]
        # )
        # except Exception as e:
        #     logger.error(f"WorkAddressViewSet send_fcm_push_notification_delete {str(e)}")

        return Response(status=status.HTTP_204_NO_CONTENT)


class RoleViewSet(MutableModelViewSet):
    serializer_class = RoleSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Role.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('name',)
    ordering_fields = ('name', 'updated_at', 'created_at',)
    ordering = ('-created_at',)

    def get_queryset(self):
        return self.queryset.filter(organization_id=self.request.query_params.get('organization_id'))

    def create(self, request, *args, **kwargs):
        if hasattr(request.data, '_mutable'):
            request.data._mutable = True

        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        if hasattr(request.data, '_mutable'):
            request.data._mutable = False

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        instance = serializer.instance
        headers = self.get_success_headers(serializer.data)
        try:
            send_fcm_push_notification.delay(
                'New Role Added',
                f"A New Role {instance.name} is added in your organization!",
                [instance.organization.owner.id]
            )
        except Exception as e:
            logger.error(f"RoleViewSet send_fcm_push_notification {str(e)}")
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def retrieve(self, request, *args, **kwargs):
        product_id = self.request.query_params.get('product_id')
        def convert_to_dict(data, permission_object):
            result = {
                "created_at": data.created_at,
                "updated_at": data.updated_at,
                "id": data.id,
                "name": data.name,
                "slug": data.slug,
                "parent_id": data.parent_id,
                "is_create": permission_object.is_create if permission_object else False,
                "is_read": permission_object.is_read if permission_object else False,
                "is_update": permission_object.is_update if permission_object else False,
                "is_delete": permission_object.is_delete if permission_object else False
            }
            return result

        role_id = kwargs.get('pk')
        role = get_object_or_404(Role, id=role_id)

        role_artifacts = RoleArtifactMapping.objects.filter(role_id=role_id)
        role_artifact_ids = {role_artifact.artifact_id: role_artifact for role_artifact in role_artifacts}

        root_artifact_ids = RoleArtifactMapping.objects.filter(
            role_id=role_id,
            artifact__parent_id=None,
            artifact__is_active=True
        ).order_by('artifact__order').values_list('artifact_id', flat=True)

        artifacts_dict = {artifact.id: artifact for artifact in Artifact.objects.all().filter(products__in=product_id).order_by('order')}

        artifact_result = []
        for root_artifact_id in root_artifact_ids:
            root_artifact = artifacts_dict.get(root_artifact_id)
            if not root_artifact:
                continue

            artifact_permission_object = role_artifact_ids.get(root_artifact.id)
            artifact = convert_to_dict(root_artifact, artifact_permission_object)

            children = Artifact.objects.filter(parent_id=root_artifact.id, products__in=product_id).order_by('order')
            for child in children:
                child_permission_object = role_artifact_ids.get(child.id)
                child_data = convert_to_dict(child, child_permission_object)
                artifact.setdefault("children", []).append(child_data)

            artifact_result.append(artifact)

        data = {
            "role_id": role.id,
            "role_name": role.name,
            "role_parent_id": role.parent_id,
            "artifacts": artifact_result
        }
        return Response({"data": data}, status=status.HTTP_200_OK)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        if hasattr(request.data, '_mutable'):
            request.data._mutable = True
            request.data['updated_by'] = request.user.id
            request.data._mutable = False
        else:
            request.data['updated_by'] = request.user.id

        if instance.is_system_used_key:
            return Response({'error': 'This Role is not Updatable','show':True}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(instance, data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        try:
            send_fcm_push_notification.delay(
                'Role Updated',
                f"A Role {instance.name} is updated in your organization!",
                [instance.organization.owner.id]
            )
        except Exception as e:
            logger.error(f"RoleViewSet send_fcm_push_notification {str(e)}")
        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        members_count = instance.member_roles.count()
        if members_count > 0:
            return Response({'detail': f'Total {members_count} members are connected with this Role. Please Update their Permissions.','show':True}, status=status.HTTP_400_BAD_REQUEST)

        if instance.is_system_used_key:
            return Response({'error': "You're not authorized to remove this Role.",'show':True}, status=status.HTTP_400_BAD_REQUEST)

        instance.delete()
        try:
            send_fcm_push_notification.delay(
                'Role Deleted',
                f"A Role {instance.name} is deleted in your organization!",
                [instance.organization.owner.id]
            )
        except Exception as e:
            logger.error(f"RoleViewSet send_fcm_push_notification {str(e)}")
        return Response(status=status.HTTP_204_NO_CONTENT)


class RoleArtifactMappingViewSet(ModelViewSet):
    serializer_class = RoleArtifactMappingSerializer
    permission_classes = (IsAuthenticated,)
    queryset = RoleArtifactMapping.objects.all()

    def create(self, request, *args, **kwargs):
        role_id = request.data.get('role_id')
        artifacts = request.data.get('artifacts')
        total_artifact_ids = []
        create_role_artifact_mappings = []
        update_role_artifact_mappings = []
        api_endpoints = {}

        def create_childs(artifacts):
            artifacts_data = {}
            artifact_ids = []
            final_artifacts = []

            for artifact in artifacts:
                artifact_ids.append(artifact['id'])
            artifacts_objs = Artifact.objects.filter(id__in=artifact_ids)

            for artifacts_obj in artifacts_objs:
                artifacts_data[artifacts_obj.id] = artifacts_obj.api_endpoints

            for artifact in artifacts:
                artifact['api_endpoints'] = artifacts_data.get(artifact['id'], {})
                final_artifacts.append(artifact)

            for artifact in final_artifacts:

                api_endpoints[artifact['slug']] = {}

                if artifact.get("is_create") and artifact['api_endpoints'] and "create" in artifact['api_endpoints']:
                    api_endpoints[artifact['slug']]["create"] = artifact['api_endpoints']['create']

                if artifact.get("is_read") and artifact['api_endpoints'] and "read" in artifact['api_endpoints']:
                    api_endpoints[artifact['slug']]["read"] = artifact['api_endpoints']['read']

                if artifact.get("is_update") and artifact['api_endpoints'] and "update" in artifact['api_endpoints']:
                    api_endpoints[artifact['slug']]["update"] = artifact['api_endpoints']['update']

                if artifact.get("is_delete") and artifact['api_endpoints'] and "delete" in artifact['api_endpoints']:
                    api_endpoints[artifact['slug']]["delete"] = artifact['api_endpoints']['delete']

                artifact_id = artifact.get('id')
                if artifact_id:
                    role_artifact_mapping = RoleArtifactMapping.objects.filter(
                        role_id=role_id, artifact_id=artifact_id
                    ).first()
                    if role_artifact_mapping:
                        update_role_artifact_mappings.append(
                            RoleArtifactMapping(
                                id=role_artifact_mapping.id,
                                role_id=role_id,
                                artifact_id=artifact_id,
                                is_create=artifact.get('is_create', False),
                                is_read=artifact.get('is_read', False),
                                is_update=artifact.get('is_update', False),
                                is_delete=artifact.get('is_delete', False)
                            )
                        )
                    else:
                        create_role_artifact_mappings.append(
                            RoleArtifactMapping(
                                role_id=role_id,
                                artifact_id=artifact_id,
                                is_create=artifact.get('is_create', False),
                                is_read=artifact.get('is_read', False),
                                is_update=artifact.get('is_update', False),
                                is_delete=artifact.get('is_delete', False),
                            )
                        )
                    artifact_ids.append(artifact_id)
                    total_artifact_ids.append(artifact_id)

                    if artifact.get('children'):
                        create_childs(artifact.get('children'))

            return api_endpoints

        if role_id and artifacts:
            role = Role.objects.get(id=role_id)
            api_endpoints = create_childs(artifacts)
            role.api_endpoints = api_endpoints
            role.save()

        artifact_ids = list(set(total_artifact_ids))
        
        if create_role_artifact_mappings:
            RoleArtifactMapping.objects.bulk_create(create_role_artifact_mappings)

        if update_role_artifact_mappings:
            RoleArtifactMapping.objects.bulk_update(
                update_role_artifact_mappings,
                ['role_id', 'artifact_id', 'is_read', 'is_create', 'is_update', 'is_delete']
            )
        RoleArtifactMapping.objects.filter(role_id=role_id).exclude(artifact_id__in=artifact_ids).delete()
        return Response({"success": True}, status=status.HTTP_200_OK)

    def destroy(self, request, *args, **kwargs):
        return Response({'error': "You can't Delete this Role Artifact Mapping.", 'show': True}, status=status.HTTP_400_BAD_REQUEST)


class CurrencyConversionViewSet(MutableModelViewSet):
    serializer_class = CurrencyConversionSerializer
    permission_classes = (IsAuthenticated,)
    queryset = CurrencyConversion.objects.all()
    filter_backends = (filters.SearchFilter, filters.OrderingFilter,)
    search_fields = ('rate','from_currency__name', 'to_currency__name',)
    ordering_fields = ('rate', 'from_currency', 'to_currency',)
    ordering = ('-created_at')

    def get_queryset(self):
        return self.queryset.filter(organization_id=self.request.query_params.get('organization_id'))


class SupplierUOMConversionViewSet(MutableModelViewSet):
    serializer_class = SupplierUOMConversionSerializer
    permission_classes = (IsAuthenticated,)
    queryset = SupplierUOMConversion.objects.all()

    def get_queryset(self):
        return self.queryset.filter(organization_id=self.request.query_params.get('organization_id'))

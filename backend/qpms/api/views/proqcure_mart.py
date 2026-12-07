from rest_framework import status, filters
from rest_framework.mixins import RetrieveModelMixin, ListModelMixin, CreateModelMixin
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.viewsets import GenericViewSet
from rest_framework.response import Response

from qpms.base.mixins import ConnectListModelMixin, ConnectUpdateModelMixin, ModelViewSet
from qpms.models import (
    ProQCureProduct, Company, ProductStatusChoices, ProqcureMartUser, ProqcureMartUserStatus, ProqcureMartInquiry, ProqcureMartSavedProducts, ProqcureMartUserStatus,
    ProqcureMartReportProducts, User, ProqcureMartProductReview, UserSaveProductsStatus, ReportOrInquiryProductsStatus, CompanyType, ProqcureMartCompanyReview
)
from qpms.serializers import (
    MeSerializer, ProqcureMartProductSerializer, ProqcureMartInquirySerializer, ProqcureMartSavedProductsSerializer, ProqcureMartReportProductsSerializer,
    ProqcureMartProductReviewSerializer, ProqcureMartOrganizationSerializer, ProqcureMartCompanyReviewSerializer
)


class ProQcureMartCompanyViewSet(ConnectListModelMixin, RetrieveModelMixin, GenericViewSet):
    serializer_class = ProqcureMartOrganizationSerializer
    permission_classes = (AllowAny,)
    queryset = Company.objects.all()
    filter_backends = (filters.SearchFilter,)
    search_fields = ('name',)

    def get_queryset(self):
        http_site_source = self.request.META.get('HTTP_SITE_SOURCE', None)
        queryset = self.queryset.filter(type=CompanyType.SUPPLIER)
        # queryset = self.queryset.filter(organization_subscription__is_active=True)
        if http_site_source == 'PROQCUREMART':
            return queryset.filter(show_product_in_proqcure_mart=True)
        else:
            return queryset.none()


class ProqcureMartCompanyReviewViewset(ListModelMixin, CreateModelMixin, GenericViewSet):
    serializer_class = ProqcureMartCompanyReviewSerializer
    permission_classes = (IsAuthenticated,)
    queryset = ProqcureMartCompanyReview.objects.all()

    def get_permissions(self):
        if self.action == 'list':
            return [AllowAny()]
        return super().get_permissions()

    def get_queryset(self):
        company_id=self.request.query_params.get('company_id')
        http_site_source = self.request.META.get('HTTP_SITE_SOURCE', None)
        queryset = self.queryset.filter(company_id=company_id).order_by('-created_at')
        if http_site_source:
            queryset = queryset.filter(source=http_site_source)
        return queryset

    def create(self, request, *args, **kwargs):
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        user = ProqcureMartUser.objects.filter(user_id=request.user.id).first()
        if user.status == ProqcureMartUserStatus.INACTIVE:
            return Response({'error': 'User is not Active'}, status=status.HTTP_400_BAD_REQUEST)
        request.data['user'] = user.id
        request.data['source'] = request.META.get('HTTP_SITE_SOURCE', None)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class ProqcureMartProductsViewSet(ConnectListModelMixin, RetrieveModelMixin, GenericViewSet):
    serializer_class = ProqcureMartProductSerializer
    permission_classes = (AllowAny,)
    queryset = ProQCureProduct.objects.all()

    def get_queryset(self):
        queryset = self.queryset
        company_id = self.request.query_params.get('company_id', None)
        search_params = self.request.query_params.get('search', None)

        # Need to add Query Based on Active Subscription --> organization_subscription__is_active=True
        companies = Company.objects.filter(
            show_product_in_proqcure_mart=True, type=CompanyType.SUPPLIER
        ).values_list('id', flat=True)

        queryset = self.queryset.filter(supplier__in=list(set(companies)), status=ProductStatusChoices.ACTIVE)

        if search_params:
            queryset = queryset.filter(name__icontains=search_params)

        if company_id:
            if int(company_id) in list(set(companies)):
                queryset = queryset.filter(supplier_id=company_id)
            else:
                queryset = queryset.none()

        return queryset


class ProqcureMartInquiryViewSet(ModelViewSet):
    serializer_class = ProqcureMartInquirySerializer
    permission_classes = (IsAuthenticated,)
    queryset = ProqcureMartInquiry.objects.all()

    def create(self, request, *args, **kwargs):
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        user = ProqcureMartUser.objects.filter(user_id=request.user.id).first()

        if user.status == ProqcureMartUserStatus.INACTIVE:
            return Response({'error': 'User is not Active'}, status=status.HTTP_400_BAD_REQUEST)

        product_details = ProQCureProduct.objects.filter(id=request.data['product_id']).first()
        request.data['details'] = ProqcureMartProductSerializer(product_details, context={'request': request}).data

        request.data['user'] = user.id
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class ProqcureMartSavedProductsViewSet(ModelViewSet):
    serializer_class = ProqcureMartSavedProductsSerializer
    permission_classes = (IsAuthenticated,)
    queryset = ProqcureMartSavedProducts.objects.all()

    def get_queryset(self):
        product_type = self.request.query_params.get('type', None)
        queryset = self.queryset.filter(user__user_id=self.request.user.id)
        if product_type:
            queryset = queryset.filter(type=product_type)
        return queryset

    def create(self, request, *args, **kwargs):
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id
        user = ProqcureMartUser.objects.filter(user_id=request.user.id).first()

        if user.status == ProqcureMartUserStatus.INACTIVE:
            return Response({'error': 'User is not Active'}, status=status.HTTP_400_BAD_REQUEST)

        existing_saved_products = ProqcureMartSavedProducts.objects.filter(
            user_id=user.id, product_id=request.data['product_id'], type=UserSaveProductsStatus.SAVE
        ).first()
        if existing_saved_products:
            existing_saved_products.delete()
            return Response({'success': 'Products unsave Successfully'}, status=status.HTTP_200_OK)

        request.data['user'] = user.id
        serializer = self.get_serializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ProqcureMartReportProductsViewSet(ModelViewSet):
    serializer_class = ProqcureMartReportProductsSerializer
    permission_classes = (IsAuthenticated,)
    queryset = ProqcureMartReportProducts.objects.all()

    def get_queryset(self):
        product_type = self.request.query_params.get('type', None)
        queryset = self.queryset.filter(user__user_id=self.request.user.id)
        if product_type:
            queryset = queryset.filter(type=product_type)
        return queryset

    def create(self, request, *args, **kwargs):
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id
        user = ProqcureMartUser.objects.filter(user_id=request.user.id).first()

        if user.status == ProqcureMartUserStatus.INACTIVE:
            return Response({'error': 'User is not Active'}, status=status.HTTP_400_BAD_REQUEST)

        request.data['user'] = user.id

        product_details = ProQCureProduct.objects.filter(id=request.data['product_id']).first()
        request.data['details'] = ProqcureMartProductSerializer(product_details, context={'request': request}).data

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        headers = self.get_success_headers(serializer.data)

        # context={
        #     'logo': logo,
        #     'organizatin_name': job_detail.organization.name,
        #     'owner_name' : f'{job_detail.organization.owner.first_name} {job_detail.organization.owner.last_name}',
        #     'job_title': job_detail.title,
        #     'job_description': job_detail.description,
        #     'user_name' : f'{request.user.first_name} {request.user.last_name}' 
        # }
        # send_email_function.delay(
        #     [settings.DEFAULT_ADMIN_EMAIL], 'bnbrun_report_jobs', context
        # )
        # send_fcm_push_notification.delay(
        #     "Job Report Acknowledgment",
        #     f"A job has been reported by {request.user.first_name} {request.user.last_name}. Please review and take necessary action. Thank you.",
        #     [job_detail.organization.owner.id]
        # )

        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


class ProqcureMartUserViewset(ConnectListModelMixin, ConnectUpdateModelMixin, GenericViewSet):
    serializer_class = MeSerializer
    permission_classes = (IsAuthenticated,)
    queryset = User.objects.all()

    def get_queryset(self):
        return self.queryset.filter(id=self.request.user.id)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        request.data['updated_by'] = request.user.id
        request.data['email'] = instance.email
        request.data['username'] = instance.username
        request.data['password'] = instance.password
        request.data['agree_terms'] = instance.agree_terms

        serializer = self.get_serializer(instance, data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)


class ProqcureMartProductReviewViewSet(ModelViewSet):
    serializer_class = ProqcureMartProductReviewSerializer
    permission_classes = (IsAuthenticated,)
    queryset = ProqcureMartProductReview.objects.all()

    def get_queryset(self):
        queryset=self.queryset
        product_id = self.request.query_params.get('product_id', None)
        if product_id:
            queryset = queryset.filter(product_id=product_id)
        return queryset

    def create(self, request, *args, **kwargs):
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        user = ProqcureMartUser.objects.filter(user_id=request.user.id).first()
        if user.status == ProqcureMartUserStatus.INACTIVE:
            return Response({'error': 'User is not Active'}, status=status.HTTP_400_BAD_REQUEST)
        request.data['user'] = user.id

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

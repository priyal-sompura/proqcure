"""
URL configuration for project project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenVerifyView

from qpms.api.views import (
    TokenObtainPairView, TokenRefreshView, RegistrationAPIView, MeViewSet, EmailVerificationAPIView, ChangePasswordAPIView, ForgotPasswordAPIView, MemberProfileViewSet,
    PasswordChangeAPIView, FCMRegisterDeviceAPIView ,ProQCureProductSkuAPIView, InquiryCustomSupplierAPIView, InquiryPurchaseOrderViewSet, InvoiceFetchDataViewSet,
    ProQCureSKUProductAPIView, ProjectSummaryAPIView , ProjectStatusAPIView, BOQDashboardAPIView ,DashboardDeliveryOrderAPIView ,InvoiceStatusAPIView, MRDashboardAPIView,
    InquiryDashboardAPIView, DashboardPurchaseOrderAPIView, ProjectCostAPIView, CategorySpendAPIView, CategorySpendSupplierAPIView, POSupplierListAPIView,
    DOSupplierListAPIView, PriceComparisionforCurrencyConversionAPIView, CurrencyConversionBulkUpdateViewSet, SupplierQuotationAnalyserAPIView
)
from qpms.api.urls import router


urlpatterns = [
    path(r'^i18n/', include('django.conf.urls.i18n')),
    path('admin/', admin.site.urls),
    path(r'api/token/', TokenObtainPairView.as_view(), name='token'),
    path(r'api/token/verify/', TokenVerifyView.as_view(), name='token_verify'),
    path(r'api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path(r'api/user/', RegistrationAPIView.as_view(), name='user'),
    path(r'api/me/', MeViewSet.as_view(), name='me'),
    path(r'api/verify-email/<str:verification_key>/', EmailVerificationAPIView.as_view(), name='verify-email'),
    path(r'api/forgot-password/', ForgotPasswordAPIView.as_view(), name='forgot_password'),
    path(r'api/change-password/validation/<str:verification_key>/', ChangePasswordAPIView.as_view(), name='change_password_validation'),
    path(r'api/change-password/<str:token>/', ChangePasswordAPIView.as_view(), name='change_password'),
    path(r'api/password-change/', PasswordChangeAPIView.as_view(), name='password_change'),
    path(r'api/user-profile/', MemberProfileViewSet.as_view(), name='user-profile'),
    path(r'api/fcm/register/device/', FCMRegisterDeviceAPIView.as_view(), name='fcm-register-device'),
    path(r'api/product/sku/', ProQCureSKUProductAPIView.as_view(), name='product-sku'),
    path(r'api/products/sku/', ProQCureProductSkuAPIView.as_view(), name='products-sku'),
    path(r'api/inquiry/supplier/', InquiryCustomSupplierAPIView.as_view(), name='inquiry-supplier'),
    path(r'api/inquiry/purchase-order/', InquiryPurchaseOrderViewSet.as_view(), name='inquiry-supplier'),
    path(r'api/purchase-order/invoice/', InvoiceFetchDataViewSet.as_view(), name='inquiry-supplier'),
    path(r'api/purchase-order/supplier/', POSupplierListAPIView.as_view(), name='po-suppliers'),
    path(r'api/delivery-order/supplier/', DOSupplierListAPIView.as_view(), name='do-suppliers'),
    path(r'api/supplier/quotation-analyser/', SupplierQuotationAnalyserAPIView.as_view(), name='do-suppliers'),
    path(r'api/inquiry/price/comparison/currency/conversions/update/', CurrencyConversionBulkUpdateViewSet.as_view(), name='inquiry-price-comparison-currency-conversions-update'),
    path(r'api/inquiry/price/comparison/currency/conversions/', PriceComparisionforCurrencyConversionAPIView.as_view(), name='inquiry-price-comparison-currency-conversions'),

    path(r'api/customer/dashboard/boq/', BOQDashboardAPIView.as_view(), name='dashboard-project-boq'),
    path(r'api/customer/dashboard/mr/', MRDashboardAPIView.as_view(), name='dashboard-project-mr'),
    path(r'api/customer/dashboard/inquiry/', InquiryDashboardAPIView.as_view(), name='dashboard-project-inquiry'),
    path(r'api/customer/dashboard/project-cost/', ProjectCostAPIView.as_view(), name='dashboard-project-cost'),
    path(r'api/customer/dashboard/project-summary/', ProjectSummaryAPIView.as_view(), name='dashboard-project-summary'),
    path(r'api/customer/dashboard/project-status/', ProjectStatusAPIView.as_view(), name='dashboard-project-status'),
    path(r'api/customer/dashboard/purchase-order/', DashboardPurchaseOrderAPIView.as_view(), name='dashboard-purchase-order'),
    path(r'api/customer/dashboard/delivery-order/', DashboardDeliveryOrderAPIView.as_view(), name='dashboard-delivery-order'),
    path(r'api/customer/dashboard/invoice/', InvoiceStatusAPIView.as_view(), name='dashboard-invoice'),
    path(r'api/customer/dashboard/category-spend/', CategorySpendAPIView.as_view(), name='dashboard-category-spend'),
    path(r'api/customer/dashboard/category-spend-supplier/', CategorySpendSupplierAPIView.as_view(), name='dashboard-category-spend-supplier'),

    path(r'api/', include(router.urls)),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

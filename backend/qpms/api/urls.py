from rest_framework.routers import DefaultRouter

from qpms.api.views import *

router = DefaultRouter()

# qpms
router.register('industries', IndustryViewSet, basename='industries')
router.register('contactus',ContactUsViewSet, basename='contactus')
router.register('business-structure', BusinessStructureViewSet, basename='business-structure')
router.register('country',CountryViewset, basename='country')
router.register('currencies',CurrencyViewset, basename='currencies')
router.register('product',ProductsViewSet, basename='product')
router.register('artifacts', ArtifactViewSet, basename='artifacts')
router.register('role-artifact-mapping', RoleArtifactMappingViewSet, basename='role-artifact-mapping')
router.register('fcm/notifications', FCMNotificationViewSet,basename='fcm-notifications')
router.register('footer', FooterViewSet,basename='footer')
# router.register('dashboardwidget', DashboardWidgetViewSet, basename='dashboardwidget')
# router.register('userdashboardwidget', UserDashboardWidgetViewSet, basename='userdashboardwidget')

#Member
# router.register('relationship-types', RelationshipTypeViewSet, basename='relationship-types')
# router.register('relationship', RelationshipViewSet, basename='relationship')
# router.register('emergency-contact', EmergencyContactViewSet, basename='emergency-contact')
# router.register('candidate-to-member', CandidatetoMemberViewSet, basename='candidate-to-member')
# router.register(r'member-salary', MemberSalaryViewSet, basename='member-salary')
# router.register(r'member-salary-logs', MemberSalaryLogsViewSet, basename='member-salary-logs')

# Suggestions
router.register(r'suggestions', SuggestionsViewSet, basename='suggestions')

# Organization
router.register(r'organizations/members', OrganizationMemberViewSet, basename='members')
router.register(r'organizations/currency/conversion', CurrencyConversionViewSet, basename='organization-currency-conversion')
router.register(r'organizations/uom/conversion', SupplierUOMConversionViewSet, basename='organization-uom-conversion')
router.register(r'organizations/member-types', MemberTypeViewSet, basename='member-types')
router.register(r'organizations/departments', DepartmentViewSet, basename='departments')
router.register(r'organizations/designations', DesignationViewSet, basename='designations')
router.register(r'organizations/role', RoleViewSet, basename='role')

# router.register(r'organizations/company', CompanyViewset, basename='company')
router.register(r'organizations/work-address', WorkAddressViewSet, basename='work-address')
router.register(r'company/documents', CompanyDocumentsViewSet, basename='company-documents')
router.register(r'company', CompanyViewSet, basename='company')
router.register(r'tax-class', TaxClassAPIView, basename='tax-class')

#projects
router.register(r'projects', ProjectViewSet, basename='projects')

# customer
router.register(r'boq-items', BOQItemsViewSet, basename='boq-items')
router.register(r'boq', BOQViewSet, basename='boq')
router.register(r'material-requisition-items', MaterialRequisitionItemsViewSet, basename='material-requisition-items')
router.register(r'material-requisition', MaterialRequisitionViewSet, basename='material-requisition')
router.register(r'fav-supplier-group', FavouriteSupplierGroupViewSet, basename='fav-supplier-group')
router.register(r'fav-supplier', FavouriteSupplierViewSet, basename='fav-supplier')
router.register(r'inquiry-item-supplier', InquiryItemSupplierViewSet, basename='inquiry-item-supplier')
router.register(r'inquiry-item', InquiryItemViewSet, basename='inquiry-item')
router.register(r'inquiry/suppliers', PriceComparisionSupplierViewSet, basename='inquiry-suppliers')
router.register(r'inquiry/customers', SupplierInquiryCustomerViewSet, basename='inquiry-customers')
router.register(r'inquiry/price/comparison', PriceComparisionforInquiryViewSet, basename='inquiry-price-comparision')
router.register(r'inquiry', InquiryViewSet, basename='inquiry')

#Social-Media
router.register(r'company-social-media', CompanySocialMediaViewSet, basename='company-social-media')
router.register(r'social-media', SocialMediaViewSet, basename='social-media')

#Supplier
router.register(r'import-product', ImportProductViewset, basename='import-product')
router.register(r'import-category', ImportCategoryViewset, basename='import-category')
router.register(r'product-specification', ProQCureProductSpecificationsViewSet, basename='product-specification')
router.register(r'categories', ProQCureCategoryViewSet, basename='categories')
router.register(r'products', ProQCureProductViewSet, basename='products')

#Supplier On-Boarding
router.register(r'supplier-onboarding', CustomOnboardingSuppliersViewSet, basename='supplier-onboarding')

# Quotation
router.register(r'quotation-item',QuotationItemViewSet, basename='quotation-item')
router.register(r'quotation', QuotationViewSet, basename='quotation')
router.register(r'customer/quotation',CustomerQuotationViewSet , basename='customer-quotation')

#Purchase-Order
router.register(r'supplier/purchase-order', SupplierPOViewSet, basename='supplier-purchase-order')
router.register(r'purchase-order', PurchaseOrderViewSet, basename='purchase-order')
router.register(r'purchase-order-item', PurchaseOrderItemViewSet, basename='purchase-order-item')

#Delivery-Order
router.register(r'delivery-order', DeliveryOrderViewSet, basename='delivery-order')
router.register(r'customer/delivery-order', CustomerDOViewSet, basename='customer-delivery-order')
router.register(r'delivery-order-item', DeliveryOrderItemViewSet, basename='delivery-order-item')

#Invoice
router.register(r'invoice', InvoiceViewSet, basename='invoice')
router.register(r'invoice-item', InvoiceItemViewSet, basename='invoice-item')
router.register(r'customer/invoice', CustomerInvoiceViewSet, basename='customer-invoice')

# ProQCure-Mart
router.register(r'proqcure-mart/products/review', ProqcureMartProductReviewViewSet, basename='proqcure-mart-products-review')
router.register(r'proqcure-mart/products/inquiry', ProqcureMartInquiryViewSet, basename='proqcure-mart-products-inquiry')
router.register(r'proqcure-mart/products', ProqcureMartProductsViewSet, basename='proqcure-mart-products')
router.register(r'proqcure-mart/saves-products', ProqcureMartSavedProductsViewSet, basename='proqcure-mart-products')
router.register(r'proqcure-mart/report-products', ProqcureMartReportProductsViewSet, basename='proqcure-mart-products')
router.register(r'proqcure-mart/user-profile', ProqcureMartUserViewset, basename='proqcure-mart-user-profile')
router.register(r'proqcure-mart/organization/details', ProQcureMartCompanyViewSet, basename='proqcure-mart-organization-details')
router.register(r'proqcure-mart/organization/review', ProqcureMartCompanyReviewViewset, basename='proqcure-mart-organization-review')

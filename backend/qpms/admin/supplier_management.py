from django.contrib import admin
from qpms.models import CustomOnboardingSuppliers ,CustomSuppliersCompanyAddress


class CustomOnboardingSuppliersAdmin(admin.ModelAdmin):
    list_display = ('organization','company_name','company_email_address','company_phone_number','contact_name','email_address','phone_number')

class CustomSuppliersCompanyAddressAdmin(admin.ModelAdmin):
    list_display = ('state','city','postal_code','address_line_1','address_line_2')

admin.site.register(CustomOnboardingSuppliers,CustomOnboardingSuppliersAdmin)
admin.site.register(CustomSuppliersCompanyAddress,CustomSuppliersCompanyAddressAdmin)
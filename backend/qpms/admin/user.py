from django.contrib import admin
from qpms.models import Address, User, ForgotPassword, EmailVerification, TaxClass

class Verification(admin.ModelAdmin):
    readonly_fields = ('verification_key',)

class AddressAdmin(admin.ModelAdmin):
    list_display = ('country', 'state', 'city', 'postal_code', 'address_line_1')

admin.site.register(User)
admin.site.register(EmailVerification)
admin.site.register(Address, AddressAdmin)
admin.site.register(ForgotPassword, Verification)
admin.site.register(TaxClass)

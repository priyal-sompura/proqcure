from django.contrib import admin
from qpms.models import (
    Organization, WorkAddress, Designation, Department, MemberType, Role, Company, CompanyDocuments, RoleArtifactMapping, InquiryCurrencyConversion
)


class OrganizationAdmin(admin.ModelAdmin):
    list_display = ('name', 'code')


admin.site.register(Organization)
admin.site.register(Designation)
admin.site.register(Department)
admin.site.register(WorkAddress)
admin.site.register(MemberType)
admin.site.register(Role)
admin.site.register(Company)
admin.site.register(CompanyDocuments)
admin.site.register(RoleArtifactMapping)
admin.site.register(InquiryCurrencyConversion)

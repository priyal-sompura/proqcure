from django.contrib import admin

from qpms.models import Industry, BusinessStructure, Artifact, Footer, FCMNotification, Currency, Country


admin.site.register(Industry)
admin.site.register(BusinessStructure)
admin.site.register(FCMNotification)
admin.site.register(Footer)
admin.site.register(Country)
admin.site.register(Currency)
# admin.site.register(DashboardWidget)
# admin.site.register(UserDashboardWidget)

class ArtifactAdmin(admin.ModelAdmin):
    list_display = ('id', 'name')

admin.site.register(Artifact, ArtifactAdmin)

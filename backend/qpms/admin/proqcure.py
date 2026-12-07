from django.contrib import admin

from qpms.models import ProQCureCategory


class ProQCureCategoryAdmin(admin.ModelAdmin):
    list_display = ('name','parent_category')


admin.site.register(ProQCureCategory , ProQCureCategoryAdmin)

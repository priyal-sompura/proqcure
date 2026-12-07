from django.contrib import admin
from qpms.models import *


class ProQCureProductSpecificationsAdmin(admin.ModelAdmin):
    list_display = ('name',)

class ProQCureProductAdmin(admin.ModelAdmin):
    list_display = ('name','description',)

class ImportProductAdmin(admin.ModelAdmin):
    list_display = ('product_import_sheet',)

class ProductVariationAdmin(admin.ModelAdmin):
    list_display = ('value',)
    
class ProductTaxClassAdmin(admin.ModelAdmin):
    list_display = ('value',)

admin.site.register(ProQCureProductSpecifications, ProQCureProductSpecificationsAdmin)
admin.site.register(ProQCureProduct, ProQCureProductAdmin)
admin.site.register(ImportProduct, ImportProductAdmin)
admin.site.register(ProductVariation, ProductVariationAdmin)
admin.site.register(ProductTaxClass, ProductTaxClassAdmin)





from django.contrib import admin

from qpms.models import Quotation,QuotationItem, QuotationItemsSpecification, SupplierUOMConversion, QuotationSupplierUOMConversion


class QuotationAdmin(admin.ModelAdmin):
    list_display = ('supplier','inquiry',)
    

class QuotationItemAdmin(admin.ModelAdmin):
    list_display = ('quotation',)


class QuotationItemsSpecificationAdmin(admin.ModelAdmin):
    list_display = ('quotation_item','product_specification','is_matched','comment')

admin.site.register(Quotation , QuotationAdmin)
admin.site.register(QuotationItem , QuotationItemAdmin)
admin.site.register(QuotationItemsSpecification)
admin.site.register(SupplierUOMConversion)
admin.site.register(QuotationSupplierUOMConversion)

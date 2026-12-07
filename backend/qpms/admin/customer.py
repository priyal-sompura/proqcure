from django.contrib import admin
from qpms.models import *


class BOQAdmin(admin.ModelAdmin):
    list_display = ('boq_number',)


class BOQItemsAdmin(admin.ModelAdmin):
    list_display = ('part_no', 'product_name')


class MaterialRequisitionItemsAdmin(admin.ModelAdmin):
    list_display = ('boq_qty', 'mr_qty')


class FavouriteSupplierGroupAdmin(admin.ModelAdmin):
    list_display = ('name',)


class InquiryAdmin(admin.ModelAdmin):
    list_display = ('inq_number', 'date')


class InquiryItemAdmin(admin.ModelAdmin):
    list_display = ('mr_qty', 'inq_qty')

class BOQItemsSpecificationAdmin(admin.ModelAdmin):
    list_display = ('value',)
    
admin.site.register(BOQ, BOQAdmin)
admin.site.register(BOQItems, BOQItemsAdmin)
admin.site.register(MaterialRequisition)
admin.site.register(MaterialRequisitionItems, MaterialRequisitionItemsAdmin)
admin.site.register(FavouriteSupplierGroup, FavouriteSupplierGroupAdmin)
admin.site.register(FavouriteSupplier)
admin.site.register(Inquiry, InquiryAdmin)
admin.site.register(InquiryItem, InquiryItemAdmin)
admin.site.register(InquiryItemSupplier)
admin.site.register(BOQItemsSpecification, BOQItemsSpecificationAdmin)
admin.site.register(CurrencyConversion)


from django.contrib import admin

from qpms.models import PurchaseOrder,PurchaseOrderItem


# class PurchaseOrderAdmin(admin.ModelAdmin):
#     list_display = ('inquiry',)
    

# class PurchaseOrderItemAdmin(admin.ModelAdmin):
#     list_display = ('purchase_order','supplier','inquiry_item','inq_qty','po_qty')


admin.site.register(PurchaseOrder)
admin.site.register(PurchaseOrderItem)
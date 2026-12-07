from django.contrib import admin
from qpms.models import DeliveryOrder ,DeliveryOrderItem


class DeliveryOrderAdmin(admin.ModelAdmin):
    list_display = ('delivery_number','delivery_date')


class DeliveryOrderItemAdmin(admin.ModelAdmin):
    list_display = ('delivery_order_qty','purchase_order_qty')


admin.site.register(DeliveryOrder, DeliveryOrderAdmin)
admin.site.register(DeliveryOrderItem, DeliveryOrderItemAdmin)
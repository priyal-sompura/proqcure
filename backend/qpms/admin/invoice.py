from django.contrib import admin
from qpms.models import Invoice,InvoiceItem


class InvoiceAdmin(admin.ModelAdmin):
    list_display = ('invoice_no','invoice_date')


admin.site.register(Invoice, InvoiceAdmin)
admin.site.register(InvoiceItem)
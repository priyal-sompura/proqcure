from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models import Base


class InvoiceStatus(models.IntegerChoices):
    PENDING= 1, _("Pending")
    APPROVED = 2, _("Approved")
    REJECTED = 3, _("Rejected")


class Invoice(Base):
    purchase_order = models.ForeignKey(
        'PurchaseOrder',
        related_name='purchase_order_invoice',
        verbose_name=pgettext_lazy('field','Purchase Order'),
        on_delete=models.CASCADE
    )
    delivery_order =models.ManyToManyField(
        'DeliveryOrder',
        related_name='delivery_order_invoice',
        verbose_name=pgettext_lazy('field','Delivery Orders')
    )
    invoice_no = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field','Invoice Number')
    )
    invoice_date = models.DateField(
        verbose_name=pgettext_lazy('field','Invoice Date')
    )
    supplier = models.ForeignKey(
        'Company',
        related_name='supplier_invoice',
        verbose_name=pgettext_lazy('field','Supplier'),
        on_delete=models.CASCADE
    )
    other_expenses = models.JSONField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Other Expenses')
    )
    remark = models.TextField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Remark')
    )
    amount = models.FloatField(
        verbose_name=pgettext_lazy('field', 'Amount')
    )
    status = models.IntegerField(
        choices=InvoiceStatus.choices,
        default=InvoiceStatus.PENDING,
        verbose_name=pgettext_lazy('field', 'Status')
    )
    due_date = models.DateField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Due Date')
    )
    note = models.TextField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Note')
    )
    terms = models.TextField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Terms')
    )
    attachement = models.FileField(
        upload_to='invoice_attachement/',
        blank=True,
        null=True
    )
    discount = models.JSONField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Discount')
    )


class InvoiceItem(Base):
    invoice = models.ForeignKey(
        'Invoice',
        related_name='invoice_item',
        verbose_name=pgettext_lazy('field','Invoice ID'),
        on_delete=models.CASCADE
    )
    delivery_order_item =models.ForeignKey(
        'DeliveryOrderItem',
        related_name='delivery_order_item_invoice_item',
        verbose_name=pgettext_lazy('field','Delivery Order Item ID'),
        on_delete=models.CASCADE
    )
    products_tax_class = models.JSONField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Product Tax Details')
    )
    invoice_qty = models.IntegerField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Invoice Qty')
    )
    unit_price = models.FloatField(
        verbose_name=pgettext_lazy('field', 'Unit Price')
    )

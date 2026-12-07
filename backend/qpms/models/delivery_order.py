
from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models import Base


class DeliveryItemStatus(models.IntegerChoices):
    NOT_DELIVERED= 1, _("Not Delivered")
    DELIVERED = 2, _("Delivered")


class DeliveryOrder(Base):
    purchase_order = models.ForeignKey(
        'PurchaseOrder',
        related_name='purchase_order_delivery_order',
        verbose_name=pgettext_lazy('field', 'Purchase Order ID'),
        on_delete=models.CASCADE
    )
    delivery_number =models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Delivery Order Number')
    )
    delivery_date = models.DateField(
        verbose_name=pgettext_lazy('field', 'Delivery Order Date')
    )
    supplier = models.ForeignKey(
        'Company',
        related_name='supplier_delivery_order',
        verbose_name=pgettext_lazy('field', 'Supplier ID'),
        on_delete=models.CASCADE
    )
    sent_by = models.ForeignKey(
        'User',
        related_name='do_sent_by',
        verbose_name=pgettext_lazy('field', 'DO Sent By'),
        blank=True, 
        null=True,
        on_delete=models.CASCADE,
    )
    send_at = models.DateTimeField(
        verbose_name=pgettext_lazy('field', 'Send at'),
        blank=True,
        null=True
    )
    is_draft = models.BooleanField(
        default=True,
        verbose_name=pgettext_lazy('field', 'Is Draft')
    )
    terms = models.TextField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Terms'),
    )
    notes = models.TextField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Notes')
    )
    attachement = models.FileField(
        upload_to='do_attachement/',
        blank=True,
        null=True
    )


class DeliveryOrderItem(Base):
    delivery_order = models.ForeignKey(
        'DeliveryOrder',
        related_name='delivery_order_item',
        verbose_name=pgettext_lazy('field', 'Delivery Order ID'),
        on_delete=models.CASCADE
    )
    purchase_order_item = models.ForeignKey(
        'PurchaseOrderItem',
        related_name='purchase_order_item_delivery_order_items',
        verbose_name=pgettext_lazy('field', 'Purchase Order Item ID'),
        on_delete=models.CASCADE
    )
    delivery_order_qty = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Delivery Order Qty')
    )
    purchase_order_qty = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'PO Qty')
    )
    status = models.IntegerField(
        choices=DeliveryItemStatus.choices,
        default=DeliveryItemStatus.NOT_DELIVERED,
        verbose_name=pgettext_lazy('field', 'Type')
    )
    remark = models.TextField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Remark')
    )

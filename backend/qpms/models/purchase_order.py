from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models import Base


class PurchaseOrderApprovalSatatus(models.IntegerChoices):
    PENDING = 1, _("Pending")
    APPROVED = 2, _("Approved")
    REJECTED = 3, _("Rejected")


class PurchaseOrder(Base):
    quotation = models.ForeignKey(
        'Quotation',
        related_name='po_quotation',
        verbose_name=pgettext_lazy('field', 'Quotation ID'),
        on_delete=models.CASCADE
    )
    supplier = models.ForeignKey(
        'Company',
        related_name='po_supplier',
        verbose_name=pgettext_lazy('field', 'Supplier ID'),
        on_delete=models.CASCADE
    )
    purchase_order_number = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Purchase Order Number')
    )
    purchase_order_date = models.DateField(
        verbose_name=pgettext_lazy('field', 'Purchase Order Date')
    )
    terms = models.TextField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Terms'),
    )
    is_draft = models.BooleanField(
        default=True,
        verbose_name=pgettext_lazy('field', 'Is Draft')
    )
    sent_by = models.ForeignKey(
        'User',
        related_name='po_sent_by',
        verbose_name=pgettext_lazy('field', 'PO Sent By'),
        blank=True, 
        null=True,
        on_delete=models.CASCADE,
    )
    send_at = models.DateTimeField(
        verbose_name=pgettext_lazy('field', 'Send at'),
        blank=True,
        null=True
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
    notes = models.TextField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Notes')
    )
    approval_status = models.IntegerField(
        choices=PurchaseOrderApprovalSatatus.choices,
        default=PurchaseOrderApprovalSatatus.PENDING,
        verbose_name=pgettext_lazy('field', 'Approval Status')
    )
    attachement = models.FileField(
        upload_to='po_attachement/',
        blank=True,
        null=True
    )
    purchase_order_amount = models.FloatField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Purchase Order Amount')
    )


class PurchaseOrderItem(Base):
    purchase_order = models.ForeignKey(
        'PurchaseOrder',
        related_name='purchase_order_item',
        verbose_name=pgettext_lazy('field', 'Purchase Order ID'),
        on_delete=models.CASCADE
    )
    quotation_item = models.ForeignKey(
        'QuotationItem',
        related_name='po_quotation_item',
        verbose_name=pgettext_lazy('field', 'Quotation Item ID'),
        on_delete=models.CASCADE
    )
    po_qty = models.IntegerField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'PO Qty')
    )
    quotation_qty = models.IntegerField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Quotation Qty')
    )
    unit_price = models.FloatField(
        verbose_name=pgettext_lazy('field', 'Unit Price')
    )
    due_date = models.DateField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Due Date')
    )

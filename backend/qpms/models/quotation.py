from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models import Base, DiscountChoices, CompanyType


class QuotationItemStatus(models.IntegerChoices):
    PENDING = 1, _("Pending")
    PARTIALLY_QUOTED = 2, _("Partially Quoted")
    COMPLETED = 3, _("Completed")
    REJECTED = 4, _("Rejected")


class Quotation(Base):
    inquiry = models.ForeignKey(
        'Inquiry',
        related_name='inquiry_quotations',
        verbose_name=pgettext_lazy('field', 'Inquiry ID'),
        on_delete=models.CASCADE
    )
    supplier = models.ForeignKey(
        "Company",
        related_name='supplier_quotations', 
        limit_choices_to={'type': CompanyType.SUPPLIER},
        verbose_name=pgettext_lazy('field', 'Supplier ID'),
        on_delete=models.CASCADE        
    )
    quotation_number = models.CharField(
        blank=True,
        null=True,
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Quotation Number')
    )
    quotation_date = models.DateField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Inquiry Date')
    )
    terms = models.TextField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Terms'),
    )
    is_draft = models.BooleanField(
        default=True,
        verbose_name=pgettext_lazy('field', 'Is Active')
    )
    send_by = models.ForeignKey(
        "User",
        related_name='quotation_send_by', 
        verbose_name=pgettext_lazy('field', 'Send By'),
        on_delete=models.CASCADE,
        blank=True,
        null=True
    )
    send_at = models.DateTimeField(
        auto_now=False,
        verbose_name=pgettext_lazy('field', 'Send at'),
        blank=True,
        null=True
    )
    other_expenses = models.JSONField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Other Expenses')
    )
    discount = models.JSONField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Discount')
    )
    remark = models.TextField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Remark')
    )
    quotation_revision = models.IntegerField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Quotation Revision')
    )
    currency = models.ForeignKey(
        'Currency',
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Currency'),
        related_name='quotation_currency',
        on_delete=models.CASCADE
    )
    total_quotation_amount = models.FloatField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Quotation Amount')
    )


class QuotationItem(Base):
    quotation = models.ForeignKey(
        'Quotation',
        related_name='quotation_items',
        verbose_name=pgettext_lazy('field', 'Quotation ID'),
        on_delete=models.CASCADE
    )
    inquiry_item = models.ForeignKey(
        'InquiryItem',
        related_name='inquiry_item_quotations',
        verbose_name=pgettext_lazy('field', 'Inquiry Item ID'),
        on_delete=models.CASCADE
    )
    quotation_qty = models.FloatField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Quotation Qty')
    )
    supplier_quotation_qty = models.FloatField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Supplier Quotation Qty')
    )
    product = models.ForeignKey(
        'ProQCureProduct',
        blank=True,
        null=True,
        related_name='project_quotation',
        verbose_name=pgettext_lazy('field', 'Product Quotation'),
        on_delete=models.CASCADE
    )
    sku = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Part No')
    )
    products_tax_class = models.JSONField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Product Tax Details')
    )
    unit_price = models.FloatField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', "Price")
    )
    status = models.IntegerField(
        choices=QuotationItemStatus.choices,
        default=QuotationItemStatus.PENDING,
        verbose_name=pgettext_lazy('field', 'Status')
    )
    validity_end_date = models.DateField(
        auto_now=False,
        verbose_name=pgettext_lazy('field', 'Validity End Date'),
        blank=True,
        null=True
    )
    delivery_due_date = models.DateField(
        auto_now=False,
        verbose_name=pgettext_lazy('field', 'Delivery Due Date'),
        blank=True,
        null=True
    )
    uom = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'UOM')
    )
    discount_type = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Discount Type'),
        choices=DiscountChoices.choices,
        default=DiscountChoices.NO_DISCOUNT
    )
    discount_value = models.FloatField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Discount Value')
    )


class QuotationItemsSpecification(Base):
    quotation_item = models.ForeignKey(
        'QuotationItem',
        related_name='quotation_items_specification',
        verbose_name=pgettext_lazy('field', 'Quotation ID'),
        on_delete=models.CASCADE
    )
    product_specification = models.ForeignKey(
        'BOQItemsSpecification',
        related_name='quotation_items_product_specification',
        verbose_name=pgettext_lazy('field', 'Product Specification ID'),
        on_delete=models.CASCADE
    )
    is_matched = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Active')
    )
    comment = models.TextField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Comment')
    )


class QuotationSupplierUOMConversion(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='quotation_organization_uom_conversion',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    quotation = models.ForeignKey(
        'Quotation',
        related_name='quotation_uom_conversion',
        verbose_name=pgettext_lazy('field', 'Quotation'),
        on_delete=models.CASCADE
    )
    from_uom = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'From UOM')
    )
    to_uom = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'To UOM')
    )
    from_uom_rate = models.FloatField(
        verbose_name=pgettext_lazy('field', 'From UOM Rate')
    )
    to_uom_rate = models.FloatField(
        verbose_name=pgettext_lazy('field', 'To UOM Rate')
    )

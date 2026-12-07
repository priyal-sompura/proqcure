from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _
from django.dispatch import receiver
from django.db.models.signals import post_save

from qpms.models import Base, Organization
from qpms.utils.constants import PROQCUREPRODUCTSPECIFICATION 
from qpms.storage_backends import QRCodeFileStorage ,ProductImageStorage


class ProductStatusChoices(models.IntegerChoices):
    ACTIVE = 1, _('Active')
    INACTIVE = 2, _('Inactive')


class DiscountChoices(models.IntegerChoices):
    NO_DISCOUNT = 1, _('No Discount')
    DISCOUNT_PERCENTAGE = 2, _('Discount Percentage')
    FIXED_DISCOUNT_PRICE = 3, _('Discount Price')


class ProQCureProduct(Base):
    supplier = models.ForeignKey(
        'Company',
        related_name='supplier_products',
        verbose_name=pgettext_lazy('field', 'Company ID'),
        blank=True,
        null=True,
        on_delete=models.CASCADE
    )
    category = models.ManyToManyField(
        "ProQCureCategory",
        related_name='category_products', 
        verbose_name=pgettext_lazy('field', 'Category ID')
    )
    name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Product Name'),                   
    )
    description = models.TextField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Product Description')
    )
    status = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Status'),
        choices=ProductStatusChoices.choices,
        default=ProductStatusChoices.ACTIVE
    )
    uom = models.CharField(
        blank=True,
        null=True,
        max_length=50,
        verbose_name=pgettext_lazy('field', 'UOM')
    )
    sku = models.CharField(
        verbose_name=pgettext_lazy('field', 'SKU'),
        max_length=50
    )
    qr_code = models.FileField(
        storage=QRCodeFileStorage(),
        verbose_name=pgettext_lazy('field', 'QR code'),
        blank=True,
        null=True
    )
    is_physical_product = models.BooleanField(
        verbose_name=pgettext_lazy('field', 'Is Physical Product'),
        default=True
    )
    meta_title = models.CharField(
        max_length=255, 
        blank=True, 
        null=True, 
        verbose_name=pgettext_lazy('field', 'Meta Title')
    )
    meta_description = models.TextField(
        blank=True, 
        null=True, 
        verbose_name=pgettext_lazy('field', 'Meta Description')
    )
    meta_tag_keywords = models.TextField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Meta Tag Keywords')
    )
    price = models.FloatField(
        verbose_name=pgettext_lazy('field', 'Price'),
        blank=True, 
        null=True
    )
    discount_type = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Discount Type'),
        choices=DiscountChoices.choices,
        default=DiscountChoices.NO_DISCOUNT
    )
    discount_value = models.IntegerField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Discount Value')
    )
    image = models.FileField(
        storage=ProductImageStorage(),
        blank=True,
        null=True
    )
    
    class Meta:
        unique_together = (('supplier', 'sku'))


class ProQCureProductSpecifications(Base):
    organization = models.ForeignKey(
        'organization',
        related_name='proqcure_product_specifications',
        verbose_name=pgettext_lazy('field', 'ProQCureproductspecifications'),
        on_delete=models.CASCADE
    )
    name =models.CharField(
        max_length=128, 
        verbose_name=pgettext_lazy('field', 'name')
    )
    is_system_default = models.BooleanField(
        default=True,
        verbose_name=pgettext_lazy('field', 'Is System Default')
    )

    class Meta:
        unique_together =('organization','name')


class ProductVariation(Base) :
    product = models.ForeignKey(
        "ProQCureProduct",
        related_name='product_variations',
        verbose_name=pgettext_lazy('field', 'Product ID'),
        on_delete=models.CASCADE
    )
    product_specification = models.ForeignKey(
        "ProQCureProductSpecifications",
        related_name='product_specifications',
        verbose_name=pgettext_lazy('field', 'Product Specification ID'),
        on_delete=models.CASCADE
    )
    value = models.CharField( 
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Product Value')
    )

    class Meta:
        unique_together =('product','product_specification')


class ProductTaxClass(Base):
    product = models.ForeignKey(
        "ProqcureProduct",
        related_name='products_tax_class',
        verbose_name=pgettext_lazy('field', 'ProductTaxClass ID'),
        on_delete=models.CASCADE
    )
    tax_class = models.ForeignKey(
        "TaxClass",
        related_name='tax_classes',
        verbose_name=pgettext_lazy('field', 'TaxClass ID'),
        on_delete=models.CASCADE
    )
    value = models.CharField( 
        max_length=255,
        verbose_name=pgettext_lazy('field', 'ProductTaxClass Value')
    )
    
    class Meta:
        unique_together =('product','tax_class')
    

class ProductMedia(Base):
    product = models.ForeignKey(
        "ProqcureProduct",
        related_name='product_media',
        verbose_name=pgettext_lazy('field', 'ProductMedia ID'),
        on_delete=models.CASCADE
    )
    image = models.FileField(
        storage=ProductImageStorage(),
        blank=True,
        null=True
    )


class ImportProduct(Base):
    company = models.ForeignKey(
        'Company',
        related_name='import_company_products',
        verbose_name=pgettext_lazy('field', 'Company ID'),
        on_delete=models.CASCADE
    )
    product_import_sheet = models.FileField(
        upload_to='product_import_sheets/'
    )
    is_process_completed = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Process Completed')
    )
    is_email_sent = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Email Sent')
    )


@receiver(post_save, sender=Organization)
def save_user_profile(sender, instance, created, **kwargs):
    if created:
        organization = instance
        existing_specifications_count = ProQCureProductSpecifications.objects.filter(organization=organization).count()
        if existing_specifications_count == 0:
            proqcureproductspecification_objs = []
            for specifications in PROQCUREPRODUCTSPECIFICATION:
                proqcureproductspecification_objs.append(
                    ProQCureProductSpecifications(
                        organization=organization,
                        name=specifications
                    )
                )
            ProQCureProductSpecifications.objects.bulk_create(proqcureproductspecification_objs)

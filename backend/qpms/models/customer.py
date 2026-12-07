from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models.base import Base
from qpms.models.organization import CompanyType


class StatusType(models.IntegerChoices):
    IN_REVIEW = 1, _("In_review")
    APPROVE = 2, _("Approve")
    REJECT = 3, _("Reject")


class FavouriteSupplierGroup(Base):
    supplier = models.ForeignKey(
        'Company',
        limit_choices_to={'type': CompanyType.SUPPLIER},
        related_name='favourite_supplier_groups',
        verbose_name=pgettext_lazy('field', 'Supplier ID'),
        on_delete=models.CASCADE
    )
    name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Favourite Supplier Group Name'),
    )
    class Meta:
        unique_together =('supplier', 'name')


class FavouriteSupplier(Base):
    fav_supplier_group = models.ForeignKey(
        'FavouriteSupplierGroup',
        related_name='favourite_suppliers',
        verbose_name=pgettext_lazy('field', 'Favourite Supplier'),
        on_delete=models.CASCADE
    )
    supplier = models.ForeignKey(
        'Company',
        related_name='favourite_selected_suppliers',
        limit_choices_to={'type': CompanyType.SUPPLIER},
        verbose_name=pgettext_lazy('field', 'Supplier ID'),
        on_delete=models.CASCADE
    )
    class Meta:
        unique_together =('fav_supplier_group', 'supplier')


class BOQ(Base):
    customer = models.ForeignKey(
        'Company',
        related_name='boq_customers',
        limit_choices_to={'type': CompanyType.CUSTOMER},
        verbose_name=pgettext_lazy('field', 'Customer ID'),
        on_delete=models.CASCADE
    )
    boq_number = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'BOQ Number')
    )
    project = models.ForeignKey(
        'Project',
        related_name='boq_projects',
        verbose_name=pgettext_lazy('field', 'Project ID'),
        on_delete=models.CASCADE,
    )
    attachement = models.FileField(
        upload_to='boq_attachement/',
        blank=True,
        null=True
    )

    class Meta:
        unique_together = ('customer', 'project', 'boq_number')


class BOQItemsSpecification(Base):
    product_specification = models.ForeignKey(
        'ProQCureProductSpecifications',
        related_name= 'boqitem_product_specification',
        verbose_name=pgettext_lazy('field', 'BoqItem_Product_Specification'),
        on_delete=models.CASCADE
    )
    boq_item = models.ForeignKey(
        'BOQItems',
        related_name= 'boqitems_specifications',
        verbose_name=pgettext_lazy('field', 'BOQItems_specification'),
        on_delete=models.CASCADE
    )
    value =models.CharField(
        max_length=255,
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'value')
    )


class BOQItems(Base):
    boq = models.ForeignKey(
        'BOQ',
        related_name='boq_items',
        verbose_name=pgettext_lazy('field', 'BOQ ID'),
        on_delete=models.CASCADE
    )
    part_no = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Part No')
    )
    product_name = models.CharField(
        max_length=255,
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Product Name')
    )
    product_description = models.TextField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Description')
    )
    product_size = models.CharField(
        max_length=255,
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Product Size')
    )
    boq_qty = models.IntegerField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'BOQ Qty')
    )
    uom = models.CharField(
        max_length=50,
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'UOM')
    )
    remark = models.TextField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Remark')
    )
    price = models.FloatField(
        blank=True,  
        null=True,
        verbose_name=pgettext_lazy('field', "Price")
    )
    due_date = models.DateField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Due Date')
    )


class MaterialRequisition(Base):
    customer = models.ForeignKey(
        'Company',
        limit_choices_to={'type': CompanyType.CUSTOMER},
        related_name='customer_material_requisitions',
        verbose_name=pgettext_lazy('field', 'Customer ID'),
        on_delete = models.CASCADE
    )
    mr_number =models.CharField(
        max_length=255,
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Mr Number')
    )
    boq = models.ForeignKey(
        'BOQ',
        related_name= 'boq_material_requisitions',
        verbose_name=pgettext_lazy('field', 'BOQ Material'),
        on_delete=models.CASCADE
    )
    attachement = models.FileField(
        upload_to='mr_attachement/',
        blank=True,
        null=True
    )
    mr_date = models.DateField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field','MR Date')
    )

    class Meta:
        unique_together = ('customer', 'boq', 'mr_number')


class MaterialRequisitionItems(Base):
    material_requisition = models.ForeignKey(
        'MaterialRequisition',
        related_name= 'material_requisitions_items',
        verbose_name=pgettext_lazy('field', 'MR Items'),
        on_delete=models.CASCADE
    )
    boq_item = models.ForeignKey(
        'BOQItems',
        related_name= 'boq_material_requisition_items',
        verbose_name=pgettext_lazy('field', 'BOQ Items'),
        on_delete=models.CASCADE
    )
    boq_qty = models.IntegerField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'BOQ Qty'),
    )
    mr_qty = models.IntegerField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'MR Qty'),
    )
    status = models.IntegerField(
        choices=StatusType.choices,
        default=StatusType.IN_REVIEW,
        verbose_name=pgettext_lazy('field', 'Type')
    )
    due_date = models.DateField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Due Date')
    )


class Inquiry(Base):
    project = models.ForeignKey(
        'Project',
        blank=True,
        null=True,
        related_name='project_inquiry',
        verbose_name=pgettext_lazy('field', 'Project '),
        on_delete=models.CASCADE,
    )
    organization = models.ForeignKey(
        'Organization',
        blank=True,
        null=True,
        related_name='organization_inquiry',
        verbose_name=pgettext_lazy('field', 'Organization ID'),
        on_delete=models.CASCADE,
    )
    material_requisition = models.ForeignKey(
        'MaterialRequisition',
        related_name='material_requisition_inquiry',
        verbose_name=pgettext_lazy('field', 'MR ID'),
        on_delete=models.CASCADE,
        blank=True, 
        null=True
    )
    inq_number = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Inquiry Number')
    )
    date = models.DateField(
        verbose_name=pgettext_lazy('field', 'Inquiry Date')
    )
    is_draft = models.BooleanField(
        default=True,
        verbose_name=pgettext_lazy('field', 'Is Draft')
    )
    sent_by = models.ForeignKey(
        'User',
        related_name='inquiry_sent_by',
        verbose_name=pgettext_lazy('field', 'User Sent By'),
        blank=True, 
        null=True,
        on_delete=models.CASCADE,
    )
    terms = models.TextField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'Terms'),
    )
    class Meta:
        unique_together = ('organization', 'inq_number')


class InquiryItem(Base):
    inquiry = models.ForeignKey(
        'Inquiry',
        related_name= 'inquiry_items',
        verbose_name=pgettext_lazy('field', 'Inquiry Items'),
        on_delete=models.CASCADE
    )
    material_requisition_items = models.ForeignKey(
        'MaterialRequisitionItems',
        related_name= 'material_requisition_items_inquiry_items',
        verbose_name=pgettext_lazy('field', 'MR_Items'),
        on_delete=models.CASCADE
    )
    mr_qty = models.IntegerField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'MR Qty'),
    )
    inq_qty = models.IntegerField(
        blank=True, 
        null=True,
        verbose_name=pgettext_lazy('field', 'InquiryItem Qty'),
    )
    due_date = models.DateField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Due Date')
    )


class InquiryItemSupplier(Base):
    inquiry_item = models.ForeignKey(
        'InquiryItem',
        related_name= 'inquiry_items_suppliers',
        verbose_name=pgettext_lazy('field', 'Inquiry Items Supplier'),
        on_delete=models.CASCADE
    )
    supplier = models.ForeignKey(
        'Company',
        blank=True,
        null=True,
        related_name='supplier_inquiry_items',
        verbose_name=pgettext_lazy('field', 'Supplier ID'),
        on_delete=models.CASCADE
    )
    custom_supplier = models.ForeignKey(
        'CustomOnboardingSuppliers',
        blank=True,
        null=True,
        related_name='custom_supplier_inquiry_items',
        verbose_name=pgettext_lazy('field', 'Custom Supplier ID'),
        on_delete=models.CASCADE
    )
    is_send = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Sent')
    )

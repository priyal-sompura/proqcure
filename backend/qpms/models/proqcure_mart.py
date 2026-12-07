from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models import Base


class UserSaveProductsStatus(models.IntegerChoices):
    SAVE = 1, _('Save')
    SUBSCRIBE = 2, _('Subscribe')


class ReportOrInquiryProductsStatus(models.IntegerChoices):
    REPORT = 1, _('Report')
    INQUIRY = 2, _('Inquiry')


class ProqcureMartUserStatus(models.IntegerChoices):
    ACTIVE = 1, _('Active')
    INACTIVE = 2, _('Inactive')


class ProqcureMartUser(Base):
    user = models.OneToOneField(
        'User',
        related_name='proqcure_mart_user_profile',
        verbose_name=pgettext_lazy('field', 'User'),
        on_delete=models.CASCADE
    )
    status = models.IntegerField(
        choices=ProqcureMartUserStatus.choices,
        default=ProqcureMartUserStatus.ACTIVE,
        verbose_name=pgettext_lazy('field', 'User Status')
    )
    deactivated_at = models.DateTimeField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Deactivated At')
    )


class ProqcureMartSavedProducts(Base):
    user = models.ForeignKey(
        'ProqcureMartUser',
        related_name='user_save_products',
        verbose_name=pgettext_lazy('field', 'User'),
        on_delete=models.CASCADE
    )
    product_id = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Product ID')
    )
    type = models.IntegerField(
        choices=UserSaveProductsStatus.choices,
        default=UserSaveProductsStatus.SAVE,
        verbose_name=pgettext_lazy('field', 'User Product Type')
    )

    class Meta:
        unique_together = ("user", "product_id")


class ProqcureMartReportProducts(Base):
    user = models.ForeignKey(
        'ProqcureMartUser',
        related_name='user_report_products',
        verbose_name=pgettext_lazy('field', 'User'),
        on_delete=models.CASCADE
    )
    product_id = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Product ID')
    )
    type = models.IntegerField(
        choices=ReportOrInquiryProductsStatus.choices,
        default=ReportOrInquiryProductsStatus.REPORT,
        verbose_name=pgettext_lazy('field', 'User Product Report or Applied'),
    )
    details = models.JSONField(
        verbose_name=pgettext_lazy('field', 'Job Details')
    )

class Meta:
        unique_together = ("user", "product_id")


class ProqcureMartInquiry(Base):
    user = models.ForeignKey(
        'ProqcureMartUser',
        related_name='user_products_inquiry',
        verbose_name=pgettext_lazy('field', 'User'),
        on_delete=models.CASCADE
    )
    product_id = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Product ID')
    )
    quantity = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Product ID')
    )
    details = models.JSONField(
        verbose_name=pgettext_lazy('field', 'Job Details')
    )


class ProqcureMartProductReview(Base):
    user = models.ForeignKey(
        'ProqcureMartUser',
        related_name='user_products_review',
        verbose_name=pgettext_lazy('field', 'User'),
        on_delete=models.CASCADE
    )
    product_id = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Product ID')
    )
    review = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Organization Review')
    )
    description = models.TextField(
        verbose_name=pgettext_lazy('field', 'Organization Review Description'),
        blank=True,
        null=True
    )


class ProqcureMartCompanyReview(Base):
    company = models.ForeignKey(
        'Company',
        related_name='proqcure_mart_review_organization',
        verbose_name=pgettext_lazy('field', 'Company'),
        on_delete=models.CASCADE
    )
    user = models.ForeignKey(
        'ProqcureMartUser',
        related_name='proqcure_mart_review_user',
        verbose_name=pgettext_lazy('field', 'User'),
        on_delete=models.CASCADE
    )
    source = models.CharField(
        max_length=32,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Source')
    )
    review = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Company Review')
    )
    description = models.TextField(
        verbose_name=pgettext_lazy('field', 'Company Review Description'),
        blank=True,
        null=True
    )
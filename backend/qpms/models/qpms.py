from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models import Base

class Currency(Base):
    name = models.CharField(
        verbose_name=pgettext_lazy('field', 'Name'),
        max_length=100,
        unique=True
    )
    
    def __str__(self):
        return self.name
    
class Country(Base):
    name = models.CharField(
        verbose_name=pgettext_lazy('field', 'Name'),
        max_length=100,
        unique=True
    )

    def __str__(self):
        return self.name


class Industry(Base):
    name = models.CharField(
        verbose_name=pgettext_lazy('field', 'Name'),
        max_length=100,
        unique=True
    )

    def __str__(self):
        return self.name


class BusinessStructure(Base):
    name = models.CharField(
        verbose_name=pgettext_lazy('field', 'Name'),
        max_length=100,
        unique=True
    )

    def __str__(self):
        return self.name


class Artifact(Base):
    class ArtifactTypes(models.TextChoices):
        MODULE = 'MODULE', _('Module')
        SUB_MODULE = 'SUB_MODULE', _('Sub Module')
        FEATURE = 'FEATURE', _('Feature')
        SUB_FEATURE = 'SUB_FEATURE', _('Sub Feature')
        PAGE = 'PAGE', _('Page')
        FIELD = 'FIELD', _('Field')

    name = models.CharField(
        verbose_name=pgettext_lazy('field', 'Name'),
        max_length=255
    )
    slug = models.CharField(
        verbose_name=pgettext_lazy('field', 'Slug'),
        max_length=255,
        unique=True
    )
    parent = models.ForeignKey(
        'self',
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Parent Artifact'),
        related_name='artifact_parents',
        on_delete=models.CASCADE
    )
    products = models.ManyToManyField(
        'Product',
        related_name='product_artifact_mapping',
        verbose_name=pgettext_lazy('field', 'Products')
    )
    type = models.CharField(
        max_length=20,
        choices=ArtifactTypes.choices,
        default=ArtifactTypes.MODULE,
    )
    api_endpoints = models.JSONField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'API Endpoints')
    )
    order = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Order')
    )
    is_active = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Active'),
    )

    class Meta:
        unique_together = (('parent', 'order'))

    def __str__(self):
        return self.name


class Footer(Base):
    name = models.CharField(
        verbose_name=pgettext_lazy('field', 'Name'),
        max_length=100,
    )
    source = models.CharField(
        blank=True,
        null=True,
        max_length=16,
        verbose_name=pgettext_lazy('field', 'Source')
    )
    is_active = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Active'),
    )


class FCMNotification(models.Model):
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=pgettext_lazy('field', 'Created at')
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=pgettext_lazy('field', 'Updated at')
    )
    user = models.ForeignKey(
        'User',
        related_name='user_notification',
        verbose_name=pgettext_lazy('field', 'User'),
        on_delete=models.CASCADE
    )
    device = models.IntegerField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Device')
    )
    source = models.CharField(
        blank=True,
        null=True,
        max_length=16,
        verbose_name=pgettext_lazy('field', 'Source')
    )
    message = models.TextField(
        verbose_name=pgettext_lazy('field', 'Message'),
    )
    is_sent = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Sent'),
    )
    is_read = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Read'),
    )


# class DashboardWidget(Base):
#     name = models.CharField(
#         verbose_name=pgettext_lazy('field', 'Name'),
#         max_length=100,
#     )
#     order = models.IntegerField(
#         verbose_name=pgettext_lazy('field', 'Order'),
#         max_length=100,
#     )
#     position = models.JSONField(
#         verbose_name=pgettext_lazy('field', 'Position'),
#     )
#     is_pin = models.BooleanField(
#         default=False,
#         verbose_name=pgettext_lazy('field', 'Is Pin'),
#     )
#     is_view = models.BooleanField(
#         default=False,
#         verbose_name=pgettext_lazy('field', 'Is View'),
#     )


# class UserDashboardWidget(Base):
#     dashboardWidget = models.ForeignKey(
#         'DashboardWidget',
#         related_name='dashboard_widget',
#         verbose_name=pgettext_lazy('field', 'Dashboard Widget'),
#         on_delete=models.CASCADE
#     )
#     user = models.ForeignKey(
#         'User',
#         verbose_name=pgettext_lazy('field', 'User'),
#         on_delete=models.CASCADE,
#         related_name='user_widget'
#     )
#     position = models.JSONField(
#         verbose_name=pgettext_lazy('field', 'Position'),
#     )
#     is_pin = models.BooleanField(
#         default=False,
#         verbose_name=pgettext_lazy('field', 'Is Pin'),
#     )
#     is_view = models.BooleanField(
#         default=False,
#         verbose_name=pgettext_lazy('field', 'Is View'),
#     )

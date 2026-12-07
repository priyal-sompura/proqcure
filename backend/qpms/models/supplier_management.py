from django.db import models
from django.utils.translation import pgettext_lazy

from qpms.models import Base


class CustomOnboardingSuppliers(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='organization_onboarding_suppliers',
        verbose_name=pgettext_lazy('field', 'Organization ID'),
        on_delete=models.CASCADE
    )
    company_name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Company Name')
    )
    company_email_address = models.JSONField(
        verbose_name = pgettext_lazy('field', 'Company Email Address')
    )
    company_phone_number = models.CharField(
        max_length = 20,
        verbose_name = pgettext_lazy('field', 'Company Phone Number')
    )
    contact_name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Contact Name')
    )
    email_address = models.EmailField(
        verbose_name = pgettext_lazy('field', 'Email Address')
    )
    phone_number = models.CharField(
        max_length = 20,
        verbose_name = pgettext_lazy('field', 'Phone Number')
    )

    class Meta:
        unique_together = (('organization', 'company_name'),)


class CustomSuppliersCompanyAddress(Base):
    custom_onboarding_suppliers = models.ForeignKey(
        'CustomOnboardingSuppliers',
        related_name='supplier_company_address',
        verbose_name=pgettext_lazy('field', 'Custom Onboarding Suppliers'),
        on_delete=models.CASCADE
    )
    country = models.ForeignKey(
        'Country',
        related_name='supplier_company_address_country',
        verbose_name=pgettext_lazy('field', 'Country'),
        on_delete=models.CASCADE
    )
    state = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'State')
    )
    city = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'City')
    )
    postal_code = models.CharField(
        max_length=100,
        verbose_name=pgettext_lazy('field', 'Postal Code')
    )
    address_line_1 = models.TextField(
        max_length=500,
        verbose_name=pgettext_lazy('field', 'Address Line 1')
    )
    address_line_2 = models.TextField(
        max_length=500,
        verbose_name=pgettext_lazy('field', 'Address Line 2')
    )
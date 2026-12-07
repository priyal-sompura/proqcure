from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _
from django.dispatch import receiver
from django.db.models.signals import post_save

from qpms.models.qpms import Artifact
from qpms.models import Base, MemberType
from qpms.storage_backends import CompanyDocumentsStorage, PrivateMediaStorage
from qpms.utils.constants import DEPARTMENTS, DESIGNATIONS, MEMBERTYPE, ADMINROLE


def default_working_days():
    return {
        "Monday": False,
        "Tuesday": False,
        "Wednesday": False,
        "Thursday": False,
        "Friday": False,
        "Saturday": False,
        "Sunday": False
    }


class CompanyType(models.IntegerChoices):
    CUSTOMER = 1, _("Customer")
    SUPPLIER = 2, _("Supplier")


class Organization(Base):
    owner = models.ForeignKey(
        'User',
        unique=True,
        on_delete=models.CASCADE,
        verbose_name=pgettext_lazy('field', 'Owner ID'),
        related_name='owner'
    )


class Company(Base):
    organization = models.ForeignKey(
        'Organization',
        verbose_name=pgettext_lazy('field', 'Organization ID'),
        on_delete=models.CASCADE,
        related_name='organization_company'
    )
    type = models.IntegerField(
        choices=CompanyType.choices,
        default=CompanyType.CUSTOMER,
        verbose_name=pgettext_lazy('field', 'Type')
    )
    billing_address = models.ForeignKey(
        'WorkAddress',
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Billing Address'),
        related_name='billing_address_organizations',
        on_delete=models.CASCADE,
    )
    business_address = models.ForeignKey(
        'WorkAddress',
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Business Address'),
        related_name='business_address_organizations',
        on_delete=models.CASCADE,
    )
    name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Name'),
    )
    code = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Code')
    )
    logo = models.FileField(
        # storage=PrivateMediaStorage(),
        upload_to='Logo/',
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Show products in proqure mart')
    )
    business_structure = models.ForeignKey(
        'BusinessStructure',
        verbose_name=pgettext_lazy('field', 'Business Structure'),
        on_delete=models.CASCADE,
        blank=True,
        null=True
    )
    country = models.ForeignKey(
        'Country',
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Country'),
        related_name='company_country',
        on_delete=models.CASCADE
    )
    industry = models.ForeignKey(
        'Industry',
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Industry'),
        related_name='organization_industries',
        on_delete=models.CASCADE
    )
    description = models.TextField(
        verbose_name=pgettext_lazy('field', 'Description'),
        blank=True,
        null=True
    )
    email = models.EmailField(
        verbose_name=pgettext_lazy('field', 'Business Email'),
        blank=True,
        null=True
    )
    country_code =models.CharField(
        max_length=20,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', "Country code")
    )
    fax_no = models.CharField(
        max_length=20,
        verbose_name=pgettext_lazy('field', 'Fax Number'),
        blank=True,
        null=True
    )
    fax_country_code =models.CharField(
        max_length=20,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', "Fax Country code")
    )
    phone_number = models.CharField(
        max_length=20,
        verbose_name=pgettext_lazy('field', 'Phone Number'),
        blank=True,
        null=True
    )
    working_days = models.JSONField(
        default=default_working_days,
        verbose_name=pgettext_lazy('field', 'Working Days')
    )
    show_product_in_proqcure_mart = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Show Products In ProQCure Mart'),
    )
    currency = models.ForeignKey(
        'Currency',
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Currency'),
        related_name='company_currency',
        on_delete=models.CASCADE
    )
    website = models.URLField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Website URL'),
    )
    linkedin = models.URLField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Linkedin URL'),
    )
    twitter = models.URLField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Twitter URL'),
    )
    facebook = models.URLField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Facebook URL'),
    )
    instagram = models.URLField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Instagram URL'),
    )

    class Meta:
        unique_together = (('organization', 'type'), ('organization', 'code'))

    def __str__(self):
        return self.name


class CompanyDocuments(Base):
    company = models.ForeignKey(
        'Company',
        related_name='company_document',
        verbose_name=pgettext_lazy('field', 'company'),
        on_delete=models.CASCADE
    )
    identification_name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Identification Name')
    )
    identification_file = models.FileField( 
        storage=CompanyDocumentsStorage,
        verbose_name=pgettext_lazy('field', 'Identification File'),
    )
    identification_expiry = models.DateField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Identification Expiry')
    )


class Designation(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='designations',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    name = models.CharField(
        max_length=200,
        verbose_name=pgettext_lazy('field', 'Designation')
    )

    class Meta:
        unique_together = ('organization', 'name')

    def __str__(self):
        return self.name


class Department(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='departments',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    name = models.CharField(
        max_length=200,
        verbose_name=pgettext_lazy('field', 'Department')
    )

    class Meta:
        unique_together = ('organization', 'name')

    def __str__(self):
        return self.name


class WorkAddress(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='work_addresses',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    title = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Title')
    )
    address = models.ForeignKey(
        'Address',
        related_name='organization_workaddresses',
        verbose_name=pgettext_lazy('field', 'Work Address'),
        on_delete=models.CASCADE
    )

    class Meta:
        unique_together = (('organization', 'title'),
                           ('organization', 'address'))


class Role(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='roles',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Name')
    )
    parent = models.ForeignKey(
        'self',
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Parent'),
        related_name='role_parents',
        on_delete=models.CASCADE
    )
    api_endpoints = models.JSONField(
        verbose_name=pgettext_lazy('field', 'API Endpoints'),
        blank=True,
        null=True
    )
    is_system_used_key = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Role Changeable or Not')
    )

    class Meta:
        unique_together = ('organization', 'name')

    def __str__(self):
        return self.name


class RoleArtifactMapping(Base):
    role = models.ForeignKey(
        'Role',
        verbose_name=pgettext_lazy('field', 'Role'),
        related_name='role_mapping',
        on_delete=models.CASCADE
    )
    artifact = models.ForeignKey(
        'Artifact',
        verbose_name=pgettext_lazy('field', 'Artifact'),
        related_name='artifact_mapping',
        on_delete=models.CASCADE
    )
    is_create = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Create'),
        blank=True,
        null=True
    )
    is_read = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Read'),
        blank=True,
        null=True
    )
    is_update = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Update'),
        blank=True,
        null=True
    )
    is_delete = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Is Delete'),
        blank=True,
        null=True
    )

    def __str__(self):
        return f"{self.role.name} - {self.artifact.name}"


class CurrencyConversion(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='organization_currency_conversion',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    company = models.ForeignKey(
        'Company',
        limit_choices_to={'type': CompanyType.CUSTOMER},
        related_name='company_currency_conversion',
        verbose_name=pgettext_lazy('field', 'Company'),
        on_delete = models.CASCADE
    )
    from_currency = models.ForeignKey(
        'Currency',
        related_name='from_currency_conversion',
        verbose_name=pgettext_lazy('field', 'From Currency'),
        on_delete=models.CASCADE
    )
    to_currency = models.ForeignKey(
        'Currency',
        related_name='to_currency_conversion',
        verbose_name=pgettext_lazy('field', 'To Currency'),
        on_delete=models.CASCADE
    )
    rate = models.FloatField(
        verbose_name=pgettext_lazy('field', 'Exchange Rate')
    )


class InquiryCurrencyConversion(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='organization_inquiry_currency_conversion',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    inquiry = models.ForeignKey(
        'Inquiry',
        related_name='inquiry_currency_conversion',
        verbose_name=pgettext_lazy('field', 'Inquiry'),
        on_delete = models.CASCADE
    )
    from_currency = models.ForeignKey(
        'Currency',
        related_name='inquiry_from_currency_conversion',
        verbose_name=pgettext_lazy('field', 'From Currency'),
        on_delete=models.CASCADE
    )
    to_currency = models.ForeignKey(
        'Currency',
        related_name='inquiry_to_currency_conversion',
        verbose_name=pgettext_lazy('field', 'To Currency'),
        on_delete=models.CASCADE
    )
    rate = models.FloatField(
        verbose_name=pgettext_lazy('field', 'Exchange Rate')
    )


class SupplierUOMConversion(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='organization_uom_conversion',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    company = models.ForeignKey(
        'Company',
        limit_choices_to={'type': CompanyType.SUPPLIER},
        related_name='company_uom_conversion',
        verbose_name=pgettext_lazy('field', 'Company'),
        on_delete = models.CASCADE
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


@receiver(post_save, sender=Organization)
def save_user_profile(sender, instance, created, **kwargs):
    """
    Set-up Department, Designation, WorkAddress,
    MemberType, LeaveType, LeaveFormat, RequestType
    """

    if created:
        organization = instance

        department_objs = []
        for department in DEPARTMENTS:
            department_objs.append(
                Department(
                    organization=organization,
                    name=department
                )
            )
        Department.objects.bulk_create(department_objs)

        designation_objs = []
        for designation in DESIGNATIONS:
            designation_objs.append(
                Designation(
                    organization=organization,
                    name=designation
                )
            )
        Designation.objects.bulk_create(designation_objs)

        membertype_objs = []
        for membertype in MEMBERTYPE:
            membertype_objs.append(
                MemberType(
                    organization=organization,
                    name=membertype
                )
            )
        MemberType.objects.bulk_create(membertype_objs)

        role = Role.objects.create(
            organization=organization,
            name='ADMIN',
            parent=None,
            api_endpoints=ADMINROLE,
            is_system_used_key=True
        )

        if role:
            artifacts = Artifact.objects.all().filter(is_active=True)
            for artifact in artifacts:
                RoleArtifactMapping.objects.create(
                    role_id=role.pk,
                    artifact_id=artifact.pk,
                    is_create=True,
                    is_read=True,
                    is_update=True,
                    is_delete=True
                )
#         # leavetype_objs = []
#         # for leavetype in LEAVETYPE:
#         #     leavetype_objs.append(
#         #         LeaveType(
#         #             organization=organization,
#         #             name=leavetype
#         #         )
#         #     )
#         # LeaveType.objects.bulk_create(leavetype_objs)

#         # requesttype_objs = []
#         # for requesttype in REQUESTTYPE:
#         #     requesttype_objs.append(
#         #         RequestTypes(
#         #             organization=organization,
#         #             name=requesttype
#         #         )
#         #     )
#         # RequestTypes.objects.bulk_create(requesttype_objs)

#         # workexperience_objs = []
#         # for workexperience in WORKEXPERIENCE:
#         #     workexperience_objs.append(
#         #         WorkExperience(
#         #             organization=organization,
#         #             experience=workexperience
#         #         )
#         #     )
#         # WorkExperience.objects.bulk_create(workexperience_objs)

#         # skill_objs = []
#         # for skill in SKILLS:
#         #     skill_objs.append(
#         #         Skill(
#         #             organization=organization,
#         #             name=skill
#         #         )
#         #     )
#         # Skill.objects.bulk_create(skill_objs)

#         # candidatestatus_objs = []
#         # for candidatestatus in CANDIDATESTATUS:
#         #     candidatestatus_objs.append(
#         #         CandidateStatus(
#         #             organization=organization,
#         #             status=candidatestatus
#         #         )
#         #     )
#         # CandidateStatus.objects.bulk_create(candidatestatus_objs)

#         # interviewmethod_objs = []
#         # for interviewmethod in INTERVIEWMETHODS:
#         #     interviewmethod_objs.append(
#         #         InterviewMethod(
#         #             organization=organization,
#         #             name=interviewmethod
#         #         )
#         #     )
#         # InterviewMethod.objects.bulk_create(interviewmethod_objs)

#         # interviewstatus_objs = []
#         # for interviewstatus in INTERVIEWSTATUS:
#         #     interviewstatus_objs.append(
#         #         InterviewStatus(
#         #             organization=organization,
#         #             status=interviewstatus
#         #         )
#         #     )
#         # InterviewStatus.objects.bulk_create(interviewstatus_objs)

#         # preofferstatus_objs = []
#         # for preofferstatus in PREOFFERSTATUS:
#         #     preofferstatus_objs.append(
#         #         PreOfferStatus(
#         #             organization=organization,
#         #             status=preofferstatus
#         #         )
#         #     )
#         # PreOfferStatus.objects.bulk_create(preofferstatus_objs)

#         # offerstatus_objs = []
#         # for offerstatus in OFFERSTATUS:
#         #     offerstatus_objs.append(
#         #         OfferStatus(
#         #             organization=organization,
#         #             status=offerstatus
#         #         )
#         #     )
#         # OfferStatus.objects.bulk_create(offerstatus_objs)


#         # categoryautoassignconditions_objs = []
#         # for categoryautoassigncondition in CATEGORYAUTOASSIGNCONDITIONS:
#         #     categoryautoassignconditions_objs.append(
#         #         CategoryAutoAssigCondition(
#         #             organization_id=organization.pk,
#         #             name=categoryautoassigncondition
#         #         )
#         #     )
#         # CategoryAutoAssigCondition.objects.bulk_create(categoryautoassignconditions_objs)


# @receiver(post_save, sender=Member)
# def save_user_profile(sender, instance, created, **kwargs):
#     """
#     Set-up Department, Designation, WorkAddress,
#     MemberType, LeaveType, LeaveFormat, RequestType
#     """
#     from qpms.models import Followers
#     if created:
#         organization = Organization.objects.get(id=instance.organization_id)
#         owner_member = Member.objects.filter(organization_id=organization.id, user_id=organization.owner.id).first()
#         if organization.owner.id != instance.user_id:
#             Followers.objects.create(
#                 organization_id=instance.organization_id,
#                 follower_member_id=owner_member.id,
#                 following_member_id=instance.id
#             )

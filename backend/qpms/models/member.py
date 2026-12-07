from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _
from datetime import datetime
from django.dispatch import receiver
from django.db.models.signals import pre_save, post_save

from qpms.models import GENDER_IN_CHOICES, Base
from qpms.storage_backends import MembersKYCPrivateMediaStorage, MemberProfileImagePrivateMediaStorage, MemberPayslipUploadMediaStorage


# member_type - Full Time, Contract, etc.
class MemberType(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='member_types',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    name = models.CharField(
        max_length=200,
        verbose_name=pgettext_lazy('field', 'Member Type')
    )

    class Meta:
        unique_together = ('organization', 'name')


class MemberStatus(models.IntegerChoices):
    ACTIVE = 1, _('Active')
    INACTIVE = 2, _('Inactive')


class Gender(models.IntegerChoices):
    Male = 1, _('Male')
    Female = 2, _('Female')
    Other = 3, _('Other')


class Member(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='organization_members',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    user = models.ForeignKey(
        'User',
        related_name='member_organizations',
        verbose_name=pgettext_lazy('field', 'User'),
        on_delete=models.CASCADE
    )
    reporting_person = models.ForeignKey(
        'self',
        blank=True,
        null=True,
        related_name='member_reporting_persons',
        verbose_name=pgettext_lazy('field', 'Reporting Person'),
        on_delete=models.CASCADE
    )
    member_type = models.ForeignKey(
        'MemberType',
        related_name='organization_members',
        verbose_name=pgettext_lazy('field', 'Member Type'),
        on_delete=models.CASCADE
    )
    work_address = models.ForeignKey(
        'WorkAddress',
        related_name='member_workaddresses',
        verbose_name=pgettext_lazy('field', 'Work Address'),
        on_delete=models.CASCADE,
        blank=True,
        null=True
    )
    role = models.ForeignKey(
        'Role',
        blank=True,
        null=True,
        related_name='member_roles',
        verbose_name=pgettext_lazy('field', 'Role'),
        on_delete=models.CASCADE
    )
    profile_image = models.FileField(
        storage=MemberProfileImagePrivateMediaStorage(),
        blank=True,
        null=True
    )
    org_member_id = models.CharField(
        max_length=50,
        verbose_name=pgettext_lazy('field', 'Member ID')
    )
    date_of_joining = models.DateField(
        verbose_name=pgettext_lazy('field', 'Date of joining')
    )
    email = models.EmailField(
        verbose_name=pgettext_lazy('field', 'Work Email')
    )
    designation = models.ForeignKey(
        'Designation',
        related_name='designation_members',
        verbose_name=pgettext_lazy('field', 'Designation'),
        on_delete=models.CASCADE
    )
    department = models.ForeignKey(
        'Department',
        related_name='department_members',
        verbose_name=pgettext_lazy('field', 'Department'),
        on_delete=models.CASCADE
    )
    first_name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'First Name')
    )
    last_name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Last Name')
    )
    gender = models.IntegerField(
        choices=Gender.choices,
        default=Gender.Male,
    )
    personal_email = models.EmailField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Personal Email')
    )
    birthday = models.DateField(
        verbose_name=pgettext_lazy('field', 'Birthday')
    )
    address = models.ForeignKey(
        'Address',
        blank=True,
        null=True,
        related_name='personal_address',
        verbose_name=pgettext_lazy('field', 'Personal Address'),
        on_delete=models.CASCADE
    )
    country_code =models.CharField(
        max_length=20,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', "Country code")
    )
    phone_number = models.CharField(
        max_length=20,
        blank=True,
        null=True,
        unique=True,
        verbose_name=pgettext_lazy('field', "Phone Number")
    )
    status = models.IntegerField(
        choices=MemberStatus.choices,
        default=MemberStatus.ACTIVE,
    )
    bank_name = models.CharField(
        verbose_name=pgettext_lazy('field', 'Bank Name'),
        max_length=64,
        blank=True,
        null=True
    )
    ifsc_code = models.CharField(
        verbose_name=pgettext_lazy('field', 'Bank IFSC Code'),
        max_length=64,
        blank=True,
        null=True
    )
    branch_name = models.CharField(
        verbose_name=pgettext_lazy('field', 'Branch Name'),
        max_length=64,
        blank=True,
        null=True
    )
    bank_account_number = models.IntegerField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Bank Account Number')
    )
    is_joined = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'is joined')
    )

    class Meta:
        unique_together = (('organization', 'org_member_id'),('organization', 'email'))

#     def get_all_children(self, include_self=False):
#         r = []
#         if include_self:
#             r.append(self)
#         for c in Member.objects.filter(reporting_person=self):
#             _r = c.get_all_children(include_self=True)
#             if 0 < len(_r):
#                 r.extend(_r)
#         return r


# class RelationshipType(Base):
#     name = models.CharField(
#         max_length=200,
#         unique=True,
#         verbose_name=pgettext_lazy('field', 'Relation Type')
#     )


# class Relationship(Base):
#     relation_type = models.ForeignKey(
#         'RelationshipType',
#         related_name='relationship_members',
#         verbose_name=pgettext_lazy('field', 'Relation Type'),
#         on_delete=models.CASCADE
#     )
#     member = models.ForeignKey(
#         'Member',
#         related_name='member_relationships',
#         verbose_name=pgettext_lazy('field', 'Member'),
#         on_delete=models.CASCADE
#     )
#     first_name = models.CharField(
#         max_length=255,
#         verbose_name=pgettext_lazy('field', 'First Name')
#     )
#     last_name = models.CharField(
#         max_length=255,
#         verbose_name=pgettext_lazy('field', 'Last Name')
#     )


# class EmergencyContact(Base):
#     member = models.ForeignKey(
#         'Member',
#         related_name='member_emergency_contacts',
#         verbose_name=pgettext_lazy('field', 'Member'),
#         on_delete=models.CASCADE
#     )
#     first_name = models.CharField(
#         max_length=255
#     )
#     last_name = models.CharField(
#         max_length=255
#     )
#     phone_number = models.CharField(
#         max_length=20,
#         verbose_name=pgettext_lazy('field', "Phone Number")
#     )
#     email = models.EmailField(
#         blank=True,
#         null=True,
#         verbose_name=pgettext_lazy('field', 'Email')
#     )


# class MemberSalary(Base):
#     organization = models.ForeignKey(
#         'Organization',
#         related_name='organization_member_salary',
#         verbose_name=pgettext_lazy('field', 'Organization'),
#         on_delete=models.CASCADE
#     )
#     member = models.ForeignKey(
#         'Member',
#         related_name='member_salary',
#         verbose_name=pgettext_lazy('field', 'Member'),
#         on_delete=models.CASCADE
#     )
#     ctc = models.FloatField(
#         max_length=15,
#         verbose_name=pgettext_lazy('field', 'CTC')
#     )
#     salary_component = models.JSONField(
#         verbose_name=pgettext_lazy('field', 'Salary Component'),
#         blank=True,
#         null=True
#     )
#     salary_deduction = models.JSONField(
#         verbose_name=pgettext_lazy('field', 'Salary Deduction'),
#         blank=True,
#         null=True
#     )
#     is_active = models.BooleanField(
#         verbose_name=pgettext_lazy('field', 'Is Active'),
#         default=False
#     )


# class MemberSalaryLogs(Base):
#     organization = models.ForeignKey(
#         'Organization',
#         related_name='organization_member_salary_log',
#         verbose_name=pgettext_lazy('field', 'Organization'),
#         on_delete=models.CASCADE
#     )
#     member = models.ForeignKey(
#         'Member',
#         related_name='member_salary_log',
#         verbose_name=pgettext_lazy('field', 'Member'),
#         on_delete=models.CASCADE
#     )
#     member_salary = models.ForeignKey(
#         'MemberSalary',
#         blank=True,
#         null=True,
#         related_name='member_salaries',
#         verbose_name=pgettext_lazy('field', 'Member Salary'),
#         on_delete=models.CASCADE
#     )
#     month = models.IntegerField(
#         blank=True,
#         null=True,
#         verbose_name=pgettext_lazy('field', 'Month')
#     )
#     year = models.IntegerField(
#         blank=True,
#         null=True,
#         verbose_name=pgettext_lazy('field', 'Year')
#     )
#     working_days = models.IntegerField(
#         blank=True,
#         null=True,
#         verbose_name=pgettext_lazy('field', 'Working Days')
#     )
#     leave_days = models.IntegerField(
#         blank=True,
#         null=True,
#         verbose_name=pgettext_lazy('field', 'Leave Days')
#     )
#     ctc_based_on_member_salary = models.FloatField(
#         blank=True,
#         null=True,
#         verbose_name=pgettext_lazy('field', 'CTC Based on Salary')
#     )
#     final_payable_amont = models.FloatField(
#         blank=True,
#         null=True,
#         verbose_name=pgettext_lazy('field', 'Final Salary')
#     )
#     final_payslip_upload = models.FileField(
#         storage=MemberPayslipUploadMediaStorage(),
#         blank=True,
#         null=True,
#         verbose_name=pgettext_lazy('field', 'Final Payslip')
#     )


# class MemberStatusLog(models.Model):
#     member = models.ForeignKey(
#         'Member',
#         related_name='member_status_logs',
#         verbose_name=pgettext_lazy('field', 'Member'),
#         on_delete=models.CASCADE
#     )
#     start_date = models.DateTimeField(
#         auto_now_add=True
#     )
#     end_date = models.DateTimeField(
#         blank=True,
#         null=True
#     )


# @receiver(pre_save, sender=Member)
# def member_pre_save_handler(sender, instance, **kwargs):
#     try:
#         instance.original_object = Member.objects.get(pk=instance.pk)
#     except Exception as e:
#         pass


# @receiver(post_save, sender=Member)
# def save_member_status_log(sender, instance, created, **kwargs):
#     if not created and hasattr(instance, 'original_object') and instance.status == instance.original_object.status:
#         return

#     if instance.status == MemberStatus.ACTIVE.value:
#         MemberStatusLog.objects.create(
#             member=instance
#         )
#     else:
#         member_status_log = MemberStatusLog.objects.filter(
#             member=instance,
#             end_date__isnull=True
#         ).first()
#         if member_status_log:
#             member_status_log.end_date = datetime.now()
#             member_status_log.save()

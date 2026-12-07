# from django.db.models import Count, Subquery, OuterRef, Q
# from django.utils import timezone
# from rest_framework import serializers
# from datetime import datetime
# from calendar import monthrange

# from qpms.models import (
#     Industry, RelationshipType, Relationship, EmergencyContact, MemberSalary, MemberSalaryLogs
#     # , Attendance, Leave, LeaveType
# )
# # from qpms.utils.constants import WEEKDAY


# class IndustrySerializer(serializers.ModelSerializer):
#     class Meta:
#         model = Industry
#         fields = ('id', 'name')


# class RelationshipTypeSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = RelationshipType
#         fields = '__all__'


# class RelationshipSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = Relationship
#         fields = '__all__'


# class EmergencyContactSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = EmergencyContact
#         fields = '__all__'


# class MemberSalarySerializer(serializers.ModelSerializer):
#     total_component_amount = serializers.SerializerMethodField()
#     total_deduction_amount = serializers.SerializerMethodField()
#     member_name = serializers.SerializerMethodField()

#     class Meta:
#         model = MemberSalary
#         fields = '__all__'

#     def get_total_component_amount(self, obj):
#         total_amount = 0
#         data = obj.salary_component.get('salary')
#         for item in data:
#             total_amount += item['amount']
#         return "{:.2f}".format(total_amount)

#     def get_total_deduction_amount(self, obj):
#         total_amount = 0
#         data = obj.salary_deduction.get('salary')
#         for item in data:
#             total_amount += item['amount']
#         return "{:.2f}".format(total_amount)

#     def get_member_name(self, obj):
#         return f'{obj.member.first_name} {obj.member.last_name}'


# class ConvertMemberSerializer(serializers.Serializer):
#     candidate_id = serializers.IntegerField()
#     email = serializers.EmailField()
#     member_type = serializers.IntegerField()
#     org_member_id = serializers.CharField()
#     date_of_joining = serializers.DateField()
#     convert_to_member = serializers.BooleanField()
#     candidate_salary_id = serializers.IntegerField()


# class MemberSalaryLogsSerializer(serializers.ModelSerializer):
#     member_first_name = serializers.ReadOnlyField(source='member.first_name')
#     member_last_name = serializers.ReadOnlyField(source='member.last_name')
#     ctc = serializers.ReadOnlyField(source='member_salary.ctc')
#     designation = serializers.ReadOnlyField(source='member.designation.name')
#     employee_id = serializers.ReadOnlyField(source='member.org_member_id')
#     working_days_data = serializers.SerializerMethodField()
#     leave_days_data = serializers.SerializerMethodField()
#     member_salary_data = serializers.SerializerMethodField()
#     total_component_amount = serializers.SerializerMethodField()
#     total_deduction_amount = serializers.SerializerMethodField()
#     leave_type_data = serializers.SerializerMethodField()

#     class Meta:
#         model = MemberSalaryLogs
#         fields = '__all__'

#     def get_working_days_data(self, obj):
#         org_days = obj.organization.working_days

#         org_working_days = []
#         for org_day in org_days:
#             if org_days[org_day] == True:
#                 org_working_days.append(WEEKDAY[org_day])

#         return Attendance.objects.filter(
#             organization_id=obj.organization_id,
#             user_id=obj.member.user_id,
#             punch_time__week_day__in=org_working_days
#         ).values('punch_time__date').distinct().count()

#     def get_leave_days_data(self, obj):
#         from django.db.models import ExpressionWrapper, F, DurationField, Sum

#         total_leave_hours = Leave.objects.filter(
#             organization_id=obj.organization_id,
#             user_id=obj.member.user_id,
#             leave_type__is_payable=False,
#         ).annotate(
#             leave_hours=ExpressionWrapper(
#                 (F('to_datetime') - F('from_datetime')),
#                 output_field=DurationField()
#             )
#         ).aggregate(
#             Sum("leave_hours")
#         )["leave_hours__sum"]

#         return total_leave_hours / 8 if total_leave_hours else 0

#     def get_member_salary_data(self, obj):
#         data = obj.member_salary
#         salary_components = data.salary_component.get('salary')
#         salary_deductions = data.salary_deduction.get('salary')

#         combined_data = []
#         component_index = 0
#         deduction_index = 0

#         while component_index < len(salary_components) or deduction_index < len(salary_deductions):
#             combined_item = {}
            
#             if component_index < len(salary_components):
#                 combined_item['component_name'] = salary_components[component_index]['name']
#                 combined_item['component_amount'] = salary_components[component_index]['amount']
#                 component_index += 1
#             else:
#                 combined_item['component_name'] = None
#                 combined_item['component_amount'] = None

#             if deduction_index < len(salary_deductions):
#                 combined_item['deduction_name'] = salary_deductions[deduction_index]['name']
#                 combined_item['deduction_amount'] = salary_deductions[deduction_index]['amount']
#                 deduction_index += 1
#             else:
#                 combined_item['deduction_name'] = None
#                 combined_item['deduction_amount'] = None

#             combined_data.append(combined_item)
#         return combined_data

#     def get_total_component_amount(self, obj):
#         total_amount = 0
#         data = obj.member_salary.salary_component.get('salary')
#         for item in data:
#             total_amount += item['amount']
#         return "{:.2f}".format(total_amount)

#     def get_total_deduction_amount(self, obj):
#         total_amount = 0
#         data = obj.member_salary.salary_deduction.get('salary')
#         for item in data:
#             total_amount += item['amount']
#         return "{:.2f}".format(total_amount)

#     def get_leave_type_data(self, obj):
#         year = obj.year
#         month = obj.month
#         start_date = timezone.make_aware(datetime(year, month, 1))
#         _, last_day = monthrange(year, month)
#         end_date = timezone.make_aware(datetime(year, month, last_day))

#         payable_leave_types = LeaveType.objects.filter(
#             organization_id=obj.organization_id,
#             is_payable=True
#         )

#         leave_counts = payable_leave_types.annotate(
#             leave_count=Subquery(
#                 Leave.objects.filter(
#                     Q(from_datetime__date__range=(start_date.date(), end_date.date())) |
#                     Q(to_datetime__date__range=(start_date.date(), end_date.date()))
#                 ).filter(
#                     organization_id=obj.organization_id,
#                     user_id=obj.member.user_id,
#                     leave_type=OuterRef('pk')
#                 ).values('leave_type__name')
#                 .annotate(count=Count('leave_type'))
#                 .values('count')
#             )
#         ).values('name', 'leave_count')

#         leaves = {leave['name']: leave['leave_count'] for leave in leave_counts}

#         return leaves

# import calendar, base64, logging
# from datetime import timedelta, datetime
# from django.core.files.base import ContentFile
# from rest_framework.permissions import IsAuthenticated
# from rest_framework.response import Response
# from rest_framework.views import APIView
# from rest_framework import status, viewsets, mixins, filters
# from rest_framework.decorators import action

# from qpms.base.mixins import ModelViewSet, ConnectCreateModelMixin, ConnectMutableCreateModelMixin, ConnectMutableUpdateModelMixin
# from qpms.models import (
#     RelationshipType, Relationship, EmergencyContact, MemberSalary, MemberSalaryLogs, Member, 
#     # SalaryComponents, SalaryDeduction, Candidate, CandidateSalary, Attendance, Leave,
#     Organization
# )
# from qpms.serializers import (
#     RelationshipTypeSerializer, RelationshipSerializer, EmergencyContactSerializer, 
#     MemberSalarySerializer, ConvertMemberSerializer, OrganizationMemberSerializer,
#     RegistrationSerializer, MemberSalaryLogsSerializer
# )
# # from qpms.utils.constants import WEEKDAY
# # from qpms.tasks import send_fcm_push_notification


# logger = logging.getLogger(__name__)

# class RelationshipTypeViewSet(ModelViewSet):
#     serializer_class = RelationshipTypeSerializer
#     permission_classes = (IsAuthenticated,)
#     queryset = RelationshipType.objects.all()

#     def list(self, request, *args, **kwargs):
#         queryset = self.filter_queryset(self.get_queryset())
#         serializer = self.get_serializer(queryset, many=True)
#         return Response(serializer.data)


# class RelationshipViewSet(ModelViewSet):
#     serializer_class = RelationshipSerializer
#     permission_classes = (IsAuthenticated,)
#     queryset = Relationship.objects.all()

#     def get_queryset(self):
#         return self.queryset.filter(organization_id=self.request.query_params.get('organization_id'))


# class EmergencyContactViewSet(ModelViewSet):
#     serializer_class = EmergencyContactSerializer
#     permission_classes = (IsAuthenticated,)
#     queryset = EmergencyContact.objects.all()

#     def get_queryset(self):
#         return self.queryset.filter(organization_id=self.request.query_params.get('organization_id'))


# # class MemberSalaryViewSet(mixins.ListModelMixin, ConnectMutableCreateModelMixin,
# #                           ConnectMutableUpdateModelMixin, viewsets.GenericViewSet):
# #     serializer_class = MemberSalarySerializer
# #     permission_classes = (IsAuthenticated,)
# #     queryset = MemberSalary.objects.all()

# #     def get_queryset(self):
# #         return self.queryset.filter(
# #             organization_id=self.request.query_params.get('organization_id'),
# #             member_id=self.request.query_params.get('member_id')
# #         ).order_by('-created_at', '-is_active')

# #     def create(self, request, *args, **kwargs):
# #         serializer = self.get_serializer(data=request.data)
# #         serializer.is_valid(raise_exception=True)

# #         component_data = serializer.validated_data.pop('salary_component', {})
# #         deduction_data = serializer.validated_data.pop('salary_deduction', {})
# #         ctc = serializer.validated_data['ctc']

# #         for component in component_data['salary']:
# #             percent = SalaryComponents.objects.filter(id=component['id']).first()
# #             if component['type'] == 'percent' and percent.is_percent == True:
# #                 ctc_value = (percent.value * ctc) / 100
# #                 if abs(float(ctc_value) - float(component['amount'])) > 0.5:
# #                     return Response({'error': [f"Amount doesn't match with percentage and ctc"],'show':True}, status=status.HTTP_400_BAD_REQUEST)
# #             elif component['type'] == 'normal' and percent.is_percent == False:
# #                 if abs(float(percent.value) - float(component['amount'])) > 0.5:
# #                     return Response({'error': [f"Amount doesn't match with percentage and ctc"],'show':True}, status=status.HTTP_400_BAD_REQUEST)
# #             else:
# #                 return Response({'error': [f'Invalid percentage value for salary component'],'show':True}, status=status.HTTP_400_BAD_REQUEST)

# #         for deduction in deduction_data['salary']:
# #             percent = SalaryDeduction.objects.filter(id=deduction['id']).first()
# #             if deduction['type'] == 'percent' and percent.is_percent == True:
# #                 ctc_value = (percent.value * ctc) / 100
# #                 if abs(float(ctc_value) - float(deduction['amount'])) > 0.5:
# #                     return Response({'error': [f"Amount doesn't match with percentage and ctc"],'show':True}, status=status.HTTP_400_BAD_REQUEST)
# #             elif deduction['type'] == 'normal' and percent.is_percent == False:
# #                 if abs(float(percent.value) - float(deduction['amount'])) > 0.5:
# #                     return Response({'error': [f"Amount doesn't match with percentage and ctc"],'show':True}, status=status.HTTP_400_BAD_REQUEST)
# #             else:
# #                 return Response({'error': [f'Invalid percentage value for salary component'],'show':True}, status=status.HTTP_400_BAD_REQUEST)

# #         serializer.save()
# #         serializer.instance.salary_component = request.data['salary_component']
# #         serializer.instance.salary_deduction = request.data['salary_deduction']
# #         serializer.instance.is_active = True
# #         serializer.instance.save()

# #         self.queryset.filter(
# #             organization_id=serializer.instance.organization_id,
# #             member_id=serializer.instance.member_id
# #         ).exclude(id=serializer.instance.id).update(is_active=False)

# #         return Response(serializer.data, status=status.HTTP_201_CREATED)


# # class CandidatetoMemberViewSet(ConnectCreateModelMixin, viewsets.GenericViewSet):
# #     serializer_class = ConvertMemberSerializer
# #     permission_classes = (IsAuthenticated,)
# #     queryset = Candidate.objects.all()

# #     def create(self, request):
# #         serializer = self.get_serializer(data=request.data)
# #         serializer.is_valid(raise_exception=True)

# #         candidate_id = serializer.validated_data['candidate_id']
# #         candidate_salary_id = serializer.validated_data['candidate_salary_id']
# #         convert_to_member = serializer.validated_data['convert_to_member']

# #         candidate = Candidate.objects.get(id=candidate_id)
# #         candidate_salary = CandidateSalary.objects.get(id=candidate_salary_id)

# #         if convert_to_member:
# #             user_data = {
# #                 "first_name": candidate.first_name,
# #                 "last_name": candidate.last_name,
# #                 "email": request.data['email'],
# #                 "username": request.data['email'],
# #                 "password": "ABCDEFGHIJKL",
# #                 "phone_number": candidate.phone_number if candidate.phone_number else None
# #             }
# #             user_serializer = RegistrationSerializer(data=user_data)
# #             user_serializer.is_valid(raise_exception=True)
# #             user = user_serializer.save()

# #             member_data = {
# #                 'organization': candidate.organization.pk,
# #                 'candidate': candidate.pk,
# #                 'user': user.id,
# #                 'member_type': request.data['member_type'],
# #                 'role': None,
# #                 'profile_image': None,
# #                 'org_member_id': request.data['org_member_id'],
# #                 'date_of_joining': request.data['date_of_joining'],
# #                 'email': request.data['email'],
# #                 'designation': candidate.designation.pk,
# #                 'department': candidate.department.pk,
# #                 'first_name': candidate.first_name,
# #                 'last_name': candidate.last_name,
# #                 'gender': candidate.gender,
# #                 'personal_email': candidate.email,
# #                 'birthday': candidate.date_of_birth,
# #                 'address': candidate.permanent_address.pk if candidate.permanent_address.pk else None,
# #                 'phone_number': candidate.phone_number if candidate.phone_number else None,
# #                 'status': 1,
# #                 'kyc_document': None,
# #                 'is_kyc_verified': False,
# #             }
# #             member_serializer = OrganizationMemberSerializer(data=member_data, context={'request': request})
# #             member_serializer.is_valid(raise_exception=True)
# #             data = member_serializer.save()

# #             salary_data = {
# #                 'organization': candidate.organization.pk,
# #                 'member': data.id,
# #                 'ctc': candidate_salary.ctc,
# #                 'salary_component': candidate_salary.salary_component,
# #                 'salary_deduction': candidate_salary.salary_deduction
# #             }
# #             salary_serializer = MemberSalary(data=salary_data, context={'request': request})
# #             salary_serializer.is_valid(raise_exception=True)
# #             salary_serializer.save()

# #         return Response({'message': 'Conversion successful'}, status=status.HTTP_200_OK)


# # class MemberSalaryLogsViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin,
# #                               ConnectMutableCreateModelMixin, viewsets.GenericViewSet):
# #     serializer_class = MemberSalaryLogsSerializer
# #     permission_classes = (IsAuthenticated,)
# #     queryset = MemberSalaryLogs.objects.all()
# #     filter_backends = (filters.OrderingFilter,)
# #     ordering = ('-created_at',)

# #     def get_queryset(self):
# #         member_id = self.request.query_params.get('member_id')
# #         queryset = self.queryset.filter(organization_id=self.request.query_params.get('organization_id'))

# #         if member_id:
# #             queryset = queryset.filter(member_id=member_id)
# #         return queryset

# #     def create(self, request, *args, **kwargs):
# #         organization_id = self.request.query_params.get('organization_id')

# #         if hasattr(request.data, '_mutable'):
# #             request.data._mutable = True

# #         request.data['created_by'] = request.user.id
# #         request.data['updated_by'] = request.user.id

# #         if hasattr(request.data, '_mutable'):
# #             request.data._mutable = False

# #         member = Member.objects.filter(organization_id=organization_id, id=request.data['member']).first()
# #         member_salary = member.member_salary.all().filter(is_active=True).first()
# #         if member_salary:
# #             request.data['member_salary'] = member_salary.id
# #         else:
# #             return Response({'message': 'Please Make Valid Salary Data for Memeber.','show':True}, status=status.HTTP_400_BAD_REQUEST)

# #         if 'final_payslip_upload' in request.data and request.data['final_payslip_upload'] and request.data['final_payslip_upload'].startswith('data'):
# #             format, imgstr = request.data['final_payslip_upload'].split(';base64,')
# #             ext = format.split('/')[-1]
# #             final_payslip_upload = ContentFile(base64.b64decode(imgstr), name='temp.' + ext)
# #             request.data['final_payslip_upload'] = final_payslip_upload
# #         else:
# #             if 'final_payslip_upload' in request.data:
# #                 del request.data['kyc_document']

# #         serializer = self.get_serializer(data=request.data)
# #         serializer.is_valid(raise_exception=True)
# #         self.perform_create(serializer)
# #         headers = self.get_success_headers(serializer.data)

# #         try:
# #             payslip = serializer.instance
# #             month_number = int(payslip.month)
# #             month_name = calendar.month_name[month_number]
# #             send_fcm_push_notification.delay(
# #                 "Your Payslip Ready",
# #                 f"Your Payslip For {month_name} Month is Ready.",
# #                 [payslip.id]
# #         )
# #         except Exception as e:
# #             logger.error(f"MemberSalaryLogsViewSet send_fcm_push_notification {str(e)}")


# #         return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


# #     @action(detail=False, methods=['post'])
# #     def get_payslip_data(self, request):
# #         organization_id = request.query_params.get('organization_id')

# #         organization = Organization.objects.get(id=organization_id)
# #         member = Member.objects.filter(organization_id=organization_id, id=request.data['member_id']).first()

# #         org_days = organization.working_days

# #         org_working_days = []
# #         # for org_day in org_days:
# #         #     if org_days[org_day] == True:
# #         #         org_working_days.append(WEEKDAY[org_day])

# #         date_object = datetime.strptime(request.data['date'], '%Y-%m')
# #         start_date = date_object.replace(day=1)
# #         next_month = start_date.replace(month=start_date.month + 1, day=1)
# #         end_date = next_month - timedelta(days=1)

# #         month_working_days = 0
# #         current_date = start_date
# #         while current_date <= end_date:
# #             if current_date.weekday() in org_working_days:
# #                 month_working_days += 1
# #             current_date += timedelta(days=1)

# #         # total_working_days = Attendance.objects.filter(
# #         #     organization_id=organization_id,
# #         #     user_id=member.user_id,
# #         #     punch_time__week_day__in=org_working_days,
# #         #     punch_time__gte=start_date,
# #         #     punch_time__lte=end_date
# #         # ).values('punch_time__date').distinct().count()

# #         # half_leave_days = Leave.objects.filter(
# #         #     organization_id=organization_id,
# #         #     user_id=member.user_id,
# #         #     leave_type__is_payable=False,
# #         #     from_datetime__gte=start_date, 
# #         #     to_datetime__lte=end_date
# #         # )

# #         # full_leave_days = Leave.objects.filter(
# #         #     organization_id=organization_id,
# #         #     user_id=member.user_id,
# #         #     leave_type__is_payable=False,
# #         #     from_datetime__gte=start_date, 
# #         #     to_datetime__lte=end_date
# #         # )

# #         # total_leave_days = 0

# #         # for half_leave_day in half_leave_days:
# #         #     current_date = half_leave_day.from_datetime.date()
# #         #     while current_date <= half_leave_day.to_datetime.date():
# #         #         if current_date.weekday() in WEEKDAY:
# #         #             total_leave_days += 0.5
# #         #         current_date += timedelta(days=1)

# #         # for full_leave_day in full_leave_days:
# #         #     current_date = full_leave_day.from_datetime.date()
# #         #     while current_date <= full_leave_day.to_datetime.date():
# #         #         if current_date.weekday() in WEEKDAY:
# #         #             total_leave_days += 1
# #         #         current_date += timedelta(days=1)

# #         # member_salary = member.member_salary.all().filter(is_active=True).first()

# #         # if member_salary:
# #         #     total_deduction_amount = 0
# #         #     per_month_income = (member_salary.ctc / 12)
# #         #     per_day_income = per_month_income / month_working_days
# #         #     payable_income = (total_working_days * per_day_income)

# #         #     deductions = member_salary.salary_deduction['salary']
# #         #     for deduction in deductions:
# #         #         if deduction['type'] == 'normal':
# #         #             total_deduction_amount += deduction['value']
# #         #         else:
# #         #             total_deduction_amount += ((payable_income * deduction['value'])/100)

# #         #     ctc_based_on_member_salary = payable_income
# #         #     if payable_income > 0:
# #         #         ctc_based_on_member_salary = (total_working_days * per_day_income) - total_deduction_amount
# #         # else:
# #         #     ctc_based_on_member_salary = 0

# #         # return Response({
# #         #     'working_days': total_working_days,
# #         #     'leave_days': total_leave_days,
# #         #     'ctc_based_on_member_salary': f"{ctc_based_on_member_salary:.2f}"
# #         # })


# # class MemberSalaryProfileViewSet(APIView):
# #     serializer_class = MemberSalarySerializer
# #     permission_classes = (IsAuthenticated,)
# #     queryset = MemberSalary.objects.all()

# #     def get(self, request):
# #         user = self.queryset.filter(
# #             organization_id = request.query_params.get('organization_id'),
# #             member__user_id = request.user.id
# #         ).first()
# #         serializer = self.serializer_class(instance=user)
# #         return Response(serializer.data, status=status.HTTP_200_OK)


# # class MemberSalaryLogsProfileViewSet(APIView):
# #     serializer_class = MemberSalaryLogsSerializer
# #     permission_classes = (IsAuthenticated,)
# #     queryset = MemberSalaryLogs.objects.all()

# #     def get(self, request):
# #         user = self.queryset.filter(
# #             organization_id = request.query_params.get('organization_id'),
# #             member__user_id = request.user.id
# #         ).first()
# #         serializer = self.serializer_class(instance=user)
# #         return Response(serializer.data, status=status.HTTP_200_OK)

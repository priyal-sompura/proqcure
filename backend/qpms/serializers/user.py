import uuid, logging
from datetime import datetime, timedelta
from django.contrib.auth.models import update_last_login
from django.conf import settings
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework_simplejwt.serializers import TokenObtainSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.settings import api_settings


from qpms.models import User, Address, EmailVerification, ProqcureMartUserStatus
from qpms.tasks.email import send_email_function


logger = logging.getLogger(__name__)


class RegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = (
            'id', 'first_name', 'last_name', 'email', 'username', 'password', 'country_code', 'phone_number', 'agree_terms'
        )


class TokenObtainPairSerializer(TokenObtainSerializer):
    token_class = RefreshToken

    def validate(self, attrs):
        data = super().validate(attrs)
        http_site_source = self.context['request'].META.get('HTTP_SITE_SOURCE', 'BNBRUN')

        if http_site_source == 'PROQCUREMART':
            if self.user and self.user.proqcure_mart_user_profile:
                user_status = self.user.proqcure_mart_user_profile
                if user_status.deactivated_at is not None and (user_status.deactivated_at + timedelta(days=settings.VERIFICATION_EXPIRY_TIME)).replace(tzinfo=None) <= datetime.now():
                    raise serializers.ValidationError(f"Your account has been deactivated since {user_status.deactivated_at}")
                if user_status.status == ProqcureMartUserStatus.INACTIVE:
                    user_status.status = ProqcureMartUserStatus.ACTIVE
                    user_status.deactivated_at = None
                    user_status.save()

        email_verification = self.user.email_verifications.all().filter(email=self.user.email).first()
        if email_verification and email_verification.verified_at:
            refresh = self.get_token(self.user)
            data['user_id'] = self.user.id
            data['email'] = self.user.email
            data["refreshToken"] = str(refresh)
            data["authToken"] = str(refresh.access_token)
            data['is_org_create'] = False
            data['is_member_create'] = False
            data['companies'] = None

            organization = self.user.owner.first()
            members = self.user.member_organizations.all()

            if organization:
                organization_company = organization.organization_company.all()
                if organization_company:
                    data['is_org_create'] = True
                    company_list = list(set(organization_company.values_list('type', flat=True)))
                    if company_list:
                        data['companies'] = company_list
            if members:
                data['is_org_create'] = True
                data['is_member_create'] = True

            if api_settings.UPDATE_LAST_LOGIN:
                update_last_login(None, self.user)
            return data

        if email_verification and not email_verification.verified_at:
            return self.resend_verification_email(self.context['request'], email_verification)

        raise serializers.ValidationError("You are not authorized to access.")

    def resend_verification_email(self, request, email_verification):
        if email_verification.verified_at is None or (email_verification.verified_at and (email_verification.verified_at + timedelta(minutes=30)).replace(tzinfo=None) < datetime.now()):
            email_verification.verification_key = uuid.uuid4()
            email_verification.save()

            url = f'{settings.DEFAULT_SITE_DOMAIN}/auth/verify-email/{email_verification.verification_key}'
            context={
                # 'logo': logo,
                'first_name': email_verification.user.first_name,
                'verification_url': url
            }
            send_email_function.delay(
                [email_verification.email], 'verification', context
            )

            raise serializers.ValidationError(
                "You're not authorized to access. Verification email resent successfully.")
        else:
            raise serializers.ValidationError(
                "We aleardy sent Verification Email. You can resend the verification email after 30 minutes.")


class TokenRefreshSerializer(serializers.Serializer):
    refresh = serializers.CharField()
    access = serializers.CharField(read_only=True)
    token_class = RefreshToken

    def validate(self, attrs):
        refresh = self.token_class(attrs["refresh"])

        user_id = refresh.payload.get('user_id')
        user = User.objects.get(id=user_id)

        refresh.set_jti()
        refresh.set_exp()
        refresh.set_iat()

        data = {}
        data['user_id'] = user.id
        data['email'] = user.email
        data["refreshToken"] = str(refresh)
        data["authToken"] = str(refresh.access_token)
        data['is_org_create'] = False
        data['is_member_create'] = False
        data['companies'] = None

        organization = user.owner.first()
        members = user.member_organizations.all()

        if organization:
            organization_company = organization.organization_company.all()
            if organization_company:
                data['is_org_create'] = True
                company_list = list(set(organization_company.values_list('type', flat=True)))
                if company_list:
                    data['companies'] = company_list
        if members:
            data['is_org_create'] = True
            data['is_member_create'] = True

        if api_settings.UPDATE_LAST_LOGIN:
            update_last_login(None, user)
        return data


class MeSerializer(serializers.ModelSerializer):
    is_org_create = serializers.SerializerMethodField()
    is_member_create = serializers.SerializerMethodField()
    companies = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'username', 'email', 'first_name', 'last_name', 'phone_number', 'gender', 'is_org_create', 'is_member_create', 'companies',
        )

    def get_is_org_create(self, obj):
        organization = obj.owner.first()
        if organization:
            return True if organization.organization_company.all() else False
        return False

    def get_is_member_create(self, obj):
        return True if obj.member_organizations.all() else False

    def get_companies(self, obj):
        organization = obj.owner.first()
        if organization:
            company = organization.organization_company.all()
            return list(set(company.values_list('type', flat=True))) if company else None
        return None


class AddressSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)

    class Meta:
        model = Address
        fields = ('id','state', 'city', 'country', 'postal_code', 'address_line_1', 'address_line_2',)


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ChangePasswordSerializer(serializers.Serializer):
    new_password = serializers.CharField(
        required=True,
    )
    confirm_password = serializers.CharField(
        required=True,
    )


class EmailVerificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailVerification
        fields = '__all__'

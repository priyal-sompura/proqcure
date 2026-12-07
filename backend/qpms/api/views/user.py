import uuid, re
from datetime import timedelta, datetime
from django.conf import settings
from django.contrib.auth.hashers import check_password
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated,AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenViewBase

from qpms.models import User, ForgotPassword, EmailVerification
from qpms.serializers.user import (
    RegistrationSerializer, TokenObtainPairSerializer, TokenRefreshSerializer, MeSerializer, ChangePasswordSerializer, ForgotPasswordSerializer,
    EmailVerificationSerializer
)
from qpms.tasks import send_email_function


class RegistrationAPIView(APIView):
    permission_classes = (AllowAny,)
    serializer_class = RegistrationSerializer

    def post(self, request):
        serializer = self.serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)

        first_name = request.data.get('first_name', '')
        last_name = request.data.get('last_name', '')
        if not re.match(r'^[a-zA-Z\s]+$', first_name) or not re.match(r'^[a-zA-Z\s]+$', last_name):
            return Response({'error': "First name or Last name cannot contain special characters and numbers"}, status=status.HTTP_400_BAD_REQUEST)

        password = request.data.get('password', '')
        if not re.match(r'^(?=.*[A-Z])(?=.*[a-z])(?=.*[!@#$%^&*+]).{8,}$', password):
            return Response({'error': "Password must contain at least one uppercase letter, one lowercase letter, one special character, and be at least 8 characters long"}, status=status.HTTP_400_BAD_REQUEST)

        request.data['username'] = request.data['email']
        serializer.save()
        serializer.instance.set_password(request.data['password'])
        serializer.instance.save()

        email_verification = serializer.instance.email_verifications.create(
            email=serializer.instance.email,
            verification_key=uuid.uuid4()
        )
        url = f'{settings.DEFAULT_SITE_DOMAIN}/auth/verify-email/{email_verification.verification_key}'
        context={
            # 'logo': logo,
            'first_name': serializer.data['first_name'],
            'verification_url': url
        }
        send_email_function.delay(
            [serializer.instance.email], 'verification', context
        )

        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ForgotPasswordAPIView(APIView):
    serializer_class = ForgotPasswordSerializer
    permission_classes = (AllowAny,)

    def post(self, request):
        serializer = self.serializer_class(data=request.data)
        if serializer.is_valid():
            email = serializer.data['email']
            try:
                user = User.objects.get(email=email)
                data = ForgotPassword.objects.create(user=user, verification_key=uuid.uuid4())
                url = f'{settings.DEFAULT_SITE_DOMAIN}/auth/change-password/{data.verification_key}'
                context={
                    # 'logo': logo,
                    'email':user.email,
                    'verification_key': url
                }
                send_email_function.delay(
                    [user.email], 'forgot_password', context
                )   
                return Response({'detail': 'Reset password email sent successfully.'}, status=status.HTTP_200_OK)

            except User.DoesNotExist:
                return Response({'detail': 'User with this email does not exist.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordAPIView(APIView):
    serializer_class = ChangePasswordSerializer
    permission_classes = (AllowAny,)

    def get(self, request, verification_key):
        forget_password = ForgotPassword.objects.get(
            verification_key=verification_key)
        email_verification_key = request.query_params.get(
            'email_verification_key')

        if email_verification_key and forget_password:
            email_verification_key = email_verification_key.split('/')[0]
            email_verification = EmailVerification.objects.get(
                verification_key=email_verification_key
            )
            latest_email_verification = email_verification.user.email_verifications.all(
            ).order_by('-created_at').first()
            latest_forget_password = forget_password.user.change_password.all().order_by(
                '-created_at').first()
            if (not email_verification.verified_at or not email_verification.is_used) and (((latest_email_verification.created_at + timedelta(minutes=30)).replace(tzinfo=None) < datetime.now()) and ((latest_forget_password.created_at + timedelta(minutes=30)).replace(tzinfo=None) < datetime.now())):
                new_email_verification = EmailVerification.objects.create(
                    user=email_verification.user,
                    email=email_verification.email,
                    verification_key=uuid.uuid4()
                )
                new_forget_password = ForgotPassword.objects.create(
                    user=forget_password.user,
                    verification_key=uuid.uuid4()
                )
                email_verification.is_used = True
                email_verification.save()
                forget_password.is_used = True
                forget_password.save()
                url = f'{settings.DEFAULT_SITE_DOMAIN}/auth/change-password/{new_forget_password.verification_key}/?email_verification_key={email_verification.verification_key}'
                context={
                    # 'logo': logo,
                    'first_name': email_verification.user.first_name,
                    'verification_url': url
                }
                send_email_function.delay(
                    [new_email_verification.user.email], 'member_verification', context
                )
                return Response({
                    "detail": "Verification link expired! Check your email for a new link. Verify your email and click 'Forgot Password' to reset your password.",
                    'show': True
                }, status=status.HTTP_400_BAD_REQUEST)

        if forget_password and forget_password.is_used:
            return Response({
                "detail": "Oops! Looks like the verification link is already used!",
                'show': True
            }, status=status.HTTP_400_BAD_REQUEST)

        if not forget_password or ((forget_password.created_at + timedelta(minutes=30)).replace(tzinfo=None) < datetime.now()):
            return Response({
                "detail": "Oops! Looks like the verification link is expired or invalid. Please create New Request for change Password!",
                'show': True
            }, status=status.HTTP_400_BAD_REQUEST)
        return Response({'success': True}, status=status.HTTP_200_OK)

    def post(self, request, token):
        email_verification_key = request.query_params.get(
            'email_verification_key')

        serializer = self.serializer_class(data=request.data)
        if serializer.is_valid():
            forget_password = ForgotPassword.objects.filter(
                verification_key=token,
            ).first()

            if forget_password.is_used:
                return Response({
                    "detail": "Oops! Looks like the verification link is already used!",
                    'show': True
                }, status=status.HTTP_400_BAD_REQUEST)

            if not forget_password or ((forget_password.created_at + timedelta(minutes=30)).replace(tzinfo=None) < datetime.now()):
                return Response({
                    "detail": "Oops! Looks like the verification link is expired or invalid.",
                    'show': True
                }, status=status.HTTP_400_BAD_REQUEST)

            user = forget_password.user

            password = serializer.data['new_password']
            if not re.match(r'^(?=.*[A-Z])(?=.*[a-z])(?=.*[!@#$%^&*+]).{8,15}$', password):
                return Response({
                    'detail': "Password must contain at least one uppercase letter, one lowercase letter, one special character, and be between 8 and 15 characters long.",
                    'show': True
                }, status=status.HTTP_400_BAD_REQUEST)

            if serializer.data['new_password'] != serializer.data['confirm_password']:
                return Response({'detail': 'New passwords do not match.', 'show': True}, status=status.HTTP_400_BAD_REQUEST)

            if email_verification_key:
                email_verification_key = email_verification_key.split('/')[0]
                email_verification = EmailVerification.objects.get(
                    verification_key=email_verification_key
                )
                email_verification.verified_at = datetime.now()
                email_verification.save()

            user.set_password(serializer.data['new_password'])
            user.save()
            forget_password.is_used = True
            forget_password.save()
            user_email = forget_password.user.email

            url = f'{settings.DEFAULT_SITE_DOMAIN}/auth/login'
            context={
                # 'logo': logo,
                'signin_url': url,
                'image': f'{settings.DEFAULT_SITE_DOMAIN}/assets/media/auth/ok.png'
            }
            send_email_function.delay(
                [user_email], 'change_password', context
            )

            return Response({'detail': 'Password changed successfully.'}, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TokenObtainPairView(TokenViewBase):
    """
    Takes a set of user credentials and returns an access and refresh JSON web
    token pair to prove the authentication of those credentials.
    """
    serializer_class = TokenObtainPairSerializer
    _serializer_class = TokenObtainPairSerializer


class TokenRefreshView(TokenViewBase):
    """
    Takes a refresh type JSON web token and returns an access type JSON web
    token if the refresh token is valid.
    """

    # from rest_framework_simplejwt.serializers import TokenRefreshSerializer

    serializer_class = TokenRefreshSerializer
    _serializer_class = TokenRefreshSerializer


class MeViewSet(APIView):
    serializer_class = MeSerializer
    permission_classes = (IsAuthenticated,)
    queryset = User.objects.all()

    def get(self, request):
        user = self.queryset.filter(id=request.user.id).first()
        serializer = self.serializer_class(instance=user, context={'request': request})

        # http_site_source = request.META.get('HTTP_SITE_SOURCE', None)
        # if http_site_source not in ['BNBRUN', 'BNBHIRING', 'BNBMART']:
        #     return Response({"error": "Please provide a valid 'HTTP_SITE_SOURCE' header."}, status=status.HTTP_401_UNAUTHORIZED)

        return Response(serializer.data, status=status.HTTP_200_OK)


class EmailVerificationAPIView(APIView):
    permission_classes = (AllowAny,)
    serializer_class = EmailVerificationSerializer
    queryset = EmailVerification.objects.all()

    def post(self, request, verification_key):
        email_verification = self.queryset.filter(
            verification_key=verification_key).first()

        if email_verification.is_used:
            return Response({
                "error": "Oops! Looks like the verification link is already used!",
                'show': True
            }, status=status.HTTP_400_BAD_REQUEST)

        if not email_verification or (email_verification and email_verification.verified_at) or ((email_verification.created_at + timedelta(days=30)).replace(tzinfo=None) < datetime.now()):
            url = f'{settings.DEFAULT_SITE_DOMAIN}/auth/verify-email/{email_verification.verification_key}'
            context={
                    # 'logo': logo,
                    'first_name': email_verification.user.first_name,
                    'verification_url': url
                }
            send_email_function.delay(
                    [email_verification.user.email], 'verification', context
                )
            return Response({
                "error": "Email verification key is not valid",
                'show': True
            }, status.HTTP_400_BAD_REQUEST)

        email_verification.verified_at = datetime.now()
        email_verification.is_used = True
        email_verification.save()
        return Response({"success": True}, status.HTTP_200_OK)


class PasswordChangeAPIView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        existing_pass = request.data.get('current_password', None)
        new_pass = request.data.get('password', None)
        confirm_pass = request.data.get('cPassword', None)

        if existing_pass:
            user = User.objects.filter(id=request.user.id).first()
            if not user:
                return Response({"detail": "User not found.", 'code': 'user_not_found'}, status=status.HTTP_400_BAD_REQUEST)
            if not check_password(existing_pass, user.password):
                return Response({"detail": "Current password is incorrect.", 'code': 'incorrect_password'}, status=status.HTTP_400_BAD_REQUEST)
            if new_pass != confirm_pass:
                return Response({'detail': 'New passwords do not match.', 'code': 'password_mismatch'}, status=status.HTTP_400_BAD_REQUEST)
            if len(new_pass) < 8:
                return Response({'detail': 'Password should have at least 8 characters.', 'code': 'password_too_short'}, status=status.HTTP_400_BAD_REQUEST)
            if len(new_pass) > 15:
                return Response({'detail': 'Password should have at most 15 characters.', 'code': 'password_too_long'}, status=status.HTTP_400_BAD_REQUEST)
            user.set_password(new_pass)
            user.save()

            return Response({'detail': 'Password changed successfully.'}, status=status.HTTP_200_OK)

        return Response({"detail": "Current password not provided.", 'code': 'current_password_not_provided'}, status=status.HTTP_400_BAD_REQUEST)
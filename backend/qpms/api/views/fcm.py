from fcm_django.models import FCMDevice
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class FCMRegisterDeviceAPIView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        fcm_device = FCMDevice.objects.filter(registration_id=request.data['registration_id']).last()
        if not fcm_device:
            fcm_device = FCMDevice.objects.create(registration_id=request.data['registration_id'])
        if request.user.is_authenticated:
            fcm_device.user = request.user
            fcm_device.save()
        return Response({'success': True}, status=status.HTTP_200_OK)

from rest_framework import serializers

from qpms.models import SocialMedia ,CompanySocialMedia


class SocialMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialMedia
        fields = '__all__'


class CompanySocialMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanySocialMedia
        fields = '__all__'

from rest_framework import serializers

from qpms.models import TaxClass


class TaxClassSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaxClass
        fields = '__all__'

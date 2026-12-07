from rest_framework import serializers

from qpms.models import CustomOnboardingSuppliers,CustomSuppliersCompanyAddress


class CustomSuppliersCompanyAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomSuppliersCompanyAddress
        fields = '__all__'


class CustomOnboardingSuppliersSerializer(serializers.ModelSerializer):
    supplier_company_address = CustomSuppliersCompanyAddressSerializer(many=True, read_only=True)

    class Meta:
        model = CustomOnboardingSuppliers
        fields = '__all__'
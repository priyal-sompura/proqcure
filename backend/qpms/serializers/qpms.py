from rest_framework import serializers

from qpms.models import Industry, BusinessStructure, Country, Artifact , RoleArtifactMapping, FCMNotification, Footer, Currency  #, DashboardWidget, UserDashboardWidget


class IndustrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Industry
        fields = ('id', 'name')


class BusinessStructureSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessStructure
        fields = ('id', 'name')


class CountrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Country
        fields = ('id', 'name')


class CurrencySerializer(serializers.ModelSerializer):
    class Meta:
        model = Currency
        fields = ('id', 'name')


class FCMNotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = FCMNotification
        fields = '__all__'


class FooterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Footer
        fields = '__all__'


class ArtifactSerializer(serializers.ModelSerializer):
    class Meta:
        model = Artifact
        fields = '__all__'


class RoleArtifactMappingSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoleArtifactMapping
        fields = '__all__'


# class DashboardWidgetSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = DashboardWidget
#         fields = '__all__'


# class UserDashboardWidgetSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = UserDashboardWidget
#         fields = '__all__'

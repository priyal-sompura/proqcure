from rest_framework import serializers

from qpms.models import Suggestions


class SuggestionsSerializer(serializers.ModelSerializer):
    user_fname = serializers.ReadOnlyField(source='user.first_name')
    user_lname = serializers.ReadOnlyField(source='user.last_name')

    class Meta:
        model = Suggestions
        fields = '__all__'

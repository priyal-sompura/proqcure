from rest_framework import serializers


from qpms.models import Project


class ProjectSerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = '__all__'

    def __init__(self, *args, **kwargs):
        context = kwargs.get('context', {})
        request = context.get('request', None)
        super().__init__(*args, **kwargs)
        if request and request.query_params.get('dashboard_list', '').lower() == 'true':
            allowed = {'id', 'name', 'children'}
            existing = set(self.fields.keys())
            for field_name in existing - allowed:
                self.fields.pop(field_name)

    def get_children(self, obj):
        child = self.context.get('child')
        request = self.context.get('request', None)
        search = self.context.get('search', None)
        if child and not search:
            organization_id = self.context.get('organization_id')
            depth = self.context.get('depth', 0)

            if depth >= 5:
                return []

            children_queryset = obj.children.all()
            children_serializer = self.__class__(children_queryset, many=True,  context={'request': request, 'depth': depth + 1, 'organization_id': organization_id, 'child': child})

            return children_serializer.data
        else:
            return []

from rest_framework import serializers

from qpms.models import ProQCureCategory, ProQCureProduct, ProductStatusChoices


class ProQCureCategorySerializer(serializers.ModelSerializer):
    active_products_count = serializers.SerializerMethodField()
    children = serializers.SerializerMethodField()

    class Meta:
        model = ProQCureCategory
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

    def get_active_products_count(self, obj):
        request = self.context.get('request')
        organization_id = request.query_params.get('organization_id')
        return obj.category_products.all().filter(supplier__organization_id=organization_id).count() if organization_id and obj and obj.category_products else 0

    # def get_active_products_count(self, obj):
    #     request = self.context.get('request')
    #     organization_id = request.query_params.get('organization_id')
    #     if not organization_id:
    #         return 0

    #     def count_active_products(category):
    #         active_count = category.category_products.filter(supplier__organization_id=organization_id).count()
    #         for subcategory in category.subcategories.all():
    #             active_count += count_active_products(subcategory)
    #         return active_count

    #     return count_active_products(obj)

    def get_children(self, obj):
        request = self.context.get('request', None)
        children_qs = obj.subcategories.all()
        children_serializer = self.__class__(children_qs, many=True, context={'request': request})
        return children_serializer.data

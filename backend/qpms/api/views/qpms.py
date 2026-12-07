from rest_framework.mixins import ListModelMixin, CreateModelMixin
from rest_framework.viewsets import GenericViewSet
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status

from qpms.models import (
    Industry, BusinessStructure, Country, Artifact, Footer, FCMNotification, Currency
)
from qpms.serializers import(
    IndustrySerializer, BusinessStructureSerializer, CountrySerializer, ArtifactSerializer, FooterSerializer, FCMNotificationSerializer,
    CurrencySerializer
)
from qpms.base.mixins import ConnectListModelMixin


class IndustryViewSet(ConnectListModelMixin, GenericViewSet):
    serializer_class = IndustrySerializer
    permission_classes = (IsAuthenticated,)
    queryset = Industry.objects.all()

    def get_queryset(self):
        return self.queryset.order_by('name')


class BusinessStructureViewSet(ListModelMixin, GenericViewSet):
    serializer_class = BusinessStructureSerializer
    permission_classes = (IsAuthenticated,)
    queryset = BusinessStructure.objects.all()

    def get_queryset(self):
        return self.queryset.order_by('name')


class CountryViewset(ConnectListModelMixin, GenericViewSet):
    serializer_class = CountrySerializer
    permission_classes = (IsAuthenticated,)
    queryset = Country.objects.all()

    def get_queryset(self):
        return self.queryset.order_by('name')


class CurrencyViewset(ConnectListModelMixin, GenericViewSet):
    serializer_class = CurrencySerializer
    permission_classes = (IsAuthenticated,)
    queryset = Currency.objects.all()

    def get_queryset(self):
        return self.queryset.order_by('name')


class FCMNotificationViewSet(ListModelMixin, CreateModelMixin, GenericViewSet):
    serializer_class = FCMNotificationSerializer
    permission_classes = (IsAuthenticated,)
    queryset = FCMNotification.objects.all()

    def get_queryset(self):
        http_site_source = self.request.META.get('HTTP_SITE_SOURCE', None)
        return self.queryset.filter(user_id=self.request.user.id, source=http_site_source).order_by('-created_at')

    def create(self, request, *args, **kwargs):
        ids = request.data.get('ids', None)
        FCMNotification.objects.filter(id__in=ids).update(is_read=True)
        return Response({'success': 'Id Updates successfully'}, status=status.HTTP_200_OK)


class ArtifactViewSet(ListModelMixin, GenericViewSet):
    serializer_class = ArtifactSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Artifact.objects.all()

    def list(self, request, *args, **kwargs):
        product_id = self.request.query_params.get('product_id')

        def get_children(parent_id, seen_child_ids=set(), product_ids=[]):
            child_artifacts = Artifact.objects.filter(parent_id=parent_id, is_active=True, products__in=product_ids).order_by('order')
            child_artifacts_data = []
            for child in child_artifacts:
                if child.id not in seen_child_ids:
                    seen_child_ids.add(child.id)
                    child_artifacts_data.append(child)
                    child_artifacts_data.extend(get_children(child.id, seen_child_ids, product_ids))
            return child_artifacts_data

        def find_parent(item, data):
            for node in data:
                if node["id"] == item.parent_id:
                    return node
                if "children" in node:
                    parent = find_parent(item, node["children"])
                    if parent:
                        return parent
            return None

        def convert_to_dict(data):
            result = {
                "created_at": data.created_at,
                "updated_at": data.updated_at,
                "id": data.id,
                "name": data.name,
                "slug": data.slug,
                "type": data.type,
                "parent_id": data.parent_id
            }
            return result

        root_artifacts = Artifact.objects.filter(
            parent_id=None,
            is_active=True,
            products__in=product_id
        ).order_by('order')

        # create artifacts result
        artifact_result = []
        seen_artifacts = set()

        for root_artifact in root_artifacts:
            children = get_children(root_artifact.id, set(), product_id)
            if not children:
                current_artifact = convert_to_dict(root_artifact)
                if current_artifact["id"] not in seen_artifacts:
                    artifact_result.append(current_artifact)
                    seen_artifacts.add(current_artifact["id"])
            else:
                parent = convert_to_dict(root_artifact)
                parent["children"] = [convert_to_dict(child) for child in children]
                if parent["id"] not in seen_artifacts:
                    artifact_result.append(parent)
                    seen_artifacts.add(parent["id"])

        return Response({"artifacts": artifact_result}, status=status.HTTP_200_OK)


class FooterViewSet(ListModelMixin, GenericViewSet):
    serializer_class = FooterSerializer
    permission_classes = (AllowAny,)
    queryset = Footer.objects.all()

    def get_queryset(self):
        http_site_source = self.request.META.get('HTTP_SITE_SOURCE', None)
        return self.queryset.filter(source=http_site_source, is_active=True)


# class DashboardWidgetViewSet(ListModelMixin, GenericViewSet):
#     serializer_class = DashboardWidgetSerializer
#     permission_classes = (IsAuthenticated,)
#     queryset = DashboardWidget.objects.all()


# class UserDashboardWidgetViewSet(ModelViewSet):
#     serializer_class = UserDashboardWidgetSerializer
#     permission_classes = (IsAuthenticated,)
#     queryset = UserDashboardWidget.objects.all()

#     def get_queryset(self):
#         return self.queryset
#         # return self.queryset.filter(user_id=self.request.user.id)

#     def create(self, request, *args, **kwargs):
#         if hasattr(request.data, '_mutable'):
#             request.data._mutable = True

#         # request.data['created_by'] = request.user.id
#         # request.data['updated_by'] = request.user.id

#         if hasattr(request.data, '_mutable'):
#             request.data._mutable = False
        
#         user_dashboard_widgets = request.data

#         create_objects = []
#         update_objects = []

#         for user_dashboard_widget_data in user_dashboard_widgets:
#             dashboardWidget_id = user_dashboard_widget_data.get('dashboardWidget')
#             user_id = user_dashboard_widget_data.get('user')
#             try:
#                 user_dashboard_widget = UserDashboardWidget.objects.filter(
#                     dashboardWidget_id=dashboardWidget_id,
#                     user_id=user_id
#                 )
#                 if user_dashboard_widget:
#                     update_objects.append(user_dashboard_widget_data)
#                 else:
#                     create_objects.append(UserDashboardWidget(dashboardWidget_id=dashboardWidget_id, user_id=user_id, 
#                                                               position=user_dashboard_widget_data.get('position') , 
#                                                               is_pin=user_dashboard_widget_data.get('is_pin'), 
#                                                               is_view=user_dashboard_widget_data.get('is_view')))

#             except UserDashboardWidget.DoesNotExist:
#                 pass

#         with transaction.atomic():
#             if create_objects:
#                 UserDashboardWidget.objects.bulk_create(create_objects)
#             if update_objects:
#                 UserDashboardWidget.objects.bulk_update(update_objects, ['position', 'is_pin', 'is_view'])

#         return Response({'success': True}, status=status.HTTP_200_OK)

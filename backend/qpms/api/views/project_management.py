from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import filters, status
from django.db.models import Sum, Q

from qpms.base.mixins import ModelViewSet
from qpms.models import Project, Company
from qpms.serializers import ProjectSerializer


class ProjectViewSet(ModelViewSet):
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    permission_classes = (IsAuthenticated,)
    filter_backends = (filters.SearchFilter,)
    search_fields = ('name', 'code', 'details',)

    def get_queryset(self):
        organization_id = self.request.query_params.get('organization_id')
        project_id = self.request.query_params.get('project_id')
        child = self.request.query_params.get('child')
        search_params = self.request.query_params.get('search')
        use_type = self.request.query_params.get('use_type')

        queryset = self.queryset.filter(organization_id=organization_id)

        if child and not search_params:
            queryset = queryset.filter(parent_project_id__isnull=True)
        if use_type == 'boq':
            queryset = queryset.filter(allocate_material=True)
        if project_id:
            queryset = queryset.filter(id=project_id)

        return queryset.order_by('-created_at')

    def list(self, request, *args, **kwargs):
        organization_id = request.query_params.get('organization_id')
        child = self.request.query_params.get('child')
        search = self.request.query_params.get('search', None)

        all_result = self.request.query_params.get('all_result', False)
        queryset = self.filter_queryset(self.get_queryset().distinct())

        page = self.paginate_queryset(queryset)

        if not all_result and page is not None:
            serializer = self.get_serializer(page, many=True, context={
                'request': request, 'depth': 0,
                'organization_id': organization_id,
                'child': child, 'search': True if search else False
            })

            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True, context={
            'request': request, 'depth': 0,
            'organization_id': organization_id,
            'child': child, 'search': True if search else False
        })

        return Response({
            'next': None,
            'previous': None,
            'count': queryset.count(),
            'results': serializer.data
        })

    def create(self, request, *args, **kwargs):
        organization_id = self.request.query_params.get('organization_id')
        child = self.request.query_params.get('child')
        search = self.request.query_params.get('search', None)
        request.data['created_by'] = request.user.id
        request.data['updated_by'] = request.user.id

        total_estimated_cost = request.data.get('total_estimated_cost')
        if total_estimated_cost and float(total_estimated_cost) < 0:
            return Response({'error': "Estimated cost cannot be negative.", "show": True}, status=status.HTTP_400_BAD_REQUEST)

        parent_project_id = request.data.get('parent_project')
        parent_project = Project.objects.filter(id=parent_project_id).first() if parent_project_id else None

        if Project.objects.filter(organization_id=organization_id, name=request.data.get('name')).exists():
            return Response({'error': "Project with this name already exists in the organization.", "show": True}, status=status.HTTP_400_BAD_REQUEST)
        if Project.objects.filter(organization_id=organization_id, code=request.data.get('code')).exists():
            return Response({'error': "Project with this code already exists in the organization.", "show": True}, status=status.HTTP_400_BAD_REQUEST)

        if parent_project and total_estimated_cost is not None:
            child_sum = Project.objects.filter(parent_project_id=parent_project.id).aggregate(child_sum=Sum('total_estimated_cost'))['child_sum'] or 0.0
            total_child_cost = float(child_sum) + float(total_estimated_cost)

            if parent_project.total_estimated_cost is None:
                return Response({'error': "Parent project's total estimated cost is not set.", "show": True}, status=status.HTTP_400_BAD_REQUEST)

            if float(parent_project.total_estimated_cost) < total_child_cost:
                remaining_cost = float(parent_project.total_estimated_cost) - float(child_sum)
                company = Company.objects.filter(organization_id=organization_id).first()
                currency = company.currency if company else None
                # return Response({'error': f"Remaining Estimated Cost: {remaining_cost}. Total estimated cost of child projects exceeds parent total estimated cost limit", "show": True}, status=status.HTTP_400_BAD_REQUEST)
                return Response({'error': f"Sum of Estimated Cost of Child-Projects exceeds Total Estimated Cost of Parent-Project.\n Remaining Estimated Cost is ({currency}) {remaining_cost}", "show": True}, status=status.HTTP_400_BAD_REQUEST)


        serializer = self.get_serializer(data=request.data, context={
            'request': request, 'depth': 0,
            'organization_id': organization_id,
            'child': child, 'search': True if search else False
        })
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)

        if hasattr(request.data, '_mutable'):
                request.data._mutable = False

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        organization_id = self.request.query_params.get('organization_id')
        child = self.request.query_params.get('child')
        search = self.request.query_params.get('search', None)
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        request.data['updated_by'] = request.user.id

        total_estimated_cost = request.data.get('total_estimated_cost')
        if total_estimated_cost and float(total_estimated_cost) < 0:
            return Response({'error': "Estimated cost cannot be negative.", "show": True}, status=status.HTTP_400_BAD_REQUEST)

        parent_project_id = request.data.get('parent_project')
        parent_project = Project.objects.filter(id=parent_project_id).first() if parent_project_id else None

        if parent_project and total_estimated_cost is not None:
            child_sum = Project.objects.filter(parent_project_id=parent_project.id).exclude(id=instance.id).aggregate(child_sum=Sum('total_estimated_cost'))['child_sum'] or 0.0
            total_child_cost = float(child_sum) + float(total_estimated_cost)

            if parent_project.total_estimated_cost is None:
                return Response({'error': "Parent project's total estimated cost is not set.", "show": True}, status=status.HTTP_400_BAD_REQUEST)

            if float(parent_project.total_estimated_cost) < total_child_cost:
                remaining_cost = float(parent_project.total_estimated_cost) - float(child_sum)
                company = Company.objects.filter(organization_id=organization_id).first()
                currency = company.currency if company else None
                return Response({'error': f"Sum of Estimated Cost of Child-Projects exceeds Total Estimated Cost of Parent-Project.\n Remaining Estimated Cost is ({currency}) {remaining_cost}", "show": True}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(instance, data=request.data, partial=partial, context={
            'request': request, 'depth': 0,
            'organization_id': organization_id,
            'child': child, 'search': True if search else False
        })
        serializer.is_valid(raise_exception=True)
        serializer.save()

        if getattr(instance, '_prefetched_objects_cache', None):
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)
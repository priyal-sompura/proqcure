from openpyxl import load_workbook
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import viewsets

from qpms.models import *
from qpms.serializers import *
from qpms.base.mixins import ConnectCreateModelMixin
from qpms.permissions import IsSuperUser


class ImportCategoryViewset(ConnectCreateModelMixin, viewsets.GenericViewSet):
    queryset = ImportProduct.objects.all()
    serializer_class =  ImportProductSerializer
    permission_classes = (IsAuthenticated, IsSuperUser,)

    def get_queryset(self):
        return self.queryset.filter(company_id=self.request.query_params.get('organization_id'))

    def create(self, request, *args, **kwargs):
        uploaded_file = request.FILES['category_sheet']  
        wb = load_workbook(filename=uploaded_file, read_only=True)
        ws = wb.active
        rows = []
        for row in ws.iter_rows(values_only=True):
            rows.append(row)

        if rows:
            rows.pop(0)

        for row in rows:
            for index, name in enumerate(list(row), start=-1):
                if name:
                    if index == -1:
                        if not ProQCureCategory.objects.filter(name=name).exists():
                            ProQCureCategory.objects.create(name=name)
                    else:
                        if not ProQCureCategory.objects.filter(name=name).exists():
                            parent_category = ProQCureCategory.objects.filter(name=list(row)[index]).first()
                            if not parent_category:
                                parent_category = ProQCureCategory.objects.create(name=list(row)[index])
                                if parent_category:
                                    ProQCureCategory.objects.create(
                                        name=name, parent_category_id=parent_category.id
                                    )
                            else:
                                ProQCureCategory.objects.create(
                                    name=name, parent_category_id=parent_category.id
                                )

        return Response({'success': 'Data Imported Successfully'}, status=status.HTTP_200_OK)

from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

class CustomPageNumberPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 10000

    def get_paginated_response(self, data):
        return Response({
            'next': self.get_next_link(),
            'previous': self.get_previous_link(),
            'count': self.page.paginator.count,
            'results': data,
        })

    def get_next_link(self):
        url = super().get_next_link()
        return self.update_url_domain(url)

    def get_previous_link(self):
        url = super().get_previous_link()
        return self.update_url_domain(url)

    def update_url_domain(self, url):
        if url:
            request = self.request
            http_forwarded = request.META.get('HTTP_FORWARDED')
            if http_forwarded:
                domain = http_forwarded.split(';')[2].split('=')[1]
                scheme = http_forwarded.split(';')[3].split('=')[1]
                absolute_uri = f"{scheme}://{domain}"
                return url.replace(request.build_absolute_uri('/')[:-1], absolute_uri)
        return url
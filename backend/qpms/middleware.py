import re, logging, requests, itertools
from django.core.cache import cache
from django.http import HttpResponseForbidden
from django.utils import timezone
from django.http import JsonResponse
from django.utils.deprecation import MiddlewareMixin
from django.conf import settings
from django.utils.functional import SimpleLazyObject
from django.contrib.auth.middleware import get_user
from rest_framework.request import Request
from rest_framework_simplejwt.authentication import JWTAuthentication
from django_bot_crawler_blocker.django_bot_crawler_middleware import CrawlerBlockerMiddleware
from django.http import HttpResponseForbidden

from qpms.models import Organization, MemberStatus, Member, MemberStatus


logger = logging.getLogger(__name__)


def get_user_jwt(request):
    user = get_user(request)
    if user.is_authenticated:
        return user
    try:
        user_jwt = JWTAuthentication().authenticate(Request(request))
        if user_jwt is not None:
            return user_jwt[0]
    except:
        pass
    return user


def remove_concurrent_duplicates(input_string):
    result = ""
    prev_char = None
    for char in input_string:
        if char == '*' and prev_char == '*':
            continue
        result += char
        prev_char = char
    return result


class ProcessRequestMiddleware(MiddlewareMixin):
    def process_request(self, request):
        path_info = request.META.get('PATH_INFO')

        if len(path_info.split('/')) > 3:
            if '/api/verify-email/' in path_info or '/api/change-password/' in path_info:
                path_info = '/'.join(path_info.split('/')[:3]) + '/'

        exclude_apis = [
            '/api/fcm/register/device/',
            r'^/api/organizations\d+',
            '/api/organizations/departments/',
            '/api/organizations/designations/',
            '/api/organizations/work-address/',
            '/api/organizations/member-types/',
            '/api/organizations/members/'
        ]

        if path_info.startswith('/api') and not any(re.match(pattern, path_info) for pattern in exclude_apis) and path_info not in settings.ALLOWED_PATHS:
            http_origin = request.META.get('HTTP_ORIGIN', '')
            subdomain = http_origin.split('//')[1].split('.')[0]
            http_site_source = request.META.get('HTTP_SITE_SOURCE', 'BNBRUN')

            request.user = SimpleLazyObject(lambda: get_user_jwt(request))
            user = request.user

            if not user or user.is_anonymous:
                return JsonResponse({'error': 'User is not found'}, status=401)

            # if http_site_source == 'PROQCUREMART':
            #     if user.bnbrun_hiring_user_profile.status == BNBRunHiringUserStatus.INACTIVE:
            #         return JsonResponse({'error': 'Account was deactivated'}, status=401)

            if http_site_source == 'PROQCURE':
                if not request.user.email.endswith('@bitnbinary.com'):
                    return JsonResponse({'error': 'Not Accessible'}, status=401)

                organization_id = request.GET.get('organization_id')
                if not organization_id:
                    return JsonResponse({'error': 'organization_id not found'}, status=401)
                organization = Organization.objects.filter(id=organization_id).first()

                # if (request.method == 'POST' or request.method == 'PUT'):
                #     if (
                #         'organization' in request.POST and request.POST['organization'] != organization_id
                #     ) or (
                #         'organization_id' in request.POST and request.POST['organization_id'] != organization_id
                #     ):
                #         return JsonResponse({'error': f"Please don't change Organization!!"}, status=401)

                if not organization:
                    return JsonResponse({'error': 'organization not found'}, status=401)

                # response = self.subscription_status(organization_id, user)
                # if response:
                #     return response

                if not organization.owner == user:
                    member = organization.organization_members.all().filter(user_id=user.id).first()
                    if not member:
                        return JsonResponse({'error': 'Member is not found'}, status=401)

                    if member.status != MemberStatus.ACTIVE:
                        return JsonResponse({'error': 'Member is not active'}, status=401)

                    if member:
                        role = member.role
                        if not role or (role and not role.api_endpoints):
                            return JsonResponse({'error': 'api_endpoints not found'}, status=401)

                        api_endpoints = []
                        for api_endpoint in role.api_endpoints.values():
                            api_endpoints.extend(list(itertools.chain(*api_endpoint.values())))

                        api_path = re.sub(r'\d+', '*', request.path_info)
                        if remove_concurrent_duplicates(re.sub('[^a-zA-Z/-]', '*', f'{request.method}{api_path}')).split('?')[0] not in api_endpoints:
                                return JsonResponse({'error': 'api_endpoints not matched'}, status=401)
        pass

    # def subscription_status(self, organization_id, user_id):
    #     existing_members = Member.objects.filter(organization_id=organization_id, status=MemberStatus.ACTIVE).count()
    #     subscriptions = Subscription.objects.filter(organization_id=organization_id, is_active=True)
    #     current_datetime = timezone.now()

    #     if existing_members > 0:
    #         if subscriptions:
    #             allowed_users = 0
    #             for subscription in subscriptions:
    #                 allowed_users += subscription.meta.get('ALLOW_USER', 0)

    #                 if current_datetime > subscription.end_date:
    #                     return JsonResponse({'error': 'Subscription not active or trial period expired'}, status=401)

    #             if existing_members > (int(allowed_users)):
    #                 return JsonResponse({'error': f'You Purchased for only { allowed_users } User Plan. Please Upgrade your Plan.'}, status=401)

    #         else:
    #             return JsonResponse({'error': 'Please Purchase Subscription'}, status=401)


class ProQCureCrawlerBlockerMiddleware(CrawlerBlockerMiddleware):
    def __call__(self, request):

        # get the client's IP address
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        ip = x_forwarded_for.split(',')[0] if x_forwarded_for else request.META.get('REMOTE_ADDR')

        ip_cache_key = "django_bot_crawler_blocker:ip_rate" + ip

        logger.info(ip_cache_key)

        ip_hits_timeout = settings.IP_HITS_TIMEOUT if hasattr(settings, 'IP_HITS_TIMEOUT') else 60
        max_allowed_hits = settings.MAX_ALLOWED_HITS_PER_IP if hasattr(settings, 'MAX_ALLOWED_HITS_PER_IP') else 2000

        # get the hits by this IP in last IP_TIMEOUT time
        this_ip_hits = cache.get(ip_cache_key)

        if ip == settings.BNB_IP and (this_ip_hits and this_ip_hits > 0):
            cache.delete(ip_cache_key)

        if ip != settings.BNB_IP:
            if not this_ip_hits:
                this_ip_hits = 1
                cache.set(ip_cache_key, this_ip_hits, ip_hits_timeout)
            else:
                this_ip_hits += 1
                cache.set(ip_cache_key, this_ip_hits)

            #print(this_ip_hits, ip, ip_hits_timeout, max_allowed_hits)

            if this_ip_hits > max_allowed_hits:
                slack_webhook_url = settings.SLACK_WEBHOOK_URL

                message = f"Blocked IP: {ip_cache_key}"

                payload = {
                    "text": message
                }

                requests.post(slack_webhook_url, json=payload)
                return HttpResponseForbidden()

        response = self.get_response(request)
        return response

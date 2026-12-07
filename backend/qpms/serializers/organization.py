from datetime import date
from rest_framework import serializers

from qpms.models import (
    Company, WorkAddress, Address, Organization, Department, Designation, MemberType, Member, Role, CompanyDocuments, CurrencyConversion,
    InquiryCurrencyConversion, SupplierUOMConversion
    # , Followers, SocialPost, Product
)
from qpms.serializers.user import AddressSerializer


class WorkAddressSerializer(serializers.ModelSerializer):
    address = AddressSerializer()

    class Meta:
        model = WorkAddress
        fields = ('id', 'title', 'address','organization')

    def create(self, validated_data):
        address = validated_data.pop('address')
        address = Address.objects.create(**address)
        work_address = WorkAddress.objects.create(
            address=address, **validated_data)
        return work_address

    def update(self, instance, validated_data):

        address_data = validated_data.pop('address')

        if address_data.get('id'):
            address = Address.objects.get(id=address_data.get('id'))
            for key, value in address_data.items():
                setattr(address, key, value)
            address.save()
        else:
            address = Address.objects.create(**address_data)

        instance.address = address
        if validated_data.get('title'):
            instance.title = validated_data.get('title')

        instance.save()

        return instance


class OrganizationSerializer(serializers.ModelSerializer):
    owner_id = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = '__all__'


class CompanySerializer(serializers.ModelSerializer):
    currency_name = serializers.ReadOnlyField(source='currency.name')
    member_id = serializers.SerializerMethodField()
    user_role = serializers.SerializerMethodField()
    work_address = serializers.SerializerMethodField()
    country_name = serializers.ReadOnlyField(source='country.name')
    # total_members = serializers.SerializerMethodField()
    # member_status = serializers.SerializerMethodField()
    # industry_name = serializers.ReadOnlyField(source='industry.name')
    # business_structure_name = serializers.ReadOnlyField(source='business_structure.name')
    billing_address_data = serializers.SerializerMethodField()
    business_address_data = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = '__all__'

    def get_member_id(self, obj):
        request = self.context.get('request')
        if obj.organization.organization_members:
            member = obj.organization.organization_members.all().filter(user_id=request.user.id).first()
            return member.id if member else None
        return None

    def get_user_role(self, obj):
        request = self.context.get('request')
        organization_owner = obj.organization.owner
        if organization_owner == request.user:
            return 'ADMIN'
        member = obj.organization.organization_members.all().filter(user_id=request.user.id).first()
        if member:
            return member.role_id
        return None

    def get_work_address(self, obj):
        work_addresses = WorkAddress.objects.filter(organization_id=obj.organization.id).first()
        return WorkAddressSerializer(work_addresses).data if work_addresses else None

    # def get_total_members(self, obj):
    #     return obj.Company_members.filter(status=MemberStatus.ACTIVE).count()

    # def get_member_status(self, obj):
    #     request = self.context.get('request')
    #     member = obj.Company_members.all().filter(user_id=request.user.id).first()
    #     if member:
    #         return MemberStatus(member.status).label
    #     return None

    def get_billing_address_data(self, obj):
        return WorkAddressSerializer(obj.billing_address).data if obj.billing_address else None

    def get_business_address_data(self, obj):
        return WorkAddressSerializer(obj.business_address).data if obj.business_address else None


class CompanyDocumentsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyDocuments
        fields = '__all__'


class OrganizationMemberSerializer(serializers.ModelSerializer):
    # member_status = serializers.SerializerMethodField()
    department_name = serializers.ReadOnlyField(source='department.name')
    designation_name = serializers.ReadOnlyField(source='designation.name')
    work_address_data = serializers.SerializerMethodField()
    # posts = serializers.SerializerMethodField()
    # followers = serializers.SerializerMethodField()
    # following = serializers.SerializerMethodField()
    # is_follow = serializers.SerializerMethodField()
    # is_owner = serializers.SerializerMethodField()

    class Meta:
        model = Member
        fields = '__all__'

    # def __init__(self, *args, **kwargs):
    #     super().__init__(*args, **kwargs)
    #     if(self.fields['user'].context['request'].method == 'PUT'):
    #         self.fields['user'].required = False

    # def to_representation(self, instance):
    #     data = super().to_representation(instance)
    #     if instance.organization.organization_subscription.all():
    #         active_subscriptions = instance.organization.organization_subscription.all().filter(is_active=True)
    #         subscription_for_social = False
    #         for active_subscription in active_subscriptions:
        # social_product = Product.objects.filter(name__iexact='social').first()
        # if social_product:
        #     if social_product.id in active_subscription.meta['Purchased_Product']:
        #         subscription_for_social = True
        # if not subscription_for_social:
        #     fields_to_remove = ['posts', 'followers', 'following', 'is_follow']
        #     for field in fields_to_remove:
        #         data.pop(field, None)
        # return data

    def get_work_address_data(self, obj):
        address = obj.address
        serializer = AddressSerializer(address)
        return serializer.data

    # def get_member_status(self, obj):
    #     return MemberStatus(obj.status).label

    # def get_posts(self, obj):
    #     return SocialPost.objects.filter(organization_id=obj.organization.id, member_id=obj.id).count()

    # def get_followers(self, obj):
    #     return Followers.objects.filter(organization_id=obj.organization.id, follower_member_id=obj.id).count()

    # def get_following(self, obj):
    #     return Followers.objects.filter(organization_id=obj.organization.id, following_member_id=obj.id).count()

    # def get_is_follow(self, obj):
    #     request = self.context['request']
    #     member = Member.objects.filter(organization_id=obj.organization.id, user_id=request.user.id).first()
    #     if member:
    #         if Followers.objects.filter(organization_id=obj.organization.id, following_member_id=member.id, follower_member_id=obj.id).exists():
    #             return True
        # return False

    # def get_is_owner(self, obj):
    #     request = self.context['request']
    #     organization = Organization.objects.filter(
    #         id=obj.organization_id).first()
    #     if organization:
    #         if organization.owner_id == request.user.id:
    #             return True
    #     return False


class MemberTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = MemberType
        fields = '__all__'


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = '__all__'


class DesignationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Designation
        fields = '__all__'


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        exclude = ('is_system_used_key',)


class CurrencyConversionSerializer(serializers.ModelSerializer):
    from_currency_name = serializers.ReadOnlyField(source="from_currency.name")
    to_currency_name = serializers.ReadOnlyField(source="to_currency.name")

    class Meta:
        model = CurrencyConversion
        fields = '__all__'


class InquiryCurrencyConversionSerializer(serializers.ModelSerializer):
    from_currency_name = serializers.ReadOnlyField(source="from_currency.name")
    to_currency_name = serializers.ReadOnlyField(source="to_currency.name")

    class Meta:
        model = InquiryCurrencyConversion
        fields = ('id', 'from_currency_name', 'to_currency_name', 'from_currency', 'to_currency', 'rate',)


class SupplierUOMConversionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupplierUOMConversion
        fields = '__all__'


class OrganizationPublicSerializer(serializers.ModelSerializer):
    work_address = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = ('id', 'name', 'email', 'logo', 'description',
                  'phone_number', 'work_address')

    def get_work_address(self, obj):
        return WorkAddressSerializer(obj.billing_address).data

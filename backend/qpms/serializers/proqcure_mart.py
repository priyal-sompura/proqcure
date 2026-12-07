from django.db.models import Avg
from rest_framework import serializers

from qpms.models import ProQCureProduct, Company, ProqcureMartInquiry, ProqcureMartSavedProducts, ProqcureMartReportProducts, ProqcureMartProductReview, ProqcureMartCompanyReview
from qpms.serializers import ProductMediaSerializer, ProductVariationSerializer, WorkAddressSerializer


class ProqcureMartOrganizationSerializer(serializers.ModelSerializer):
    billing_address_data = serializers.SerializerMethodField()
    total_reviews = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = ('id', 'organization', 'name', 'logo', 'description', 'billing_address_data', 'total_reviews', 'average_rating',)

    def get_billing_address_data(self, obj):
        return WorkAddressSerializer(obj.billing_address).data if obj.billing_address else None

    def get_total_reviews(self, obj):
        request = self.context['request']
        if request:
            source=request.META.get('HTTP_SITE_SOURCE', None)
            return obj.proqcure_mart_review_organization.filter(source=source).count() if source else None
        return None

    def get_average_rating(self, obj):
        request = self.context['request']
        if request:
            source=request.META.get('HTTP_SITE_SOURCE', None)
            if source:
                reviews = obj.proqcure_mart_review_organization.filter(source=source)
                avg_rating = reviews.aggregate(Avg('review'))['review__avg']
                return round(avg_rating, 2) if avg_rating is not None else 0
        return None


class ProqcureMartCompanyReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProqcureMartCompanyReview
        fields = '__all__'


class ProqcureMartProductSerializer(serializers.ModelSerializer):
    category = serializers.ReadOnlyField(source='category.name')
    media = serializers.SerializerMethodField()
    company_detail = serializers.SerializerMethodField()
    specifications = serializers.SerializerMethodField()
    total_reviews = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()
    is_product_save_in_proqcure_mart = serializers.SerializerMethodField()
    is_product_report_in_proqcure_mart = serializers.SerializerMethodField()

    class Meta:
        model = ProQCureProduct
        fields = (
            'id', 'supplier', 'name', 'description', 'category', 'image', 'status', 'sku', 'meta_title', 'meta_description',  'total_reviews',
            'average_rating', 'meta_tag_keywords', 'tags', 'media', 'company_detail', 'specifications', 'is_product_save_in_proqcure_mart', 'is_product_report_in_proqcure_mart'
        )

    def get_media(self, obj):
        return ProductMediaSerializer(obj.product_media.all(), many=True).data

    def get_company_detail(self, obj):
        request = self.context['request']
        if request and obj.supplier:
            company = Company.objects.filter(id=obj.supplier_id).first()
            return ProqcureMartOrganizationSerializer(company, context={'request': request}).data if company else None
        return None

    def get_specifications(self, obj):
        return ProductVariationSerializer(obj.product_variations.all(), many=True).data if obj and obj.product_variations else None

    def get_total_reviews(self, obj):
        return ProqcureMartProductReview.objects.filter(product_id=obj.id).count()

    def get_average_rating(self, obj):
        reviews=ProqcureMartProductReview.objects.filter(product_id=obj.id)
        avg_rating = reviews.aggregate(Avg('review'))['review__avg']
        return round(avg_rating, 2) if avg_rating is not None else 0

    def get_is_product_save_in_proqcure_mart(self, obj):
        return ProqcureMartSavedProducts.objects.filter(user__user_id=self.context['request'].user.id, product_id=obj.id).exists()

    def get_is_product_report_in_proqcure_mart(self, obj):
        return ProqcureMartReportProducts.objects.filter(user__user_id=self.context['request'].user.id, product_id=obj.id).exists()


class ProqcureMartInquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = ProqcureMartInquiry
        fields = '__all__'


class ProqcureMartSavedProductsSerializer(serializers.ModelSerializer):
    details = serializers.SerializerMethodField()

    class Meta:
        model = ProqcureMartSavedProducts
        fields = '__all__'

    def get_details(self, obj):
        request = self.context['request']
        if request and obj.product_id:
            product = ProQCureProduct.objects.filter(id=obj.product_id).first()
            return ProqcureMartProductSerializer(product, context={'request': request}).data if product else None
        return None


class ProqcureMartReportProductsSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProqcureMartReportProducts
        fields = '__all__'


class ProqcureMartProductReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProqcureMartProductReview
        fields = '__all__'

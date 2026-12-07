from celery import shared_task
from django.db import transaction
from qpms.models import ProQCureProduct, ProQCureProductSpecifications, ProductVariation, ProductTaxClass, TaxClass, ProQCureCategory, ImportProduct


@shared_task(bind=True)
@transaction.atomic
def process_batch(self, company_id, organization_id, instance_id, rows):
    chunk_size = 100
    process_status = True
    for start in range(0, len(rows), chunk_size):
        end = start + chunk_size
        process_status = process_chunk(company_id, organization_id, rows[start:end])
        if not process_status:
            break

    if process_status:
        instance = ImportProduct.objects.filter(id=instance_id).first()
        if instance:
            instance.is_process_completed = True
            instance.save()


def process_chunk(company_id, organization_id, rows):
    products_to_create = []
    products_to_update = []
    product_data_based_on_sku = []

    for row in rows:
        name = row[1]
        if name:
            category_products = []
            if row[5]:
                category_products = [category.strip() for category in row[5].split(',')]
            product_data_based_on_sku.append({
                'sku': row[0],
                'product_variations': [{key.strip(): value.strip() for key, value in (spec.split(':') for spec in row[6].split(';'))}] if row[6] else [],
                'tax_classes': [{key.strip(): value.strip() for key, value in (spec.split(':') for spec in row[11].split(';'))}] if row[11] else [],
                'category_products': category_products,
                'name': name
            })

    for row, product_data in zip(rows, product_data_based_on_sku):
        product = ProQCureProduct.objects.filter(supplier_id=company_id, sku=product_data['sku']).first()
        if product:
            product.name = row[1]
            product.description = row[2]
            product.status = row[4]
            product.uom = row[3]
            product.is_physical_product = row[7]
            product.meta_title = row[12]
            product.meta_description = row[13]
            product.meta_tag_keywords = row[14]
            product.price = row[8]
            product.discount_type = row[9]
            product.discount_value = row[10]
            product.save()
            products_to_update.append(product)
        else:
            products_to_create.append(
                ProQCureProduct(
                    supplier_id=company_id,
                    name=row[1],
                    description=row[2],
                    status=row[4] if row[4] else int(1),
                    uom=row[3],
                    sku=row[0],
                    is_physical_product=row[7] if row[7] else True,
                    meta_title=row[12],
                    meta_description=row[13],
                    meta_tag_keywords=row[14],
                    price=row[8],
                    discount_type=row[9] if row[9] else int(1),
                    discount_value=row[10]
                )
            )

    ProQCureProduct.objects.bulk_create(products_to_create)

    for product_data in product_data_based_on_sku:
        product = ProQCureProduct.objects.filter(supplier_id=company_id, sku=product_data['sku']).first()
        if product:
            product.category.set(
                ProQCureCategory.objects.filter(
                    name__in=product_data['category_products']
                ).values_list('id', flat=True)
            )

            existing_variations = ProductVariation.objects.filter(product_id=product.id)
            existing_variations_dict = {variations.product_specification.name: variations for variations in existing_variations}

            new_variations = {}
            for variation_data in product_data['product_variations']:
                for key, value in variation_data.items():
                    product_specification, _ = ProQCureProductSpecifications.objects.get_or_create(
                        organization_id=organization_id, name=key)

                    product_variation, created = ProductVariation.objects.get_or_create(
                        product_id=product.id,
                        product_specification=product_specification,
                        defaults={'value': value}
                    )
                    if not created:
                        product_variation.value = value
                        product_variation.save()

                    new_variations[key] = product_variation

            for variation_name in existing_variations_dict:
                if variation_name not in new_variations:
                    existing_variations_dict[variation_name].delete()

            existing_tax_classes = ProductTaxClass.objects.filter(product_id=product.id)
            existing_tax_classes_dict = {classes.tax_class.name: classes for classes in existing_tax_classes}

            new_tax_classes = {}
            for tax_class_data in product_data['tax_classes']:
                for key, value in tax_class_data.items():
                    tax_class, _ = TaxClass.objects.get_or_create(
                        organization_id=organization_id, name=key, defaults={'value': value})
                    
                    product_tax_class, created = ProductTaxClass.objects.get_or_create(
                        product_id=product.id,
                        tax_class=tax_class,
                        defaults={'value': value}
                    )
                    if not created:
                        product_tax_class.value = value
                        product_tax_class.save()

                    new_tax_classes[tax_class.name] = product_tax_class

            for tax_class_name in existing_tax_classes_dict:
                if tax_class_name not in new_tax_classes:
                    existing_tax_classes_dict[tax_class_name].delete()

    ProQCureProduct.objects.bulk_update(products_to_update, [
        'name', 'description', 'status', 'uom', 'is_physical_product',
        'meta_title', 'meta_description', 'meta_tag_keywords', 'price',
        'discount_type', 'discount_value'
    ])
    
    return True
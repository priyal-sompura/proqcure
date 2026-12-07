from qpms.models import ProQCureCategory


def get_all_parent_categories(category_ids):
    all_category_ids = set(category_ids)
    category_id_queue = list(category_ids)

    while category_id_queue:
        current_category_id = category_id_queue.pop()
        parent_ids = ProQCureCategory.objects.filter(id=current_category_id).values_list('parent_category_id', flat=True)
        for parent_id in parent_ids:
            if parent_id and parent_id not in all_category_ids:
                all_category_ids.add(parent_id)
                category_id_queue.append(parent_id)
    return list(all_category_ids)


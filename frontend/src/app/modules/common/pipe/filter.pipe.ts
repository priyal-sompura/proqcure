import { Pipe, PipeTransform } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Pipe({
  name: 'filter'
})
export class FilterPipe implements PipeTransform {
  transform(items: any[], searchText: string, keys: string[]): any[] {
    if (!items || !searchText || !keys || keys.length === 0) {
      return items;
    }

    searchText = searchText.toLowerCase();

    return items.filter(item => {
      if (item instanceof FormGroup) {
        const values = item.getRawValue();
        return keys.some(key => {
          const value = values[key];
          const result = value && typeof value === 'string' && value.toLowerCase().includes(searchText);
          return result;
        });
      } else if (typeof item === 'object') {
        return keys.some(key => {
          const value = item[key];
          return value && typeof value === 'string' && value.toLowerCase().includes(searchText);
        });
      } else {
        return false;
      }
    });
  }
}

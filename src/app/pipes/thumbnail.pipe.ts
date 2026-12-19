import { Pipe, PipeTransform } from '@angular/core';
import { FeedEntry } from '../api/feed-entry';

/**
 * Extracts the thumbnail from content:encoded node or direct HTML content
 */
@Pipe({
  name: 'thumbnail',
  standalone: true
})
export class ThumbnailPipe implements PipeTransform {

  transform(value: FeedEntry | string | null | undefined): string | null {
    if (!value) {
      return null;
    }

    // Try to get content from feed entry
    const content = typeof value === 'object' ? value['content:encoded'] : value;
    if (!content) {
      return null;
    }

    // Extract image URL from HTML content
    const pattern = /<img[^>]+src="([^">]+)"/;
    const img = pattern.exec(content);
    return img ? img[1] : null;
  }
}

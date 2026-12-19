import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FeedService } from './feed.service';
import { CacheService } from './cache.service';
import { OfflineStorageService } from './offline-storage.service';
import { firstValueFrom } from 'rxjs';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';

describe('FeedService', () => {
  let service: FeedService;
  let httpMock: HttpTestingController;

  // Ensure the test URL points to the correct mock file
  const testUrl = '/base/src/assets/sample.rss';
  const sampleRss = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<rss version="2.0">
<channel>
<title>Mock Feed</title>
<link>https://mock.feed</link>
<description>Mock Description</description>
<item>
<title>Mock Item</title>
<link>https://mock.item</link>
<description>Mock Item Description</description>
</item>
</channel>
</rss>`;

  beforeEach(() => {
    // Keep tests independent: no feed data carried over via sessionStorage or IndexedDB
    const offlineStorage = {
      getFeed: vi.fn().mockName("OfflineStorageService.getFeed").mockReturnValue(Promise.resolve(undefined)),
      saveFeed: vi.fn().mockName("OfflineStorageService.saveFeed").mockReturnValue(Promise.resolve()),
      saveFeedEntries: vi.fn().mockName("OfflineStorageService.saveFeedEntries").mockReturnValue(Promise.resolve())
    };

    TestBed.configureTestingModule({
      imports: [],
      providers: [FeedService, { provide: OfflineStorageService, useValue: offlineStorage }, provideHttpClient(withXhr(), withInterceptorsFromDi()), provideHttpClientTesting()]
    });

    TestBed.inject(CacheService).clearCache();
    service = TestBed.inject(FeedService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch and parse RSS feed', async () => {
    const feedPromise = firstValueFrom(service.getFeedContent(testUrl));
    const req = httpMock.expectOne(testUrl);
    expect(req.request.method).toBe('GET');
    req.flush(sampleRss); // Return the mock data directly

    const feed = await feedPromise;
    expect(feed.rss.version).toBe('2.0');
    expect(feed.rss.channel.title).toBe('Mock Feed');
    expect(feed.rss.channel.description).toBe('Mock Description');
    expect(feed.rss.channel.link).toBe('https://mock.feed');

    expect(Array.isArray(feed.rss.channel.item)).toBe(true);
    const firstItem = feed.rss.channel.item[0];
    expect(firstItem.title).toBe('Mock Item');
    expect(firstItem.link).toBe('https://mock.item');
  });

  it('should report missing offline data when the request fails and nothing is cached', async () => {
    let error: Error | undefined;

    try {
      const feedPromise = firstValueFrom(service.getFeedContent(testUrl));
      const req = httpMock.expectOne(testUrl);
      req.flush('Not Found', { status: 404, statusText: 'Not Found' });
      await feedPromise;
    }
    catch (e) {
      error = e as Error;
    }

    expect(error?.message).toBe('No cached feed data available and device is offline');
  });

  it('should report missing offline data when the XML is invalid and nothing is cached', async () => {
    const invalidXml = 'invalid xml content';
    let error: Error | undefined;

    try {
      const feedPromise = firstValueFrom(service.getFeedContent(testUrl));
      const req = httpMock.expectOne(testUrl);
      req.flush(invalidXml);
      await feedPromise;
    }
    catch (e) {
      error = e as Error;
    }

    expect(error?.message).toBe('No cached feed data available and device is offline');
  });
});

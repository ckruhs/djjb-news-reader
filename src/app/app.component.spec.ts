import type { Mock, MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { SpinnerComponent } from './spinner/spinner.component';
import { ThumbnailPipe } from './pipes/thumbnail.pipe';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { BrowserModule } from '@angular/platform-browser';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatTabsModule } from '@angular/material/tabs';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { FeedService } from './services/feed.service';
import { of, throwError } from 'rxjs';
import { Feed } from './api/feed';
import { AppComponent } from './app.component';
import { SwPush } from '@angular/service-worker';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { NotificationService } from './services/notification.service';
import { OfflineStorageService } from './services/offline-storage.service';

// Mock SwPush dependency with proper observable implementation

describe('AppComponent', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;
  let feedService: FeedService;
  let feedServiceSpy: Mock;
  let notificationService: MockedObject<NotificationService>;

  const mockFeed: Feed = {
    rss: {
      version: '2.0',
      channel: {
        title: 'Deutscher Jiu Jitsu Bund',
        description: 'Aktuelles vom DJJB',
        link: 'https://www.djjb.de',
        pubDate: new Date('2018-04-22T15:20:00+0100'),
        image: {
          url: 'https://www.djjb.de/images/djjb.png',
          title: 'Deutscher Jiu Jitsu Bund',
          link: 'https://www.djjb.de'
        },
        item: [
          {
            title: 'Lehrgang Bodenkampf',
            description: 'Am 24. März 2018 fand im Dojo des Bujindo Mülheim e.V. der Lehrgang "Bodenkampf" statt.',
            link: 'https://www.djjb.de/News/2018/lg24032018.html',
            guid: 'https://www.djjb.de/News/2018/lg24032018.html',
            pubDate: new Date('2018-04-04T18:42:00+0100'),
            category: 'Lehrgangsberichte',
            content: '',
            'content:encoded': '<img src="https://www.djjb.de/News/2018/images/lg24032018_thumb.jpg" hspace="5" align="left" >Am 24. März 2018 fand im Dojo...'
          }
        ]
      }
    }
  };

  beforeEach(async () => {
    // Create a mock for NotificationService
    notificationService = {
      showNewFeedEntryNotification: vi.fn().mockName("NotificationService.showNewFeedEntryNotification"),
      getNotificationClicks: vi.fn().mockName("NotificationService.getNotificationClicks")
    } as unknown as MockedObject<NotificationService>;
    notificationService.getNotificationClicks.mockReturnValue(of({ action: '', notification: { title: 'Test', data: { url: 'https://test.com' } } }));

    await TestBed.configureTestingModule({
      declarations: [],
      imports: [
        RouterTestingModule,
        BrowserModule,
        MatToolbarModule,
        MatExpansionModule,
        MatTabsModule,
        BrowserAnimationsModule,
        AppComponent,
        SpinnerComponent,
        ThumbnailPipe
      ],
      providers: [
        { provide: FeedService, useClass: MockFeedService },
        { provide: NotificationService, useValue: notificationService },
        { provide: OfflineStorageService, useValue: {} }, // needs IndexedDB, which jsdom does not have
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        {
          provide: SwPush,
          useValue: {
            messages: of({ notification: { title: 'Test push message' } }),
            subscription: vi.fn().mockName('subscription'),
            requestSubscription: vi.fn().mockName('requestSubscription')
          }
        }
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA] // Add this to handle unknown elements
    }).compileComponents();

    feedService = TestBed.inject(FeedService);
    feedServiceSpy = vi.spyOn(feedService, 'getFeedContent').mockReturnValue(of(mockFeed));
    // Don't forget to mock other needed methods
    vi.spyOn(feedService, 'startFeedMonitoring').mockImplementation(() => {
    });
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('should create the app', () => {
    expect(component).toBeTruthy();
  });

  it('should load feed on init', () => {
    expect(feedServiceSpy).toHaveBeenCalled();
  });

  it('should update feeds array when refreshFeed is called', () => {
    vi.useFakeTimers();
    component.refreshFeed();
    vi.advanceTimersByTime(500); // Account for the delay(500) in the component

    expect(component.feeds.length).toBe(1);
    expect(component.feeds[0].title).toBe('Lehrgang Bodenkampf');
    expect(component.title).toBe('Aktuelles vom DJJB');
  });

  it('should handle feed error gracefully', () => {
    vi.useFakeTimers();
    const consoleErrorSpy = vi.spyOn(console, 'error').mockReturnValue(undefined);
    feedServiceSpy.mockReturnValue(throwError(() => new Error('Feed error')));

    component.refreshFeed();
    vi.advanceTimersByTime(500);

    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(component.feeds.length).toBe(0);
  });

  it('should load AddToHomeScreen script in AfterViewInit', () => {
    const rendererSpy = vi.spyOn(component['renderer'], 'createElement');
    const appendChildSpy = vi.spyOn(component['renderer'], 'appendChild');

    component.ngAfterViewInit();

    expect(rendererSpy).toHaveBeenCalledWith('script');
    expect(appendChildSpy).toHaveBeenCalled();
  });

  it('should handle script loading errors gracefully', () => {
    vi.spyOn(component['renderer'], 'createElement').mockImplementation(() => {
      throw new Error('Script error');
    });
    vi.spyOn(console, 'error');

    component.ngAfterViewInit();

    expect(console.error).toHaveBeenCalled();
  });

  it('should link articles to their page in a new tab', () => {
    vi.useFakeTimers();
    component.refreshFeed();
    vi.advanceTimersByTime(500);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    const article = mockFeed.rss.channel.item[0];
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a.article-link');

    expect(link.href).toBe(article.link);
    expect(link.target).toBe('_blank');
  });
});

// Create a mock FeedService to avoid issues with the real one
class MockFeedService {
  newEntries$ = of([]); // Mock the Observable property

  getFeedContent() {
    return of({});
  }

  startFeedMonitoring() {
    // Do nothing
  }
}

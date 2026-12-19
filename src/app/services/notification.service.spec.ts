import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { SwPush } from '@angular/service-worker';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Subject, of } from 'rxjs';

import { NotificationService } from './notification.service';

// Define the SwPush mock correctly before it's used
const swPushMock = {
  messages: of({ notification: { title: 'Test push message' } }),
  subscription: vi.fn().mockName('subscription'),
  requestSubscription: vi.fn().mockName('requestSubscription')
};

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      // Mock SwPush dependency
      providers: [
        { provide: SwPush, useValue: swPushMock }
      ],
      // Provide HttpClientTestingModule to resolve HttpClient dependency
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(NotificationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('push messages while the app is open', () => {
    let messages: Subject<object>;
    let showLocal: Mock;

    beforeEach(() => {
      messages = new Subject<object>();
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [{ provide: SwPush, useValue: { ...swPushMock, messages } }],
        imports: [HttpClientTestingModule],
      });
      const instance = TestBed.inject(NotificationService) as unknown as { showLocalNotification: () => void };
      showLocal = vi.spyOn(instance, 'showLocalNotification').mockReturnValue(undefined);
    });

    it('should not repeat a notification the service worker already shows', () => {
      messages.next({ notification: { title: 'New article' } });
      expect(showLocal).not.toHaveBeenCalled();
    });

    it('should show messages without a notification payload', () => {
      const message = { title: 'New article' };
      messages.next(message);
      expect(showLocal).toHaveBeenCalledWith(message);
    });
  });
});

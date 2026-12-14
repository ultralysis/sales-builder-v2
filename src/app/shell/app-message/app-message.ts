import { Component, computed, input, output } from '@angular/core';
import { ApiError } from '../../core/api/api-error';

export type AppMessageReason = { kind: 'missingLink' } | ApiError;

interface MessageText {
  title: string;
  body: string;
  canRetry: boolean;
}

const RETRYABLE: MessageText = {
  title: 'Sales Builder could not load this project',
  body: 'Something went wrong on our side or with the connection. Please try again.',
  canRetry: true,
};

/** A whole-page message shown instead of the steps when the project cannot be used. */
@Component({
  selector: 'sb-app-message',
  template: `
    <section class="message" aria-labelledby="app-message-title">
      <h1 id="app-message-title">{{ text().title }}</h1>
      <p>{{ text().body }}</p>
      @if (text().canRetry) {
        <button type="button" class="sb-button sb-button--primary" (click)="retry.emit()">Try again</button>
      }
    </section>
  `,
  styles: `
    .message {
      max-width: 640px;
      margin: 48px auto;
      padding: 24px 28px;
      border: 1px solid var(--border);
      border-left: 4px solid var(--green-strong);
      border-radius: var(--radius-md);
      background: var(--row);
    }
    h1 {
      margin: 0 0 8px;
      font-size: 24px;
      line-height: 30px;
    }
    p {
      margin: 0 0 16px;
    }
  `,
})
export class AppMessage {
  readonly reason = input.required<AppMessageReason>();
  readonly retry = output();

  protected readonly text = computed<MessageText>(() => {
    const reason = this.reason();
    switch (reason.kind) {
      case 'missingLink':
        return {
          title: 'This link is incomplete',
          body: 'Open Sales Builder from your portal to start a story.',
          canRetry: false,
        };
      case 'projectNotFound':
        return {
          title: 'This project is unavailable',
          body: 'It may have been removed, or your account may not have access to it. Open Sales Builder from your portal, or contact Ultralysis support if this continues.',
          canRetry: false,
        };
      case 'unauthenticated':
        return {
          title: 'Your session has ended',
          body: 'To keep your data safe, please sign in again from your portal, then open Sales Builder.',
          canRetry: false,
        };
      case 'configInvalid':
        return {
          title: 'This project is not set up for Sales Builder',
          body: 'Please contact Ultralysis support so they can finish the setup.',
          canRetry: false,
        };
      case 'server':
        return reason.message ? { ...RETRYABLE, body: reason.message } : RETRYABLE;
      default:
        return RETRYABLE;
    }
  });
}

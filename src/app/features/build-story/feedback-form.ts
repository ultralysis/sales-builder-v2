import { Component, inject } from '@angular/core';
import { BuildStoryState, Feedback } from './build-story-state';
import { StarRating } from './star-rating';

export const FEEDBACK_LIMIT = 1000;

/** Private feedback, saved with the story and never shown on the slide or in the downloads. */
@Component({
  selector: 'sb-feedback-form',
  imports: [StarRating],
  template: `
    <div class="feedback">
      <p class="sb-helper">Optional and private: your answers are saved with the story, never shown on the slide.</p>
      <div class="field">
        <label class="sb-field-label" for="activation-source">Tell us more about how you landed this activation</label>
        <textarea
          id="activation-source"
          class="sb-input"
          rows="3"
          placeholder="For example: spotted an opportunity during a store visit."
          [maxLength]="limit"
          [value]="state.feedback().activationSource"
          (input)="onText('activationSource', $event)"
        ></textarea>
      </div>
      <div class="field">
        <label class="sb-field-label" for="challenges">What were your main challenges?</label>
        <textarea
          id="challenges"
          class="sb-input"
          rows="3"
          placeholder="For example: space was tight by the till."
          [maxLength]="limit"
          [value]="state.feedback().challenges"
          (input)="onText('challenges', $event)"
        ></textarea>
      </div>
      @for (question of questions; track question.key) {
        <div class="field">
          <span class="sb-field-label" aria-hidden="true">{{ question.text }}</span>
          <sb-star-rating
            [label]="question.text"
            [value]="state.feedback().ratings[question.key]"
            (valueChange)="rate(question.key, $event)"
          />
          <p class="sb-helper">1 = not at all, 5 = very much</p>
        </div>
      }
    </div>
  `,
  styles: `
    .feedback,
    .field {
      display: grid;
      gap: 6px;
    }
    .feedback {
      gap: 16px;
    }
    .sb-helper {
      margin: 0;
    }
    textarea.sb-input {
      resize: vertical;
      font: inherit;
    }
  `,
})
export class FeedbackForm {
  protected readonly state = inject(BuildStoryState);
  protected readonly limit = FEEDBACK_LIMIT;
  protected readonly questions: { key: keyof Feedback['ratings']; text: string }[] = [
    { key: 'recommend', text: 'Would you recommend this type of unit?' },
    { key: 'ease', text: 'How easy was it to set up?' },
    { key: 'uplift', text: 'How confident are you that the activity helped drive the uplift?' },
  ];

  protected onText(key: 'activationSource' | 'challenges', event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.state.feedback.update((f) => ({ ...f, [key]: value }));
  }

  protected rate(key: keyof Feedback['ratings'], value: number): void {
    this.state.feedback.update((f) => ({ ...f, ratings: { ...f.ratings, [key]: value } }));
  }
}

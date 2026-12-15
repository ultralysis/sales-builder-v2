import { afterNextRender, Component, computed, ElementRef, inject, Injector } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NgOptimizedImage } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, skip } from 'rxjs';
import { ProjectContext, ProjectState } from '../core/project/project-context';
import { StartAgain } from '../flow/start-again';
import { AppMessage } from './app-message/app-message';
import { stepOf } from './current-step';
import { StepProgress } from './step-progress/step-progress';

/** Top bar with the project name and step progress, and the area where the current step is shown. */
@Component({
  selector: 'sb-app-shell',
  imports: [AppMessage, NgOptimizedImage, RouterOutlet, StepProgress],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell {
  private readonly router = inject(Router);
  protected readonly project = inject(ProjectContext);
  protected readonly startAgain = inject(StartAgain);

  protected readonly currentStep = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => stepOf(this.router.routerState.snapshot.root)),
    ),
    { initialValue: stepOf(this.router.routerState.snapshot.root) },
  );

  protected readonly projectName = computed(() => {
    const state = this.project.state();
    return state.status === 'ready' ? state.config.projectName : null;
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const injector = inject(Injector);
    // After the first page, each step change moves focus to the new step's main heading,
    // so screen reader and keyboard users start at the top of the new content.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() =>
        afterNextRender(() => focusHeading(host.querySelector<HTMLElement>('main h1')), {
          injector,
        }),
      );
  }

  protected errorOf(state: ProjectState) {
    return state.status === 'error' ? state.error : null;
  }
}

function focusHeading(heading: HTMLElement | null): void {
  if (!heading) return;
  heading.setAttribute('tabindex', '-1');
  heading.focus();
}

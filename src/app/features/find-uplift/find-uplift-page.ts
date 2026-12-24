import { Component, computed, effect, inject, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { apiErrorOf } from '../../core/api/api-error';
import { TabappV2Client } from '../../core/api/tabapp-v2-client';
import { LevelItem, StoreWeeksQuery, WeekSales } from '../../core/api/tabapp-v2.types';
import { ProjectContext } from '../../core/project/project-context';
import { StoryFlow } from '../../flow/story-flow';
import { formatLevelLabel, levelPlural } from '../../shared/format/format-level-label';
import { FindUpliftState, ItemMode, Metric, ShownRange } from './find-uplift-state';
import { formatMoney, formatPercent, formatUnits, formatWeekEnding } from './format';
import { figures, largestRise, periods } from './uplift';
import { UpliftChart } from './uplift-chart';

/** At most this many items are combined into one line (the backend's limit). */
export const MAX_ITEMS = 200;

/** Step 2: explore the chosen store's weekly sales and pick the activity week. */
@Component({
  selector: 'sb-find-uplift-page',
  imports: [RouterLink, UpliftChart],
  templateUrl: './find-uplift-page.html',
  styleUrl: './find-uplift-page.scss',
})
export class FindUpliftPage {
  private readonly project = inject(ProjectContext);
  private readonly client = inject(TabappV2Client);
  private readonly router = inject(Router);
  protected readonly flow = inject(StoryFlow);
  protected readonly state = inject(FindUpliftState);

  protected readonly store = this.flow.store;
  private readonly projectId = computed(() => this.project.projectId() ?? '');
  protected readonly currencySign = computed(() => this.project.config()?.currencySign ?? '');

  protected readonly levels = computed(() =>
    (this.project.config()?.levels ?? []).map((level) => ({
      key: level.key,
      label: formatLevelLabel(level.label),
    })),
  );
  protected readonly levelLabel = computed(
    () => this.levels().find((level) => level.key === this.state.level())?.label ?? '',
  );
  /** The level's label in running text, plural, for example "brands". */
  protected readonly levelPlural = computed(() => levelPlural(this.levelLabel()));
  /**
   * As in the prototype, the last level (the most detailed) chooses one or several items; every
   * other level is a checklist where no ticked item means all of its items combined.
   */
  protected readonly isLastLevel = computed(() => {
    const levels = this.levels();
    return levels.length > 0 && this.state.level() === levels[levels.length - 1].key;
  });
  protected readonly showsAll = computed(
    () => this.state.level() !== null && !this.isLastLevel() && this.state.items().length === 0,
  );

  private readonly itemsResource = rxResource({
    params: () => {
      const store = this.store();
      const level = this.state.level();
      return store && level
        ? { projectId: this.projectId(), query: { customer: store.gid, store: store.sno, level } }
        : undefined;
    },
    stream: ({ params }) => this.client.levelItems(params.projectId, params.query),
  });

  protected readonly items = computed<LevelItem[]>(() =>
    this.itemsResource.hasValue() ? this.itemsResource.value().items : [],
  );
  protected readonly itemsFailed = computed(() => this.itemsResource.error() !== undefined);
  protected readonly itemsLoading = computed(
    () => this.state.level() !== null && this.itemsResource.isLoading(),
  );

  protected readonly shownItems = computed(() => {
    const wanted = this.state.itemSearch().trim().toUpperCase();
    return wanted === ''
      ? this.rangeItems()
      : this.rangeItems().filter((item) => item.name.toUpperCase().includes(wanted));
  });

  /** The items with their sales over the weeks the chart shows, highest value first. */
  private readonly rangeItems = computed<LevelItem[]>(() =>
    this.items()
      .map((item) => {
        if (!item.weekly) return item;
        const { value, units } = item.weekly;
        // By the item's own weeks: the chart's are away while another line loads.
        const range = this.rangeOf(value.length);
        return { ...item, value: sum(value, range), units: sum(units, range) };
      })
      .sort((a, b) => b.value - a.value),
  );

  private readonly weeksQuery = computed<StoreWeeksQuery | undefined>(
    () => {
      const store = this.store();
      if (!store) return undefined;
      const level = this.state.level();
      const items = this.state.items();
      // The whole store, or "All <level>" (all of a level's items combined are the whole store).
      if (level === null || (items.length === 0 && !this.isLastLevel()))
        return { customer: store.gid, store: store.sno };
      return items.length === 0
        ? undefined
        : { customer: store.gid, store: store.sno, level, items };
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  private readonly weeksResource = rxResource({
    params: () => {
      const query = this.weeksQuery();
      return query === undefined ? undefined : { projectId: this.projectId(), query };
    },
    stream: ({ params }) => this.client.storeWeeks(params.projectId, params.query),
  });

  protected readonly weeks = computed<WeekSales[]>(() =>
    this.weeksResource.hasValue() ? this.weeksResource.value().weeks : [],
  );
  protected readonly series = computed(() => {
    const metric = this.state.metric();
    return this.weeks().map((week) => week[metric]);
  });
  protected readonly labels = computed(() =>
    this.weeks().map((week) => formatWeekEnding(week.endDate)),
  );

  protected readonly chartArea = computed<'loading' | 'error' | 'noSales' | 'chart'>(() => {
    if (this.weeksResource.error() !== undefined || this.itemsFailed()) return 'error';
    if (
      this.weeksQuery() === undefined ||
      this.weeksResource.isLoading() ||
      !this.weeksResource.hasValue()
    )
      return 'loading';
    const weeks = this.weeks();
    return weeks.length === 0 || weeks.every((week) => week.value === 0 && week.units === 0)
      ? 'noSales'
      : 'chart';
  });

  /** The chart window choices, in weeks each side. */
  protected readonly windows = [3, 4, 5];

  /** Shown weeks: the window around the inspected week, else the zoom, else all 52. */
  protected readonly range = computed<ShownRange>(() => this.rangeOf(this.weeks().length));

  private rangeOf(length: number): ShownRange {
    const inspected = this.state.inspected();
    const window = this.state.window();
    if (window !== null && inspected !== null) {
      const { before, after } = periods(length, inspected, window);
      return { start: before.start, end: after.end };
    }
    return this.state.zoom() ?? { start: 0, end: length };
  }

  protected readonly zoomed = computed(() => {
    const { start, end } = this.range();
    return start > 0 || end < this.weeks().length;
  });

  protected readonly figures = computed(() => {
    const inspected = this.state.inspected();
    return inspected === null ? null : figures(this.series(), inspected, this.state.window());
  });

  protected readonly weekDetail = computed(() => {
    const inspected = this.state.inspected();
    const result = this.figures();
    if (inspected === null || result === null) return null;
    const format = this.formatValue();
    const after = result.afterWeeks - 1;
    return {
      week: `Week ending ${this.labels()[inspected]}: ${format(this.series()[inspected])}`,
      before: `${result.beforeWeeks} ${result.beforeWeeks === 1 ? 'week' : 'weeks'} before: average ${format(result.beforeAverage)}`,
      after:
        (after === 0
          ? 'Activity week'
          : `Activity week and ${after} ${after === 1 ? 'week' : 'weeks'} after`) +
        `: average ${format(result.afterAverage)}`,
      uplift:
        result.upliftPercent === null || result.addedValue === null
          ? 'Uplift not available for this week'
          : `Uplift ${formatPercent(result.upliftPercent)}, added value ${format(result.addedValue)}`,
    };
  });

  protected readonly title = computed(() => {
    if (this.state.level() === null) return 'All store sales';
    const items = this.state.items();
    if (items.length === 0)
      return this.isLastLevel() ? this.levelLabel() : `All ${this.levelPlural()} · combined`;
    return items.length <= 3 ? items.join(' + ') : `${items.length} items · combined`;
  });

  /** What the list's choice shows, as in the prototype's summary under the list. */
  protected readonly selectionSummary = computed(() => {
    const items = this.state.items();
    const plural = this.levelPlural();
    if (this.showsAll()) return `Showing all ${plural} combined. Tick one to focus the chart.`;
    if (this.state.mode() === 'single' && this.isLastLevel())
      return `Showing sales for ${items[0] ?? ''}.`;
    return `Showing combined sales for ${items.length} selected ${items.length === 1 ? singular(plural) : plural}.`;
  });

  protected readonly subtitle = computed(() => {
    const { start, end } = this.range();
    const labels = this.labels().slice(start, end);
    const metric = this.state.metric() === 'value' ? 'Sales value' : 'Units';
    return labels.length === 0
      ? metric
      : `${metric}, week ending ${labels[0]} to ${labels[labels.length - 1]}`;
  });

  protected readonly formatValue = computed(() => {
    const sign = this.currencySign();
    return this.state.metric() === 'value'
      ? (value: number) => formatMoney(value, sign)
      : (value: number) => formatUnits(value);
  });

  protected readonly rise = computed(() => largestRise(this.series()));

  protected readonly insight = computed(() => {
    const rise = this.rise();
    if (rise === null) return '';
    const percent =
      rise.percent === null
        ? ''
        : ` (${formatPercent(rise.percent)} on the previous 3-week average)`;
    return `Largest rise: ${this.formatValue()(rise.increase)} in the week ending ${this.labels()[rise.index]}${percent}`;
  });

  protected readonly atItemLimit = computed(
    () => this.state.mode() === 'multiple' && this.state.items().length >= MAX_ITEMS,
  );

  constructor() {
    effect(() => {
      const store = this.store();
      if (store) untracked(() => this.state.openFor(`${store.gid}:${store.sno}`));
    });

    // The last level opens on its best-selling item, as the prototype's "1 item" mode does.
    effect(() => {
      const items = this.items();
      if (this.isLastLevel() && items.length > 0 && this.state.items().length === 0) {
        untracked(() => this.state.items.set([items[0].name]));
      }
    });

    effect(() => {
      const failure = this.weeksResource.error() ?? this.itemsResource.error();
      if (failure && apiErrorOf(failure).kind === 'unauthenticated') {
        untracked(() => this.project.reportSessionEnded());
      }
    });
  }

  protected chooseMetric(metric: Metric): void {
    if (this.state.metric() === metric) return;
    this.state.metric.set(metric);
    this.state.clearWeek();
  }

  protected chooseLevel(level: string | null): void {
    if (this.state.level() === level) return;
    this.state.level.set(level);
    this.state.mode.set('single');
    this.state.items.set([]);
    this.state.itemSearch.set('');
    this.state.clearWeek();
  }

  protected chooseMode(mode: ItemMode): void {
    if (this.state.mode() === mode) return;
    this.state.mode.set(mode);
    // "1 item" keeps the first ticked item; "Multiple items" keeps the chosen one ticked.
    if (mode === 'single') this.state.items.update((items) => items.slice(0, 1));
    this.state.clearWeek();
  }

  protected isChosen(name: string): boolean {
    return this.state.items().includes(name);
  }

  protected chooseItem(name: string): void {
    this.state.items.set([name]);
    this.state.clearWeek();
  }

  protected toggleItem(name: string, event: Event): void {
    const items = this.state.items();
    if (items.includes(name)) {
      if (items.length === 1 && this.isLastLevel()) {
        // At the last level, the last ticked item stays ticked; elsewhere, none ticked means all.
        (event.target as HTMLInputElement).checked = true;
        return;
      }
      this.state.items.set(items.filter((item) => item !== name));
    } else if (items.length < MAX_ITEMS) {
      this.state.items.set([...items, name]);
    }
    this.state.clearWeek();
  }

  /** "All <level>": all of the level's items combined. */
  protected chooseAll(): void {
    this.state.items.set([]);
    this.state.clearWeek();
  }

  protected onItemSearch(event: Event): void {
    this.state.itemSearch.set((event.target as HTMLInputElement).value);
  }

  protected formatItemValue(item: LevelItem): string {
    return this.state.metric() === 'value'
      ? formatMoney(item.value, this.currencySign())
      : formatUnits(item.units);
  }

  protected inspect(index: number): void {
    this.state.inspected.set(index);
  }

  protected zoomTo(range: ShownRange): void {
    if (range.end - range.start < 3) return;
    this.state.window.set(null);
    this.state.zoom.set(range);
    const inspected = this.state.inspected();
    if (inspected !== null && (inspected < range.start || inspected >= range.end))
      this.state.inspected.set(null);
  }

  protected resetZoom(): void {
    this.state.window.set(null);
    this.state.zoom.set(null);
  }

  protected chooseWindow(weeks: number): void {
    this.state.window.set(weeks);
    this.state.zoom.set(null);
  }

  protected clearWindow(): void {
    this.resetZoom();
  }

  protected moveWeek(step: number): void {
    const inspected = this.state.inspected();
    if (inspected === null) return;
    const next = Math.min(Math.max(inspected + step, 0), this.weeks().length - 1);
    this.state.inspected.set(next);
    // With a window, the chart follows the week; a drag zoom stays put.
    if (this.state.window() === null && this.state.zoom() !== null) {
      const zoom = this.state.zoom()!;
      if (next < zoom.start || next >= zoom.end) this.state.zoom.set(null);
    }
  }

  /** Keeps the inspected week, with what the story needs, and moves to Step 3. */
  protected useWeek(): void {
    const inspected = this.state.inspected();
    const result = this.figures();
    if (inspected === null || result === null) return;
    this.flow.useActivity({
      weekIndex: inspected,
      week: this.weeks()[inspected],
      series: this.weeks(),
      metric: this.state.metric(),
      // "All <level>" is the whole store.
      level: this.state.items().length === 0 ? null : this.state.level(),
      items: this.state.items(),
      window: this.state.window(),
      shown: this.range(),
      title: this.title(),
      figures: result,
    });
    void this.router.navigate(['/story']);
  }

  protected retry(): void {
    if (this.itemsResource.error() !== undefined) this.itemsResource.reload();
    if (this.weeksResource.error() !== undefined) this.weeksResource.reload();
  }
}

function sum(series: readonly number[], { start, end }: ShownRange): number {
  return series.slice(start, end).reduce((total, sales) => total + sales, 0);
}

/** "brands" as "brand", "master SKUs" as "master SKU". */
function singular(plural: string): string {
  return plural.replace(/s$/, '');
}

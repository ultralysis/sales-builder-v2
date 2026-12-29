/** Response contracts of the comphp tabappv2 resources (see design.md Decisions 2, 4 and 5). */

export interface Level {
  /** Column name, sent back by later steps. */
  key: string;
  /** client_config label as stored, for example "MY BRAND GROUP". */
  label: string;
  /** Items of this level carry an ID shown next to the name. */
  showsId: boolean;
}

export interface ProjectConfig {
  projectName: string;
  currencySign: string;
  territoryMode: 'single' | 'none';
  storeListMode: 'full' | 'search';
  minSearchLength: number;
  timeUnits: string[];
  levels: Level[];
}

export interface Customer {
  gid: number;
  name: string;
  color: string | null;
}

export interface Store {
  gid: number;
  customer: string;
  customerColor: string | null;
  /** Site path of the customer's logo image (by GID), or null when the customer has no logo file. */
  customerLogo: string | null;
  sno: string;
  name: string;
}

export interface TerritoriesResult {
  /** The project's territory codes; empty when the project has no territory. */
  territories: string[];
  /** All customers of the project, used by the search-mode customer filter. */
  customers: Customer[];
}

export interface StoresQuery {
  territory?: string;
  customer?: number;
  q?: string;
}

export interface StoresResult {
  stores: Store[];
  /** Customers present in the returned scope. */
  customers: Customer[];
  /** More stores matched than were returned (search mode only). */
  truncated: boolean;
}

/** One week of a store's sales (StoreWeeks). */
export interface WeekSales {
  year: number;
  week: number;
  /** The date the week ends, yyyy-mm-dd. */
  endDate: string;
  value: number;
  units: number;
}

export interface StoreWeeksQuery {
  customer: number;
  store: string;
  /** A chart level key; with it, only the given items are summed. */
  level?: string;
  items?: readonly string[];
}

export interface StoreWeeksResult {
  /** The project's latest 52 weeks, oldest first; 0 for weeks without sales. */
  weeks: WeekSales[];
}

export interface LevelItemsQuery {
  customer: number;
  store: string;
  level: string;
}

/** An item of a chart level, with its sales over the 52 weeks. */
export interface LevelItem {
  name: string;
  value: number;
  units: number;
  /** The sales of each of the store's weeks, oldest first; absent from responses cached by an older backend. */
  weekly?: { value: number[]; units: number[] };
}

export interface LevelItemsResult {
  /** Highest value first. */
  items: LevelItem[];
}

/** A PNG image uploaded for the project in project-manager. */
export interface ProjectSticker {
  id: number;
  name: string;
  /** Pixels. */
  width: number;
  height: number;
  /** The image as a PNG data URL. */
  image: string;
}

export interface StickersResult {
  /** Whether the project offers the app's own stickers. */
  builtIn: boolean;
  /** The project's uploads, by name. */
  stickers: ProjectSticker[];
}

/** Two dates, yyyy-mm-dd, both included. */
export interface DateRange {
  from: string;
  to: string;
}

/** The body of a story save (SaveStory); see the stories table for where each value goes. */
export interface StorySave {
  customer: number;
  store: string;
  storeName: string;
  customerName: string;
  week: { year: number; week: number; endDate: string };
  metric: 'value' | 'units';
  level: string | null;
  items: readonly string[];
  window: number | null;
  /** The week-ending dates of the first and last week the slide's chart shows. */
  chartRange: DateRange;
  /** The week-ending dates of the first and last week the averages cover. */
  averagesRange: DateRange;
  figures: {
    beforeAverage: number;
    afterAverage: number;
    upliftPercent: number | null;
    addedValue: number | null;
  };
  preset: string;
  layout: string;
  slideTitle: string;
  actionText: string;
  headline: string;
  extraAnswer: string;
  caption: string;
  stickerCount: number;
  downloads: readonly ('png' | 'pptx')[];
  feedback: {
    activationSource: string;
    challenges: string;
    ratings: { recommend: number; ease: number; uplift: number };
  };
}

export interface SaveStoryResult {
  storyId: string;
  /** The revision now stored, which is newer than or equal to the one sent. */
  revision: number;
}

export type Envelope<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message?: string; param?: string; setting?: string } };

import { Moment, unitOfTime } from 'moment';
import { moment, TAbstractFile, type TFile } from 'obsidian';
import { getPeriodicNoteSettings } from 'obsidian-daily-notes-interface';
import { getAllNotes } from './get-all-notes';

const CREATE_TIME_GAP_MS = 15000;

/**
 * The unit of time that each note type covers
 */
export type PeriodicNoteUnit = 'day' | 'week' | 'month' | 'quarter' | 'year';

/**
 * Configuration for a periodic note type
 */
interface PeriodicNoteConfig {
  unit: PeriodicNoteUnit;
  maxPrevious: number;
  createNote: (date: Moment) => Promise<TFile | undefined>;
  getNote: (date: Moment, allNotes: Record<string, TFile>) => TFile | undefined;
}

/**
 * Checks if a file was created within the acceptable time gap (15 seconds).
 * Used to validate that a periodic note file was recently created.
 *
 * @param file - The TFile to check
 * @returns True if the file was created within the last 15 seconds, false otherwise
 */
export function checkCreateTime(file: TFile): boolean {
  return file.stat.ctime > new Date().getTime() - CREATE_TIME_GAP_MS;
}

/**
 * Abstract base class for periodic notes (daily, weekly, monthly, quarterly, yearly).
 * Provides a unified interface for interacting with different periodicities of notes
 * through the obsidian-daily-notes-interface package.
 *
 * @example
 * ```typescript
 * const daily = new DailyNote();
 * const current = daily.getCurrent();
 * const nextDate = daily.getNextDate();
 * ```
 */
export abstract class PeriodicNote {
  constructor(private config: PeriodicNoteConfig) {}

  /**
   * Gets the moment unit that this note's period starts and ends on.
   * Use this rather than assuming a unit, as weekly notes can follow either the
   * locale's week or the ISO week, depending on their format.
   *
   * @returns The unit, for use with moment's startOf and endOf
   * @example
   * ```typescript
   * const weekly = new WeeklyNote();
   * const lastDay = moment().endOf(weekly.getUnit());
   * ```
   */
  getUnit(): unitOfTime.StartOf {
    return this.config.unit;
  }

  protected getDate(): Moment {
    return moment().startOf(this.getUnit());
  }

  /**
   * Gets the date that a new note is named from, which is the start of the
   * period unless a note type needs otherwise.
   */
  protected getNamingDate(): Moment {
    return this.getDate();
  }

  /**
   * Creates a new periodic note for the current time period.
   *
   * @returns A promise that resolves to the created TFile
   * @example
   * ```typescript
   * const daily = new DailyNote();
   * const file = await daily.create();
   * ```
   */
  async create(): Promise<TFile> {
    const date: Moment = this.getNamingDate();
    const note = await this.config.createNote(date);
    if (!note) {
      const name = date.format(getPeriodicNoteSettings(this.config.unit)?.format);
      throw new Error(`Failed to create ${this.config.unit} note '${name}'`);
    }
    return note;
  }

  /**
   * Gets the file paths of all existing periodic notes of this type.
   *
   * @returns An array of file paths for all periodic notes
   * @example
   * ```typescript
   * const weekly = new WeeklyNote();
   * const paths = weekly.getAllPaths();
   * // Returns: ['journal/2024-W01.md', 'journal/2024-W02.md', ...]
   * ```
   */
  getAllPaths(): string[] {
    const allNotes: Record<string, TFile> = getAllNotes(this.config.unit);

    return Object.entries(allNotes).map(([_, file]) => file.path);
  }

  /**
   * Gets the periodic note for the current time period.
   *
   * @returns The TFile for the current period, or undefined if it doesn't exist
   * @example
   * ```typescript
   * const monthly = new MonthlyNote();
   * const currentMonth = monthly.getCurrent();
   * ```
   */
  getCurrent(): TFile | undefined {
    return this.config.getNote(this.getDate(), getAllNotes(this.config.unit));
  }

  /**
   * Calculates the start date of the next time period.
   *
   * @returns A Moment object representing the start of the next period
   * @example
   * ```typescript
   * const yearly = new YearlyNote();
   * const nextYear = yearly.getNextDate();
   * // If today is 2024-12-21, returns 2025-01-01
   * ```
   */
  getNextDate(): Moment {
    return this.getDate().clone().add(1, this.config.unit);
  }

  /**
   * Gets the most recent previous periodic note, searching backwards up to a limit.
   * The search limit varies by periodicity (e.g., 30 days for daily, 8 weeks for weekly).
   *
   * @returns The TFile for the most recent previous note, or undefined if none found within limit
   * @example
   * ```typescript
   * const daily = new DailyNote();
   * const yesterday = daily.getPrevious();
   * // Returns most recent daily note within the last 30 days
   * ```
   */
  getPrevious(): TFile | undefined {
    let date: Moment = this.getDate().clone().subtract(1, this.config.unit);
    const limit = date.clone().subtract(this.config.maxPrevious, this.config.unit);
    const allNotes: Record<string, TFile> = getAllNotes(this.config.unit);
    let note: TFile | undefined;
    do {
      note = this.config.getNote(date, allNotes);
      date.subtract(1, this.config.unit);
    } while (!note && date.isAfter(limit));

    return note;
  }

  /**
   * Checks if a periodic note exists for the current time period.
   *
   * @returns True if a note exists for the current period, false otherwise
   * @example
   * ```typescript
   * const quarterly = new QuarterlyNote();
   * if (!quarterly.isPresent()) {
   *   await quarterly.create();
   * }
   * ```
   */
  isPresent(): boolean {
    return !!this.getCurrent();
  }

  /**
   * Validates that a file is the current periodic note and was recently created.
   * Checks both the file name match and creation timestamp.
   *
   * @param file - The TAbstractFile to validate
   * @returns True if the file matches the current note and was created within 15 seconds
   * @example
   * ```typescript
   * const daily = new DailyNote();
   * const file = await daily.create();
   * const valid = daily.isValid(file); // Returns true if just created
   * ```
   */
  isValid(file: TAbstractFile): boolean {
    const note: TFile | undefined = this.config.getNote(
      this.getDate(),
      getAllNotes(this.config.unit)
    );

    if (!note) {
      return false;
    }

    return note.name === file.name && checkCreateTime(note);
  }
}

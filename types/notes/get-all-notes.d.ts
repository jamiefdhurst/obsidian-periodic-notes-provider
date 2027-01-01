import { TFile } from 'obsidian';
import type { PeriodicNoteUnit } from './periodic-note';
/**
 * Finds every existing note of a given type, keyed by the period it covers.
 *
 * This replaces getAllWeeklyNotes and its monthly, quarterly and yearly
 * equivalents from obsidian-daily-notes-interface. Those return nothing unless
 * the Periodic Notes plugin is enabled, even though the matching create
 * functions work without it, so a note could be created but never found again.
 *
 * @param unit - The unit of the note type to find
 * @returns The notes, keyed in the format that the interface's get functions expect
 */
export declare function getAllNotes(unit: PeriodicNoteUnit): Record<string, TFile>;

import { normalizePath, TFile, TFolder, Vault } from 'obsidian';
import {
  getDateFromFile,
  getDateUID,
  getPeriodicNoteSettings,
} from 'obsidian-daily-notes-interface';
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
export function getAllNotes(unit: PeriodicNoteUnit): Record<string, TFile> {
  const folder = window.app.vault.getAbstractFileByPath(
    normalizePath(getPeriodicNoteSettings(unit).folder || '/')
  );
  if (!(folder instanceof TFolder)) {
    throw new Error(`Failed to find ${unit} notes folder`);
  }

  const notes: Record<string, TFile> = {};
  Vault.recurseChildren(folder, (file) => {
    if (file instanceof TFile) {
      const date = getDateFromFile(file, unit);
      if (date) {
        notes[getDateUID(date, unit)] = file;
      }
    }
  });

  return notes;
}

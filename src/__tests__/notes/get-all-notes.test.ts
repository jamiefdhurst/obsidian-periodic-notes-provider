import { moment, Vault } from 'obsidian';
import {
  DailyNote,
  MonthlyNote,
  PeriodicNote,
  QuarterlyNote,
  WeeklyNote,
  YearlyNote,
} from '../../notes';
import { getAllNotes } from '../../notes/get-all-notes';

// Uses the real obsidian-daily-notes-interface, as its handling of a missing
// Periodic Notes plugin is what is being tested
jest.mock('obsidian');

const setUpApp = (plugins: Record<string, unknown> = {}): Vault => {
  const vault = new Vault();
  window.moment = moment;
  window.app = {
    vault,
    plugins: { getPlugin: (id: string) => plugins[id] },
    internalPlugins: { getPluginById: () => undefined },
    metadataCache: {},
    foldManager: { save: jest.fn() },
  } as any;

  return vault;
};

describe('getAllNotes', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(new Date('2026-09-16T12:00:00').getTime());
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each<[string, new () => PeriodicNote, string]>([
    ['daily', DailyNote, '2026-09-16.md'],
    ['weekly', WeeklyNote, '2026-W38.md'],
    ['monthly', MonthlyNote, '2026-09.md'],
    ['quarterly', QuarterlyNote, '2026-Q3.md'],
    ['yearly', YearlyNote, '2026.md'],
  ])(
    'finds a %s note it created without the Periodic Notes plugin',
    async (_, NoteClass, expected) => {
      setUpApp();
      const sut = new NoteClass();
      expect(sut.isPresent()).toEqual(false);

      await sut.create();

      expect(sut.isPresent()).toEqual(true);
      expect(sut.getAllPaths()).toEqual([expected]);
    }
  );

  it('finds notes in nested folders and ignores any other files', async () => {
    const vault = setUpApp({
      'periodic-notes': { settings: { monthly: { enabled: true, folder: 'journal' } } },
    });
    await vault.createFolder('journal/2026');
    await vault.create('journal/2026/2026-08.md', '');
    await vault.create('journal/2026-09.md', '');
    await vault.create('journal/ideas.md', '');
    await vault.create('2026-07.md', '');

    const result = Object.values(getAllNotes('month')).map((file) => file.path);

    expect(result.sort()).toEqual(['journal/2026-09.md', 'journal/2026/2026-08.md']);
  });

  it('throws an error when the configured folder does not exist', () => {
    setUpApp({
      'periodic-notes': { settings: { weekly: { enabled: true, folder: 'missing' } } },
    });

    expect(() => getAllNotes('week')).toThrow('Failed to find week notes folder');
  });
});

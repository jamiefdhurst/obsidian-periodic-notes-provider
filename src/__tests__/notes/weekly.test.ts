import { moment, Vault } from 'obsidian';
import { WeeklyNote } from '../../notes';

// Uses the real obsidian-daily-notes-interface, as the week only goes wrong
// between the name a note is given and the week it is then read back as
jest.mock('obsidian');

const travelTo = (date: string) =>
  jest.spyOn(Date, 'now').mockReturnValue(new Date(`${date}T12:00:00`).getTime());

describe('WeeklyNote', () => {
  let sut: WeeklyNote;

  const useFormat = (format: string, locale: string) => {
    moment.locale(locale);
    window.moment = moment;
    window.app = {
      vault: new Vault(),
      plugins: {
        getPlugin: (id: string) =>
          id === 'periodic-notes' ? { settings: { weekly: { enabled: true, format } } } : undefined,
      },
      foldManager: { save: jest.fn() },
      metadataCache: {},
    } as any;
  };

  beforeEach(() => {
    sut = new WeeklyNote();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    moment.locale('en');
    jest.restoreAllMocks();
  });

  // Weeks start on a Sunday in en, and a Monday in en-gb
  it.each([
    // ISO formats follow the ISO week in any locale
    ['GGGG-[W]WW', 'en', '2026-12-27', '2026-W52'],
    ['GGGG-[W]WW', 'en', '2026-12-28', '2026-W53'],
    ['GGGG-[W]WW', 'en', '2027-01-03', '2026-W53'],
    ['GGGG-[W]WW', 'en', '2027-01-04', '2027-W01'],
    ['GGGG-[W]WW', 'en-gb', '2026-12-28', '2026-W53'],
    ['/GGGG/MM[.] MMMM/GGGG-[W]WW', 'en', '2026-12-28', '2026/12. December/2026-W53'],

    // Locale formats follow the locale's week
    ['gggg-[W]ww', 'en', '2026-12-26', '2026-W52'],
    ['gggg-[W]ww', 'en', '2026-12-27', '2027-W01'],
    ['gggg-[W]ww', 'en-gb', '2026-12-27', '2026-W52'],
    ['gggg-[W]ww', 'en-gb', '2026-12-28', '2026-W53'],

    // Calendar years move on with the week, not with the day it starts on
    ['YYYY-[W]ww', 'en', '2026-12-26', '2026-W52'],
    ['YYYY-[W]ww', 'en', '2026-12-28', '2027-W01'],
    ['YYYY-[W]ww', 'en', '2027-01-02', '2027-W01'],
    ['YYYY-[W]ww', 'en-gb', '2025-12-29', '2026-W01'],
    ['YYYY-[W]WW', 'en', '2024-12-30', '2025-W01'],
    ['YYYY-[W]WW', 'en', '2027-01-01', '2026-W53'],

    // Formats that do not rely on a calendar year and week keep the first day
    ['YYYY-MM-DD', 'en', '2026-12-30', '2026-12-27'],
    ['YYYY/gggg-[W]ww', 'en', '2026-12-30', '2026/2027-W01'],
  ])('names a %s note in %s on %s as %s', async (format, locale, date, expected) => {
    useFormat(format, locale);
    travelTo(date);

    await sut.create();

    expect(sut.getCurrent()?.path).toEqual(`${expected}.md`);
  });

  it.each([
    ['GGGG-[W]WW', 'en'],
    ['GGGG-[W]WW', 'en-gb'],
    ['gggg-[W]ww', 'en'],
    ['gggg-[W]ww', 'en-gb'],
    ['YYYY-[W]ww', 'en'],
    ['YYYY-[W]ww', 'en-gb'],
    ['YYYY-[W]WW', 'en'],
    ['YYYY-[W]WW', 'en-gb'],
    ['[Week] w, MMMM YYYY', 'en'],
  ])('creates one %s note a week in %s across two new years', async (format, locale) => {
    useFormat(format, locale);

    // Both years share a vault, so that a repeated name would be caught
    for (const start of ['2025-12-15', '2026-12-14']) {
      for (let day = 0; day < 35; day++) {
        travelTo(moment(start).add(day, 'day').format('YYYY-MM-DD'));
        if (!sut.isPresent()) {
          await sut.create();
        }
        expect(sut.isPresent()).toEqual(true);
      }
    }

    // Each five week run touches six weeks when it does not start on the first day
    const weeks = locale === 'en-gb' || format.includes('WW') ? 5 : 6;
    expect(sut.getAllPaths().length).toEqual(weeks * 2);
  });

  it('measures ISO formats in ISO weeks', () => {
    useFormat('GGGG-[W]WW', 'en');
    travelTo('2026-12-30');

    expect(sut.getUnit()).toEqual('isoWeek');
    expect(sut.getNextDate().format('YYYY-MM-DD')).toEqual('2027-01-04');
  });

  it('ignores ISO tokens outside of the file name', () => {
    useFormat('GGGG/[Week] ww', 'en');

    expect(sut.getUnit()).toEqual('week');
  });

  it('names the note that could not be created', async () => {
    useFormat('GGGG-[W]WW', 'en');
    travelTo('2026-12-28');
    await sut.create();

    await expect(sut.create()).rejects.toThrow("Failed to create week note '2026-W53'");
  });
});

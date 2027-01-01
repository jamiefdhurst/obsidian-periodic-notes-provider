import { Moment, unitOfTime } from 'moment';
import { PeriodicNote } from './periodic-note';
/**
 * Handles weekly periodic notes.
 * Searches up to 8 weeks back when looking for previous notes.
 */
export declare class WeeklyNote extends PeriodicNote {
    constructor();
    /**
     * Gets the week that the note's format counts in.
     *
     * ISO formats such as `GGGG-[W]WW` always run Monday to Sunday. In a locale
     * that starts its weeks on a Sunday, the locale's first day of the week falls
     * in the previous ISO week, so naming a note from it gives last week's name.
     *
     * @returns 'isoWeek' for formats using ISO weeks, otherwise the locale's 'week'
     */
    getUnit(): unitOfTime.StartOf;
    /**
     * Gets the date that a new note is named from.
     *
     * Formats such as `YYYY-[W]ww` pair the calendar year with a week number. A
     * week 1 that starts in December would be named after the old year, which is
     * the name of the note from a year ago, so name it from 1 January instead.
     */
    protected getNamingDate(): Moment;
    /**
     * Gets the format's tokens, without any escaped text. Only the file name is
     * included, as the folders are ignored when a note is matched to its week.
     */
    private getNameTokens;
}

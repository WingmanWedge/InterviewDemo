/** @import { Movie } from './Movie.js' */

export class Moviegoer {
  /**
   * @param {object} fields
   * @param {string} fields.name
   * @param {Date} fields.birthDate
   * @param {Movie[] | null} [fields.viewingHistory]
   */
  constructor({ name, birthDate, viewingHistory = null }) {
    this.name = name;
    this.birthDate = birthDate;
    this.viewingHistory = viewingHistory;
  }
}

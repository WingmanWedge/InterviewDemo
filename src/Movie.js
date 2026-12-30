export class Movie {
  /**
   * @param {object} fields
   * @param {string} fields.name
   * @param {string} fields.genre
   * @param {Date} fields.releaseDate
   * @param {number} fields.rating one of the MPAARating values
   * @param {Date | null} [fields.featureStartDate] if a movie is featured, this will be populated
   */
  constructor({ name, genre, releaseDate, rating, featureStartDate = null }) {
    this.name = name;
    this.genre = genre;
    this.releaseDate = releaseDate;
    this.rating = rating;
    this.featureStartDate = featureStartDate;
  }
}

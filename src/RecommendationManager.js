/** @import { IMovieRepository } from './IMovieRepository.js' */
/** @import { Logger } from './Logger.js' */
/** @import { Movie } from './Movie.js' */
/** @import { Moviegoer } from './Moviegoer.js' */

export class RecommendationManager {
  #logger;
  #movieRepository;

  /**
   * @param {Logger} logger
   * @param {IMovieRepository} movieRepository
   */
  constructor(logger, movieRepository) {
    this.#logger = logger;
    this.#movieRepository = movieRepository;
  }

  /**
   * @param {Moviegoer | null} user
   * @returns {Movie[]}
   */
  getRecommendations(user) {
    if (user == null) {
      this.#logger.info('No user given, nothing to recommend');
      return [];
    }

    try {
      const output = [];
      // always include the latest feature;
      const latestFeatured = this.getLatestFeature();
      if (latestFeatured) output.push(latestFeatured);
      this.#logger.info(`Latest feature: ${latestFeatured?.name ?? 'none'}`);

      // just get the movies that user has watched the genre
      const matchingGenres = this.getMatchingGenreMovies(user.viewingHistory);
      output.push(...matchingGenres);
      this.#logger.info(`Movies in viewed genres: ${matchingGenres.length}`);

      // filtering MPAA Rating movies based on user's age
      const ageAppropriate = this.filterMPAARating(output, user);
      this.#logger.info(`Removed for age rating: ${output.length - ageAppropriate.length}`);

      const recommendations = this.dedupMovies(ageAppropriate);
      this.#logger.info(`Movies recommended after removing duplicates: ${recommendations.length}`);

      return recommendations;
    } catch (err) {
      this.#logger.error('Failed to get recommendations', err);
      throw err;
    }
  }

  getLatestFeature() {
    // for performance, we can cache it
    const features = this.#movieRepository
      .getActive()
      .filter((movie) => movie.featureStartDate)
      .sort((a, b) => b.featureStartDate - a.featureStartDate); // newest first
    return features[0] ?? null;
  }

  getMatchingGenreMovies(userViewingHistory) {
    // grab all the movies in the repo with matching the users' genre
    const genres = new Set(
      (userViewingHistory ?? []).map((movie) => movie.genre)
    );
    return this.#movieRepository
      .getActive()
      .filter((movie) => genres.has(movie.genre))
  }

  dedupMovies(movies) {
    // movies have no id, and remakes can share a name, so identify them by name + release date
    const seen = new Set();
    return movies.filter((movie) => {
      const key = `${movie.name}|${movie.releaseDate.getTime()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  filterMPAARating(movies, user) {
    // if user is too young, filter out the movies
    const today = new Date();
    const { birthDate } = user;

    let age = today.getFullYear() - birthDate.getFullYear();
    const hadBirthdayThisYear =
      today.getMonth() > birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
    if (!hadBirthdayThisYear) age--;

    // a rating's value is also its minimum age
    return movies.filter((movie) => age >= movie.rating);
  }
}

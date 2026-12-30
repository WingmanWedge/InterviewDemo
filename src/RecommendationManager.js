/** @import { IMovieRepository } from './IMovieRepository.js' */
/** @import { Movie } from './Movie.js' */
/** @import { Moviegoer } from './Moviegoer.js' */

/**
 * The global `console` satisfies this.
 * @typedef {{ info: (...args: any[]) => void, error: (...args: any[]) => void }} Logger
 */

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
    // throw new Error('Not implemented');
    if (user == null) {
      return []
    }

    const output = []
    // always include the latest feature;
    const latestFeatured = this.getLatestFeature()
    if (latestFeatured) output.push(latestFeatured);

    // just get the movies that user has watched the genre 
    const matchingGenres = this.getMatchingGenreMovies(user.viewingHistory)
    output.push(...matchingGenres);

    return this.dedupMovies(output);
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

}

/** @import { Movie } from './Movie.js' */

/** Stands in for the C# interface: extend it and override every method. */
export class IMovieRepository {
  /**
   * Get all active movies from the repository.
   * @returns {Movie[]} a list of movies that may be featured or not.
   */
  getActive() {
    throw new Error('Not implemented');
  }
}

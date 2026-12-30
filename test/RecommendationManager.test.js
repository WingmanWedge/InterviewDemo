import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';

import { IMovieRepository } from '../src/IMovieRepository.js';
import { Logger } from '../src/Logger.js';
import { Movie } from '../src/Movie.js';
import { Moviegoer } from '../src/Moviegoer.js';
import { MPAARating } from '../src/MPAARating.js';
import { RecommendationManager } from '../src/RecommendationManager.js';

// Noon, so the calendar day is the same whether the code reads local or UTC dates.
const date = (year, month, day) => new Date(year, month - 1, day, 12);

// `new Date()` and `Date.now()` return this in every test, so ages never drift.
const TODAY = date(2024, 6, 15);

const makeMovie = (overrides = {}) =>
  new Movie({
    name: 'Some Movie',
    genre: 'Drama',
    releaseDate: date(2020, 1, 1),
    rating: MPAARating.G,
    ...overrides,
  });

const makeUser = (overrides = {}) =>
  new Moviegoer({
    name: 'Some User',
    birthDate: date(1984, 1, 1), // 40 years old
    ...overrides,
  });

/** A past viewing of the genre, by a movie that is not in the active catalog. */
const watched = (genre) => makeMovie({ name: `Watched ${genre}`, genre });

const names = (movies) => movies.map((movie) => movie.name);

class FakeMovieRepository extends IMovieRepository {
  movies = [];

  getActive() {
    return this.movies;
  }
}

describe('RecommendationManager.getRecommendations', () => {
  let logger;
  let repository;
  let manager;

  beforeEach(() => {
    mock.timers.reset();
    mock.timers.enable({ apis: ['Date'], now: TODAY });

    // A real Logger, with its methods replaced so calls are recorded and nothing is printed.
    logger = new Logger('RecommendationManager');
    mock.method(logger, 'info', () => {});
    mock.method(logger, 'error', () => {});
    repository = new FakeMovieRepository();
    manager = new RecommendationManager(logger, repository);
  });

  // The user parameter can be null. When this is the case we want to return an empty list.
  it('returns an empty list if the user is null', () => {
    repository.movies = [makeMovie({ featureStartDate: date(2024, 6, 1) })];

    assert.deepEqual(manager.getRecommendations(null), []);
  });

  // Every user, whether they have a viewing history or not,
  // will always be recommended the most recent featured movie.
  describe('always returns the latest feature', () => {
    beforeEach(() => {
      // The latest feature is neither first, last, nor the newest release.
      repository.movies = [
        makeMovie({ name: 'Old Feature', featureStartDate: date(2024, 1, 1), releaseDate: date(2024, 1, 1) }),
        makeMovie({ name: 'Latest Feature', featureStartDate: date(2024, 6, 1), releaseDate: date(1994, 1, 1) }),
        makeMovie({ name: 'Older Feature', featureStartDate: date(2023, 1, 1) }),
        makeMovie({ name: 'Not Featured' }),
      ];
    });

    for (const [description, viewingHistory] of [
      // ['null', null],
      ['empty', []],
      ['only of other genres', [watched('Western')]],
    ]) {
      it(`when the viewing history is ${description}`, () => {
        const result = manager.getRecommendations(makeUser({ viewingHistory }));

        assert.deepEqual(names(result), ['Latest Feature']);
      });
    }
  });

  // For the rest of the movie recommendations,
  // we want to only include them if the user has a history of viewing that genre.
  it('only includes other movies if their genre was viewed', () => {
    repository.movies = [
      makeMovie({ name: 'Feature', genre: 'Drama', featureStartDate: date(2024, 6, 1) }),
      makeMovie({ name: 'Comedy', genre: 'Comedy' }),
      makeMovie({ name: 'Horror', genre: 'Horror' }),
      makeMovie({ name: 'Action', genre: 'Action' }),
    ];
    const user = makeUser({ viewingHistory: [watched('Comedy'), watched('Action')] });

    const result = manager.getRecommendations(user);

    // Sorted, because the requirements don't specify an order.
    assert.deepEqual(names(result).sort(), ['Action', 'Comedy', 'Feature']);
  });

  // No movie should be recommended more than once.
  it('never returns duplicates', () => {
    // The feature also matches by genre, and the genre was viewed twice.
    repository.movies = [
      makeMovie({ name: 'Feature', genre: 'Comedy', featureStartDate: date(2024, 6, 1) }),
      makeMovie({ name: 'Comedy', genre: 'Comedy' }),
    ];
    const user = makeUser({ viewingHistory: [watched('Comedy'), watched('Comedy')] });

    const result = manager.getRecommendations(user);

    assert.deepEqual(names(result).sort(), ['Comedy', 'Feature']);
  });

  // MPAA ratings double as the minimum age a moviegoer should be to be recommended that movie.
  // Given all of our other logic, we must also never return a movie of an inappropriate rating.
  describe('never recommends inappropriate age ratings', () => {
    for (const rating of ['PG13', 'R', 'NC17']) {
      const minimumAge = MPAARating[rating];
      const birthYear = 2024 - minimumAge;

      it(`includes ${rating} on the user's birthday at age ${minimumAge}, but not the day before`, () => {
        repository.movies = [
          makeMovie({ name: 'Feature', featureStartDate: date(2024, 6, 1) }),
          makeMovie({ name: 'Restricted', genre: 'Comedy', rating: MPAARating[rating] }),
        ];
        const viewingHistory = [watched('Comedy')];
        const oldEnough = makeUser({ birthDate: date(birthYear, 6, 15), viewingHistory });
        const tooYoung = makeUser({ birthDate: date(birthYear, 6, 16), viewingHistory });

        assert.deepEqual(names(manager.getRecommendations(oldEnough)).sort(), ['Feature', 'Restricted']);
        assert.deepEqual(names(manager.getRecommendations(tooYoung)), ['Feature']);
      });
    }

    it('applies to the latest feature too', () => {
      repository.movies = [
        makeMovie({ name: 'R Feature', rating: MPAARating.R, featureStartDate: date(2024, 6, 1) }),
      ];
      const child = makeUser({ birthDate: date(2014, 1, 1) });

      assert.deepEqual(manager.getRecommendations(child), []);
    });
  });

  // Errors should produce logs. Each step we perform should produce info level logs.
  describe('logs', () => {
    it('info for each step, and no errors, when it succeeds', () => {
      repository.movies = [makeMovie({ featureStartDate: date(2024, 6, 1) })];

      manager.getRecommendations(makeUser());

      // Steps: latest feature, matching genres, age rating, duplicates.
      assert.ok(logger.info.mock.callCount() >= 4, 'expected an info log for each of the 4 steps');
      assert.equal(logger.error.mock.callCount(), 0);
    });

    it('an error when the repository fails', () => {
      const failure = new Error('database is down');
      repository.getActive = () => {
        throw failure;
      };

      // The requirements don't say whether to rethrow or return a fallback, so allow both.
      try {
        manager.getRecommendations(makeUser());
      } catch {
        // only the log matters here
      }

      assert.equal(logger.error.mock.callCount(), 1);
      assert.ok(logger.error.mock.calls[0].arguments.includes(failure), 'expected the log to include the error');
    });
  });
});

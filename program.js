class Movie {
	constructor(name, genre, releaseDate, rating, featureDate)  {
		this.name = name;
		this.genre = genre;
		this.releaseDate = releaseDate;
		this.featureDate = featureDate;
	}

}

class Moviegover {
	
}

const MPAARating = {
	13: "PG13"
}

class RecommendationManager {
	constructor(movies) {
		this.movies = movies
	}
	
	GetRecommendations(user) {
		if (user === null) {
			return []
		}
		return null;
	}

}

// function assert(expected, actual, message) {
// 	if(expected != actual) {
// 		// throw new Exception(message)
// 		throw new Error(message)
// 	}
// }


class TestCases {
	
	constructor() {
		this.movies = [
			new Movie("Gone with the wind", "classic", new Date(1950, 5, 1), MPAARating[13])
		];
		this.RecommendationManager = new RecommendationManager(this.movies, )
	}

    GetRecommendations_ReturnsEmptyListIfUserIsNUll()
    {
        // set up the data
    	assert(this.RecommendationManager.GetRecommendations(null), [])

    }

}

const testCases = new TestCases();
testCases.GetRecommendations_ReturnsEmptyListIfUserIsNUll()

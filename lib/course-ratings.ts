export type CourseRatingValue = 1 | 2 | 3 | 4 | 5;

export function normalizeCourseRating(
  value: unknown
): CourseRatingValue | null {
  const rating = Number(value);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return null;
  return rating as CourseRatingValue;
}

export function summarizeCourseRatings(values: unknown[]) {
  const ratings = values
    .map(normalizeCourseRating)
    .filter((rating): rating is CourseRatingValue => rating !== null);
  const ratingCount = ratings.length;
  const rating = ratingCount
    ? Math.round(
        (ratings.reduce((total, value) => total + value, 0) / ratingCount) * 10
      ) / 10
    : 0;

  return { rating, ratingCount };
}

/** GraphQL queries and mutations for the Chromatic public API. */

export const GET_PROJECT_LAST_BUILD = `
  query ProjectLastBuild($projectId: ID!, $branches: [String!], $statuses: [BuildStatus!]) {
    project(id: $projectId) {
      id
      name
      webUrl
      lastBuild(branches: $branches, statuses: $statuses) {
        ... on AnnouncedBuild { id number status branch commit createdAt }
        ... on PublishedBuild { id number status branch commit createdAt storybookUrl }
        ... on PreparedBuild { id number status branch commit createdAt storybookUrl specCount componentCount }
        ... on StartedBuild { id number status branch commit createdAt webUrl storybookUrl specCount componentCount
          testCount(statuses: [PENDING, DENIED])
        }
        ... on CompletedBuild { id number status result branch commit createdAt webUrl storybookUrl specCount componentCount
          testCount
          tests(first: 0) { totalCount }
        }
      }
    }
  }
`;

export const GET_BUILD = `
  query GetBuild($buildId: ID!, $after: String) {
    build(id: $buildId) {
      ... on StartedBuild {
        id number status branch commit createdAt webUrl storybookUrl specCount componentCount
        testCount
        tests(first: 100, after: $after, statuses: [PENDING, DENIED, ACCEPTED]) {
          nodes {
            id status result webUrl
            story { id storyId name component { name title } }
            mode { name }
            comparisons {
              id result
              browser { name version }
              viewport { name width }
              baseCapture { id captureImage(signed: true) { imageUrl thumbnailUrl imageWidth imageHeight } }
              headCapture { id captureImage(signed: true) { imageUrl thumbnailUrl imageWidth imageHeight } }
              captureDiff { id result diffImage(signed: true) { imageUrl } focusImage(signed: true) { imageUrl } }
            }
          }
          pageInfo { hasNextPage endCursor }
          totalCount
        }
      }
      ... on CompletedBuild {
        id number status result branch commit createdAt webUrl storybookUrl specCount componentCount
        testCount
        tests(first: 100, after: $after, statuses: [PENDING, DENIED, ACCEPTED, PASSED]) {
          nodes {
            id status result webUrl
            story { id storyId name component { name title } }
            mode { name }
            comparisons {
              id result
              browser { name version }
              viewport { name width }
              baseCapture { id captureImage(signed: true) { imageUrl thumbnailUrl imageWidth imageHeight } }
              headCapture { id captureImage(signed: true) { imageUrl thumbnailUrl imageWidth imageHeight } }
              captureDiff { id result diffImage(signed: true) { imageUrl } focusImage(signed: true) { imageUrl } }
            }
          }
          pageInfo { hasNextPage endCursor }
          totalCount
        }
      }
      ... on PreparedBuild { id number status branch commit createdAt specCount componentCount }
      ... on PublishedBuild { id number status branch commit createdAt }
      ... on AnnouncedBuild { id number status branch commit createdAt }
    }
  }
`;

export const GET_BUILD_CHANGED_TESTS = `
  query GetBuildChangedTests($buildId: ID!, $after: String) {
    build(id: $buildId) {
      ... on StartedBuild {
        id number status branch commit webUrl
        tests(first: 100, after: $after, statuses: [PENDING, DENIED]) {
          nodes {
            id status result webUrl
            story { id storyId name component { name title } }
            mode { name }
            comparisons {
              id result
              browser { name version }
              viewport { name width }
              baseCapture { id captureImage(signed: true) { imageUrl thumbnailUrl imageWidth imageHeight } }
              headCapture { id captureImage(signed: true) { imageUrl thumbnailUrl imageWidth imageHeight } }
              captureDiff { id result diffImage(signed: true) { imageUrl } focusImage(signed: true) { imageUrl } }
            }
          }
          pageInfo { hasNextPage endCursor }
          totalCount
        }
      }
      ... on CompletedBuild {
        id number status branch commit webUrl
        tests(first: 100, after: $after, statuses: [PENDING, DENIED]) {
          nodes {
            id status result webUrl
            story { id storyId name component { name title } }
            mode { name }
            comparisons {
              id result
              browser { name version }
              viewport { name width }
              baseCapture { id captureImage(signed: true) { imageUrl thumbnailUrl imageWidth imageHeight } }
              headCapture { id captureImage(signed: true) { imageUrl thumbnailUrl imageWidth imageHeight } }
              captureDiff { id result diffImage(signed: true) { imageUrl } focusImage(signed: true) { imageUrl } }
            }
          }
          pageInfo { hasNextPage endCursor }
          totalCount
        }
      }
    }
  }
`;

export const REVIEW_TEST = `
  mutation ReviewTest($input: ReviewTestInput!) {
    reviewTest(input: $input) {
      updatedTests { id status }
      userErrors {
        ... on BuildSupersededError { message }
        ... on TestNotFoundError { message }
        ... on TestUnreviewableError { message }
      }
    }
  }
`;

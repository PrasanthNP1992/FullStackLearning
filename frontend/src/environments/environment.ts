/**
 * Environment configuration.
 * Later, `apiBaseUrl` will point to the Spring Boot backend.
 */
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8080/api',
  /** While true, services use in-memory mock data instead of calling the backend. */
  useMockApi: false,
};

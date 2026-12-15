/**
 * The error shape EVERY backend error has (Java twin: ApiError.java in Spring Boot).
 *
 * Example:
 * { status: 400, message: "Validation failed",
 *   fieldErrors: { email: "Enter a valid email address", "address.zipCode": "ZIP / PIN code must be 5 or 6 digits" } }
 */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  /** Only present for validation errors. Key = form field path, value = message to show. */
  fieldErrors?: Record<string, string>;
}

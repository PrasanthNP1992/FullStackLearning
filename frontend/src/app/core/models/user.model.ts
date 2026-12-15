export interface User {
  id: number;
  username: string;
  fullName: string;
  email: string;
  roles: string[];
}

export interface LoginRequest {
  username: string;
  password: string;
  rememberMe: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}

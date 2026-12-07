export class AuthModel {
  authToken: string;
  refreshToken: string;
  expiresIn: Date;
  is_org_create: boolean;

  setAuth(auth: AuthModel) {
    this.authToken = auth.authToken;
    this.refreshToken = auth.refreshToken;
    this.expiresIn = auth.expiresIn;
  }
}
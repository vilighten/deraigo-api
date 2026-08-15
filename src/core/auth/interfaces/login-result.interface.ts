import { TokenPair } from './token-payload.interface';

export interface LoginResult {
  requiresTwoFactor: boolean;
  loginChallengeToken?: string;
  tokens?: TokenPair;
  user?: { id: string; username: string; email: string };
}

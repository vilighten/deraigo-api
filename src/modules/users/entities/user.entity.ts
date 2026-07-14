import { Exclude, Expose } from 'class-transformer';
import { UserStatus } from '../../../generated/prisma/client';

/**
 * Safe, serializable representation of a User.
 * Never include `password` here - ClassSerializerInterceptor uses this
 * shape (via @Exclude/@Expose) to strip sensitive fields from responses.
 */
export class UserEntity {
  @Expose() id: string;
  @Expose() username: string;
  @Expose() email: string;
  @Expose() phone: string | null;
  @Expose() status: UserStatus;
  @Expose() emailVerified: boolean;
  @Expose() twoFactorEnabled: boolean;
  @Expose() avatarUrl: string | null;
  @Expose() referralCode: string | null;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;

  @Exclude()
  password: string;

  constructor(partial: Partial<UserEntity>) {
    Object.assign(this, partial);
  }
}

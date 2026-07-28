import { Exclude, Expose, Type } from 'class-transformer';
import {
  AccountProvider,
  User,
  UserStatus,
} from '../../../generated/prisma/client';

/**
 * Nested profile fields exposed on the user response.
 * Only public-safe fields are included (no cnic, dob, etc.).
 */
class ProfileEntity {
  @Expose() id!: string;
  @Expose() firstName!: string | null;
  @Expose() lastName!: string | null;
  @Expose() avatarUrl!: string | null;
}

/**
 * Safe API response shape for User.
 *
 * - Profile is optional: may not exist until the Profile module creates it.
 * - password and tokenVersion are always stripped via @Exclude.
 * - Used with ClassSerializerInterceptor so only @Expose fields leave the API.
 */
export class UserEntity implements Partial<User> {
  @Expose() id!: string;
  @Expose() username!: string | null;
  @Expose() email!: string;
  @Expose() phone!: string | null;

  /** Related profile (name + avatar). Null-safe when profile row is missing. */
  @Expose()
  @Type(() => ProfileEntity)
  profile?: ProfileEntity;

  @Expose() provider!: AccountProvider;
  @Expose() status!: UserStatus;
  @Expose() isEmailVerified!: boolean;
  @Expose() twoFactorEnabled!: boolean;
  @Expose() referralCode!: string | null;

  @Expose() createdAt!: Date;
  @Expose() updatedAt!: Date;

  /** Never returned to the client. */
  @Exclude() password!: string;

  /** Internal JWT invalidation counter — never returned. */
  @Exclude() tokenVersion!: number;

  constructor(partial: Partial<UserEntity>) {
    Object.assign(this, partial);
  }
}

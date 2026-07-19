import { Exclude, Expose } from 'class-transformer';
import {
  AccountProvider,
  User,
  UserStatus,
} from '../../../generated/prisma/client';

export class UserEntity implements Partial<User> {
  @Expose() id!: string;
  @Expose() username!: string | null;
  @Expose() email!: string;
  @Expose() phone!: string | null;
  @Expose() firstName!: string;
  @Expose() lastName!: string;
  @Expose() avatarUrl!: string | null;
  @Expose() provider!: AccountProvider;
  @Expose() status!: UserStatus;
  @Expose() isEmailVerified!: boolean;
  @Expose() twoFactorEnabled!: boolean;
  @Expose() referralCode!: string | null;
  @Expose() createdAt!: Date;
  @Expose() updatedAt!: Date;

  @Exclude() password!: string;
  @Exclude() tokenVersion!: number;

  constructor(partial: Partial<UserEntity>) {
    Object.assign(this, partial);
  }
}

import { Exclude, Expose, Type } from 'class-transformer';
import {
  AccountProvider,
  User,
  UserStatus,
} from '../../../generated/prisma/client';

class ProfileEntity {
  @Expose() id!: string;
  @Expose() firstName!: string | null;
  @Expose() lastName!: string | null;
  @Expose() avatarUrl!: string | null;
}

export class UserEntity implements Partial<User> {
  @Expose() id!: string;
  @Expose() username!: string | null;
  @Expose() email!: string;
  @Expose() phone!: string | null;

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

  @Exclude() password!: string;
  @Exclude() tokenVersion!: number;

  constructor(partial: Partial<UserEntity>) {
    Object.assign(this, partial);
  }
}

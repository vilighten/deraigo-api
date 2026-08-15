import { SetMetadata } from '@nestjs/common';
import { REQUIRE_MEMBERSHIP_KEY } from '../../../common/constants/metadata.constants';

/**
 * Restricts a route to users with an active, non-expired Insider
 * membership. Usage: @RequireMembership()
 */
export const RequireMembership = (): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRE_MEMBERSHIP_KEY, true);

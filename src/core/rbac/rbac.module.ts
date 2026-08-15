import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { RolesGuard } from './guards/roles.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { MembershipGuard } from './guards/membership.guard';

/**
 * RolesGuard and PermissionsGuard run globally (like JwtAuthGuard /
 * SurfaceGuard in AuthModule) — @Roles(...) / @Permissions(...) alone is
 * enough on any controller or route, no @UseGuards() needed alongside
 * them. Both guards no-op (return true) when a route carries no
 * roles/permissions metadata, so this is safe to apply everywhere.
 *
 * MembershipGuard stays OPT-IN per controller
 * (@UseGuards(MembershipGuard) + @RequireMembership()) since it's specific
 * to the Insider portal's controller set, not a general-purpose check like
 * the other two.
 */
@Global()
@Module({
  providers: [
    RolesGuard,
    PermissionsGuard,
    MembershipGuard,
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
  exports: [RolesGuard, PermissionsGuard, MembershipGuard],
})
export class RbacModule {}

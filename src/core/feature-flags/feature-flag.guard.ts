import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FeatureFlagsService, FeatureSurface } from './feature-flags.service';

export const FEATURE_FLAG_METADATA_KEY = 'requiredFeatureFlag';

/** Gate an entire route behind a flag, e.g. @RequireFeature('flash-sales-v2', 'store') */
export const RequireFeature = (key: string, surface: FeatureSurface) =>
  SetMetadata(FEATURE_FLAG_METADATA_KEY, { key, surface });

@Injectable()
export class FeatureFlagGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly flags: FeatureFlagsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const meta = this.reflector.getAllAndOverride<{
      key: string;
      surface: FeatureSurface;
    }>(FEATURE_FLAG_METADATA_KEY, [context.getHandler(), context.getClass()]);
    if (!meta) return true;

    const enabled = await this.flags.isEnabled(meta.key, meta.surface);
    if (!enabled) {
      throw new ServiceUnavailableException(
        'This feature is not currently available',
      );
    }
    return true;
  }
}

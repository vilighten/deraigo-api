import { ArrayNotEmpty, IsArray, IsString, IsUrl } from 'class-validator';

export class CreateWebhookSubscriptionDto {
  @IsString()
  name!: string;

  @IsUrl({ require_tld: false })
  targetUrl!: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  events!: string[];
}

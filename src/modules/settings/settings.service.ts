import { Injectable } from '@nestjs/common';
import { SettingsRepository } from './settings.repository';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class SettingsService {
  constructor(private readonly settingsRepository: SettingsRepository) {}

  async get() {
    return this.settingsRepository.getOrCreate();
  }

  async update(dto: UpdateSettingsDto) {
    return this.settingsRepository.update({ ...dto });
  }

  /**
   * Lightweight, cacheable subset for public/storefront consumption -
   * never exposes internal financial config like fee percentages.
   */
  async getPublicSettings() {
    const settings = await this.get();
    return {
      storeName: settings.storeName,
      storeDescription: settings.storeDescription,
      logo: settings.logo,
      favicon: settings.favicon,
      primaryColor: settings.primaryColor,
      secondaryColor: settings.secondaryColor,
      currency: settings.currency,
      freeShippingThreshold: settings.freeShippingThreshold,
      enabledPaymentMethods: settings.enabledPaymentMethods,
      supportEmail: settings.supportEmail,
      supportPhone: settings.supportPhone,
      supportWhatsapp: settings.supportWhatsapp,
      facebookLink: settings.facebookLink,
      instagramLink: settings.instagramLink,
      twitterLink: settings.twitterLink,
      youtubeLink: settings.youtubeLink,
      linkedinLink: settings.linkedinLink,
      tiktokLink: settings.tiktokLink,
      maintenanceMode: settings.maintenanceMode,
      maintenanceMessage: settings.maintenanceMessage,
      registrationEnabled: settings.registrationEnabled,
      metaTitle: settings.metaTitle,
      metaDescription: settings.metaDescription,
    };
  }
}

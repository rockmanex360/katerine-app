import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { imageSource } from '../common/images/image-urls';
import { UpdateCompanyProfileDto } from './dto/update-company-profile.dto';

@Injectable()
export class CompanyProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async get() {
    const profile = await this.prisma.companyProfile.findFirst();
    if (!profile) throw new NotFoundException('Company profile not found');
    return profile;
  }

  async getPublic() {
    return {
      ...(await this.get()),
      photos: {
        kitchen: imageSource('site/kitchen'),
        officeLunch: imageSource('site/office-lunch'),
      },
    };
  }

  async update(dto: UpdateCompanyProfileDto) {
    const profile = await this.get();
    return this.prisma.companyProfile.update({
      where: { id: profile.id },
      data: dto,
    });
  }
}

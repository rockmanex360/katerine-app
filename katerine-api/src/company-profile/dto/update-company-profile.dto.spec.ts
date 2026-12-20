import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateCompanyProfileDto } from './update-company-profile.dto';

const errorFields = async (body: object) =>
  (await validate(plainToInstance(UpdateCompanyProfileDto, body))).map(
    (e) => e.property,
  );

describe('UpdateCompanyProfileDto', () => {
  it('accepts valid ordering settings', async () => {
    expect(
      await errorFields({
        cutoffTime: '16:30',
        leadTimeDays: 0,
        operatingDays: ['MON', 'TUE', 'SAT'],
      }),
    ).toEqual([]);
  });

  it('accepts an empty update', async () => {
    expect(await errorFields({})).toEqual([]);
  });

  it.each(['00:00', '09:05', '23:59'])('accepts cutoffTime %s', async (t) => {
    expect(await errorFields({ cutoffTime: t })).toEqual([]);
  });

  it.each(['24:00', '9:30', '18:60', '18:00:00', '6pm', '', '18-00'])(
    'rejects cutoffTime "%s"',
    async (t) => {
      expect(await errorFields({ cutoffTime: t })).toEqual(['cutoffTime']);
    },
  );

  it('rejects a cutoffTime that is not a string', async () => {
    expect(await errorFields({ cutoffTime: 1800 })).toEqual(['cutoffTime']);
  });

  it.each([-1, 1.5, '2', null])('rejects leadTimeDays %p', async (n) => {
    expect(await errorFields({ leadTimeDays: n })).toEqual(['leadTimeDays']);
  });

  it('rejects an empty operatingDays list', async () => {
    expect(await errorFields({ operatingDays: [] })).toEqual(['operatingDays']);
  });

  it('rejects unknown day names', async () => {
    expect(await errorFields({ operatingDays: ['MON', 'FUNDAY'] })).toEqual([
      'operatingDays',
    ]);
    expect(await errorFields({ operatingDays: ['mon'] })).toEqual([
      'operatingDays',
    ]);
  });
});

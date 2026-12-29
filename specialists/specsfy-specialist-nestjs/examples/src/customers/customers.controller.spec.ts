import { Test } from '@nestjs/testing';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';

describe('CustomersController', () => {
  it('creates and isolates customers per tenant', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CustomersController],
      providers: [CustomersService],
    }).compile();

    const controller = moduleRef.get(CustomersController);

    expect(() => controller.list(undefined)).toThrow(UnauthorizedException);

    const created = controller.create('tenant-a', {
      name: 'Ada Lovelace',
      email: 'ADA@EXAMPLE.COM',
    });

    expect(created.email).toBe('ada@example.com');
    expect(controller.list('tenant-a')).toHaveLength(1);
    expect(controller.list('tenant-b')).toHaveLength(0);
    expect(() => controller.findOne('tenant-b', created.id)).toThrow(
      NotFoundException,
    );
  });
});

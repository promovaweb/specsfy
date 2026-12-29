import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateCustomerDto, CustomerResponseDto } from './dto/customer.dto';

export interface CustomerRecord {
  id: string;
  tenantId: string;
  name: string;
  email: string;
}

@Injectable()
export class CustomersService {
  private readonly records: CustomerRecord[] = [];

  listByTenant(tenantId: string): CustomerResponseDto[] {
    return this.records
      .filter((item) => item.tenantId === tenantId)
      .map(({ id, name, email }) => ({ id, name, email }));
  }

  create(tenantId: string, dto: CreateCustomerDto): CustomerResponseDto {
    const record: CustomerRecord = {
      id: randomUUID(),
      tenantId,
      name: dto.name.trim(),
      email: dto.email.trim().toLowerCase(),
    };
    this.records.push(record);
    return { id: record.id, name: record.name, email: record.email };
  }

  findOne(tenantId: string, id: string): CustomerResponseDto {
    const record = this.records.find(
      (item) => item.id === id && item.tenantId === tenantId,
    );
    if (!record) {
      throw new NotFoundException('Customer not found');
    }
    return { id: record.id, name: record.name, email: record.email };
  }
}

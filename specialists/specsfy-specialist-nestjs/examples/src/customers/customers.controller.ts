import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto, type CustomerResponseDto } from './dto/customer.dto';

@Controller('api/customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get()
  list(@Headers('x-tenant-id') tenantId?: string): CustomerResponseDto[] {
    if (!tenantId) {
      throw new UnauthorizedException('Authentication required');
    }
    return this.customers.listByTenant(tenantId);
  }

  @Post()
  create(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Body() dto: CreateCustomerDto,
  ): CustomerResponseDto {
    if (!tenantId) {
      throw new UnauthorizedException('Authentication required');
    }
    return this.customers.create(tenantId, dto);
  }

  @Get(':id')
  findOne(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Param('id') id: string,
  ): CustomerResponseDto {
    if (!tenantId) {
      throw new UnauthorizedException('Authentication required');
    }
    return this.customers.findOne(tenantId, id);
  }
}

import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    await this.prisma.ensureSchema();
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }

  async findByEmail(email: string) {
    await this.prisma.ensureSchema();
    return this.prisma.user.findUnique({ where: { email } });
  }

  async create(email: string, password: string) {
    await this.prisma.ensureSchema();
    try {
      return await this.prisma.user.create({ data: { email, password } });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email is already registered.');
      }
      throw error;
    }
  }
}


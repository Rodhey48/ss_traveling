import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RequestInterface } from '../../@interfaces';
import { PERMISSIONS_KEY, ANY_PERMISSIONS_KEY } from './permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    const anyPermissions = this.reflector.getAllAndOverride<string[]>(
      ANY_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    const hasRequired = Boolean(
      requiredPermissions && requiredPermissions.length > 0,
    );
    const hasAny = Boolean(anyPermissions && anyPermissions.length > 0);

    // Jika endpoint tidak menggunakan @RequirePermissions atau @RequireAnyPermissions, izinkan akses
    if (!hasRequired && !hasAny) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestInterface>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException({
        status: false,
        message: 'Akses ditolak: Data pengguna tidak ditemukan.',
        required: requiredPermissions || anyPermissions,
      });
    }

    // 1. SUPER_ADMIN selalu memiliki akses penuh (bypass permission check)
    const isSuperAdmin = user.role?.some(
      (r: any) =>
        r.name === 'SUPER_ADMIN' ||
        r.name === 'superadmin' ||
        r.name?.toUpperCase() === 'SUPER_ADMIN',
    );
    if (isSuperAdmin) {
      return true;
    }

    if (!user.permissions || user.permissions.length === 0) {
      throw new ForbiddenException({
        status: false,
        message: 'Akses ditolak: Anda tidak memiliki permission apapun.',
        required: requiredPermissions || anyPermissions,
        missing: requiredPermissions || anyPermissions,
      });
    }

    // 2. Case-Insensitive Permission Matching
    const userPermSetLower = new Set(
      user.permissions.map((p) => p.toLowerCase()),
    );

    // Evaluasi @RequirePermissions (AND logic - seluruh permission wajib terpenuhi)
    if (hasRequired && requiredPermissions) {
      const hasPermission = requiredPermissions.every(
        (perm) =>
          user.permissions.includes(perm) ||
          userPermSetLower.has(perm.toLowerCase()),
      );

      if (!hasPermission) {
        const missing = requiredPermissions.filter(
          (p) =>
            !user.permissions.includes(p) &&
            !userPermSetLower.has(p.toLowerCase()),
        );

        throw new ForbiddenException({
          status: false,
          message: 'Akses ditolak: Anda tidak memiliki hak akses yang cukup.',
          required: requiredPermissions,
          missing: missing,
        });
      }
    }

    // Evaluasi @RequireAnyPermissions (OR logic - salah satu permission cukup untuk akses)
    if (hasAny && anyPermissions) {
      const hasAnyPermission = anyPermissions.some(
        (perm) =>
          user.permissions.includes(perm) ||
          userPermSetLower.has(perm.toLowerCase()),
      );

      if (!hasAnyPermission) {
        const missing = anyPermissions.filter(
          (p) =>
            !user.permissions.includes(p) &&
            !userPermSetLower.has(p.toLowerCase()),
        );

        throw new ForbiddenException({
          status: false,
          message: 'Akses ditolak: Anda tidak memiliki hak akses yang cukup.',
          required: anyPermissions,
          missing: missing,
        });
      }
    }

    return true;
  }
}

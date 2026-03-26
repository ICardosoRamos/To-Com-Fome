import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Express.User => {
    const request = ctx.switchToHttp().getRequest<{ user: Express.User }>();
    return request.user;
  },
);

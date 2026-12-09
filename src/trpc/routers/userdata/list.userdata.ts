import { Optional } from "@/lib/optional-type";
import { STATUS_OK } from "@/lib/status_code";
import { roleBasedProcedure } from "@/trpc/init";
import { calculatePage } from "@/trpc/utils/paging";
import {
  numberIsPosInt,
  numberIsRoleID,
  stringNotBlank,
} from "@/trpc/utils/validation";
import z from "zod";
import { Prisma, type User } from "@prisma/client";

export const listUserData = {
  users: roleBasedProcedure([
    "Administrator",
    "Super Admin",
    "Educator",
    "Class Manager",
  ])
    .input(
      z.object({
        role_ids: z.array(numberIsRoleID()).nonempty().optional(),
        page: numberIsPosInt().optional(),
        page_size: numberIsPosInt().optional(),
        keyword: stringNotBlank().optional(),
      })
    )
    .query(async (opts) => {
      const whereClause = {
        role_id: opts.input.role_ids ? { in: opts.input.role_ids } : undefined,
        OR: undefined as Optional<
          [
            { full_name: { contains: string; mode: "insensitive" } },
            { email: { contains: string; mode: "insensitive" } },
          ]
        >,
        deleted_at: null,
      };

      if (opts.input.keyword !== undefined) {
        whereClause.OR = [
          {
            full_name: {
              contains: opts.input.keyword,
              mode: "insensitive",
            },
          },
          {
            email: {
              contains: opts.input.keyword,
              mode: "insensitive",
            },
          },
        ];
      }

      const paging = calculatePage(
        opts.input,
        await opts.ctx.prisma.user.aggregate({
          _count: true,
          where: whereClause,
        })
      );

      // Sort and paginate inside Postgres. Fetching the whole user table before
      // slicing a page transfers thousands of unused profiles per request.
      const roleFilter = opts.input.role_ids
        ? Prisma.sql`AND u.role_id IN (${Prisma.join(opts.input.role_ids)})`
        : Prisma.empty;
      const keywordFilter = opts.input.keyword !== undefined
        ? Prisma.sql`AND (u.full_name ILIKE ${`%${opts.input.keyword}%`} OR u.email ILIKE ${`%${opts.input.keyword}%`})`
        : Prisma.empty;
      const pagination = paging.prisma.take !== undefined
        ? Prisma.sql`LIMIT ${paging.prisma.take} OFFSET ${paging.prisma.skip ?? 0}`
        : Prisma.empty;
      type UserListItem = Pick<User,
        "id" | "full_name" | "email" | "avatar" | "role_id" |
        "status" | "created_at" | "last_login"
      > & { role_name: string };
      const returnedList = await opts.ctx.prisma.$queryRaw<UserListItem[]>`
        SELECT u.id, u.full_name, u.email, u.avatar, u.role_id,
          r.name AS role_name, upper(u.status::text) AS status,
          u.created_at, u.last_login
        FROM public.users u
        JOIN public.roles r ON r.id = u.role_id
        WHERE u.deleted_at IS NULL ${roleFilter} ${keywordFilter}
        ORDER BY CASE r.name
          WHEN 'Super Admin' THEN 1
          WHEN 'Administrator' THEN 2
          WHEN 'Marketer' THEN 3
          WHEN 'Class Manager' THEN 4
          WHEN 'Educator' THEN 5
          WHEN 'General User' THEN 6
          ELSE 99 END,
          u.full_name COLLATE "en-US-x-icu", u.id
        ${pagination}
      `;

      const returnedMetapaging = {
        ...paging.metapaging,
        keyword: opts.input.keyword,
      };

      return {
        code: STATUS_OK,
        message: "Success",
        list: returnedList,
        metapaging: returnedMetapaging,
      };
    }),
};

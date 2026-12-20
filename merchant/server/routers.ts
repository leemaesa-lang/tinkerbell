import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { createMediaFile, listMediaFilesByOwner, ensureCommunicationRoom, listCommunicationRooms, listCommunicationMessages, createCommunicationMessage, leaveCommunicationRoom, markCommunicationRead, isActiveCommunicationMember } from "./db";
import { resolveActorId } from "./actor";
import { TRPCError } from "@trpc/server";
import { storagePut } from "./storage";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { integrationRouter } from "./integration-router";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const mediaUploadSchema = z.object({
  originalName: z.string().min(1).max(255),
  mimeType: z.string().regex(/^(image|video)\/|^application\/pdf$/, "이미지, 동영상 또는 PDF만 업로드할 수 있습니다."),
  sizeBytes: z.number().int().positive().max(MAX_FILE_BYTES),
  dataBase64: z.string().min(1),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  media: router({
    listMine: protectedProcedure.query(({ ctx }) => listMediaFilesByOwner(ctx.user.id)),
    upload: protectedProcedure.input(mediaUploadSchema).mutation(async ({ ctx, input }) => {
      const raw = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
      const data = Buffer.from(raw, "base64");
      if (data.length === 0 || data.length > MAX_FILE_BYTES) {
        throw new Error("파일은 15MB 이하이어야 합니다.");
      }
      // Storage object paths must be ASCII. Keep the original name in the
      // database for display, but never send user-provided Unicode to presign.
      const safeName = input.originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
      const { key, url } = await storagePut(`users/${ctx.user.id}/media/${safeName}`, data, input.mimeType);
      return createMediaFile({
        ownerId: ctx.user.id,
        fileKey: key,
        url,
        originalName: input.originalName,
        mimeType: input.mimeType,
        sizeBytes: data.length,
      });
    }),
  }),
  communication: router({
    joinRoom: publicProcedure.input(z.object({ meetingId: z.number().int(), meetingTitle: z.string().min(1), thumbnailUrl: z.string().optional(), category: z.string().optional(), clientUserId: z.string().min(1), displayName: z.string().min(1) })).mutation(({ ctx, input }) => ensureCommunicationRoom({ ...input, clientUserId: resolveActorId(ctx, input.clientUserId) })),
    listRooms: publicProcedure.input(z.object({ clientUserId: z.string().min(1) })).query(({ ctx, input }) => listCommunicationRooms(resolveActorId(ctx, input.clientUserId))),
    listMessages: publicProcedure.input(z.object({ roomId: z.number().int(), clientUserId: z.string().min(1), limit: z.number().int().min(1).max(200).optional(), beforeId: z.number().int().positive().optional() })).query(async ({ ctx, input }) => {
      const actorId = resolveActorId(ctx, input.clientUserId);
      if (!(await isActiveCommunicationMember(input.roomId, actorId))) throw new TRPCError({ code: "FORBIDDEN", message: "채팅방 참여자만 대화를 볼 수 있습니다." });
      return listCommunicationMessages(input.roomId, input.limit ?? 100, input.beforeId);
    }),
    sendMessage: publicProcedure.input(z.object({ roomId: z.number().int(), clientMessageId: z.string().min(1), senderId: z.string().min(1), senderName: z.string().min(1), text: z.string().max(5000).optional(), attachmentUrl: z.string().optional(), attachmentType: z.string().optional() })).mutation(async ({ ctx, input }) => {
      const actorId = resolveActorId(ctx, input.senderId);
      if (!(await isActiveCommunicationMember(input.roomId, actorId))) throw new TRPCError({ code: "FORBIDDEN", message: "채팅방 참여자만 메시지를 보낼 수 있습니다." });
      return createCommunicationMessage({ ...input, senderId: actorId });
    }),
    leaveRoom: publicProcedure.input(z.object({ roomId: z.number().int(), clientUserId: z.string().min(1) })).mutation(({ ctx, input }) => leaveCommunicationRoom(input.roomId, resolveActorId(ctx, input.clientUserId))),
    markRead: publicProcedure.input(z.object({ roomId: z.number().int(), clientUserId: z.string().min(1), messageId: z.number().int() })).mutation(async ({ ctx, input }) => {
      const actorId = resolveActorId(ctx, input.clientUserId);
      if (!(await isActiveCommunicationMember(input.roomId, actorId))) throw new TRPCError({ code: "FORBIDDEN", message: "채팅방 참여자만 읽음 처리를 할 수 있습니다." });
      return markCommunicationRead(input.roomId, actorId, input.messageId);
    }),
  }),
  integration: integrationRouter,
});

export type AppRouter = typeof appRouter;

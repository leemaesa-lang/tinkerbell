import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { CONTENT_POLICY_ERROR_MESSAGE, isAllowedUserContent } from "../../shared/content-policy";
import { ensureCommunicationRoom, isActiveCommunicationMember, leaveCommunicationRoom, listCommunicationMessages, listCommunicationRooms, markCommunicationRead, createCommunicationMessage } from "../../consumer/server/db";
import { changeMarketplaceListingStatus, deleteMarketplaceListing, listMarketplaceChatMessages, listMarketplaceChatRooms, listMarketplaceFavorites, listMarketplaceListings, markMarketplaceChatRead, openMarketplaceChat, publishMarketplaceListing, reportMarketplaceChat, sendMarketplaceChatMessage, setMarketplaceFavorite, setMarketplaceUserBlock, type MarketplaceStatus } from "../../consumer/server/marketplace-chat";
import { protectedProcedure, router } from "./trpc";

const moderatedTitle = (max: number) => z.string().trim().min(1).max(max).refine(isAllowedUserContent, CONTENT_POLICY_ERROR_MESSAGE);
const moderatedOptionalMessage = (max: number) => z.string().trim().max(max).optional().refine(value => value === undefined || isAllowedUserContent(value), CONTENT_POLICY_ERROR_MESSAGE);
const marketplacePhotoUrl = z.string().max(768).refine(value => {
  if (value.startsWith("/manus-storage/")) return !value.split("/").includes("..");
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}, "사진 주소가 올바르지 않습니다.");

/**
 * Production community APIs share the root authenticated session, not the
 * client-supplied preview identity. The input identity fields remain accepted
 * only to keep the existing Consumer UI contract compatible.
 */
export const consumerCommunityRouter = router({
  communication: router({
    joinRoom: protectedProcedure.input(z.object({
      meetingId: z.number().int(), meetingTitle: moderatedTitle(200), thumbnailUrl: z.string().max(768).optional(),
      category: z.string().max(80).optional(), roomType: z.enum(["meet", "review"]).default("meet"),
      clientUserId: z.string().min(1).max(128), displayName: z.string().trim().min(1).max(120),
    })).mutation(({ ctx, input }) => ensureCommunicationRoom({ ...input, clientUserId: ctx.user.openId, displayName: ctx.user.name || input.displayName })),
    listRooms: protectedProcedure.input(z.object({ clientUserId: z.string().min(1).max(128) })).query(({ ctx }) => listCommunicationRooms(ctx.user.openId)),
    listMessages: protectedProcedure.input(z.object({ roomId: z.number().int(), clientUserId: z.string().min(1).max(128), limit: z.number().int().min(1).max(200).optional(), beforeId: z.number().int().positive().optional() })).query(async ({ ctx, input }) => {
      if (!(await isActiveCommunicationMember(input.roomId, ctx.user.openId))) throw new TRPCError({ code: "FORBIDDEN", message: "채팅방 참여자만 대화를 볼 수 있습니다." });
      return listCommunicationMessages(input.roomId, input.limit ?? 100, input.beforeId);
    }),
    sendMessage: protectedProcedure.input(z.object({
      roomId: z.number().int(), clientMessageId: z.string().min(1).max(96), senderId: z.string().min(1).max(128),
      senderName: z.string().max(120), text: moderatedOptionalMessage(5000), attachmentUrl: z.string().max(768).optional(),
      attachmentType: z.enum(["image", "video", "file"]).optional(),
    })).mutation(async ({ ctx, input }) => {
      if (!(await isActiveCommunicationMember(input.roomId, ctx.user.openId))) throw new TRPCError({ code: "FORBIDDEN", message: "채팅방 참여자만 메시지를 보낼 수 있습니다." });
      return createCommunicationMessage({ ...input, senderId: ctx.user.openId, senderName: ctx.user.name || "이웃" });
    }),
    leaveRoom: protectedProcedure.input(z.object({ roomId: z.number().int(), clientUserId: z.string().min(1).max(128) })).mutation(({ ctx, input }) => leaveCommunicationRoom(input.roomId, ctx.user.openId)),
    markRead: protectedProcedure.input(z.object({ roomId: z.number().int(), clientUserId: z.string().min(1).max(128), messageId: z.number().int() })).mutation(async ({ ctx, input }) => {
      if (!(await isActiveCommunicationMember(input.roomId, ctx.user.openId))) throw new TRPCError({ code: "FORBIDDEN", message: "채팅방 참여자만 읽음 처리를 할 수 있습니다." });
      return markCommunicationRead(input.roomId, ctx.user.openId, input.messageId);
    }),
  }),
  marketplace: router({
    listListings: protectedProcedure.input(z.object({
      regionCodes: z.array(z.string().regex(/^\d{10}$/)).max(512).optional(), regionCode: z.string().regex(/^\d{10}$/).optional(),
      clientUserId: z.string().min(1).max(128),
    })).query(({ ctx, input }) => listMarketplaceListings(input.regionCodes ?? (input.regionCode ? [input.regionCode] : []), ctx.user.openId)),
    listFavorites: protectedProcedure.input(z.object({ clientUserId: z.string().min(1).max(128) })).query(({ ctx }) => listMarketplaceFavorites(ctx.user.openId)),
    setFavorite: protectedProcedure.input(z.object({ clientUserId: z.string().min(1).max(128), listingId: z.string().min(1).max(96), saved: z.boolean() })).mutation(({ ctx, input }) => setMarketplaceFavorite(ctx.user.openId, input.listingId, input.saved)),
    publishListing: protectedProcedure.input(z.object({
      clientUserId: z.string().min(1).max(128), sellerName: z.string().max(120).default("이웃"),
      listing: z.object({
        listingId: z.string().regex(/^\d{10,16}$/), title: moderatedTitle(160), category: z.string().trim().min(1).max(80),
        price: z.number().int().nonnegative().nullable(), description: z.string().trim().max(1000),
        regionCode: z.string().regex(/^\d{10}$/), regionLabel: z.string().trim().min(1).max(160), photoUrls: z.array(marketplacePhotoUrl).max(6),
      }),
    })).mutation(({ ctx, input }) => {
      ctx.res.setHeader("Cache-Control", "private, no-store, max-age=0");
      return publishMarketplaceListing(input.listing, ctx.user.openId, ctx.user.name || input.sellerName, ctx.user.id);
    }),
    openChat: protectedProcedure.input(z.object({ listingId: z.string().regex(/^\d{10,16}$/), clientUserId: z.string().min(1).max(128), buyerName: z.string().max(120).default("이웃") })).mutation(({ ctx, input }) => openMarketplaceChat({ ...input, buyerName: ctx.user.name || input.buyerName }, ctx.user.openId)),
    listRooms: protectedProcedure.input(z.object({ clientUserId: z.string().min(1).max(128) })).query(({ ctx }) => listMarketplaceChatRooms(ctx.user.openId)),
    listMessages: protectedProcedure.input(z.object({ roomKey: z.string().min(1).max(96), clientUserId: z.string().min(1).max(128), limit: z.number().int().min(1).max(200).default(100) })).query(({ ctx, input }) => listMarketplaceChatMessages(input.roomKey, ctx.user.openId, input.limit)),
    sendMessage: protectedProcedure.input(z.object({
      roomKey: z.string().min(1).max(96), clientUserId: z.string().min(1).max(128), clientMessageId: z.string().min(1).max(96),
      text: moderatedOptionalMessage(5000), attachmentMediaId: z.number().int().positive().optional(),
    })).mutation(({ ctx, input }) => sendMarketplaceChatMessage(input, ctx.user.openId, ctx.user.id)),
    markRead: protectedProcedure.input(z.object({ roomKey: z.string().min(1).max(96), clientUserId: z.string().min(1).max(128) })).mutation(({ ctx, input }) => markMarketplaceChatRead(input.roomKey, ctx.user.openId)),
    changeStatus: protectedProcedure.input(z.object({ listingId: z.string().regex(/^\d{10,16}$/), clientUserId: z.string().min(1).max(128), status: z.enum(["판매중", "예약중", "거래완료"]) })).mutation(({ ctx, input }) => changeMarketplaceListingStatus(input.listingId, input.status as MarketplaceStatus, ctx.user.openId)),
    deleteListing: protectedProcedure.input(z.object({ listingId: z.string().regex(/^\d{10,16}$/), clientUserId: z.string().min(1).max(128) })).mutation(({ ctx, input }) => deleteMarketplaceListing(input.listingId, ctx.user.openId)),
    blockUser: protectedProcedure.input(z.object({ roomKey: z.string().min(1).max(96), clientUserId: z.string().min(1).max(128), blocked: z.boolean() })).mutation(({ ctx, input }) => setMarketplaceUserBlock(input.roomKey, ctx.user.openId, input.blocked)),
    reportUser: protectedProcedure.input(z.object({ roomKey: z.string().min(1).max(96), clientUserId: z.string().min(1).max(128), reason: z.string().trim().min(1).max(80), details: moderatedOptionalMessage(1000) })).mutation(({ ctx, input }) => reportMarketplaceChat(input, ctx.user.openId)),
  }),
});
